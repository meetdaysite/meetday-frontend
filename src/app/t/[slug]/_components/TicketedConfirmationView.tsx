"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { TicketQRDisplay } from "@/app/events/[id]/book/_components/TicketQRDisplay"
import { Icon } from "@/components/ui/Icon"
import { Skeleton } from "@/components/ui/Skeleton"
import ArrowDownSvg from "@/icons/outlined/arrow-down.svg"
import CalendarSvg from "@/icons/outlined/calendar.svg"
import CheckCircleSvg from "@/icons/filled/check-circle.svg"
import CopySvg from "@/icons/outlined/copy.svg"
import EmailSvg from "@/icons/outlined/email.svg"
import MapPointSvg from "@/icons/outlined/map-point.svg"
import RocketSvg from "@/icons/filled/rocket.svg"
import ShieldCheckSvg from "@/icons/filled/shield-check.svg"
import TicketSvg from "@/icons/filled/ticket.svg"
import { downloadICS, generateICSContent } from "@/lib/icsUtils"
import type {
	CreatedTicketedOrder,
	TicketedEventSummary,
	TicketedOrderTicketsResult,
} from "@/lib/ticketedEventsApi"
import { buildVenueMapUrl, formatEventDateRange, formatInr } from "./ticketedFormatters"
import {
	PORTAL_BTN_RED,
	PORTAL_BTN_WHITE,
	PORTAL_BTN_YELLOW,
	PORTAL_CARD,
} from "./ticketedPortalStyles"

interface TicketedConfirmingViewProps {
	confirmingNotice: string | null
	confirmingTimedOut: boolean
	onRetryPolling: () => void
	onBackToEvent: () => void
}

export function TicketedConfirmingView({
	confirmingNotice,
	confirmingTimedOut,
	onRetryPolling,
	onBackToEvent,
}: TicketedConfirmingViewProps) {
	return (
		<section
			className={`max-w-3xl mx-auto ${PORTAL_CARD} p-7 sm:p-10 text-center space-y-6 animate-enter-up`}
		>
			<div className="mx-auto size-15 rounded-2xl bg-[#FFC940] border-[3px] border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center">
				<Icon
					as={confirmingNotice ? ShieldCheckSvg : RocketSvg}
					size="lg"
					color="primary"
					className={!confirmingNotice && !confirmingTimedOut ? "animate-pulse" : undefined}
				/>
			</div>

			<div className="space-y-2.5">
				<span className="inline-flex items-center px-3 py-1 rounded-full bg-[#1E1B4B] text-white text-[10px] font-black uppercase tracking-wider">
					{confirmingNotice
						? "Payment Update"
						: confirmingTimedOut
							? "Still Waiting for Confirmation"
							: "Confirming Your Payment…"}
				</span>
				<h2 className="font-heading text-2xl sm:text-3xl font-black text-black">
					{confirmingNotice
						? "Could not issue tickets"
						: confirmingTimedOut
							? "Verification is taking longer than usual"
							: "Hang tight — confirming your booking"}
				</h2>
				<p className="text-sm font-semibold text-black/60 max-w-lg mx-auto leading-relaxed">
					{confirmingNotice
						? confirmingNotice
						: confirmingTimedOut
							? "If payment was debited, your booking will automatically confirm via Razorpay webhook or refund cleanly."
							: "We've received your payment details and are finalizing your passes. Keep this tab open."}
				</p>
			</div>

			{!confirmingNotice && !confirmingTimedOut && (
				<div className="max-w-xs mx-auto h-2.5 rounded-full border-[2px] border-black bg-slate-100 overflow-hidden">
					<div className="h-full w-1/2 rounded-full bg-[#EE2C2C] animate-pulse" />
				</div>
			)}

			<div className="flex flex-wrap items-center justify-center gap-3 pt-1">
				{confirmingTimedOut && !confirmingNotice && (
					<button
						type="button"
						onClick={onRetryPolling}
						className={`px-6 py-3 ${PORTAL_BTN_YELLOW}`}
					>
						Check Status Again
					</button>
				)}
				<button
					type="button"
					onClick={onBackToEvent}
					className={`px-5 py-3 ${PORTAL_BTN_WHITE}`}
				>
					Back to Event
				</button>
			</div>
		</section>
	)
}

interface TicketedConfirmationViewProps {
	event: TicketedEventSummary
	confirmedOrder: CreatedTicketedOrder
	confirmedTickets: TicketedOrderTicketsResult | null
	confirmedBookings?: Array<TicketedOrderTicketsResult & { totalAmount?: number | string }>
	buyerEmail: string
	communityName?: string | null
	verifiedCommunityCode?: string
	loadingOrderTickets: boolean
	downloadingPdf: boolean
	downloadingPdfOrderId?: string | null
	resendingEmail: boolean
	resendCooldownSec: number
	celebrateFreshSuccess: boolean
	onDownloadPdf: (orderId?: string) => void
	onResendEmail: () => void
	onBuyAgain: () => void
}

