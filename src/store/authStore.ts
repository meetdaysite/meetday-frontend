"use client"

import { create } from "zustand"
import {
	signInWithPopup,
	signInWithCustomToken,
	signInWithPhoneNumber,
	RecaptchaVerifier,
	GoogleAuthProvider,
	type Auth,
	type ConfirmationResult,
	type User,
	signOut as firebaseSignOut,
} from "firebase/auth"
import { auth, getTicketedPhoneVerifierAuth } from "@/lib/firebase"
import { ApiError } from "@/lib/errors"
import { useBookingStore } from "./bookingStore"
import { useAttendeeProfileStore } from "./attendeeProfileStore"
import { useAttendeeSessionStore } from "./attendeeSessionStore"
import { useAuthSessionStore } from "./authSessionStore"
import { useHostStore } from "./hostStore"
import { useBrandStore } from "./brandStore"
import { useDashboardStore } from "./dashboardStore"
import { useNotificationStore } from "./notificationStore"

// Phone number currently awaiting OTP verification. Module-level (not persisted) — a hard
// page refresh loses it, same recovery behavior as the old Firebase confirmationResult had.
let _pendingPhone: string | null = null
let _confirmationResult: ConfirmationResult | null = null
let _recaptchaVerifier: RecaptchaVerifier | null = null
let _proofConfirmationResult: ConfirmationResult | null = null
let _proofRecaptchaVerifier: RecaptchaVerifier | null = null

export type LastAuthMethodRecord = {
	method: "google" | "phone"
	hint?: string
	updatedAt: number
}

const LAST_AUTH_METHOD_KEY = "meetday:last_auth_method"

export function readLastAuthMethod(): LastAuthMethodRecord | null {
	if (typeof window === "undefined") return null
	try {
		const raw = localStorage.getItem(LAST_AUTH_METHOD_KEY)
		if (!raw) return null
		const parsed = JSON.parse(raw) as Partial<LastAuthMethodRecord>
		if (parsed.method !== "google" && parsed.method !== "phone") return null
		return {
			method: parsed.method,
			...(typeof parsed.hint === "string" ? { hint: parsed.hint } : {}),
			updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
		}
	} catch {
		return null
	}
}

export function writeLastAuthMethod(method: "google" | "phone", hint?: string | null) {
	if (typeof window === "undefined") return
	try {
		localStorage.setItem(
			LAST_AUTH_METHOD_KEY,
			JSON.stringify({
				method,
				...(hint ? { hint } : {}),
				updatedAt: Date.now(),
			}),
		)
	} catch {
		/* ignore storage quota errors */
	}
}

function clearRecaptchaHandle(ref: "primary" | "proof") {
	const current = ref === "primary" ? _recaptchaVerifier : _proofRecaptchaVerifier
	if (current) {
		try {
			current.clear()
		} catch {
			/* ignore */
		}
		if (ref === "primary") _recaptchaVerifier = null
		else _proofRecaptchaVerifier = null
	}
}

function createRecaptchaVerifierForAuth(
	targetAuth: Auth,
	containerId: string,
	ref: "primary" | "proof",
): RecaptchaVerifier {
	clearRecaptchaHandle(ref)
	const container = typeof document !== "undefined" ? document.getElementById(containerId) : null
	if (!container) {
		throw new Error("Verification widget failed to initialize. Please refresh the page.")
	}
	container.innerHTML = ""
	const freshSlot = document.createElement("div")
	container.appendChild(freshSlot)
	const verifier = new RecaptchaVerifier(targetAuth, freshSlot, {
		size: "invisible",
	})
	if (ref === "primary") _recaptchaVerifier = verifier
	else _proofRecaptchaVerifier = verifier
	return verifier
}

// Audited allow-list of identity-scoped keys (see localStorage/sessionStorage.setItem
// call sites app-wide). Deliberately excludes non-identity UI prefs like
// "events-view-mode", which should survive a logout.
const LOCAL_STORAGE_KEYS_TO_CLEAR = [
	"attendee_vibes",
	"attendee_about",
	"meetday_create_draft",
	"meetday_create_draft_id",
	"meetday_last_active",
]
const SESSION_STORAGE_KEYS_TO_CLEAR = ["auth-session", "attendee-session", "meetday-booking"]

