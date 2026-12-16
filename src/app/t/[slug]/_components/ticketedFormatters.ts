import type { TicketedEligibleCoupon, TicketedEventSummary } from "@/lib/ticketedEventsApi"

export function formatInr(amount: number | string): string {
	const num = Number(amount)
	if (!Number.isFinite(num)) return "₹0"
	return `₹${num.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
}

export function formatEventDateRange(eventDate: string, endDate?: string | null): string {
	const start = new Date(eventDate)
	if (Number.isNaN(start.getTime())) return ""
	const fmt = (d: Date) =>
		d.toLocaleDateString("en-IN", {
			weekday: "short",
			day: "numeric",
			month: "short",
			year: "numeric",
		})
	if (!endDate) return fmt(start)
	const end = new Date(endDate)
	if (Number.isNaN(end.getTime()) || end.toDateString() === start.toDateString()) return fmt(start)
	return `${fmt(start)} – ${fmt(end)}`
}

export function parseTicketDatePoster(
	eventDate: string,
	endDate?: string | null,
): {
	monthLabel: string
	dayLabel: string
	weekdayLabel: string
	yearLabel: string
} {
	const start = new Date(eventDate)
	if (Number.isNaN(start.getTime())) {
		return { monthLabel: "EVENT", dayLabel: "--", weekdayLabel: "", yearLabel: "" }
	}
	const end = endDate ? new Date(endDate) : null
	const hasDistinctEnd =
		end !== null && !Number.isNaN(end.getTime()) && end.toDateString() !== start.toDateString()

	const startMonth = start.toLocaleDateString("en-IN", { month: "short" }).toUpperCase()
	const startDay = String(start.getDate()).padStart(2, "0")
	const startWeekday = start.toLocaleDateString("en-IN", { weekday: "long" }).toUpperCase()
	const yearLabel = String(start.getFullYear())

	if (!hasDistinctEnd) {
		return {
			monthLabel: startMonth,
			dayLabel: startDay,
			weekdayLabel: startWeekday,
			yearLabel,
		}
	}

	const endMonth = end.toLocaleDateString("en-IN", { month: "short" }).toUpperCase()
	const endDay = String(end.getDate()).padStart(2, "0")
	const monthLabel = startMonth === endMonth ? startMonth : `${startMonth} – ${endMonth}`
	const weekdayLabel = `${start.toLocaleDateString("en-IN", { weekday: "short" }).toUpperCase()} – ${end
		.toLocaleDateString("en-IN", { weekday: "short" })
		.toUpperCase()}`

	return {
		monthLabel,
		dayLabel: `${startDay}–${endDay}`,
		weekdayLabel,
		yearLabel,
	}
}

export function getRelativeEventLabel(eventDate: string): string | null {
	const target = new Date(eventDate)
	if (Number.isNaN(target.getTime())) return null

	const now = new Date()
	const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
	const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime()
	const diffDays = Math.round((startOfTarget - startOfToday) / 86_400_000)

	if (diffDays === 0) return "Today"
	if (diffDays === 1) return "Tomorrow"
	if (diffDays > 1 && diffDays <= 60) return `In ${diffDays} Days`
	return null
}

export function buildVenueMapUrl(
	event: Pick<TicketedEventSummary, "latitude" | "longitude" | "venueName" | "fullAddress" | "city">,
): string | null {
	const lat = event.latitude !== null && event.latitude !== "" ? Number(event.latitude) : NaN
	const lng = event.longitude !== null && event.longitude !== "" ? Number(event.longitude) : NaN
	if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
		return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`
	}
	const query = [event.venueName, event.fullAddress, event.city].filter(Boolean).join(", ")
	return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : null
}

export function formatCouponDiscountLabel(coupon: TicketedEligibleCoupon): string {
	return coupon.discountType === "PERCENTAGE"
		? `${coupon.discountValue}% OFF${
				coupon.maxDiscountAmount ? ` (up to ${formatInr(coupon.maxDiscountAmount)})` : ""
			}`
		: `${formatInr(coupon.discountValue)} OFF`
}

export function computeCouponDiscountAmount(
	coupon: TicketedEligibleCoupon,
	subtotal: number,
): number {
	if (subtotal <= 0) return 0
	if (coupon.minOrderValue !== null && subtotal < coupon.minOrderValue) return 0

	let discount =
		coupon.discountType === "PERCENTAGE"
			? subtotal * (coupon.discountValue / 100)
			: Math.min(coupon.discountValue, subtotal)

	if (coupon.maxDiscountAmount !== null) {
		discount = Math.min(discount, coupon.maxDiscountAmount)
	}

	return Math.max(0, Math.round(discount * 100) / 100)
}

export interface EvaluatedCouponMatch {
	coupon: TicketedEligibleCoupon
	discountAmount: number
	discountedSubtotal: number
}

export interface LockedCouponHint {
	coupon: TicketedEligibleCoupon
	shortfall: number
}

export function evaluateCommunityCoupons(
	coupons: TicketedEligibleCoupon[] | undefined,
	subtotal: number,
): {
	bestMatch: EvaluatedCouponMatch | null
	nextLocked: LockedCouponHint | null
} {
	if (!coupons || coupons.length === 0 || subtotal <= 0) {
		return { bestMatch: null, nextLocked: null }
	}

	let bestMatch: EvaluatedCouponMatch | null = null
	let nextLocked: LockedCouponHint | null = null

	for (const coupon of coupons) {
		const minOrder = coupon.minOrderValue ?? 0
		if (subtotal >= minOrder) {
			const discountAmount = computeCouponDiscountAmount(coupon, subtotal)
			if (discountAmount > 0 && (!bestMatch || discountAmount > bestMatch.discountAmount)) {
				bestMatch = {
					coupon,
					discountAmount,
					discountedSubtotal: Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100),
				}
			}
		} else {
			const shortfall = Math.max(0, Math.round((minOrder - subtotal) * 100) / 100)
			if (!nextLocked || shortfall < nextLocked.shortfall) {
				nextLocked = { coupon, shortfall }
			}
		}
	}

	return { bestMatch, nextLocked }
}