export function TicketedConfirmationView({
	event,
	confirmedOrder,
	confirmedTickets,
	confirmedBookings,
	buyerEmail,
	communityName,
	verifiedCommunityCode,
	loadingOrderTickets,
	downloadingPdf,
	downloadingPdfOrderId,
	resendingEmail,
	resendCooldownSec,
	celebrateFreshSuccess,
	onDownloadPdf,
	onResendEmail,
	onBuyAgain,
}: TicketedConfirmationViewProps) {
	const [copiedCode, setCopiedCode] = useState(false)
	const confettiFiredRef = useRef(false)

	useEffect(() => {
		if (!celebrateFreshSuccess || confettiFiredRef.current) return
		confettiFiredRef.current = true
		import("canvas-confetti")
			.then((mod) => {
				const confetti = mod.default
				confetti({
					particleCount: 55,
					spread: 65,
					origin: { y: 0.65 },
					colors: ["#EE2C2C", "#FFC940", "#6C32D1", "#16A34A"],
				})
			})
			.catch(() => undefined)
	}, [celebrateFreshSuccess])

	const recipientEmail = confirmedTickets?.buyerEmail || buyerEmail
	const mapsUrl = buildVenueMapUrl(event)

	function handleCopyBookingCode() {
		navigator.clipboard?.writeText(confirmedOrder.bookingId).catch(() => undefined)
		setCopiedCode(true)
		window.setTimeout(() => setCopiedCode(false), 2000)
	}

	function handleAddToCalendar() {
		const datePart = event.eventDate.slice(0, 10)
		if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return
		const content = generateICSContent({
			title: event.title,
			date: datePart,
			startTime: event.startTime || "18:00",
			endTime: event.endTime || "21:00",
			venueName: event.venueName || event.city,
			fullAddress: event.fullAddress || event.city,
			description: `Booking Code: ${confirmedOrder.bookingId}`,
		})
		downloadICS(`${event.slug || "meetday-event"}.ics`, content)
	}

	const bookingGroups = (() => {
		const source =
			confirmedBookings && confirmedBookings.length > 0
				? confirmedBookings
				: confirmedTickets
					? [{ ...confirmedTickets, totalAmount: confirmedOrder.totalAmount }]
					: []
		return source.filter((g) => g.tickets.length > 0)
	})()

	const allPasses = (() => {
		const seen = new Set<string>()
		const flattened: Array<
			TicketedOrderTicketsResult["tickets"][number] & { orderId: string; bookingId: string }
		> = []
		for (const group of bookingGroups) {
			for (const t of group.tickets) {
				if (seen.has(t.id)) continue
				seen.add(t.id)
				flattened.push({ ...t, orderId: group.orderId, bookingId: group.bookingId })
			}
		}
		return flattened
	})()

	const hasMultipleBookings = bookingGroups.length > 1
	const isSinglePass = allPasses.length === 1
	const isPrimaryPdfDownloading = downloadingPdf && (!downloadingPdfOrderId || downloadingPdfOrderId === confirmedOrder.id)

	return (
		<div className="space-y-7 sm:space-y-8 animate-enter-up">
			{/* Full-Width Top Band: Confirmation Summary & Actions */}
			<section className="w-full bg-[#F0FDF4] border-[3px] border-black rounded-[24px] sm:rounded-[28px] p-4 sm:p-7 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 sm:gap-5">
				<div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4 min-w-0">
					<div className="size-12 sm:size-14 rounded-2xl bg-[#16A34A] border-[3px] border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center shrink-0 animate-pop-in">
						<Icon as={CheckCircleSvg} size="lg" color="inverse" />
					</div>
					<div className="min-w-0">
						<span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#16A34A] border-[2px] border-black text-white text-[10px] font-black uppercase tracking-wider shadow-[1.5px_1.5px_0px_0px_rgba(0,0,0,1)]">
							Booking Confirmed
						</span>
						<h2 className="font-heading text-xl sm:text-3xl font-black text-black mt-2 leading-tight">
							You&apos;re in for <span className="text-[#EE2C2C]">{event.title}!</span>
						</h2>
						<p className="text-xs sm:text-sm font-semibold text-black/65 mt-1">
							Tickets also emailed to{" "}
							<strong className="font-black text-black break-all">{recipientEmail}</strong>
						</p>
					</div>
				</div>

				{/* Primary pass actions */}
				<div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
					<button
						type="button"
						disabled={downloadingPdf}
						onClick={() => onDownloadPdf(confirmedOrder.id)}
						className={`px-3.5 sm:px-5 py-2.5 ${PORTAL_BTN_RED}`}
					>
						<Icon as={ArrowDownSvg} size="sm" color="inverse" />
						<span className="truncate">{isPrimaryPdfDownloading ? "Preparing…" : "Download PDF"}</span>
					</button>

					<button
						type="button"
						onClick={handleAddToCalendar}
						className={`px-3.5 sm:px-5 py-2.5 ${PORTAL_BTN_YELLOW}`}
					>
						<Icon as={CalendarSvg} size="sm" color="inherit" />
						<span className="truncate">Calendar</span>
					</button>

					<button
						type="button"
						disabled={resendingEmail || resendCooldownSec > 0}
						onClick={onResendEmail}
						className={`px-3.5 sm:px-4 py-2.5 ${PORTAL_BTN_WHITE}`}
					>
						<Icon as={EmailSvg} size="sm" color="primary" />
						<span className="truncate">
							{resendingEmail
								? "Sending…"
								: resendCooldownSec > 0
									? `Resend (${resendCooldownSec}s)`
									: "Resend Email"}
						</span>
					</button>

					<button
						type="button"
						onClick={onBuyAgain}
						className={`px-3.5 sm:px-4 py-2.5 ${PORTAL_BTN_WHITE}`}
					>
						<Icon as={TicketSvg} size="sm" color="inherit" />
						<span className="truncate">Buy again?</span>
					</button>
				</div>
			</section>

			{/* Bottom Band: Digital QR Passes Beside Booking Reference */}
			<section className="space-y-4">
				<div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
					<div className="flex flex-wrap items-center gap-2.5">
						<h3 className="font-heading text-2xl font-black text-black">
							Your Digital <span className="text-[#EE2C2C]">Passes</span>
						</h3>
						{allPasses.length > 0 && (
							<span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FFC940] border-[2px] border-black text-[11px] font-black text-black shadow-[1.5px_1.5px_0px_0px_rgba(0,0,0,1)]">
								{allPasses.length} {allPasses.length === 1 ? "Pass" : "Passes"}
								{hasMultipleBookings ? ` · ${bookingGroups.length} Bookings` : ""}
							</span>
						)}
					</div>
					<span className="text-xs font-bold text-black/50">
						Each QR admits one person once
					</span>
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
					{/* Left Column: Digital QR Pass Cards */}
					<div className="lg:col-span-7 xl:col-span-8">
						{loadingOrderTickets && allPasses.length === 0 ? (
							<div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
								{[0, 1].map((i) => (
									<Skeleton.Block key={i} className="h-80 rounded-[24px] animate-pulse" />
								))}
							</div>
						) : allPasses.length > 0 ? (
							isSinglePass ? (
								(() => {
									const t = allPasses[0]
									return (
										<article className="rounded-[26px] border-[3px] border-black bg-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] overflow-hidden flex flex-col sm:flex-row">
											{/* Left Meetday Red Pass Info Stub */}
											<div className="sm:w-1/2 bg-[#EE2C2C] text-white p-6 sm:p-7 flex flex-col justify-between gap-6">
												<div className="space-y-4">
													<div className="flex items-center justify-between gap-2">
														<span className="text-[11px] font-black uppercase tracking-wider text-white/85">
															Pass 1 of 1
														</span>
														<span className="px-2.5 py-0.5 rounded-full bg-[#FFC940] border-[2px] border-black text-black text-[10px] font-black uppercase tracking-wider shadow-[1.5px_1.5px_0px_0px_rgba(0,0,0,1)]">
															ADMIT 1
														</span>
													</div>

													<div>
														<p className="text-[10px] font-black uppercase tracking-widest text-white/75">
															Ticket Category
														</p>
														<h4 className="font-heading text-2xl sm:text-3xl font-black text-white leading-tight mt-0.5">
															{t.tierName}
														</h4>
													</div>
												</div>

												<div className="space-y-3 pt-4 border-t-2 border-white/25">
													<div>
														<p className="text-[10px] font-black uppercase tracking-widest text-white/75">
															Pass Holder
														</p>
														<p className="text-base font-black text-white truncate mt-0.5">
															{t.attendeeName}
														</p>
													</div>
													{communityName && (
														<span className="inline-flex items-center rounded-full bg-white/15 border border-white/35 px-3 py-1 text-[11px] font-bold text-white">
															{communityName}
														</span>
													)}
												</div>
											</div>

											{/* Mobile Horizontal Seam */}
											<div className="sm:hidden relative h-0 border-t-[3px] border-dashed border-black/30">
												<span
													aria-hidden
													className="absolute -left-3.5 -top-3.5 size-6 rounded-full bg-white border-[2.5px] border-black"
												/>
												<span
													aria-hidden
													className="absolute -right-3.5 -top-3.5 size-6 rounded-full bg-white border-[2.5px] border-black"
												/>
											</div>

											{/* Desktop Vertical Seam */}
											<div className="hidden sm:block relative w-0 border-l-[3px] border-dashed border-black/30 shrink-0">
												<span
													aria-hidden
													className="absolute -top-3.5 -left-3.5 size-6 rounded-full bg-white border-[2.5px] border-black"
												/>
												<span
													aria-hidden
													className="absolute -bottom-3.5 -left-3.5 size-6 rounded-full bg-white border-[2.5px] border-black"
												/>
											</div>

											{/* Right QR Stage */}
											<div className="sm:w-1/2 p-6 sm:p-7 flex flex-col items-center justify-center text-center gap-3.5 bg-white">
												<div className="rounded-2xl border-[2.5px] border-black bg-white p-3.5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
													<TicketQRDisplay value={t.ticketCode} size={176} />
												</div>
												<p className="text-xs font-bold text-black/55">
													Scan at venue entry · Keep private
												</p>
												{t.checkedInAt && (
													<span className="inline-flex items-center gap-1 rounded-full bg-[#16A34A] border-[2px] border-black px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
														<Icon as={CheckCircleSvg} size="xs" color="inverse" />
														Checked in
													</span>
												)}
											</div>
										</article>
									)
								})()
							) : (
								<div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
									{allPasses.map((t, idx) => (
										<article
											key={t.id}
											className="relative rounded-[24px] border-[3px] border-black bg-white shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] overflow-hidden flex flex-col"
										>
											{/* Top Pass Header Strip */}
											<div className="bg-[#EE2C2C] border-b-[3px] border-black text-white px-5 py-4 flex items-start justify-between gap-3">
												<div className="min-w-0">
													<p className="text-[10px] font-black uppercase tracking-wider text-white/80">
														Pass {idx + 1} of {allPasses.length}
														{hasMultipleBookings ? ` · ${t.bookingId}` : ""}
													</p>
													<p className="font-heading text-lg font-black text-white truncate mt-0.5">
														{t.tierName}
													</p>
													<p className="text-xs font-bold text-white/90 truncate">
														{t.attendeeName}
													</p>
												</div>
												<span className="px-2.5 py-0.5 rounded-full bg-[#FFC940] border-[2px] border-black text-black text-[10px] font-black uppercase tracking-wider shrink-0 shadow-[1.5px_1.5px_0px_0px_rgba(0,0,0,1)]">
													ADMIT 1
												</span>
											</div>

											{/* Perforation Divider with crisp side notches */}
											<div className="relative flex items-center bg-white pt-1">
												<span
													aria-hidden
													className="size-5 rounded-full bg-white border-r-[3px] border-black -ml-2.5 shrink-0"
												/>
												<div className="flex-1 border-t-2 border-dashed border-black/25 mx-2" />
												<span
													aria-hidden
													className="size-5 rounded-full bg-white border-l-[3px] border-black -mr-2.5 shrink-0"
												/>
											</div>

											{/* QR Code Body */}
											<div className="px-5 pt-4 pb-6 flex flex-col items-center text-center gap-3">
												<div className="rounded-2xl border-[2px] border-black bg-white p-3 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
													<TicketQRDisplay value={t.ticketCode} size={160} />
												</div>
												<p className="text-xs font-bold text-black/50">
													Scan at venue entry · Keep private
												</p>
												{t.checkedInAt && (
													<span className="inline-flex items-center gap-1 rounded-full bg-[#16A34A] border-[2px] border-black px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
														<Icon as={CheckCircleSvg} size="xs" color="inverse" />
														Checked in
													</span>
												)}
											</div>
										</article>
									))}
								</div>
							)
						) : (
							<div className="border-[3px] border-dashed border-black/30 rounded-[24px] p-8 text-center">
								<p className="font-heading text-base font-black text-black/60">
									Passes are arriving in your inbox shortly.
								</p>
							</div>
						)}
					</div>

					{/* Right Rail: Booking Reference Directly Beside QRs */}
					<aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-6">
						<div className={`${PORTAL_CARD} p-4 sm:p-7 space-y-5`}>
							<div className="flex items-center justify-between gap-2">
								<span className="text-xs font-black uppercase tracking-wider text-black/50">
									Booking Reference
								</span>
								{Number(confirmedOrder.totalAmount) === 0 ? (
									<span className="px-2.5 py-0.5 rounded-full bg-[#16A34A] border-[2px] border-black text-[10px] font-black text-white">
										FREE
									</span>
								) : (
									<span className="font-heading text-xl font-black text-[#EE2C2C] tabular-nums">
										{formatInr(confirmedOrder.totalAmount)}
									</span>
								)}
							</div>

							<div className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 border-[2px] border-black px-4 py-3 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
								<span className="font-mono text-sm font-black text-black truncate">
									{confirmedOrder.bookingId}
								</span>
								<button
									type="button"
									onClick={handleCopyBookingCode}
									aria-label="Copy booking code"
									className="inline-flex items-center gap-1 text-xs font-black text-[#EE2C2C] hover:underline shrink-0 cursor-pointer"
								>
									<Icon as={CopySvg} size="sm" color="brand" />
									{copiedCode ? "Copied" : "Copy"}
								</button>
							</div>

							{hasMultipleBookings && (
								<div className="space-y-2 pt-2 border-t-2 border-black/10">
									<div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-black/50">
										<span>All Bookings ({bookingGroups.length})</span>
										<span>{allPasses.length} Total Passes</span>
									</div>
									<div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
										{bookingGroups.map((booking) => {
											const isCurrent = booking.orderId === confirmedOrder.id
											const isDownloadingThis =
												downloadingPdf && downloadingPdfOrderId === booking.orderId
											return (
												<div
													key={booking.orderId}
													className={`flex items-center justify-between gap-2 rounded-xl border-[2px] border-black px-3 py-2 text-xs ${
														isCurrent ? "bg-[#FEF9C3]" : "bg-slate-50"
													}`}
												>
													<div className="min-w-0">
														<p className="font-mono font-black text-black truncate">
															{booking.bookingId}
														</p>
														<p className="text-[11px] font-bold text-black/55">
															{booking.tickets.length}{" "}
															{booking.tickets.length === 1 ? "pass" : "passes"}
															{booking.totalAmount !== undefined
																? ` · ${Number(booking.totalAmount) === 0 ? "Free" : formatInr(booking.totalAmount)}`
																: ""}
														</p>
													</div>
													<button
														type="button"
														disabled={downloadingPdf}
														onClick={() => onDownloadPdf(booking.orderId)}
														className="shrink-0 inline-flex items-center gap-1 rounded-lg border-[2px] border-black bg-white px-2.5 py-1 text-[11px] font-black text-black hover:bg-[#FFC940] transition-colors disabled:opacity-50 cursor-pointer"
													>
														<Icon as={ArrowDownSvg} size="xs" color="inherit" />
														<span>{isDownloadingThis ? "…" : "PDF"}</span>
													</button>
												</div>
											)
										})}
									</div>
								</div>
							)}

							{communityName && (
								<div className="flex items-center justify-between gap-2 text-xs font-bold pt-2 border-t-2 border-black/10">
									<span className="text-black/50 uppercase tracking-wider text-[10px]">
										Community
									</span>
									<span className="font-black text-black text-right">
										{communityName}
										{verifiedCommunityCode ? ` (${verifiedCommunityCode})` : ""}
									</span>
								</div>
							)}

							<div className="flex items-center justify-between gap-2 text-xs font-bold">
								<span className="text-black/50 uppercase tracking-wider text-[10px]">Date</span>
								<span className="font-black text-black text-right">
									{formatEventDateRange(event.eventDate, event.endDate)}
								</span>
							</div>

							{mapsUrl && (
								<a
									href={mapsUrl}
									target="_blank"
									rel="noopener noreferrer"
									className={`w-full py-2.5 px-4 ${PORTAL_BTN_WHITE}`}
								>
									<Icon as={MapPointSvg} size="sm" color="brand" />
									View Venue Directions ↗
								</a>
							)}

							<button
								type="button"
								onClick={onBuyAgain}
								className={`w-full py-3 px-4 ${PORTAL_BTN_YELLOW}`}
							>
								<Icon as={TicketSvg} size="sm" color="inherit" />
								<span>Buy again?</span>
							</button>

							{Number(confirmedOrder.totalAmount) > 0 && (
								<div className="flex items-center justify-center gap-2 pt-2 border-t-2 border-black/10">
									<span className="text-[11px] font-bold text-black/45">Paid via</span>
									<Image src="/assets/razorpay-logo.svg" alt="Razorpay" width={78} height={11} />
								</div>
							)}
						</div>
					</aside>
				</div>
			</section>
		</div>
	)
}