const AUTH_ERROR_MESSAGES: Record<string, string> = {
	"auth/invalid-phone-number": "Please enter a valid phone number.",
	"auth/missing-phone-number": "Please enter a phone number.",
	"auth/invalid-verification-code": "That code isn't correct. Please try again.",
	"auth/code-expired": "This code has expired. Please request a new one.",
	"auth/too-many-requests": "Too many attempts. Please wait a while before trying again.",
	"auth/user-disabled": "This account has been disabled. Please contact support.",
	"auth/network-request-failed": "Network error. Please check your connection and try again.",
	"auth/popup-closed-by-user": "Sign-in was cancelled.",
	"auth/credential-already-in-use":
		"This phone number is already linked to another Meetday account. Please sign in with that phone number instead.",
	"auth/phone-number-already-exists":
		"This phone number is already linked to another Meetday account. Please sign in with that phone number instead.",
	"auth/account-exists-with-different-credential":
		"An account already exists with a different sign-in method. Please sign in with your original method.",
	"auth/provider-already-linked": "A verified phone number is already locked on this account.",
	"auth/captcha-check-failed": "Verification check failed. Please try again.",
	"auth/invalid-app-credential":
		"Phone verification could not verify this browser/domain. Please disable ad-blockers or test over 127.0.0.1 / HTTPS.",
}

// Firebase/provider errors (e.g. raw REST error bodies like BILLING_NOT_ENABLED) must
// never reach the user verbatim — map known codes to friendly text, generic otherwise.
// Our own backend's OTP errors already carry a human-readable message (see ApiError below).
function toFriendlyAuthError(error: unknown): Error {
	if (error instanceof ApiError) return new Error(error.message)
	const code = (error as { code?: string } | null)?.code
	if (code && AUTH_ERROR_MESSAGES[code]) return new Error(AUTH_ERROR_MESSAGES[code])
	return new Error("Something went wrong. Please try again.")
}

// Our own OTP endpoints are unauthenticated (@Public) — call them directly with fetch rather
// than the shared apiClient, to avoid a circular import with axios.ts (which imports this store).
async function postPublic<T>(path: string, body: unknown): Promise<T> {
	const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}${path}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	})
	const json = await res.json().catch(() => ({}))
	if (!res.ok) {
		const message = Array.isArray(json?.message) ? String(json.message[0]) : String(json?.message ?? "Something went wrong. Please try again.")
		throw new ApiError(message, res.status, json)
	}
	return json.data as T
}

type AuthStore = {
	user: User | null
	authLoading: boolean
	setUser: (user: User | null) => void
	setAuthLoading: (v: boolean) => void
	sendOtp: (phone: string, recaptchaContainerId: string) => Promise<void>
	confirmOtp: (code: string) => Promise<string>
	sendFirebasePhoneOtp: (phone: string, recaptchaContainerId: string) => Promise<void>
	confirmFirebasePhoneOtp: (code: string) => Promise<{ idToken: string; user: User }>
	clearFirebasePhoneOtp: () => void
	sendTicketedPhoneProofOtp: (phone: string, recaptchaContainerId: string) => Promise<void>
	confirmTicketedPhoneProofOtp: (code: string) => Promise<{ phoneProofToken: string; phoneNumber: string | null }>
	clearTicketedPhoneProofOtp: () => void
	hasPendingOtp: () => boolean
	signInWithGoogle: () => Promise<{ idToken: string; email: string | null; displayName: string | null }>
	signOut: () => Promise<void>
}

