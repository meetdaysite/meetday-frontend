"use client"

import { Icon } from "@/components/ui/Icon"
import DangerTriangleSvg from "@/icons/outlined/danger-triangle.svg"
import LockKeyholeSvg from "@/icons/filled/lock-keyhole.svg"
import { formatWaitSeconds } from "@/lib/ticketedEventsApi"
import { PORTAL_BTN_YELLOW, PORTAL_CARD } from "./ticketedPortalStyles"

interface TicketedAccessGateProps {
	codeInput: string
	verifyingCode: boolean
	loadingTiers: boolean
	codeError: string | null
	rateLimitWaitSec: number
	onCodeChange: (nextCode: string) => void
	onSubmit: (e: React.FormEvent) => void
}

export function TicketedAccessGate({
	codeInput,
	verifyingCode,
	loadingTiers,
	codeError,
	rateLimitWaitSec,
	onCodeChange,
	onSubmit,
}: TicketedAccessGateProps) {
	const busy = verifyingCode || loadingTiers
	const lockedOut = rateLimitWaitSec > 0

	return (
		<section
			className={`${PORTAL_CARD} p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 lg:gap-12 items-center animate-enter-up`}
		>
			{/* Left: Clear Explanation */}
			<div className="lg:col-span-6 flex items-start gap-3.5 sm:gap-4">
				<div className="size-12 sm:size-14 rounded-2xl bg-[#FFC940] border-[3px] border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center shrink-0">
					<Icon as={LockKeyholeSvg} size="lg" color="primary" />
				</div>
				<div className="space-y-1.5">
					<h2 className="font-heading text-xl sm:text-3xl font-black text-black leading-tight">
						Enter Community / Partner <span className="text-[#EE2C2C]">Access Code</span>
					</h2>
					<p className="text-xs sm:text-base font-semibold text-black/60 leading-relaxed">
						Use the exclusive code shared by your organizer to view passes and pricing.
					</p>
				</div>
			</div>

			{/* Right: Code Input + Unlock Button */}
			<form onSubmit={onSubmit} className="lg:col-span-6 space-y-4">
				<div className="space-y-2">
					<label
						htmlFor="community-code-input"
						className="block text-xs font-black uppercase tracking-wider text-black"
					>
						Community Code / Partner Code
					</label>
					<input
						id="community-code-input"
						type="text"
						inputMode="text"
						enterKeyHint="go"
						autoComplete="off"
						autoCapitalize="characters"
						spellCheck={false}
						maxLength={32}
						disabled={busy || lockedOut}
						value={codeInput}
						onChange={(e) => onCodeChange(e.target.value.replace(/\s+/g, "").toUpperCase())}
						placeholder="e.g. XEQADG8X"
						className="w-full h-13 sm:h-14 px-4 sm:px-5 rounded-2xl border-[3px] border-black bg-slate-50 focus:bg-white text-black font-mono text-base sm:text-lg font-black uppercase tracking-[0.14em] sm:tracking-[0.2em] placeholder:normal-case placeholder:tracking-normal placeholder:font-sans placeholder:font-semibold placeholder:text-black/35 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] focus:shadow-[4px_4px_0px_0px_rgba(238,44,44,1)] outline-none transition-all disabled:opacity-60"
					/>
				</div>

				{lockedOut ? (
					<div className="rounded-2xl bg-[#FFF3CD] border-[2px] border-black px-4 py-3 flex items-start gap-2.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] animate-pop-in">
						<Icon as={DangerTriangleSvg} size="sm" color="warning" className="mt-0.5 shrink-0" />
						<p className="text-xs font-bold text-amber-900 leading-snug">
							Too many attempts. Please wait{" "}
							<strong className="font-mono font-black">{formatWaitSeconds(rateLimitWaitSec)}</strong>{" "}
							before trying again.
						</p>
					</div>
				) : (
					codeError && (
						<div className="rounded-2xl bg-red-50 border-[2px] border-black px-4 py-3 flex items-start gap-2.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] animate-pop-in">
							<Icon as={DangerTriangleSvg} size="sm" color="brand" className="mt-0.5 shrink-0" />
							<p className="text-xs font-black text-[#EE2C2C] leading-snug">{codeError}</p>
						</div>
					)
				)}

				<button
					type="submit"
					disabled={busy || lockedOut || !codeInput.trim()}
					className={`w-full h-13 px-6 ${PORTAL_BTN_YELLOW}`}
				>
					<span>{busy ? "Verifying Code…" : "Unlock Tickets"}</span>
					{!busy && <span className="text-base font-bold">➔</span>}
				</button>
			</form>
		</section>
	)
}
