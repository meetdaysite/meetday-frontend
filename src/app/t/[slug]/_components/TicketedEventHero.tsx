"use client"

import { useState } from "react"
import { Icon } from "@/components/ui/Icon"
import CalendarSvg from "@/icons/outlined/calendar.svg"
import ClockCircleSvg from "@/icons/outlined/clock-circle.svg"
import MapPointSvg from "@/icons/outlined/map-point.svg"
import type { TicketedEventSummary } from "@/lib/ticketedEventsApi"
import {
	buildVenueMapUrl,
	formatEventDateRange,
	getRelativeEventLabel,
	parseTicketDatePoster,
} from "./ticketedFormatters"
import { PORTAL_BTN_WHITE, PORTAL_CARD } from "./ticketedPortalStyles"

interface TicketedEventHeroProps {
	event: TicketedEventSummary
}

export function TicketedEventHero({ event }: TicketedEventHeroProps) {
	const [posterLoadFailed, setPosterLoadFailed] = useState(false)

	const poster = parseTicketDatePoster(event.eventDate, event.endDate)
	const dateRangeText = formatEventDateRange(event.eventDate, event.endDate)
	const timeText = [event.startTime, event.endTime].filter(Boolean).join(" – ")
	const venueTitle = [event.venueName, event.city].filter(Boolean).join(", ")
	const relativeLabel = getRelativeEventLabel(event.eventDate)
	const mapsUrl = buildVenueMapUrl(event)
	const hasPosterImage = Boolean(event.posterUrl && !posterLoadFailed)

	return (
		<section
			className={`${PORTAL_CARD} overflow-hidden flex flex-col lg:flex-row relative animate-enter-up`}
		>
			{/* Poster Stub: exact 2:1 horizontal poster edge-to-edge (zero black bars), yellow date fallback otherwise */}
			{hasPosterImage ? (
				<div className="relative w-full aspect-[2/1] lg:w-[520px] xl:w-[600px] shrink-0 overflow-hidden bg-black">
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img
						src={event.posterUrl ?? undefined}
						alt={`${event.title} poster`}
						onError={() => setPosterLoadFailed(true)}
						className="block h-full w-full object-cover"
					/>
				</div>
			) : (
				<div className="w-full lg:w-64 xl:w-72 shrink-0 bg-[#FFC940] p-4 sm:p-7 lg:p-8 flex flex-wrap lg:flex-nowrap flex-row lg:flex-col items-center lg:items-start justify-between gap-3 sm:gap-4">
					<div className="space-y-1.5">
						{poster.weekdayLabel && (
							<p className="text-[11px] font-black uppercase tracking-[0.18em] text-black/65">
								{poster.weekdayLabel}
							</p>
						)}
						<div className="flex items-baseline lg:block gap-2.5">
							<p className="font-heading text-sm sm:text-base font-black uppercase tracking-[0.22em] text-[#EE2C2C]">
								{poster.monthLabel}
							</p>
							<p className="font-heading text-5xl sm:text-6xl lg:text-[4.25rem] font-black leading-[0.95] text-black tracking-tight tabular-nums lg:mt-1">
								{poster.dayLabel}
							</p>
						</div>
						{poster.yearLabel && (
							<p className="text-xs font-black tracking-widest text-black/55 lg:pt-0.5">
								{poster.yearLabel}
							</p>
						)}
					</div>

					{timeText && (
						<div className="inline-flex items-center gap-2 rounded-xl bg-white border-[2px] border-black px-3.5 py-2 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] text-xs font-black text-black shrink-0">
							<Icon as={ClockCircleSvg} size="sm" color="brand" />
							<span className="tabular-nums">{timeText}</span>
						</div>
					)}
				</div>
			)}

			{/* Mobile/Tablet Horizontal Perforated Seam */}
			<div className="lg:hidden relative h-0 border-t-[3px] border-dashed border-black/35">
				<span
					aria-hidden
					className="absolute -left-4 -top-4 size-7 rounded-full bg-white border-[3px] border-black"
				/>
				<span
					aria-hidden
					className="absolute -right-4 -top-4 size-7 rounded-full bg-white border-[3px] border-black"
				/>
			</div>

			{/* Desktop Vertical Perforated Seam */}
			<div className="hidden lg:block relative w-0 border-l-[3px] border-dashed border-black/35 shrink-0">
				<span
					aria-hidden
					className="absolute -top-4 -left-4 size-7 rounded-full bg-white border-[3px] border-black"
				/>
				<span
					aria-hidden
					className="absolute -bottom-4 -left-4 size-7 rounded-full bg-white border-[3px] border-black"
				/>
			</div>

			{/* Right Main White Showcase Stage */}
			<div className="flex-1 min-w-0 bg-white p-4 sm:p-6 lg:px-7 lg:py-5 flex flex-col justify-center">
				<div className="space-y-3">
					{/* Top Row: City eyebrow left + 'In X Days' top-right corner */}
					<div className="flex items-start justify-between gap-3">
						{event.city ? (
							<span className="text-[11px] font-black uppercase tracking-[0.18em] text-[#6C32D1] pt-0.5">
								{event.city}
							</span>
						) : (
							<span />
						)}

						{relativeLabel && (
							<span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#1E1B4B] border-[2px] border-black text-white text-[10px] font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] shrink-0">
								{relativeLabel}
							</span>
						)}
					</div>

					{/* Event Title */}
					<h1 className="font-heading text-xl sm:text-2xl lg:text-[1.95rem] xl:text-[2.25rem] font-black text-black leading-[1.08] tracking-tight wrap-break-word">
						{event.title}
					</h1>

					{/* Venue Strip */}
					{(venueTitle || event.fullAddress) && (
						<div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl bg-slate-50 border-[2px] border-black/15 px-3 sm:px-3.5 py-2 min-w-0">
							<div className="flex items-center gap-2.5 min-w-0">
								<div className="size-7 rounded-lg bg-[#6C32D1] border border-black flex items-center justify-center shrink-0">
									<Icon as={MapPointSvg} size="sm" color="inverse" />
								</div>
								<div className="min-w-0">
									{venueTitle && (
										<p className="text-xs sm:text-sm font-black text-black leading-snug">
											{venueTitle}
										</p>
									)}
									{event.fullAddress && (
										<p className="text-[11px] sm:text-xs font-semibold text-black/55 leading-snug line-clamp-1">
											{event.fullAddress}
										</p>
									)}
								</div>
							</div>

							{mapsUrl && (
								<a
									href={mapsUrl}
									target="_blank"
									rel="noopener noreferrer"
									className={`px-3 py-1 shrink-0 ${PORTAL_BTN_WHITE}`}
								>
									View Map ↗
								</a>
							)}
						</div>
					)}

					{/* Date & Time Strip on the next line */}
					{hasPosterImage && (dateRangeText || timeText) && (
						<div className="flex flex-wrap items-center gap-3 sm:gap-4 rounded-xl bg-amber-50/75 border-[2px] border-black/15 px-3 sm:px-3.5 py-2 min-w-0">
							{dateRangeText && (
								<div className="flex items-center gap-2 min-w-0">
									<div className="size-7 rounded-lg bg-[#FFC940] border border-black flex items-center justify-center shrink-0">
										<Icon as={CalendarSvg} size="sm" color="primary" />
									</div>
									<div className="min-w-0">
										<p className="text-[9px] font-black uppercase tracking-wider text-black/50">
											Date
										</p>
										<p className="text-xs sm:text-sm font-black text-black leading-snug">
											{dateRangeText}
										</p>
									</div>
								</div>
							)}
							{dateRangeText && timeText && (
								<span className="hidden sm:inline-block h-5 w-px bg-black/15" aria-hidden />
							)}
							{timeText && (
								<div className="flex items-center gap-2 min-w-0">
									<div className="size-7 rounded-lg bg-[#EE2C2C] border border-black flex items-center justify-center shrink-0">
										<Icon as={ClockCircleSvg} size="sm" color="inverse" />
									</div>
									<div className="min-w-0">
										<p className="text-[9px] font-black uppercase tracking-wider text-black/50">
											Time
										</p>
										<p className="text-xs sm:text-sm font-black text-black leading-snug tabular-nums">
											{timeText}
										</p>
									</div>
								</div>
							)}
						</div>
					)}
				</div>
			</div>
		</section>
	)
}


