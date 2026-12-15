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
	const [descExpanded, setDescExpanded] = useState(false)
	const [posterLoadFailed, setPosterLoadFailed] = useState(false)

	const poster = parseTicketDatePoster(event.eventDate, event.endDate)
	const dateRangeText = formatEventDateRange(event.eventDate, event.endDate)
	const timeText = [event.startTime, event.endTime].filter(Boolean).join(" – ")
	const venueTitle = [event.venueName, event.city].filter(Boolean).join(", ")
	const relativeLabel = getRelativeEventLabel(event.eventDate)
	const mapsUrl = buildVenueMapUrl(event)
	const hasPosterImage = Boolean(event.posterUrl && !posterLoadFailed)

	const hasLongDescription = Boolean(event.description && event.description.length > 220)

	return (
		<section
			className={`${PORTAL_CARD} overflow-hidden flex flex-col md:flex-row relative animate-enter-up`}
		>
			{/* Left Poster Stub: strict 4:5 image when uploaded, yellow date graphic fallback otherwise */}
			{hasPosterImage ? (
				<div className="relative w-full aspect-[4/5] md:w-72 lg:w-80 xl:w-[340px] shrink-0 overflow-hidden bg-black">
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img
						src={event.posterUrl ?? undefined}
						alt={`${event.title} poster`}
						onError={() => setPosterLoadFailed(true)}
						className="block h-full w-full object-cover"
					/>
				</div>
			) : (
				<div className="w-full md:w-64 lg:w-72 shrink-0 bg-[#FFC940] p-4 sm:p-7 lg:p-8 flex flex-wrap md:flex-nowrap flex-row md:flex-col items-center md:items-start justify-between gap-3 sm:gap-4">
					<div className="space-y-1.5">
						{poster.weekdayLabel && (
							<p className="text-[11px] font-black uppercase tracking-[0.18em] text-black/65">
								{poster.weekdayLabel}
							</p>
						)}
						<div className="flex items-baseline md:block gap-2.5">
							<p className="font-heading text-sm sm:text-base font-black uppercase tracking-[0.22em] text-[#EE2C2C]">
								{poster.monthLabel}
							</p>
							<p className="font-heading text-5xl sm:text-6xl lg:text-[4.25rem] font-black leading-[0.95] text-black tracking-tight tabular-nums md:mt-1">
								{poster.dayLabel}
							</p>
						</div>
						{poster.yearLabel && (
							<p className="text-xs font-black tracking-widest text-black/55 md:pt-0.5">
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

			{/* Mobile Horizontal Perforated Seam */}
			<div className="md:hidden relative h-0 border-t-[3px] border-dashed border-black/35">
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
			<div className="hidden md:block relative w-0 border-l-[3px] border-dashed border-black/35 shrink-0">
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
			<div className="flex-1 min-w-0 bg-white p-4 sm:p-8 lg:p-10 flex flex-col justify-between gap-4 sm:gap-5">
				<div className="space-y-3.5 sm:space-y-4">
					{/* Top Row: City eyebrow left + 'In X Days' top-right corner */}
					<div className="flex items-start justify-between gap-4">
						{event.city ? (
							<span className="text-xs font-black uppercase tracking-[0.18em] text-[#6C32D1] pt-1">
								{event.city}
							</span>
						) : (
							<span />
						)}

						{relativeLabel && (
							<span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#1E1B4B] border-[2px] border-black text-white text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] shrink-0">
								{relativeLabel}
							</span>
						)}
					</div>

					{/* Oversized Headline */}
					<h1 className="font-heading text-2xl sm:text-4xl lg:text-[3rem] font-black text-black leading-[1.1] tracking-tight wrap-break-word">
						{event.title}
					</h1>

					{/* Venue Strip */}
					{(venueTitle || event.fullAddress) && (
						<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 border-[2px] border-black/15 px-3.5 sm:px-4 py-3">
							<div className="flex items-start gap-2.5 min-w-0">
								<div className="size-8 rounded-lg bg-[#6C32D1] border border-black flex items-center justify-center shrink-0 mt-0.5">
									<Icon as={MapPointSvg} size="sm" color="inverse" />
								</div>
								<div className="min-w-0">
									{venueTitle && (
										<p className="text-sm font-black text-black leading-snug">
											{venueTitle}
										</p>
									)}
									{event.fullAddress && (
										<p className="text-xs font-semibold text-black/55 mt-0.5 leading-snug">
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
									className={`px-3.5 py-1.5 shrink-0 ${PORTAL_BTN_WHITE}`}
								>
									View Map ↗
								</a>
							)}
						</div>
					)}

					{/* Date & Time Strip below Location when 4:5 poster is displayed */}
					{hasPosterImage && (dateRangeText || timeText) && (
						<div className="flex flex-wrap items-center gap-3.5 sm:gap-5 rounded-2xl bg-amber-50/75 border-[2px] border-black/15 px-3.5 sm:px-4 py-3">
							{dateRangeText && (
								<div className="flex items-center gap-2.5 min-w-0">
									<div className="size-8 rounded-lg bg-[#FFC940] border border-black flex items-center justify-center shrink-0">
										<Icon as={CalendarSvg} size="sm" color="primary" />
									</div>
									<div className="min-w-0">
										<p className="text-[10px] font-black uppercase tracking-wider text-black/50">
											Date
										</p>
										<p className="text-sm font-black text-black leading-snug">
											{dateRangeText}
										</p>
									</div>
								</div>
							)}
							{dateRangeText && timeText && (
								<span className="hidden sm:inline-block h-7 w-px bg-black/15" aria-hidden />
							)}
							{timeText && (
								<div className="flex items-center gap-2.5 min-w-0">
									<div className="size-8 rounded-lg bg-[#EE2C2C] border border-black flex items-center justify-center shrink-0">
										<Icon as={ClockCircleSvg} size="sm" color="inverse" />
									</div>
									<div className="min-w-0">
										<p className="text-[10px] font-black uppercase tracking-wider text-black/50">
											Time
										</p>
										<p className="text-sm font-black text-black leading-snug tabular-nums">
											{timeText}
										</p>
									</div>
								</div>
							)}
						</div>
					)}
				</div>

				{/* Optional About Description */}
				{event.description && (
					<div className="pt-4 border-t-2 border-black/10">
						<p
							className={`text-sm sm:text-base font-semibold text-black/65 leading-relaxed whitespace-pre-line ${
								descExpanded ? "" : "line-clamp-3"
							}`}
						>
							{event.description}
						</p>
						{hasLongDescription && (
							<button
								type="button"
								onClick={() => setDescExpanded((v) => !v)}
								className="mt-2 text-xs font-black uppercase tracking-wider text-[#6C32D1] hover:text-[#EE2C2C] transition-colors cursor-pointer"
							>
								{descExpanded ? "Show less ↑" : "Read more ↓"}
							</button>
						)}
					</div>
				)}
			</div>
		</section>
	)
}
