"use client"

import { Button } from "@/components/ui/Button"

type Props = {
	message?: string
	onScanNext: () => void
}

export function ScanResultInvalid({ message, onScanNext }: Props) {
	const isCancelled = Boolean(message && message.toLowerCase().includes("cancel"))

	return (
		<div className="flex flex-col min-h-screen bg-surface-canvas">
			{/* Status strip */}
			<div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle">
				<div className="flex items-center gap-2 px-3 py-1.5 bg-surface-success-soft border border-green-200 rounded-avatar">
					<span className="size-1.5 rounded-avatar bg-text-success" />
					<span className="text-caption font-medium text-text-success">Link active</span>
				</div>
				<div className="flex items-center gap-1.5">
					<LockIcon />
					<span className="text-caption text-text-muted">Secure check-in link</span>
				</div>
			</div>

			<div className="flex-1 flex flex-col items-center justify-center gap-6 px-6 py-10">
				<div className="size-24 rounded-avatar bg-surface-brand-soft flex items-center justify-center">
					<XIcon />
				</div>

				<div className="text-center max-w-sm">
					<p className="text-heading-md font-extrabold text-text-danger mb-2">
						{isCancelled ? "Ticket cancelled" : "Invalid ticket"}
					</p>
					<p className="text-base font-medium text-text-primary leading-snug">
						{message ??
							"This QR code could not be verified. Ask the attendee to show their original confirmation email."}
					</p>
				</div>

				<Button onClick={onScanNext} size="lg" radius="lg" className="w-full h-14 text-base font-bold" leftIcon={<ScanIcon />}>
					Scan next
				</Button>
			</div>

			{/* Footer */}
			<div className="flex items-center justify-center gap-1.5 pb-8">
				<ShieldIcon />
				<span className="text-caption text-text-muted">
					Secure connection · Do not share this link
				</span>
			</div>
		</div>
	)
}

function XIcon() {
	return (
		<svg width="36" height="36" viewBox="0 0 24 24" fill="none" className="text-text-danger" aria-hidden>
			<path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
		</svg>
	)
}
function ScanIcon() {
	return (
		<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
			<path
				d="M3 9V5a2 2 0 0 1 2-2h4M15 3h4a2 2 0 0 1 2 2v4M3 15v4a2 2 0 0 1 2 2h4M15 21h4a2 2 0 0 1 2-2v-4"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
			/>
			<rect x="7" y="7" width="10" height="10" rx="1" stroke="currentColor" strokeWidth="1.5" />
		</svg>
	)
}
function LockIcon() {
	return (
		<svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="text-text-muted" aria-hidden>
			<rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
			<path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
		</svg>
	)
}
function ShieldIcon() {
	return (
		<svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="text-text-muted" aria-hidden>
			<path
				d="M12 2L4 6v6c0 5.25 3.5 10.15 8 11.35C16.5 22.15 20 17.25 20 12V6l-8-4z"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinejoin="round"
			/>
		</svg>
	)
}
