import { initializeApp, getApps, getApp } from "firebase/app"
import {
	browserLocalPersistence,
	getAuth,
	inMemoryPersistence,
	initializeAuth,
	setPersistence,
	type Auth,
} from "firebase/auth"

const firebaseConfig = {
	apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
	authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
	projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
	storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
	messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
	appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

const app = getApps().some((a) => a.name === "[DEFAULT]")
	? getApp("[DEFAULT]")
	: initializeApp(firebaseConfig)
export const auth = getAuth(app)

const useTestPhoneMode =
	typeof window !== "undefined" &&
	(window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") &&
	process.env.NEXT_PUBLIC_FIREBASE_TEST_PHONE_MODE === "true"

if (typeof window !== "undefined") {
	// Persist sign-in across tab closes and browser restarts until explicit sign-out
	void setPersistence(auth, browserLocalPersistence).catch(() => undefined)

	if (useTestPhoneMode) {
		console.log("Firebase: Disabling app verification for test phone numbers on localhost.")
		auth.settings.appVerificationDisabledForTesting = true
	}
}

let _ticketedPhoneVerifierAuth: Auth | null = null

/**
 * Isolated in-memory Firebase Auth instance used ONLY to obtain a verified Phone OTP
 * proof token for /t/[slug] checkout, leaving the primary signed-in user untouched and
 * avoiding Firebase Auth account-linking collisions with existing Community/Brand/Space UIDs.
 */
export function getTicketedPhoneVerifierAuth(): Auth {
	if (_ticketedPhoneVerifierAuth) return _ticketedPhoneVerifierAuth
	const name = "ticketed-phone-verifier"
	const verifierApp = getApps().some((a) => a.name === name)
		? getApp(name)
		: initializeApp(firebaseConfig, name)
	try {
		_ticketedPhoneVerifierAuth = initializeAuth(verifierApp, {
			persistence: inMemoryPersistence,
		})
	} catch {
		_ticketedPhoneVerifierAuth = getAuth(verifierApp)
		void setPersistence(_ticketedPhoneVerifierAuth, inMemoryPersistence).catch(() => undefined)
	}
	if (useTestPhoneMode) {
		_ticketedPhoneVerifierAuth.settings.appVerificationDisabledForTesting = true
	}
	return _ticketedPhoneVerifierAuth
}

