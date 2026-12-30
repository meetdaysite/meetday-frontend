import { auth } from "@/lib/firebase"

export type TicketedEventSummary = {
	id: string
	slug: string
	title: string
	description: string | null
	eventDate: string
	endDate: string | null
	startTime: string | null
	endTime: string | null
	venueName: string | null
	fullAddress: string | null
	city: string
	latitude: number | string | null
	longitude: number | string | null
	status: string
	posterUrl?: string | null
}

export type VerifyCommunityCodeResponse = {
	accessToken: string
	expiresAt: string
	expiresInSeconds: number
	communityName: string
	isPartner?: boolean
	isComplimentary?: boolean
}

export type TicketedEventTier = {
	id: string
	name: string
	description: string | null
	price: number
	isFree: boolean
	available: number
	isSoldOut: boolean
	communityCap?: number | null
	communityRemainingCap?: number | null
}

export type TicketedEligibleCoupon = {
	code: string
	description: string | null
	discountType: "PERCENTAGE" | "FIXED_AMOUNT" | string
	discountValue: number
	minOrderValue: number | null
	maxDiscountAmount: number | null
}

export type TicketedEventTicketsResponse = {
	eventId: string
	slug: string
	communityName: string
	isPartner?: boolean
	isComplimentary?: boolean
	remainingCap: number | null
	maxQuantityPerOrder: number
	expiresAt: string
	availableCoupons?: TicketedEligibleCoupon[]
	tiers: TicketedEventTier[]
}

export class InvalidCommunityCodeError extends Error {
	constructor(message = "Invalid code") {
		super(message)
		this.name = "InvalidCommunityCodeError"
	}
}

export class CommunityRateLimitError extends Error {
	readonly retryAfterSeconds: number
	constructor(retryAfterSeconds: number, message: string) {
		super(message)
		this.name = "CommunityRateLimitError"
		this.retryAfterSeconds = retryAfterSeconds
	}
}

export class CommunityTokenExpiredError extends Error {
	readonly statusCode: number
	constructor(statusCode: number, message = "Community access session expired") {
		super(message)
		this.name = "CommunityTokenExpiredError"
		this.statusCode = statusCode
	}
}

export class TicketedCapacityConflictError extends Error {
	readonly available?: number
	readonly requested?: number
	constructor(message: string, available?: number, requested?: number) {
		super(message)
		this.name = "TicketedCapacityConflictError"
		this.available = available
		this.requested = requested
	}
}

export class CouponNotEligibleError extends Error {
	constructor(message = "coupon not eligible") {
		super(message)
		this.name = "CouponNotEligibleError"
	}
}

export type TicketedOrderQuote = {
	valid: boolean
	couponCode: string | null
	discountType: "PERCENTAGE" | "FLAT" | null
	discountValue: number | null
	subtotal: number
	discountAmount: number
	netSubtotal: number
	platformFee: number
	taxAmount: number
	totalAmount: number
	gstMode: "INCLUSIVE" | "ADD"
}

export type TicketedOrderItemInput = {
	ticketId: string
	quantity: number
}

export type CreatedTicketedOrder = {
	id: string
	bookingId: string
	status: string
	subtotal: number | string
	discountAmount: number | string
	netSubtotal: number | string
	platformFee: number | string
	taxAmount: number | string
	totalAmount: number | string
	buyerPhone?: string | null
	items: {
		id: string
		ticketId: string
		quantity: number
		unitPrice: number | string
		ticket: { id: string; name: string; price: number | string }
	}[]
}

export type TicketedOrderTicketItem = {
	id: string
	ticketCode: string
	tierName: string
	attendeeName: string
	isLead: boolean
	checkedInAt: string | null
}

export type TicketedOrderTicketsResult = {
	orderId: string
	bookingId: string
	status: string
	buyerEmail: string | null
	ticketEmailSentAt: string | null
	tickets: TicketedOrderTicketItem[]
}

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/v1").replace(/\/+$/, "")

export async function getTicketedEventSummary(slug: string): Promise<TicketedEventSummary | null> {
	const res = await fetch(`${API_BASE}/events/ticketed/${encodeURIComponent(slug)}`, {
		method: "GET",
		cache: "no-store",
	})
	if (res.status === 404) return null
	const json = await res.json().catch(() => ({}))
	if (!res.ok) {
		const msg = Array.isArray(json?.message) ? json.message[0] : json?.message
		throw new Error(typeof msg === "string" ? msg : "Failed to load event details")
	}
	return (json?.data ?? json) as TicketedEventSummary
}

