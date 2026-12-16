import { NextResponse } from "next/server"

function getServerApiBase(): string {
	const configured = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL
	if (configured && /^https?:\/\//i.test(configured)) {
		return configured.replace(/\/+$/, "")
	}
	return "https://meetday-backend-371293689986.asia-south1.run.app/api/v1"
}

export async function GET(
	req: Request,
	context: { params: Promise<{ slug: string }> },
) {
	const { slug } = await context.params
	const fallbackUrl = new URL("/images/Image.png", req.url)

	try {
		const summaryRes = await fetch(
			`${getServerApiBase()}/events/ticketed/${encodeURIComponent(slug)}`,
			{ cache: "no-store", signal: AbortSignal.timeout(5000) },
		)
		if (!summaryRes.ok) {
			return NextResponse.redirect(fallbackUrl)
		}
		const json = await summaryRes.json().catch(() => null)
		const data = (json?.data ?? json) as { posterUrl?: string | null } | null
		const posterUrl = data?.posterUrl
		if (!posterUrl) {
			return NextResponse.redirect(fallbackUrl)
		}

		const imgRes = await fetch(posterUrl, {
			cache: "no-store",
			signal: AbortSignal.timeout(8000),
		})
		if (!imgRes.ok || !imgRes.body) {
			return NextResponse.redirect(fallbackUrl)
		}

		return new NextResponse(imgRes.body, {
			status: 200,
			headers: {
				"Content-Type": imgRes.headers.get("content-type") ?? "image/jpeg",
				"Cache-Control": "public, max-age=300",
			},
		})
	} catch {
		return NextResponse.redirect(fallbackUrl)
	}
}
