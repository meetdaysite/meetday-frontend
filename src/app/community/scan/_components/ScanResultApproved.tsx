"use client"

import { useEffect, useState } from "react"
import type { ScanResult } from "@/lib/scannerApi"
import { Button } from "@/components/ui/Button"
import { PrivacyNotice } from "./PrivacyNotice"

type ApprovedResult = Extract<ScanResult, { status: "APPROVED" }>

type Props = {
	result: ApprovedResult
	onScanNext: () => void
}

export function ScanResultApproved({ result, onScanNext }: Props) {
	const [show, setShow] = useState(false)

	useEffect(() => {
		const t = setTimeout(() => setShow(true), 50)
		return () => clearTimeout(t)
	}, [])

	const codeSuffix = result.ticketCode.slice(-8).toUpperCase()
	const hasAttendeeDetails = Boolean(result.attendeeName || result.communityName)

	return (
		<div className="flex flex-col min-h-screen bg-surface-canvas">
			{/* Header area */}
			<div className="flex flex-col items-center pt-10 pb-5 px-6 gap-4">
				<div
					className={`size-20 rounded-avatar bg-surface-success-soft flex items-center justify-center transition-all duration-500 ${
						show ? "scale-100 opacity-100" : "scale-50 opacity-0"
					}`}
				>
					<CheckIcon />
				</div>

				<div className="text-center">
					<h1 className="text-heading-md font-bold text-text-success">Entry approved</h1>
					<p className="text-label-md text-text-secondary mt-1">Attendee successfully checked in</p>
				</div>
			</div>

			{/* Prominent gate summary card for ticketed events (name, tier, community) */}
			{hasAttendeeDetails && (
				<div className="mx-4 mb-4 rounded-action border-2 border-border-success bg-surface-success-soft px-5 py-4 text-center space-y-1.5 shadow-card">
					{result.attendeeName && (
						<p className="text-xl sm:text-2xl font-extrabold text-text-primary leading-tight">
							{result.attendeeName}
						</p>
					)}
					<div className="flex flex-wrap items-center justify-center gap-2 text-sm font-bold text-text-primary pt-0.5">
						{result.ticketType && (
							<span className="rounded-avatar bg-surface-card px-3 py-1 border border-border-default">
								{result.ticketType}
							</span>
						)}
						{result.communityName && (
							<span className="rounded-avatar bg-surface-card px-3 py-1 border border-border-default">
								{result.communityName}
							</span>
						)}
					</div>
				</div>
			)}

			{/* Detail rows */}
			<div className="mx-4 bg-surface-card rounded-action border border-border-default shadow-card overflow-hidden">
				{result.attendeeName && (
					<>
						<DetailRow icon={<PersonIcon />} label="Attendee" value={result.attendeeName} large />
						<Divider />
					</>
				)}
				{result.ticketType && (
					<>
						<DetailRow icon={<TicketIcon />} label="Ticket tier" value={result.ticketType} large={hasAttendeeDetails} />
						<Divider />
					</>
				)}
				{result.communityName && (
					<>
						<DetailRow icon={<CommunityIcon />} label={result.isPartner ? "Partner" : "Community"} value={result.communityName} large />
						<Divider />
					</>
				)}
				<DetailRow icon={<QrIcon />} label="Ticket code" value={`ending ${codeSuffix}`} />
			</div>

			{/* Preserve privacy banner for HOST_EVENT scans */}
			{!hasAttendeeDetails && (
				<div className="mx-4 mt-4">
					<PrivacyNotice compact />
				</div>
			)}

			{/* Actions */}
			<div className="flex flex-col gap-3 px-4 mt-6">
				<Button onClick={onScanNext} size="lg" radius="lg" className="w-full h-14 text-base font-bold" leftIcon={<ScanIcon />}>
					Scan next
				</Button>
			</div>

			<div className="pb-8" />
		</div>
	)
}

function DetailRow({ icon, label, value, large = false }: { icon: React.ReactNode; label: string; value: string; large?: boolean }) {
	return (
		<div className="flex items-center gap-3 px-4 py-3.5">
			<div className="size-9 rounded-action bg-surface-card-muted border border-border-default flex items-center justify-center shrink-0">
				{icon}
			</div>
			<div className="flex-1 min-w-0">
				<p className="text-caption text-text-muted font-semibold uppercase tracking-wide">{label}</p>
				<p className={`${large ? "text-base sm:text-lg" : "text-label-md"} text-text-primary font-bold truncate`}>
					{value}
				</p>
			</div>
		</div>
	)
}

function Divider() {
	return <div className="mx-4 h-px bg-border-subtle" />
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function CheckIcon() {
	return (
		<svg width="36" height="36" viewBox="0 0 24 24" fill="none" className="text-text-success" aria-hidden>
			<path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
	)
}
function TicketIcon() {
	return (
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-text-secondary" aria-hidden>
			<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z" stroke="currentColor" strokeWidth="1.8" />
		</svg>
	)
}
function QrIcon() {
	return (
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-text-secondary" aria-hidden>
			<rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8" />
			<rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8" />
			<rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8" />
			<path d="M14 14h2v2h-2zM18 14h3v2h-3zM14 18h3v3h-3zM19 18v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
		</svg>
	)
}
function ScanIcon() {
	return (
		<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
			<path d="M3 9V5a2 2 0 0 1 2-2h4M15 3h4a2 2 0 0 1 2 2v4M3 15v4a2 2 0 0 1 2 2h4M15 21h4a2 2 0 0 1 2-2v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
			<rect x="7" y="7" width="10" height="10" rx="1" stroke="currentColor" strokeWidth="1.5" />
		</svg>
	)
}
function PersonIcon() {
	return (
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-text-secondary" aria-hidden>
			<circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
			<path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
		</svg>
	)
}
function CommunityIcon() {
	return (
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-text-secondary" aria-hidden>
			<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
			<circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="1.8" />
			<path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
		</svg>
	)
}
