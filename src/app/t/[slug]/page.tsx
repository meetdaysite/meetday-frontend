"use client"

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { notFound } from "next/navigation"
import { toast } from "sonner"
import {
	GoogleAuthProvider,
	getRedirectResult,
	signInWithPopup,
	signInWithRedirect,
	type User as FirebaseUser,
} from "firebase/auth"
import { auth } from "@/lib/firebase"
import { Icon } from "@/components/ui/Icon"
import { Skeleton } from "@/components/ui/Skeleton"
import TicketSaleSvg from "@/icons/filled/ticket-sale.svg"
import TicketSvg from "@/icons/filled/ticket.svg"
import {
	DEFAULT_COUNTRY,
	formatE164Phone,
	isValidPhoneInput,
	parseE164Phone,
	type Country,
} from "@/lib/countries"
import { useAuthStore, writeLastAuthMethod } from "@/store/authStore"
import { useAttendeeProfileStore } from "@/store/attendeeProfileStore"
import { bootstrapTicketedBuyer, type TicketedBuyerProfile } from "@/lib/api"
import {
	confirmFreeOrder,
	getFullOrderDetail,
	getMyOrders,
	getOrderTicketUrl,
	initiatePayment,
	verifyPayment,
} from "@/lib/ordersApi"
import { getApiErrorMessage } from "@/lib/errors"
import {
	CommunityRateLimitError,
	CommunityTokenExpiredError,
	CouponNotEligibleError,
	InvalidCommunityCodeError,
	TicketedCapacityConflictError,
	cancelPendingTicketedOrder,
	createTicketedOrder,
	fetchTicketedOrderQuote,
	getTicketedEventSummary,
	getTicketedEventTickets,
	getTicketedOrderTickets,
	resendTicketedOrderEmail,
	verifyTicketedEventCode,
	type CreatedTicketedOrder,
	type TicketedEventSummary,
	type TicketedEventTicketsResponse,
	type TicketedOrderQuote,
	type TicketedOrderTicketsResult,
} from "@/lib/ticketedEventsApi"
import { TicketedAccessGate } from "./_components/TicketedAccessGate"
import { TicketedAuthModal } from "./_components/TicketedAuthModal"
import { TicketedCheckoutPanel } from "./_components/TicketedCheckoutPanel"
import {
	TicketedConfirmationView,
	TicketedConfirmingView,
} from "./_components/TicketedConfirmationView"
import {
	TicketedEventDescriptionCard,
	TicketedEventHero,
} from "./_components/TicketedEventHero"
import { TicketedTierSelector } from "./_components/TicketedTierSelector"
import { TicketedTopBar, type FlowVisualStep } from "./_components/TicketedTopBar"
import {
	computeCouponDiscountAmount,
	evaluateCommunityCoupons,
	formatInr,
	type EvaluatedCouponMatch,
} from "./_components/ticketedFormatters"
import { PORTAL_BTN_YELLOW } from "./_components/ticketedPortalStyles"

interface PageProps {
	params: Promise<{ slug: string }>
}

type StoredAccess = {
	accessToken: string
	expiresAt: string
	communityCode?: string
}

type CheckoutStep = "browse" | "checkout" | "confirming" | "confirmed"

function formatCommunityExpiredMessage(err: CommunityTokenExpiredError): string {
	return err.message && err.message !== "Community access session expired"
		? err.message
		: "Your community access session has expired. Please enter your code again."
}

const accessStorageKey = (slug: string) => `meetday:ticketed:access:${slug}`
const qtyStorageKey = (slug: string) => `meetday:ticketed:qty:${slug}`
const stepStorageKey = (slug: string) => `meetday:ticketed:step:${slug}`

function readStoredAccess(slug: string): StoredAccess | null {
	try {
		const raw = sessionStorage.getItem(accessStorageKey(slug))
		if (!raw) return null
		const parsed = JSON.parse(raw) as Partial<StoredAccess>
		if (typeof parsed.accessToken !== "string" || typeof parsed.expiresAt !== "string") return null
		if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
			sessionStorage.removeItem(accessStorageKey(slug))
			return null
		}
		return {
			accessToken: parsed.accessToken,
			expiresAt: parsed.expiresAt,
			...(typeof parsed.communityCode === "string" ? { communityCode: parsed.communityCode } : {}),
		}
	} catch {
		return null
	}
}

function writeStoredAccess(slug: string, access: StoredAccess | null) {
	try {
		if (!access) {
			sessionStorage.removeItem(accessStorageKey(slug))
		} else {
			sessionStorage.setItem(accessStorageKey(slug), JSON.stringify(access))
		}
	} catch {
		/* ignore storage quota issues */
	}
}

function readStoredQuantities(slug: string): Record<string, number> {
	try {
		const raw = sessionStorage.getItem(qtyStorageKey(slug))
		if (!raw) return {}
		const parsed = JSON.parse(raw) as Record<string, unknown>
		const clean: Record<string, number> = {}
		for (const [k, v] of Object.entries(parsed)) {
			if (typeof v === "number" && Number.isInteger(v) && v > 0) {
				clean[k] = v
			}
		}
		return clean
	} catch {
		return {}
	}
}

function writeStoredQuantities(slug: string, quantities: Record<string, number>) {
	try {
		const nonZero = Object.fromEntries(Object.entries(quantities).filter(([, q]) => q > 0))
		if (Object.keys(nonZero).length === 0) {
			sessionStorage.removeItem(qtyStorageKey(slug))
		} else {
			sessionStorage.setItem(qtyStorageKey(slug), JSON.stringify(nonZero))
		}
	} catch {
		/* ignore storage quota issues */
	}
}

function readPendingCheckoutIntent(slug: string): boolean {
	try {
		return sessionStorage.getItem(stepStorageKey(slug)) === "checkout"
	} catch {
		return false
	}
}

function writePendingCheckoutIntent(slug: string, active: boolean) {
	try {
		if (active) {
			sessionStorage.setItem(stepStorageKey(slug), "checkout")
		} else {
			sessionStorage.removeItem(stepStorageKey(slug))
		}
	} catch {
		/* ignore */
	}
}