export async function verifyTicketedEventCode(
	slug: string,
	code: string,
): Promise<VerifyCommunityCodeResponse> {
	const res = await fetch(`${API_BASE}/events/ticketed/${encodeURIComponent(slug)}/verify-code`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ code: code.trim().toUpperCase() }),
	})

	const json = await res.json().catch(() => ({}))
	if (res.status === 429) {
		const headerRetry = Number(res.headers.get("Retry-After"))
		const bodyRetry = Number(json?.retryAfterSeconds)
		const msgMatch = typeof json?.message === "string" ? json.message.match(/(\d+)\s*seconds?/i) : null
		const msgRetry = msgMatch ? Number(msgMatch[1]) : NaN
		const retryAfterSeconds =
			Number.isFinite(headerRetry) && headerRetry > 0
				? headerRetry
				: Number.isFinite(bodyRetry) && bodyRetry > 0
					? bodyRetry
					: Number.isFinite(msgRetry) && msgRetry > 0
						? msgRetry
						: 600
		throw new CommunityRateLimitError(
			retryAfterSeconds,
			`Too many attempts. Please wait ${formatWaitSeconds(retryAfterSeconds)} and try again.`,
		)
	}

	if (res.status === 400 || res.status === 401 || res.status === 403 || res.status === 404) {
		throw new InvalidCommunityCodeError("Invalid code")
	}

	if (!res.ok) {
		throw new Error("Unable to verify code right now. Please try again.")
	}

	return (json?.data ?? json) as VerifyCommunityCodeResponse
}

export async function getTicketedEventTickets(
	slug: string,
	accessToken: string,
): Promise<TicketedEventTicketsResponse> {
	const res = await fetch(`${API_BASE}/events/ticketed/${encodeURIComponent(slug)}/tickets`, {
		method: "GET",
		headers: {
			"x-community-access": accessToken,
		},
		cache: "no-store",
	})

	const json = await res.json().catch(() => ({}))
	if (res.status === 401 || res.status === 403) {
		const msg = extractApiMessage(json, "Community access session expired")
		throw new CommunityTokenExpiredError(res.status, msg)
	}
	if (res.status === 404) {
		throw new CommunityTokenExpiredError(404, "Event is no longer available")
	}
	if (!res.ok) {
		const msg = extractApiMessage(json, "Failed to load tickets")
		throw new Error(msg)
	}
	return (json?.data ?? json) as TicketedEventTicketsResponse
}

export function formatWaitSeconds(totalSeconds: number): string {
	const secs = Math.max(1, Math.ceil(totalSeconds))
	const mins = Math.floor(secs / 60)
	const rem = secs % 60
	if (mins <= 0) return `${rem}s`
	if (rem === 0) return `${mins}m`
	return `${mins}m ${rem}s`
}

async function getFirebaseAuthToken(): Promise<string> {
	const currentUser = auth.currentUser
	if (!currentUser) {
		throw new Error("Please sign in to continue.")
	}
	return currentUser.getIdToken()
}

function extractApiMessage(json: unknown, fallback: string): string {
	const rec = json as { message?: unknown } | null
	if (!rec?.message) return fallback
	if (Array.isArray(rec.message) && rec.message.length > 0) {
		return String(rec.message[0])
	}
	return typeof rec.message === "string" ? rec.message : fallback
}

function isCommunityAccessFailure(status: number, message: string): boolean {
	if (status !== 403) return false
	const lower = message.toLowerCase()
	return lower.includes("community") || lower.includes("access token")
}