export function TicketedEventDescriptionCard({
	description,
}: {
	description?: string | null
}) {
	const [expanded, setExpanded] = useState(false)
	const trimmed = description?.trim()
	if (!trimmed) return null

	const isLong = trimmed.length > 380 || trimmed.split("\n").length > 5

	return (
		<section
			aria-label="About the event"
			className={`${PORTAL_CARD} overflow-hidden animate-enter-up`}
		>
			<div className="flex items-center justify-between gap-3 bg-[#EE2C2C] border-b-[2px] border-black px-4 sm:px-7 py-3">
				<h2 className="font-heading text-sm sm:text-base font-black uppercase tracking-wider text-white">
					About This Event
				</h2>
				{isLong && (
					<span className="text-[11px] font-bold text-white/90">
						{expanded ? "Full details" : "Event overview"}
					</span>
				)}
			</div>

			<div className="bg-amber-50 px-4 sm:px-7 py-4 sm:py-5 space-y-3">
				<p
					className={`text-sm sm:text-[15px] font-semibold text-black/80 leading-relaxed whitespace-pre-line break-words ${
						isLong && !expanded ? "line-clamp-6" : ""
					}`}
				>
					{trimmed}
				</p>

				{isLong && (
					<div>
						<button
							type="button"
							onClick={() => setExpanded((v) => !v)}
							className={`px-3.5 py-1.5 text-xs ${PORTAL_BTN_WHITE}`}
						>
							{expanded ? "Show less ↑" : "Read more ↓"}
						</button>
					</div>
				)}
			</div>
		</section>
	)
}

