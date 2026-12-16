import type { Metadata } from "next"
import { headers } from "next/headers"

function getServerApiBase(): string {
	const configured = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL
	if (configured && /^https?:\/\//i.test(configured)) {
		return configured.replace(/\/+$/, "")
	}
	return "https://meetday-backend-371293689986.asia-south1.run.app/api/v1"
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ slug: string }>
}): Promise<Metadata> {
	const { slug } = await params
	const reqHeaders = await headers()
	const host = reqHeaders.get("x-forwarded-host") || reqHeaders.get("host") || "app.meetday.ai"
	const proto =
		reqHeaders.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https")
	const origin = `${proto}://${host}`

	let event: {
		title?: string
		description?: string | null
		venueName?: string | null
		city?: string | null
		posterUrl?: string | null
	} | null = null

	try {
		const res = await fetch(`${getServerApiBase()}/events/ticketed/${encodeURIComponent(slug)}`, {
			cache: "no-store",
			signal: AbortSignal.timeout(4000),
		})
		if (res.ok) {
			const json = await res.json().catch(() => null)
			event = (json?.data ?? json) || null
		}
	} catch {
		event = null
	}

	const title = event?.title ? `${event.title} | Meetday` : "Event Tickets | Meetday"
	const locationLine = [event?.venueName, event?.city].filter(Boolean).join(", ")
	const description =
		event?.description?.trim() ||
		(locationLine ? `Get tickets for ${event?.title ?? "this event"} at ${locationLine} on Meetday.` : "Get community tickets on Meetday.")

	const shareImageUrl = event?.posterUrl
		? `${origin}/t/${encodeURIComponent(slug)}/poster`
		: `${origin}/images/Image.png`

	const imageDims = event?.posterUrl
		? { width: 1920, height: 960 }
		: { width: 1200, height: 630 }

	return {
		title,
		description,
		robots: {
			index: false,
			follow: false,
		},
		openGraph: {
			title: event?.title || "Event Tickets | Meetday",
			description,
			type: "website",
			images: [
				{
					url: shareImageUrl,
					...imageDims,
					alt: event?.title || "Meetday Event",
				},
			],
		},
		twitter: {
			card: "summary_large_image",
			title: event?.title || "Event Tickets | Meetday",
			description,
			images: [shareImageUrl],
		},
	}
}

export default function TicketedEventLayout({ children }: { children: React.ReactNode }) {
	return (
		<div className="min-h-dvh lg:h-full flex bg-[#EE2C2C] p-2 sm:p-4 lg:overflow-hidden">
			<div className="flex-1 flex flex-col min-w-0 min-h-0 bg-white rounded-[22px] sm:rounded-[36px] overflow-x-clip lg:overflow-hidden">
				{children}
			</div>
		</div>
	)
}