export async function fetchTicketedOrderQuote(params: {
	eventId: string
	items: TicketedOrderItemInput[]
	couponCode?: string
	accessToken: string
}): Promise<TicketedOrderQuote> {
	const token = await getFirebaseAuthToken()
	const trimmedCoupon = params.couponCode?.trim().toUpperCase()
	const res = await fetch(`${API_BASE}/orders/validate-coupon`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${token}`,
			"x-community-access": params.accessToken,
		},
		body: JSON.stringify({
			eventId: params.eventId,
			items: params.items,
			...(trimmedCoupon ? { couponCode: trimmedCoupon } : {}),
		}),
	})

	const json = await res.json().catch(() => ({}))
	const msg = extractApiMessage(json, "Could not calculate order total")

	if (isCommunityAccessFailure(res.status, msg)) {
		throw new CommunityTokenExpiredError(res.status, msg)
	}
	if (!res.ok) {
		if (trimmedCoupon && res.status === 400) {
			throw new CouponNotEligibleError(msg)
		}
		throw new Error(msg)
	}

	return (json?.data ?? json) as TicketedOrderQuote
}

export async function createTicketedOrder(params: {
	eventId: string
	items: TicketedOrderItemInput[]
	buyerName: string
	buyerPhone: string
	couponCode?: string
	accessToken: string
	idempotencyKey?: string
}): Promise<CreatedTicketedOrder> {
	const token = await getFirebaseAuthToken()
	const trimmedCoupon = params.couponCode?.trim().toUpperCase()
	const res = await fetch(`${API_BASE}/orders`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${token}`,
			"x-community-access": params.accessToken,
			...(params.idempotencyKey ? { "Idempotency-Key": params.idempotencyKey } : {}),
		},
		body: JSON.stringify({
			eventId: params.eventId,
			items: params.items,
			buyerName: params.buyerName.trim(),
			buyerPhone: params.buyerPhone.trim(),
			...(trimmedCoupon ? { couponCode: trimmedCoupon } : {}),
		}),
	})

	const json = await res.json().catch(() => ({}))
	const msg = extractApiMessage(json, "Failed to create order")

	if (isCommunityAccessFailure(res.status, msg)) {
		throw new CommunityTokenExpiredError(res.status, msg)
	}
	if (res.status === 409) {
		const raw = json as { available?: number; requested?: number }
		throw new TicketedCapacityConflictError(msg, raw?.available, raw?.requested)
	}
	if (!res.ok) {
		if (trimmedCoupon && res.status === 400 && msg.toLowerCase().includes("coupon")) {
			throw new CouponNotEligibleError(msg)
		}
		throw new Error(msg)
	}

	return (json?.data ?? json) as CreatedTicketedOrder
}

export async function cancelPendingTicketedOrder(
	orderId: string,
	options?: { keepalive?: boolean; cachedToken?: string },
): Promise<boolean> {
	try {
		const token = options?.cachedToken ?? (await getFirebaseAuthToken())
		const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderId)}/cancel-pending`, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${token}`,
			},
			keepalive: options?.keepalive ?? false,
		})
		return res.ok
	} catch {
		return false
	}
}

export async function getTicketedOrderTickets(orderId: string): Promise<TicketedOrderTicketsResult> {
	const token = await getFirebaseAuthToken()
	const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderId)}/tickets`, {
		method: "GET",
		headers: {
			Authorization: `Bearer ${token}`,
		},
		cache: "no-store",
	})

	const json = await res.json().catch(() => ({}))
	const msg = extractApiMessage(json, "Failed to load tickets")
	if (!res.ok) {
		throw new Error(msg)
	}
	return (json?.data ?? json) as TicketedOrderTicketsResult
}

export async function resendTicketedOrderEmail(
	orderId: string,
): Promise<{ message: string; cooldownSeconds?: number }> {
	const token = await getFirebaseAuthToken()
	const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderId)}/resend-email`, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${token}`,
		},
	})

	const json = await res.json().catch(() => ({}))
	const msg = extractApiMessage(json, "Could not resend confirmation email")

	if (res.status === 429) {
		const headerRetry = Number(res.headers.get("Retry-After"))
		const bodyRetry = Number((json as { retryAfterSeconds?: unknown })?.retryAfterSeconds)
		const retryAfterSeconds =
			Number.isFinite(bodyRetry) && bodyRetry > 0
				? bodyRetry
				: Number.isFinite(headerRetry) && headerRetry > 0
					? headerRetry
					: 60
		throw new CommunityRateLimitError(
			retryAfterSeconds,
			`Please wait ${formatWaitSeconds(retryAfterSeconds)} before requesting another email.`,
		)
	}
	if (!res.ok) {
		throw new Error(msg)
	}
	return (json?.data ?? json) as { message: string; cooldownSeconds?: number }
}
