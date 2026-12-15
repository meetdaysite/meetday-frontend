import type { TicketedEventSummary } from "@/lib/ticketedEventsApi"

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
