"use client"

import { useEffect } from "react"
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton"
import { Icon } from "@/components/ui/Icon"
import CloseSvg from "@/icons/outlined/close.svg"
import ShieldCheckSvg from "@/icons/filled/shield-check.svg"
import { PORTAL_CARD } from "./ticketedPortalStyles"

interface TicketedAuthModalProps {
	open: boolean
	loading: boolean
	onClose: () => void
	onGoogleSignIn: () => void
}

export function TicketedAuthModal({
	open,
	loading,
	onClose,
	onGoogleSignIn,
}: TicketedAuthModalProps) {
	useEffect(() => {
		if (!open) return
		const handleKey = (e: KeyboardEvent) => {
			if (e.key === "Escape" && !loading) onClose()
		}
		window.addEventListener("keydown", handleKey)
		return () => window.removeEventListener("keydown", handleKey)
	}, [open, loading, onClose])

	if (!open) return null

	return (
		<div
			className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
			onClick={(e) => {
				if (e.target === e.currentTarget && !loading) onClose()
			}}
		>
			<div
				role="dialog"
				aria-modal="true"
				aria-labelledby="ticket-signin-title"
				className={`w-full max-w-md max-h-[90dvh] overflow-y-auto ${PORTAL_CARD} p-5 sm:p-8 space-y-5 sm:space-y-6 animate-pop-in`}
			>
				<div className="flex items-start justify-between gap-3">
					<div className="space-y-1.5">
						<span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#16A34A] border-[2px] border-black text-white text-[10px] font-black uppercase tracking-wider">
							<Icon as={ShieldCheckSvg} size="xs" color="inverse" />
							Verified Delivery
						</span>
						<h2
							id="ticket-signin-title"
							className="font-heading text-2xl font-black text-black leading-tight"
						>
							Sign in to <span className="text-[#EE2C2C]">continue</span>
						</h2>
						<p className="text-sm font-semibold text-black/60 leading-relaxed">
							Verify your Google account so we can safely issue and email your QR passes.
						</p>
					</div>

					<button
						type="button"
						disabled={loading}
						onClick={onClose}
						aria-label="Close sign in dialog"
						className="size-9 rounded-xl border-[2px] border-black bg-white hover:bg-slate-100 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-50"
					>
						<Icon as={CloseSvg} size="sm" color="primary" />
					</button>
				</div>

				{/* Official MeetDay Brand/Community Portal Google Button */}
				<GoogleSignInButton onClick={onGoogleSignIn} loading={loading} />

				<p className="text-xs font-semibold text-black/50 leading-relaxed text-center">
					Your community code and ticket selections stay saved while you sign in.
				</p>
			</div>
		</div>
	)
}