export default function TicketedEventPage({ params }: PageProps) {
	const { slug } = use(params)

	const user = useAuthStore((s) => s.user)
	const authLoading = useAuthStore((s) => s.authLoading)
	const signOut = useAuthStore((s) => s.signOut)
	const profile = useAttendeeProfileStore((s) => s.profile)

	const [event, setEvent] = useState<TicketedEventSummary | null | undefined>(undefined)
	const [eventError, setEventError] = useState<string | null>(null)

	// Community code step
	const [codeInput, setCodeInput] = useState("")
	const [verifyingCode, setVerifyingCode] = useState(false)
	const [codeError, setCodeError] = useState<string | null>(null)
	const [rateLimitWaitSec, setRateLimitWaitSec] = useState<number>(0)

	// Unlocked tiers step
	const [ticketsData, setTicketsData] = useState<TicketedEventTicketsResponse | null>(null)
	const [accessToken, setAccessToken] = useState<string | null>(null)
	const [verifiedCommunityCode, setVerifiedCommunityCode] = useState<string>("")
	const [loadingTiers, setLoadingTiers] = useState(false)
	const [quantities, setQuantities] = useState<Record<string, number>>({})

	// Checkout & confirmation steps
	const [step, setStep] = useState<CheckoutStep>("browse")
	const [buyerName, setBuyerName] = useState("")
	const [phoneCountry, setPhoneCountry] = useState<Country>(DEFAULT_COUNTRY)
	const [phoneNationalNumber, setPhoneNationalNumber] = useState("")
	const [pendingEmailInput, setPendingEmailInput] = useState("")
	const [formError, setFormError] = useState<string | null>(null)
	const [couponInput, setCouponInput] = useState("")
	const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null)
	const [appliedCouponSource, setAppliedCouponSource] = useState<"auto" | "manual" | null>(null)
	const [couponLoading, setCouponLoading] = useState(false)
	const [couponError, setCouponError] = useState<string | null>(null)
	const [autoCouponNotice, setAutoCouponNotice] = useState<{
		code: string
		discountAmount: number
	} | null>(null)
	const [quote, setQuote] = useState<TicketedOrderQuote | null>(null)
	const [quoteLoading, setQuoteLoading] = useState(false)
	const [quoteError, setQuoteError] = useState<string | null>(null)
	const [pendingOrder, setPendingOrder] = useState<CreatedTicketedOrder | null>(null)
	const [confirmingOrder, setConfirmingOrder] = useState<CreatedTicketedOrder | null>(null)
	const [confirmingNotice, setConfirmingNotice] = useState<string | null>(null)
	const [confirmingTimedOut, setConfirmingTimedOut] = useState(false)
	const [confirmPollTrigger, setConfirmPollTrigger] = useState(0)
	const [confirmedOrder, setConfirmedOrder] = useState<CreatedTicketedOrder | null>(null)
	const [confirmedTickets, setConfirmedTickets] = useState<TicketedOrderTicketsResult | null>(null)
	const [confirmedBookings, setConfirmedBookings] = useState<
		Array<TicketedOrderTicketsResult & { totalAmount?: number | string }>
	>([])
	const [celebrateFreshSuccess, setCelebrateFreshSuccess] = useState(false)
	const [loadingOrderTickets, setLoadingOrderTickets] = useState(false)
	const [existingOrderId, setExistingOrderId] = useState<string | null>(null)
	const [existingOrdersCount, setExistingOrdersCount] = useState(0)
	const [openingExistingOrder, setOpeningExistingOrder] = useState(false)
	const [downloadingPdf, setDownloadingPdf] = useState(false)
	const [downloadingPdfOrderId, setDownloadingPdfOrderId] = useState<string | null>(null)
	const [resendingEmail, setResendingEmail] = useState(false)
	const [resendCooldownSec, setResendCooldownSec] = useState(0)
	const [submitting, setSubmitting] = useState(false)
	const [paymentError, setPaymentError] = useState<string | null>(null)

	// Sign-in modal & isolated ticketing profile
	const [authModalOpen, setAuthModalOpen] = useState(false)
	const [authModalError, setAuthModalError] = useState<string | null>(null)
	const [googleLoading, setGoogleLoading] = useState(false)
	const [ticketedProfile, setTicketedProfile] = useState<TicketedBuyerProfile | null>(null)
	const mainRef = useRef<HTMLElement>(null)
	const redirectHandledRef = useRef(false)
	const pendingOrderRef = useRef<CreatedTicketedOrder | null>(null)
	const payInFlightRef = useRef(false)
	const releasedOrderIdsRef = useRef<Set<string>>(new Set())
	const cachedAuthTokenRef = useRef<string | undefined>(undefined)
	const couponUserActionRef = useRef<"removed" | "manual" | null>(null)
	const userInteractedCartRef = useRef(false)
	const hasCelebratedAutoCouponRef = useRef(false)
	const autoCouponTimerRef = useRef<number | null>(null)

	const dismissAutoCouponNotice = useCallback(() => {
		if (autoCouponTimerRef.current !== null) {
			window.clearTimeout(autoCouponTimerRef.current)
			autoCouponTimerRef.current = null
		}
		setAutoCouponNotice(null)
	}, [])

	const triggerCouponCelebration = useCallback(() => {
		import("canvas-confetti")
			.then((mod) => {
				const confetti = mod.default
				confetti({
					particleCount: 48,
					spread: 60,
					origin: { y: 0.72 },
					colors: ["#FFC940", "#6C32D1", "#16A34A", "#EE2C2C"],
				})
			})
			.catch(() => undefined)
	}, [])

	useEffect(() => {
		return () => {
			if (autoCouponTimerRef.current !== null) {
				window.clearTimeout(autoCouponTimerRef.current)
			}
		}
	}, [])

	const ensureTicketedProfile = useCallback(async () => {
		const tp = await bootstrapTicketedBuyer()
		setTicketedProfile(tp)
		void useAttendeeProfileStore.getState().fetchProfile()
		return tp
	}, [])

	const handleSessionExpired = useCallback(
		(notice?: string) => {
			writeStoredAccess(slug, null)
			setAccessToken(null)
			setVerifiedCommunityCode("")
			setTicketsData(null)
			setPendingOrder(null)
			setQuote(null)
			setQuoteError(null)
			couponUserActionRef.current = null
			userInteractedCartRef.current = false
			hasCelebratedAutoCouponRef.current = false
			dismissAutoCouponNotice()
			setAppliedCoupon(null)
			setAppliedCouponSource(null)
			setCouponInput("")
			setCouponError(null)
			setStep("browse")
			if (notice) {
				setCodeError(notice)
			}
		},
		[slug, dismissAutoCouponNotice],
	)

	const fetchGatedTickets = useCallback(
		async (token: string, communityCodeHint = "", isRestore = false, silent = false) => {
			if (!silent) {
				setLoadingTiers(true)
			}
			try {
				const data = await getTicketedEventTickets(slug, token)
				setTicketsData(data)
				setAccessToken(token)
				if (communityCodeHint) {
					setVerifiedCommunityCode(communityCodeHint)
				}
				setCodeError(null)
				setQuantities((prev) => {
					const next: Record<string, number> = {}
					const maxTotal =
						data.remainingCap !== null
							? Math.min(data.maxQuantityPerOrder, data.remainingCap)
							: data.maxQuantityPerOrder
					let runningTotal = 0
					for (const tier of data.tiers) {
						const wanted = prev[tier.id] ?? 0
						if (wanted <= 0 || tier.available <= 0 || runningTotal >= maxTotal) continue
						const allowed = Math.min(wanted, tier.available, maxTotal - runningTotal)
						if (allowed > 0) {
							next[tier.id] = allowed
							runningTotal += allowed
						}
					}
					writeStoredQuantities(slug, next)
					return next
				})
				return true
			} catch (err) {
				if (err instanceof CommunityTokenExpiredError) {
					const activePending = pendingOrderRef.current
					if (activePending && !releasedOrderIdsRef.current.has(activePending.id)) {
						releasedOrderIdsRef.current.add(activePending.id)
						pendingOrderRef.current = null
						void cancelPendingTicketedOrder(activePending.id)
					}
					const msg = formatCommunityExpiredMessage(err)
					if (!isRestore) {
						toast.error(msg)
					}
					handleSessionExpired(msg)
					return false
				}
				if (!silent) {
					toast.error(err instanceof Error ? err.message : "Failed to load ticket options")
				}
				return false
			} finally {
				if (!silent) {
					setLoadingTiers(false)
				}
			}
		},
		[slug, handleSessionExpired],
	)

	const releasePendingOrderNow = useCallback(
		async (orderId: string) => {
			if (releasedOrderIdsRef.current.has(orderId)) return
			releasedOrderIdsRef.current.add(orderId)

			setPendingOrder((prev) => (prev?.id === orderId ? null : prev))
			if (pendingOrderRef.current?.id === orderId) {
				pendingOrderRef.current = null
			}

			await cancelPendingTicketedOrder(orderId)

			if (accessToken) {
				await fetchGatedTickets(accessToken, verifiedCommunityCode, false, true)
			}
		},
		[accessToken, verifiedCommunityCode, fetchGatedTickets],
	)

	useEffect(() => {
		pendingOrderRef.current = pendingOrder
	}, [pendingOrder])

	// Release any held pending order immediately if the user closes or leaves the page
	useEffect(() => {
		const handlePageHide = () => {
			const active = pendingOrderRef.current
			if (!active || releasedOrderIdsRef.current.has(active.id)) return
			releasedOrderIdsRef.current.add(active.id)
			void cancelPendingTicketedOrder(active.id, {
				keepalive: true,
				cachedToken: cachedAuthTokenRef.current,
			})
		}
		window.addEventListener("pagehide", handlePageHide)
		return () => window.removeEventListener("pagehide", handlePageHide)
	}, [])

	// Keep multi-device availability fresh & detect community code rotation while browsing/checkout
	useEffect(() => {
		if (!accessToken || !ticketsData || step === "confirmed" || step === "confirming") return
		const refresh = () => {
			if (payInFlightRef.current) return
			void fetchGatedTickets(accessToken, verifiedCommunityCode, false, true)
		}
		const onFocus = () => refresh()
		const onVisibilityChange = () => {
			if (document.visibilityState === "visible") refresh()
		}
		window.addEventListener("focus", onFocus)
		document.addEventListener("visibilitychange", onVisibilityChange)
		const timer = window.setInterval(() => {
			if (step === "browse" || step === "checkout") refresh()
		}, 8_000)

		return () => {
			window.removeEventListener("focus", onFocus)
			document.removeEventListener("visibilitychange", onVisibilityChange)
			window.clearInterval(timer)
		}
	}, [accessToken, ticketsData, step, verifiedCommunityCode, fetchGatedTickets])

	// Load Razorpay script early for smooth payment modal opening
	useEffect(() => {
		if (document.getElementById("razorpay-checkout-js")) return
		const script = document.createElement("script")
		script.id = "razorpay-checkout-js"
		script.src = "https://checkout.razorpay.com/v1/checkout.js"
		script.async = true
		document.head.appendChild(script)
	}, [])

	// Complete Firebase redirect sign-in if the page returned from Google redirect
	useEffect(() => {
		if (redirectHandledRef.current) return
		redirectHandledRef.current = true
		getRedirectResult(auth)
			.then(async (result) => {
				if (!result?.user) return
				writeLastAuthMethod("google", result.user.email)
				await ensureTicketedProfile()
				toast.success("Signed in")
			})
			.catch(async (err) => {
				const msg = getApiErrorMessage(err)
				await useAuthStore.getState().signOut().catch(() => undefined)
				setTicketedProfile(null)
				setAuthModalError(msg)
				setAuthModalOpen(true)
			})
	}, [ensureTicketedProfile])

	// Initial load: summary + restore sessionStorage access/selections
	useEffect(() => {
		let cancelled = false
		const savedQuantities = readStoredQuantities(slug)
		setQuantities(savedQuantities)

		getTicketedEventSummary(slug)
			.then(async (summary) => {
				if (cancelled) return
				setEvent(summary)
				if (!summary) return

				const stored = readStoredAccess(slug)
				if (stored) {
					const ok = await fetchGatedTickets(
						stored.accessToken,
						stored.communityCode ?? "",
						true,
					)
					if (
						!cancelled &&
						ok &&
						readPendingCheckoutIntent(slug) &&
						Object.keys(savedQuantities).length > 0
					) {
						writePendingCheckoutIntent(slug, false)
						setStep("checkout")
					}
				}
			})
			.catch((err) => {
				if (!cancelled) {
					setEventError(err instanceof Error ? err.message : "Failed to load event")
				}
			})

		return () => {
			cancelled = true
		}
	}, [slug, fetchGatedTickets])

	// Rate-limit countdown timer
	useEffect(() => {
		if (rateLimitWaitSec <= 0) return
		const timer = window.setInterval(() => {
			setRateLimitWaitSec((prev) => (prev <= 1 ? 0 : prev - 1))
		}, 1000)
		return () => window.clearInterval(timer)
	}, [rateLimitWaitSec])

	// Expiry timer while unlocked
	useEffect(() => {
		if (!ticketsData?.expiresAt) return
		const msUntilExpiry = new Date(ticketsData.expiresAt).getTime() - Date.now()
		if (msUntilExpiry <= 0) {
			handleSessionExpired("Your community access session expired. Please enter your code again.")
			return
		}
		if (msUntilExpiry > 2_147_483_647) return
		const timer = window.setTimeout(() => {
			handleSessionExpired("Your community access session expired. Please enter your code again.")
		}, msUntilExpiry)
		return () => window.clearTimeout(timer)
	}, [ticketsData?.expiresAt, handleSessionExpired])

	const emailVerified = Boolean(
		ticketedProfile?.emailVerified ?? (user?.emailVerified && user?.email),
	)
	const verifiedPhone = useMemo(
		() => ticketedProfile?.verifiedPhone ?? null,
		[ticketedProfile?.verifiedPhone],
	)
	const phoneVerified = Boolean(ticketedProfile?.phoneVerified && verifiedPhone)
	const buyerPhone = useMemo(
		() => formatE164Phone(phoneCountry.dialCode, phoneNationalNumber),
		[phoneCountry.dialCode, phoneNationalNumber],
	)

	// Automatically load/bootstrap isolated ticketing profile when signed in (survives tab closes & events)
	useEffect(() => {
		if (!user) {
			setTicketedProfile(null)
			return
		}
		let cancelled = false
		bootstrapTicketedBuyer()
			.then((tp) => {
				if (!cancelled) {
					setTicketedProfile(tp)
				}
			})
			.catch(() => {
				/* handled cleanly in sign-in modal or checkout */
			})
		return () => {
			cancelled = true
		}
	}, [user])

	// Reset & pre-fill buyer contact fields from TicketedBuyerProfile across sessions/events
	useEffect(() => {
		if (!user) {
			setBuyerName("")
			setPhoneCountry(DEFAULT_COUNTRY)
			setPhoneNationalNumber("")
			setPendingEmailInput("")
			return
		}

		const rawProfileName = [profile?.firstName, profile?.lastName].filter(Boolean).join(" ").trim()
		const cleanProfileName = rawProfileName === "Meetday User" ? "" : rawProfileName
		const defaultName =
			ticketedProfile?.fullName || cleanProfileName || user.displayName || ""
		if (defaultName && !buyerName) {
			setBuyerName(defaultName)
		}

		if (verifiedPhone) {
			const parsed = parseE164Phone(verifiedPhone)
			if (
				phoneCountry.dialCode !== parsed.country.dialCode ||
				phoneNationalNumber !== parsed.nationalNumber
			) {
				setPhoneCountry(parsed.country)
				setPhoneNationalNumber(parsed.nationalNumber)
			}
		}
	}, [
		user,
		profile,
		ticketedProfile,
		buyerName,
		verifiedPhone,
		phoneCountry.dialCode,
		phoneNationalNumber,
	])

	// Proceed into checkout when returning from sign-in with pending intent
	useEffect(() => {
		if (!authLoading && user && ticketsData && readPendingCheckoutIntent(slug)) {
			writePendingCheckoutIntent(slug, false)
			const hasSelected = Object.values(quantities).some((q) => q > 0)
			if (hasSelected) {
				setStep("checkout")
			}
		}
	}, [authLoading, user, ticketsData, quantities, slug])

	async function handleVerifySubmit(e: React.FormEvent) {
		e.preventDefault()
		if (rateLimitWaitSec > 0) return

		const normalized = codeInput.trim().toUpperCase()
		if (!normalized) {
			setCodeError("Please enter your community access code.")
			return
		}

		setVerifyingCode(true)
		setCodeError(null)
		try {
			const verified = await verifyTicketedEventCode(slug, normalized)
			writeStoredAccess(slug, {
				accessToken: verified.accessToken,
				expiresAt: verified.expiresAt,
				communityCode: normalized,
			})
			await fetchGatedTickets(verified.accessToken, normalized, false)
		} catch (err) {
			if (err instanceof CommunityRateLimitError) {
				setRateLimitWaitSec(err.retryAfterSeconds)
				setCodeError(null)
			} else if (err instanceof InvalidCommunityCodeError) {
				setCodeError("Invalid code")
			} else {
				setCodeError(err instanceof Error ? err.message : "Could not verify code")
			}
		} finally {
			setVerifyingCode(false)
		}
	}

	function updateQuantity(tierId: string, delta: number) {
		if (!ticketsData) return
		const tier = ticketsData.tiers.find((t) => t.id === tierId)
		if (!tier) return
		if (delta > 0) {
			userInteractedCartRef.current = true
		}

		const baseMaxOrder =
			ticketsData.remainingCap !== null
				? Math.min(ticketsData.maxQuantityPerOrder, ticketsData.remainingCap)
				: ticketsData.maxQuantityPerOrder
		const maxOrder = ticketsData.isComplimentary ? Math.min(baseMaxOrder, 2) : baseMaxOrder

		if (delta > 0 && ticketsData.isComplimentary) {
			const currentTotal = Object.values(quantities).reduce((sum, q) => sum + q, 0)
			if (currentTotal + delta > 2) {
				toast.error("Only 2 tickets are allowed per person for partner passes")
				return
			}
		}

		setQuantities((prev) => {
			const current = prev[tierId] ?? 0
			const totalOther = Object.entries(prev).reduce(
				(sum, [id, q]) => (id === tierId ? sum : sum + q),
				0,
			)
			const maxForThisTier = Math.max(0, Math.min(tier.available, maxOrder - totalOther))
			const nextVal = Math.max(0, Math.min(maxForThisTier, current + delta))
			const next = { ...prev, [tierId]: nextVal }
			if (nextVal === 0) delete next[tierId]
			writeStoredQuantities(slug, next)
			return next
		})
	}

	async function handleAttendeeGoogleSignIn() {
		setGoogleLoading(true)
		setAuthModalError(null)
		try {
			const provider = new GoogleAuthProvider()
			provider.setCustomParameters({ prompt: "select_account" })
			let email: string | null = null
			try {
				const credential = await signInWithPopup(auth, provider)
				email = credential.user.email
			} catch (popupErr) {
				const code = (popupErr as { code?: string } | null)?.code
				if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-browser") {
					await signInWithRedirect(auth, provider)
					return
				}
				throw popupErr
			}

			try {
				await ensureTicketedProfile()
			} catch (bootErr) {
				await useAuthStore.getState().signOut().catch(() => undefined)
				setTicketedProfile(null)
				setAuthModalError(getApiErrorMessage(bootErr))
				return
			}
			writeLastAuthMethod("google", email)
			setAuthModalOpen(false)
			toast.success("Signed in")
		} catch (err) {
			const code = (err as { code?: string } | null)?.code
			if (code === "auth/popup-closed-by-user") {
				toast.info("Sign-in cancelled.")
			} else {
				const msg = getApiErrorMessage(err)
				setAuthModalError(msg)
				toast.error(msg)
			}
		} finally {
			setGoogleLoading(false)
		}
	}

	async function handleAttendeePhoneAuthenticated(_signedInUser: FirebaseUser) {
		setAuthModalError(null)
		try {
			await ensureTicketedProfile()
			setAuthModalOpen(false)
			toast.success("Signed in")
		} catch (bootErr) {
			await useAuthStore.getState().signOut().catch(() => undefined)
			setTicketedProfile(null)
			throw new Error(getApiErrorMessage(bootErr))
		}
	}

	const selectedItems = useMemo(() => {
		if (!ticketsData) return []
		return ticketsData.tiers
			.filter((t) => (quantities[t.id] ?? 0) > 0)
			.map((t) => ({ tier: t, quantity: quantities[t.id]! }))
	}, [ticketsData, quantities])

	const orderItemsPayload = useMemo(
		() => selectedItems.map((i) => ({ ticketId: i.tier.id, quantity: i.quantity })),
		[selectedItems],
	)

	const totalSelected = useMemo(
		() => Object.values(quantities).reduce((sum, q) => sum + q, 0),
		[quantities],
	)

	const estimatedSubtotal = useMemo(
		() => selectedItems.reduce((sum, i) => sum + i.tier.price * i.quantity, 0),
		[selectedItems],
	)

	const couponEvaluation = useMemo(
		() => evaluateCommunityCoupons(ticketsData?.availableCoupons, estimatedSubtotal),
		[ticketsData?.availableCoupons, estimatedSubtotal],
	)

	const activeSummaryCoupon = useMemo<EvaluatedCouponMatch | null>(() => {
		if (estimatedSubtotal <= 0 || !ticketsData) return null
		if (appliedCoupon) {
			const matched = (ticketsData.availableCoupons ?? []).find((c) => c.code === appliedCoupon)
			if (matched) {
				const disc = computeCouponDiscountAmount(matched, estimatedSubtotal)
				if (disc > 0) {
					return {
						coupon: matched,
						discountAmount: disc,
						discountedSubtotal: Math.max(0, Math.round((estimatedSubtotal - disc) * 100) / 100),
					}
				}
			}
		}
		if (couponUserActionRef.current === "removed") return null
		return couponEvaluation.bestMatch
	}, [estimatedSubtotal, ticketsData, appliedCoupon, couponEvaluation.bestMatch])

	useEffect(() => {
		if (!ticketsData || step === "confirmed" || step === "confirming") return
		if (totalSelected === 0 || estimatedSubtotal <= 0) {
			couponUserActionRef.current = null
			dismissAutoCouponNotice()
			if (appliedCoupon !== null) {
				setAppliedCoupon(null)
				setCouponInput("")
				setAppliedCouponSource(null)
			}
			return
		}

		if (couponUserActionRef.current === "removed") return

		if (couponUserActionRef.current === "manual" && appliedCoupon) {
			const matched = (ticketsData.availableCoupons ?? []).find((c) => c.code === appliedCoupon)
			if (matched && matched.minOrderValue !== null && estimatedSubtotal < matched.minOrderValue) {
				couponUserActionRef.current = null
			} else {
				return
			}
		}

		const autoCode = couponEvaluation.bestMatch?.coupon.code ?? null
		if (autoCode !== appliedCoupon || (autoCode && appliedCouponSource !== "auto")) {
			setAppliedCoupon(autoCode)
			setCouponInput(autoCode ?? "")
			setAppliedCouponSource(autoCode ? "auto" : null)
			setCouponError(null)
		}

		if (
			step === "browse" &&
			autoCode &&
			couponEvaluation.bestMatch &&
			userInteractedCartRef.current &&
			!hasCelebratedAutoCouponRef.current
		) {
			hasCelebratedAutoCouponRef.current = true
			triggerCouponCelebration()
			if (autoCouponTimerRef.current !== null) {
				window.clearTimeout(autoCouponTimerRef.current)
			}
			setAutoCouponNotice({
				code: autoCode,
				discountAmount: couponEvaluation.bestMatch.discountAmount,
			})
			autoCouponTimerRef.current = window.setTimeout(() => {
				autoCouponTimerRef.current = null
				setAutoCouponNotice(null)
			}, 4500)
		}
	}, [
		ticketsData,
		step,
		totalSelected,
		estimatedSubtotal,
		appliedCoupon,
		appliedCouponSource,
		couponEvaluation.bestMatch,
		dismissAutoCouponNotice,
		triggerCouponCelebration,
	])

	const effectiveMaxOrder = ticketsData
		? (() => {
				const base =
					ticketsData.remainingCap !== null
						? Math.min(ticketsData.maxQuantityPerOrder, ticketsData.remainingCap)
						: ticketsData.maxQuantityPerOrder
				return ticketsData.isComplimentary ? Math.min(base, 2) : base
			})()
		: 10

	const loadServerQuote = useCallback(
		async (couponToValidate?: string | null, opts?: { fallbackOnAutoRejected?: boolean }) => {
			if (!ticketsData || !accessToken || !user || orderItemsPayload.length === 0) return null
			if (ticketsData.isComplimentary) {
				const freeQuote = {
					valid: true,
					subtotal: estimatedSubtotal,
					discountAmount: estimatedSubtotal,
					discountType: "PERCENTAGE" as const,
					discountValue: 100,
					netSubtotal: 0,
					platformFee: 0,
					taxAmount: 0,
					totalAmount: 0,
					gstRate: 0,
					gstMode: "INCLUSIVE" as const,
					couponCode: null,
					couponDescription: "Complimentary Partner Pass (100% Off)",
				}
				setQuote(freeQuote)
				setQuoteError(null)
				setCouponError(null)
				return freeQuote
			}
			setQuoteLoading(true)
			if (!couponToValidate) {
				setQuoteError(null)
			}
			try {
				if (!ticketedProfile) {
					await ensureTicketedProfile()
				}
				const result = await fetchTicketedOrderQuote({
					eventId: ticketsData.eventId,
					items: orderItemsPayload,
					couponCode: couponToValidate ?? undefined,
					accessToken,
				})
				setQuote(result)
				setQuoteError(null)
				setCouponError(null)
				return result
			} catch (err) {
				if (err instanceof CommunityTokenExpiredError) {
					const msg = formatCommunityExpiredMessage(err)
					toast.error(msg)
					handleSessionExpired(msg)
					return null
				}
				if (err instanceof CouponNotEligibleError) {
					if (opts?.fallbackOnAutoRejected && couponToValidate) {
						couponUserActionRef.current = "removed"
						setAppliedCoupon(null)
						setCouponInput("")
						setAppliedCouponSource(null)
						setCouponError(null)
						try {
							const fallbackResult = await fetchTicketedOrderQuote({
								eventId: ticketsData.eventId,
								items: orderItemsPayload,
								accessToken,
							})
							setQuote(fallbackResult)
							setQuoteError(null)
							return fallbackResult
						} catch (fallbackErr) {
							if (fallbackErr instanceof CommunityTokenExpiredError) {
								const msg = formatCommunityExpiredMessage(fallbackErr)
								toast.error(msg)
								handleSessionExpired(msg)
								return null
							}
							// fall through to error handling below if base quote fails
						}
					}
					setCouponError(err.message)
					return null
				}
				const msg = err instanceof Error ? err.message : "Failed to compute totals"
				if (!couponToValidate) {
					setQuoteError(msg)
				}
				toast.error(msg)
				return null
			} finally {
				setQuoteLoading(false)
			}
		},
		[
			ticketsData,
			accessToken,
			user,
			ticketedProfile,
			orderItemsPayload,
			ensureTicketedProfile,
			handleSessionExpired,
		],
	)

	useEffect(() => {
		if (
			step === "checkout" &&
			user &&
			ticketsData &&
			accessToken &&
			orderItemsPayload.length > 0 &&
			!quote &&
			!quoteError &&
			!quoteLoading
		) {
			void loadServerQuote(appliedCoupon, {
				fallbackOnAutoRejected: appliedCouponSource === "auto",
			})
		}
	}, [
		step,
		user,
		ticketsData,
		accessToken,
		orderItemsPayload,
		quote,
		quoteError,
		quoteLoading,
		appliedCoupon,
		appliedCouponSource,
		loadServerQuote,
	])

	async function releasePendingIfAny() {
		if (!pendingOrder) return
		await releasePendingOrderNow(pendingOrder.id)
	}

	function handleStartPurchase() {
		if (!ticketsData || totalSelected === 0) return
		setFormError(null)
		setPaymentError(null)
		if (!user) {
			writePendingCheckoutIntent(slug, true)
			setAuthModalOpen(true)
			return
		}
		writePendingCheckoutIntent(slug, false)
		setQuote(null)
		setQuoteError(null)
		setStep("checkout")
	}

	async function handleBackToBrowse() {
		await releasePendingIfAny()
		setStep("browse")
		setFormError(null)
		setPaymentError(null)
		setQuoteError(null)
		if (accessToken) {
			await fetchGatedTickets(accessToken, verifiedCommunityCode, false)
		}
	}

	async function applyCouponCode(rawCode: string) {
		const trimmed = rawCode.trim().toUpperCase()
		if (!trimmed) {
			setCouponError("Enter a coupon code.")
			return
		}
		await releasePendingIfAny()
		setCouponInput(trimmed)
		setCouponLoading(true)
		setCouponError(null)
		const updatedQuote = await loadServerQuote(trimmed)
		setCouponLoading(false)
		if (updatedQuote) {
			couponUserActionRef.current = "manual"
			setAppliedCoupon(updatedQuote.couponCode ?? trimmed)
			setAppliedCouponSource("manual")
			setCouponInput(updatedQuote.couponCode ?? trimmed)
			triggerCouponCelebration()
			toast.success("Coupon applied!")
		}
	}

	async function handleApplyCoupon(e: React.FormEvent) {
		e.preventDefault()
		await applyCouponCode(couponInput)
	}

	async function handleRemoveCoupon() {
		await releasePendingIfAny()
		couponUserActionRef.current = "removed"
		setAppliedCoupon(null)
		setAppliedCouponSource(null)
		setCouponInput("")
		setCouponError(null)
		await loadServerQuote(null)
	}

	async function ensureRazorpayLoaded(): Promise<void> {
		if (typeof window !== "undefined" && window.Razorpay) return
		await new Promise<void>((resolve, reject) => {
			const existing = document.getElementById("razorpay-checkout-js") as HTMLScriptElement | null
			if (existing) {
				existing.addEventListener("load", () => resolve(), { once: true })
				existing.addEventListener("error", () => reject(new Error("Failed to load Razorpay Checkout")), {
					once: true,
				})
				window.setTimeout(() => {
					if (window.Razorpay) resolve()
				}, 500)
				return
			}
			reject(new Error("Razorpay Checkout unavailable. Please refresh and try again."))
		})
	}

	const clearUrlOrderIdParam = useCallback(() => {
		try {
			const url = new URL(window.location.href)
			if (url.searchParams.has("orderId")) {
				url.searchParams.delete("orderId")
				window.history.replaceState({}, "", url.toString())
			}
		} catch {
			/* ignore */
		}
	}, [])

	const loadConfirmedTickets = useCallback(
		async (order: CreatedTicketedOrder, freshSuccess: boolean) => {
			setCelebrateFreshSuccess(freshSuccess)
			setConfirmedOrder(order)
			setConfirmedTickets(null)
			setConfirmedBookings([])
			setStep("confirmed")
			setLoadingOrderTickets(true)
			try {
				const [primaryRes, allOrdersRes] = await Promise.all([
					getTicketedOrderTickets(order.id),
					getMyOrders({ limit: 100 }).catch(() => []),
				])
				setConfirmedTickets(primaryRes)

				const eventIdForBookings = event?.id
				const otherOrders = eventIdForBookings
					? allOrdersRes.filter(
							(o) =>
								o.id !== order.id &&
								o.event.id === eventIdForBookings &&
								(o.status === "CONFIRMED" || o.status === "PARTIALLY_REFUNDED"),
						)
					: []

				const otherTicketResults = await Promise.all(
					otherOrders.map(async (o) => {
						try {
							const ticketsRes = await getTicketedOrderTickets(o.id)
							return { ...ticketsRes, totalAmount: o.totalAmount }
						} catch {
							return null
						}
					}),
				)

				const mergedBookings: Array<TicketedOrderTicketsResult & { totalAmount?: number | string }> = [
					{ ...primaryRes, totalAmount: order.totalAmount },
					...otherTicketResults.filter(
						(b): b is TicketedOrderTicketsResult & { totalAmount: string } => b !== null,
					),
				]
				setConfirmedBookings(mergedBookings)
			} catch (err) {
				toast.error(err instanceof Error ? err.message : "Could not load QR tickets")
			} finally {
				setLoadingOrderTickets(false)
			}
			try {
				const url = new URL(window.location.href)
				if (url.searchParams.get("orderId") !== order.id) {
					url.searchParams.set("orderId", order.id)
					window.history.replaceState({}, "", url.toString())
				}
			} catch {
				/* ignore */
			}
		},
		[event?.id],
	)

	const openExistingOrder = useCallback(
		async (orderId: string) => {
			setOpeningExistingOrder(true)
			try {
				const detail = await getFullOrderDetail(orderId)
				const mapped: CreatedTicketedOrder = {
					id: detail.id,
					bookingId: detail.bookingId,
					status: detail.status,
					subtotal: detail.subtotal,
					discountAmount: detail.discountAmount,
					netSubtotal: String(Math.max(0, Number(detail.subtotal) - Number(detail.discountAmount))),
					platformFee: detail.platformFee,
					taxAmount: detail.taxAmount,
					totalAmount: detail.totalAmount,
					items: detail.items.map((it) => ({
						id: it.id,
						ticketId: it.ticketId,
						quantity: it.quantity,
						unitPrice: it.unitPrice,
						ticket: {
							id: it.ticket.id,
							name: it.ticket.name,
							price: it.unitPrice,
						},
					})),
				}
				if (detail.status === "CONFIRMED" || detail.status === "PARTIALLY_REFUNDED") {
					await loadConfirmedTickets(mapped, false)
				} else if (detail.status === "PENDING_PAYMENT") {
					setConfirmingOrder(mapped)
					setConfirmingNotice(null)
					setConfirmingTimedOut(false)
					setStep("confirming")
				}
			} catch (err) {
				toast.error(err instanceof Error ? err.message : "Could not load order")
			} finally {
				setOpeningExistingOrder(false)
			}
		},
		[loadConfirmedTickets],
	)

	useEffect(() => {
		if (resendCooldownSec <= 0) return
		const timer = window.setInterval(() => {
			setResendCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1))
		}, 1000)
		return () => window.clearInterval(timer)
	}, [resendCooldownSec])

	useEffect(() => {
		if (authLoading || !user || !event?.id) return
		if (step === "confirmed" || step === "confirming") return

		let urlOrderId: string | null = null
		try {
			urlOrderId = new URLSearchParams(window.location.search).get("orderId")
		} catch {
			urlOrderId = null
		}

		if (urlOrderId) {
			void openExistingOrder(urlOrderId)
			return
		}

		let cancelled = false
		getMyOrders({ limit: 100 })
			.then((orders) => {
				if (cancelled) return
				const matches = orders.filter(
					(o) =>
						o.event.id === event.id &&
						(o.status === "CONFIRMED" || o.status === "PARTIALLY_REFUNDED"),
				)
				setExistingOrderId(matches[0] ? matches[0].id : null)
				setExistingOrdersCount(matches.length)
			})
			.catch(() => undefined)

		return () => {
			cancelled = true
		}
	}, [authLoading, user, event?.id, step, openExistingOrder])

	useEffect(() => {
		if (step !== "confirming" || !confirmingOrder) return
		let cancelled = false
		let attempts = 0
		const MAX_ATTEMPTS = 24

		const poll = async () => {
			if (cancelled) return
			attempts += 1
			try {
				const detail = await getFullOrderDetail(confirmingOrder.id)
				if (cancelled) return

				if (detail.status === "CONFIRMED" || detail.status === "PARTIALLY_REFUNDED") {
					await loadConfirmedTickets(confirmingOrder, true)
					return
				}
				if (detail.status === "REFUNDED") {
					setConfirmingNotice(
						"Tickets sold out before your payment finished confirming. Your payment has been automatically refunded.",
					)
					return
				}
				if (detail.status === "CANCELLED") {
					setConfirmingNotice(
						"This booking expired before payment could be applied. If any amount was debited, it will be refunded automatically.",
					)
					return
				}
			} catch {
				/* keep polling on transient network failures */
			}

			if (attempts >= MAX_ATTEMPTS) {
				if (!cancelled) setConfirmingTimedOut(true)
				return
			}
			window.setTimeout(() => void poll(), 2500)
		}

		const initialTimer = window.setTimeout(() => void poll(), 2000)
		return () => {
			cancelled = true
			window.clearTimeout(initialTimer)
		}
	}, [step, confirmingOrder, confirmPollTrigger, loadConfirmedTickets])

	const buyerEmail =
		ticketedProfile?.verifiedEmail ??
		(user?.emailVerified ? user.email : null) ??
		pendingEmailInput

	async function handlePaySubmit(e: React.FormEvent) {
		e.preventDefault()
		if (!ticketsData || !accessToken || !user || !event) return

		const trimmedName = buyerName.trim()
		const trimmedPhone = (verifiedPhone ?? buyerPhone).trim()
		if (!trimmedName) {
			setFormError("Please enter your full name.")
			return
		}
		if (!emailVerified || !buyerEmail) {
			setFormError("Please verify your email address via OTP before purchasing.")
			return
		}
		if (!phoneVerified || !trimmedPhone || !isValidPhoneInput(phoneCountry.dialCode, phoneNationalNumber)) {
			setFormError("Please verify your phone number via OTP before purchasing.")
			return
		}
		if (payInFlightRef.current) return

		payInFlightRef.current = true
		setFormError(null)
		setPaymentError(null)
		setSubmitting(true)

		let createdOrderId: string | null = null

		try {
			if (auth.currentUser) {
				cachedAuthTokenRef.current = await auth.currentUser.getIdToken().catch(() => undefined)
			}

			if (pendingOrder) {
				await getTicketedEventTickets(slug, accessToken)
			}

			const order =
				pendingOrder ??
				(await createTicketedOrder({
					eventId: ticketsData.eventId,
					items: orderItemsPayload,
					buyerName: trimmedName,
					buyerPhone: trimmedPhone,
					couponCode: appliedCoupon ?? undefined,
					accessToken,
					idempotencyKey:
						typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
							? crypto.randomUUID()
							: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
				}))

			createdOrderId = order.id
			releasedOrderIdsRef.current.delete(order.id)
			pendingOrderRef.current = order
			setPendingOrder(order)

			if (Number(order.totalAmount) === 0) {
				releasedOrderIdsRef.current.add(order.id)
				pendingOrderRef.current = null
				await confirmFreeOrder(order.id)
				void ensureTicketedProfile().catch(() => undefined)
				writeStoredQuantities(slug, {})
				setPendingOrder(null)
				payInFlightRef.current = false
				setSubmitting(false)
				await loadConfirmedTickets(order, true)
				return
			}

			await ensureRazorpayLoaded()
			const { razorpayOrderId, amount, currency, keyId, prefill } = await initiatePayment(order.id)
			let paymentFailedReason: string | null = null

			const rzp = new window.Razorpay({
				key: keyId,
				amount,
				currency,
				order_id: razorpayOrderId,
				name: "Meetday",
				description: event.title,
				prefill: {
					name: prefill?.name || trimmedName,
					email: prefill?.email || buyerEmail,
					contact: prefill?.contact || trimmedPhone,
				},
				readonly: {
					email: Boolean(prefill?.email || buyerEmail),
					contact: Boolean(prefill?.contact || trimmedPhone),
				},
				retry: {
					enabled: false,
				},
				theme: {
					color: "#EE2C2C",
				},
				handler: async (response) => {
					// Payment authorized by buyer: ensure pagehide never cancels this order
					releasedOrderIdsRef.current.add(order.id)
					pendingOrderRef.current = null
					try {
						await verifyPayment({
							razorpayOrderId: response.razorpay_order_id,
							razorpayPaymentId: response.razorpay_payment_id,
							razorpaySignature: response.razorpay_signature,
							internalOrderId: order.id,
						})
						void ensureTicketedProfile().catch(() => undefined)
						writeStoredQuantities(slug, {})
						setPendingOrder(null)
						await loadConfirmedTickets(order, true)
					} catch {
						writeStoredQuantities(slug, {})
						setPendingOrder(null)
						setConfirmingOrder(order)
						setConfirmingNotice(null)
						setConfirmingTimedOut(false)
						setStep("confirming")
					} finally {
						payInFlightRef.current = false
						setSubmitting(false)
					}
				},
				modal: {
					backdropclose: false,
					ondismiss: () => {
						void (async () => {
							await releasePendingOrderNow(order.id)
							if (!paymentFailedReason) {
								setPaymentError("Payment was cancelled. Held tickets have been released.")
							}
							payInFlightRef.current = false
							setSubmitting(false)
						})()
					},
				},
			})

			rzp.on("payment.failed", (response) => {
				paymentFailedReason =
					response.error.description || "Please try another payment method."
				void (async () => {
					await releasePendingOrderNow(order.id)
					setPaymentError(`Payment failed: ${paymentFailedReason} Held tickets have been released.`)
					payInFlightRef.current = false
					setSubmitting(false)
				})()
			})

			// Dismiss any open mobile keyboard before opening the Razorpay overlay
			if (document.activeElement instanceof HTMLElement) {
				document.activeElement.blur()
			}
			rzp.open()
		} catch (err) {
			if (err instanceof CommunityTokenExpiredError) {
				const orderToCancel = createdOrderId ?? pendingOrder?.id ?? null
				if (orderToCancel && !releasedOrderIdsRef.current.has(orderToCancel)) {
					releasedOrderIdsRef.current.add(orderToCancel)
					pendingOrderRef.current = null
					void cancelPendingTicketedOrder(orderToCancel)
				}
				payInFlightRef.current = false
				setSubmitting(false)
				const msg = formatCommunityExpiredMessage(err)
				toast.error(msg)
				handleSessionExpired(msg)
				return
			}
			if (createdOrderId) {
				await releasePendingOrderNow(createdOrderId)
			}
			payInFlightRef.current = false
			if (err instanceof TicketedCapacityConflictError) {
				setPendingOrder(null)
				setSubmitting(false)
				setStep("browse")
				toast.error(err.message || "Selected tickets are no longer available.")
				await fetchGatedTickets(accessToken, verifiedCommunityCode, false)
				return
			}
			if (err instanceof CouponNotEligibleError) {
				setPendingOrder(null)
				setAppliedCoupon(null)
				setCouponError(err.message)
				await loadServerQuote(null)
				setSubmitting(false)
				return
			}
			setPaymentError(err instanceof Error ? err.message : getApiErrorMessage(err))
			setSubmitting(false)
		}
	}

	const handleBuyAgain = useCallback(async () => {
		clearUrlOrderIdParam()
		writeStoredQuantities(slug, {})
		writePendingCheckoutIntent(slug, false)
		releasedOrderIdsRef.current.clear()
		pendingOrderRef.current = null
		payInFlightRef.current = false

		setConfirmedOrder(null)
		setConfirmedTickets(null)
		setConfirmedBookings([])
		setCelebrateFreshSuccess(false)
		setConfirmingOrder(null)
		setConfirmingNotice(null)
		setConfirmingTimedOut(false)
		setPendingOrder(null)
		setQuantities({})
		couponUserActionRef.current = null
		userInteractedCartRef.current = false
		hasCelebratedAutoCouponRef.current = false
		dismissAutoCouponNotice()
		setAppliedCoupon(null)
		setAppliedCouponSource(null)
		setCouponInput("")
		setCouponError(null)
		setQuote(null)
		setQuoteError(null)
		setFormError(null)
		setPaymentError(null)
		setResendingEmail(false)
		setResendCooldownSec(0)
		setDownloadingPdf(false)
		setDownloadingPdfOrderId(null)
		setSubmitting(false)
		setStep("browse")

		mainRef.current?.scrollTo({ top: 0, behavior: "smooth" })
		if (typeof window !== "undefined") {
			window.scrollTo({ top: 0, behavior: "smooth" })
		}

		const stored = readStoredAccess(slug)
		const activeToken = accessToken ?? stored?.accessToken ?? null
		const activeCode = verifiedCommunityCode || stored?.communityCode || ""
		if (activeToken) {
			await fetchGatedTickets(activeToken, activeCode, false)
		}
	}, [slug, accessToken, verifiedCommunityCode, clearUrlOrderIdParam, fetchGatedTickets])

	async function handleDownloadPdf(targetOrderId?: string) {
		const idToDownload = targetOrderId ?? confirmedOrder?.id
		if (!idToDownload) return
		setDownloadingPdf(true)
		setDownloadingPdfOrderId(idToDownload)
		try {
			const url = await getOrderTicketUrl(idToDownload)
			window.open(url, "_blank", "noopener,noreferrer")
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "PDF download is currently unavailable")
		} finally {
			setDownloadingPdf(false)
			setDownloadingPdfOrderId(null)
		}
	}

	async function handleResendEmail() {
		if (!confirmedOrder || resendCooldownSec > 0) return
		setResendingEmail(true)
		try {
			const res = await resendTicketedOrderEmail(confirmedOrder.id)
			toast.success(res.message || "Confirmation email sent")
			setResendCooldownSec(res.cooldownSeconds ?? 60)
		} catch (err) {
			if (err instanceof CommunityRateLimitError) {
				setResendCooldownSec(err.retryAfterSeconds)
				toast.error(err.message)
			} else {
				toast.error(err instanceof Error ? err.message : "Could not resend confirmation email")
			}
		} finally {
			setResendingEmail(false)
		}
	}

	if (event === null) {
		notFound()
	}

	const rawTopBarName = [profile?.firstName, profile?.lastName].filter(Boolean).join(" ").trim()
	const userLabel =
		ticketedProfile?.fullName ||
		(rawTopBarName === "Meetday User" ? "" : rawTopBarName) ||
		user?.displayName ||
		ticketedProfile?.verifiedEmail ||
		user?.email ||
		ticketedProfile?.verifiedPhone ||
		user?.phoneNumber ||
		null

	const flowVisualStep: FlowVisualStep =
		step === "confirmed"
			? "confirmed"
			: step === "confirming"
				? "confirming"
				: !ticketsData
					? "gate"
					: step === "checkout" && user
						? "checkout"
						: "tickets"

	return (
		<div className="flex-1 flex flex-col min-h-0 bg-white text-black">
			<TicketedTopBar
				flowStep={flowVisualStep}
				authLoading={authLoading}
				userEmail={ticketedProfile?.verifiedEmail ?? user?.email ?? ticketedProfile?.verifiedPhone ?? user?.phoneNumber ?? null}
				userDisplayName={userLabel}
				onOpenAuthModal={() => {
					setAuthModalError(null)
					setAuthModalOpen(true)
				}}
				onSignOut={() => void signOut()}
			/>

			{autoCouponNotice && (
				<div
					role="status"
					aria-live="polite"
					className="fixed top-5 inset-x-4 z-[80] flex justify-center pointer-events-none"
				>
					<div className="pointer-events-auto max-w-md w-full sm:w-auto border-[3px] border-black bg-[#FFC940] rounded-2xl px-4 py-3 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center gap-3 animate-pop-in">
						<div className="size-9 rounded-xl bg-[#6C32D1] border-[2px] border-black flex items-center justify-center shrink-0">
							<Icon as={TicketSaleSvg} size="sm" color="inverse" />
						</div>
						<div className="min-w-0 flex-1 leading-snug">
							<p className="font-heading text-sm font-black text-black">
								Congratulations!{" "}
								<span className="font-mono uppercase px-1.5 py-0.5 rounded bg-white border border-black/40 text-xs">
									{autoCouponNotice.code}
								</span>{" "}
								auto-applied
							</p>
							<p className="text-[11px] font-bold text-black/75 mt-0.5">
								Saving {formatInr(autoCouponNotice.discountAmount)} on your tickets
							</p>
						</div>
						<button
							type="button"
							onClick={dismissAutoCouponNotice}
							aria-label="Dismiss coupon notification"
							className="shrink-0 p-1 text-black/60 hover:text-black font-black text-sm leading-none cursor-pointer"
						>
							✕
						</button>
					</div>
				</div>
			)}

			{/* Spacious full-width scrollable workspace inside the rounded-[36px] white portal card */}
			<main ref={mainRef} className="flex-1 lg:overflow-y-auto px-3.5 sm:px-8 lg:px-12 py-4 sm:py-8 lg:py-10">
				<div className="w-full max-w-[1440px] mx-auto space-y-5 sm:space-y-8 pb-8 lg:pb-12">
					{eventError ? (
						<div className="border-[3px] border-black bg-red-50 rounded-[24px] p-6 text-sm font-black text-[#EE2C2C] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
							{eventError}
						</div>
					) : event === undefined ? (
						<div className="space-y-7 animate-pulse">
							<Skeleton.Block className="h-48 sm:h-56 rounded-[28px]" />
							<div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10">
								<Skeleton.Block className="lg:col-span-7 xl:col-span-8 h-80 rounded-[28px]" />
								<Skeleton.Block className="lg:col-span-5 xl:col-span-4 h-64 rounded-[28px]" />
							</div>
						</div>
					) : (
						<>
							<TicketedEventHero event={event} />

							{step !== "confirmed" && step !== "confirming" && (
								<TicketedEventDescriptionCard description={event.description} />
							)}

							{user && existingOrderId && step !== "confirmed" && step !== "confirming" && (
								<section className="bg-[#F0FDF4] border-[3px] border-black rounded-[22px] sm:rounded-[24px] p-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] animate-pop-in">
									<div className="flex items-center gap-3.5 min-w-0">
										<div className="size-10 sm:size-11 rounded-2xl bg-[#16A34A] border-[2px] border-black flex items-center justify-center shrink-0">
											<Icon as={TicketSvg} size="md" color="inverse" />
										</div>
										<div className="min-w-0">
											<p className="font-heading text-sm sm:text-base font-black text-black">
												{existingOrdersCount > 1
													? `You have ${existingOrdersCount} confirmed bookings for this event.`
													: "You already have confirmed tickets for this event."}
											</p>
											<p className="text-xs font-semibold text-black/65">
												{existingOrdersCount > 1
													? "Open all your QR passes anytime without re-entering a code."
													: "Open your QR passes immediately without re-entering a code."}
											</p>
										</div>
									</div>
									<button
										type="button"
										disabled={openingExistingOrder}
										onClick={() => void openExistingOrder(existingOrderId)}
										className={`w-full sm:w-auto px-5 py-2.5 shrink-0 ${PORTAL_BTN_YELLOW}`}
									>
										{openingExistingOrder
											? "Loading…"
											: existingOrdersCount > 1
												? "View All My Tickets ➔"
												: "View My Tickets ➔"}
									</button>
								</section>
							)}

							{step === "confirming" && confirmingOrder ? (
								<TicketedConfirmingView
									confirmingNotice={confirmingNotice}
									confirmingTimedOut={confirmingTimedOut}
									onRetryPolling={() => {
										setConfirmingTimedOut(false)
										setConfirmPollTrigger((n) => n + 1)
									}}
									onBackToEvent={() => {
										clearUrlOrderIdParam()
										setConfirmingOrder(null)
										setConfirmingNotice(null)
										setConfirmingTimedOut(false)
										setStep("browse")
										const stored = readStoredAccess(slug)
										const activeToken = accessToken ?? stored?.accessToken ?? null
										const activeCode = verifiedCommunityCode || stored?.communityCode || ""
										if (activeToken) {
											void fetchGatedTickets(activeToken, activeCode, false)
										}
									}}
								/>
							) : step === "confirmed" && confirmedOrder ? (
								<TicketedConfirmationView
									event={event}
									confirmedOrder={confirmedOrder}
									confirmedTickets={confirmedTickets}
									confirmedBookings={confirmedBookings}
									buyerEmail={buyerEmail}
									communityName={ticketsData?.communityName ?? null}
									verifiedCommunityCode={verifiedCommunityCode}
									loadingOrderTickets={loadingOrderTickets}
									downloadingPdf={downloadingPdf}
									downloadingPdfOrderId={downloadingPdfOrderId}
									resendingEmail={resendingEmail}
									resendCooldownSec={resendCooldownSec}
									celebrateFreshSuccess={celebrateFreshSuccess}
									onDownloadPdf={(id) => void handleDownloadPdf(id)}
									onResendEmail={() => void handleResendEmail()}
									onBuyAgain={() => void handleBuyAgain()}
								/>
							) : !ticketsData ? (
								<TicketedAccessGate
									codeInput={codeInput}
									verifyingCode={verifyingCode}
									loadingTiers={loadingTiers}
									codeError={codeError}
									rateLimitWaitSec={rateLimitWaitSec}
									onCodeChange={(nextCode) => {
										setCodeInput(nextCode)
										if (codeError) setCodeError(null)
									}}
									onSubmit={(e) => void handleVerifySubmit(e)}
								/>
							) : step !== "checkout" || !user ? (
								<TicketedTierSelector
									ticketsData={ticketsData}
									quantities={quantities}
									selectedItems={selectedItems}
									totalSelected={totalSelected}
									effectiveMaxOrder={effectiveMaxOrder}
									activeCoupon={activeSummaryCoupon}
									nextLockedCoupon={couponEvaluation.nextLocked}
									loadingTiers={loadingTiers}
									onUpdateQuantity={updateQuantity}
									onChangeCode={() => handleSessionExpired()}
									onStartPurchase={handleStartPurchase}
								/>
							) : (
								<TicketedCheckoutPanel
									ticketsData={ticketsData}
									verifiedCommunityCode={verifiedCommunityCode}
									selectedItems={selectedItems}
									buyerEmail={buyerEmail}
									emailVerified={emailVerified}
									buyerName={buyerName}
									phoneCountry={phoneCountry}
									phoneNationalNumber={phoneNationalNumber}
									phoneVerified={phoneVerified}
									couponInput={couponInput}
									appliedCoupon={appliedCoupon}
									couponLoading={couponLoading}
									couponError={couponError}
									quote={quote}
									quoteLoading={quoteLoading}
									quoteError={quoteError}
									formError={formError}
									paymentError={paymentError}
									pendingOrder={pendingOrder}
									submitting={submitting}
									onBackToBrowse={() => void handleBackToBrowse()}
									onBuyerEmailChange={(val) => {
										setPendingEmailInput(val)
										if (formError) setFormError(null)
									}}
									onBuyerNameChange={(val) => {
										setBuyerName(val)
										if (formError) setFormError(null)
										if (pendingOrder) void releasePendingIfAny()
									}}
									onPhoneCountryChange={(c) => {
										setPhoneCountry(c)
										if (formError) setFormError(null)
										if (pendingOrder) void releasePendingIfAny()
									}}
									onPhoneNumberChange={(digits) => {
										setPhoneNationalNumber(digits)
										if (formError) setFormError(null)
										if (pendingOrder) void releasePendingIfAny()
									}}
									onContactVerified={async (patch) => {
										setFormError(null)
										setTicketedProfile((prev) =>
											prev
												? {
														...prev,
														...(patch?.verifiedEmail
															? {
																	verifiedEmail: patch.verifiedEmail,
																	emailVerified: true,
																}
															: {}),
														...(patch?.verifiedPhone
															? {
																	verifiedPhone: patch.verifiedPhone,
																	phoneVerified: true,
																}
															: {}),
														...(patch?.fullName ? { fullName: patch.fullName } : {}),
													}
												: prev,
										)
										void ensureTicketedProfile().catch(() => undefined)
									}}
									onCouponInputChange={(val) => {
										setCouponInput(val)
										if (couponError) setCouponError(null)
									}}
									onApplyCoupon={(e) => void handleApplyCoupon(e)}
									onSelectCoupon={(code) => void applyCouponCode(code)}
									onRemoveCoupon={() => void handleRemoveCoupon()}
									onRetryQuote={() => {
										setQuoteError(null)
										void loadServerQuote(appliedCoupon)
									}}
									onPaySubmit={(e) => void handlePaySubmit(e)}
								/>
							)}
						</>
					)}
				</div>
			</main>

			<TicketedAuthModal
				open={authModalOpen}
				loading={googleLoading}
				externalError={authModalError}
				onClose={() => {
					setAuthModalError(null)
					setAuthModalOpen(false)
				}}
				onGoogleSignIn={() => void handleAttendeeGoogleSignIn()}
				onPhoneAuthenticated={handleAttendeePhoneAuthenticated}
			/>
		</div>
	)
}