export const useAuthStore = create<AuthStore>((set, get) => ({
	user: null,
	authLoading: true,
	setUser: (user) => set({ user }),
	setAuthLoading: (authLoading) => set({ authLoading }),

	sendOtp: async (phone) => {
		// A different user is already signed in — drop their session and app state
		// before starting a fresh OTP flow, so no stale profile data survives the switch.
		const currentUser = auth.currentUser
		if (currentUser && currentUser.phoneNumber && currentUser.phoneNumber !== phone) {
			await get().signOut()
		}

		_pendingPhone = null
		try {
			await postPublic("/auth/phone-otp/send", { phone })
			_pendingPhone = phone
		} catch (err) {
			throw toFriendlyAuthError(err)
		}
	},

	confirmOtp: async (code) => {
		if (!_pendingPhone) throw new Error("Your session expired. Please request a new code.")
		try {
			const { customToken } = await postPublic<{ customToken: string }>("/auth/phone-otp/verify", {
				phone: _pendingPhone,
				otp: code,
			})
			const credential = await signInWithCustomToken(auth, customToken)
			_pendingPhone = null
			return await credential.user.getIdToken()
		} catch (err) {
			throw toFriendlyAuthError(err)
		}
	},

	// The pending phone lives in a module-level variable, not persisted state — it's lost on
	// a hard page refresh. Verify pages check this on mount to detect that and recover instead
	// of letting confirmOtp throw into a dead end.
	hasPendingOtp: () => _pendingPhone !== null,

	clearFirebasePhoneOtp: () => {
		_confirmationResult = null
		clearRecaptchaHandle("primary")
	},

	sendFirebasePhoneOtp: async (phone, recaptchaContainerId) => {
		_confirmationResult = null
		try {
			const verifier = createRecaptchaVerifierForAuth(auth, recaptchaContainerId, "primary")
			await verifier.render()
			_confirmationResult = await signInWithPhoneNumber(auth, phone, verifier)
		} catch (err) {
			clearRecaptchaHandle("primary")
			throw toFriendlyAuthError(err)
		}
	},

	confirmFirebasePhoneOtp: async (code) => {
		if (!_confirmationResult) {
			throw new Error("Your verification session expired. Please request a new code.")
		}
		try {
			const credential = await _confirmationResult.confirm(code)
			_confirmationResult = null
			clearRecaptchaHandle("primary")
			const idToken = await credential.user.getIdToken(true)
			set({ user: credential.user })
			writeLastAuthMethod("phone", credential.user.phoneNumber)
			return { idToken, user: credential.user }
		} catch (err) {
			throw toFriendlyAuthError(err)
		}
	},

	clearTicketedPhoneProofOtp: () => {
		_proofConfirmationResult = null
		clearRecaptchaHandle("proof")
	},

	sendTicketedPhoneProofOtp: async (phone, recaptchaContainerId) => {
		_proofConfirmationResult = null
		try {
			const verifierAuth = getTicketedPhoneVerifierAuth()
			const verifier = createRecaptchaVerifierForAuth(verifierAuth, recaptchaContainerId, "proof")
			await verifier.render()
			_proofConfirmationResult = await signInWithPhoneNumber(verifierAuth, phone, verifier)
		} catch (err) {
			clearRecaptchaHandle("proof")
			throw toFriendlyAuthError(err)
		}
	},

	confirmTicketedPhoneProofOtp: async (code) => {
		if (!_proofConfirmationResult) {
			throw new Error("Your verification session expired. Please request a new code.")
		}
		try {
			const verifierAuth = getTicketedPhoneVerifierAuth()
			const credential = await _proofConfirmationResult.confirm(code)
			_proofConfirmationResult = null
			clearRecaptchaHandle("proof")
			const phoneProofToken = await credential.user.getIdToken(true)
			const phoneNumber = credential.user.phoneNumber
			await firebaseSignOut(verifierAuth).catch(() => undefined)
			return { phoneProofToken, phoneNumber }
		} catch (err) {
			throw toFriendlyAuthError(err)
		}
	},

	signInWithGoogle: async () => {
		try {
			const provider = new GoogleAuthProvider()
			// Force the account chooser every time — without this, Chrome/Google can silently
			// re-use a cached/remembered session (no explicit account pick), which is confusing
			// when testing with multiple accounts and can sign in as the wrong one unnoticed.
			provider.setCustomParameters({ prompt: "select_account" })
			const credential = await signInWithPopup(auth, provider)
			const idToken = await credential.user.getIdToken()
			writeLastAuthMethod("google", credential.user.email)
			return { idToken, email: credential.user.email, displayName: credential.user.displayName }
		} catch (err) {
			throw toFriendlyAuthError(err)
		}
	},

	signOut: async () => {
		await firebaseSignOut(auth)
		// Clear `user` synchronously here rather than waiting for the async
		// onAuthStateChanged listener to fire — callers that navigate right after
		// signOut() (e.g. "Back to login") would otherwise race a stale `user` still
		// being truthy when the destination page's auth guard runs.
		set({ user: null })
		useBookingStore.getState().reset()
		useAttendeeProfileStore.getState().clearProfile()
		useAttendeeSessionStore.getState().clearSession()
		useAuthSessionStore.getState().clearSession()
		useHostStore.getState().clearProfile()
		useBrandStore.getState().clearProfile()
		useDashboardStore.getState().reset()
		useNotificationStore.getState().reset()
		try {
			for (const key of LOCAL_STORAGE_KEYS_TO_CLEAR) localStorage.removeItem(key)
		} catch { /* ignore */ }
		try {
			for (const key of SESSION_STORAGE_KEYS_TO_CLEAR) sessionStorage.removeItem(key)
		} catch { /* ignore */ }
	},
}))
