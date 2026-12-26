"use client"

import { useEffect, useState } from "react"
import type { User } from "firebase/auth"
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton"
import { OtpInput } from "@/components/auth/OtpInput"
import { Icon } from "@/components/ui/Icon"
import CloseSvg from "@/icons/outlined/close.svg"
import DangerTriangleSvg from "@/icons/outlined/danger-triangle.svg"
import PhoneSvg from "@/icons/outlined/phone.svg"
import ShieldCheckSvg from "@/icons/filled/shield-check.svg"
import {
	DEFAULT_COUNTRY,
	formatE164Phone,
	isValidPhoneInput,
	parseE164Phone,
	type Country,
} from "@/lib/countries"
import {
	readLastAuthMethod,
	useAuthStore,
	type LastAuthMethodRecord,
} from "@/store/authStore"
import { TicketedPhoneInput } from "./TicketedPhoneInput"
import { PORTAL_BTN_WHITE, PORTAL_BTN_YELLOW, PORTAL_CARD } from "./ticketedPortalStyles"

interface TicketedAuthModalProps {
	open: boolean
	loading: boolean
	externalError?: string | null
	onClose: () => void
	onGoogleSignIn: () => void
	onPhoneAuthenticated: (user: User) => Promise<void>
}

export function TicketedAuthModal({
	open,
	loading,
	externalError = null,
	onClose,
	onGoogleSignIn,
	onPhoneAuthenticated,
}: TicketedAuthModalProps) {
	const sendFirebasePhoneOtp = useAuthStore((s) => s.sendFirebasePhoneOtp)
	const confirmFirebasePhoneOtp = useAuthStore((s) => s.confirmFirebasePhoneOtp)
	const clearFirebasePhoneOtp = useAuthStore((s) => s.clearFirebasePhoneOtp)

	const [lastAuth, setLastAuth] = useState<LastAuthMethodRecord | null>(null)
	const [country, setCountry] = useState<Country>(DEFAULT_COUNTRY)
	const [nationalNumber, setNationalNumber] = useState("")
	const [otpSentTo, setOtpSentTo] = useState<string | null>(null)
	const [otp, setOtp] = useState("")
	const [phoneSending, setPhoneSending] = useState(false)
	const [otpConfirming, setOtpConfirming] = useState(false)
	const [resendWait, setResendWait] = useState(0)
	const [phoneError, setPhoneError] = useState<string | null>(null)

	const busy = loading || phoneSending || otpConfirming

	useEffect(() => {
		if (!open) {
			clearFirebasePhoneOtp()
			return
		}
		const prev = readLastAuthMethod()
		setLastAuth(prev)
		setOtpSentTo(null)
		setOtp("")
		setPhoneError(null)
		setResendWait(0)
		if (prev?.method === "phone" && prev.hint) {
			const parsed = parseE164Phone(prev.hint)
			setCountry(parsed.country)
			setNationalNumber(parsed.nationalNumber)
		} else {
			setCountry(DEFAULT_COUNTRY)
			setNationalNumber("")
		}
	}, [open, clearFirebasePhoneOtp])

	useEffect(() => {
		if (resendWait <= 0) return
		const timer = window.setInterval(() => {
			setResendWait((v) => (v <= 1 ? 0 : v - 1))
		}, 1000)
		return () => window.clearInterval(timer)
	}, [resendWait])

	useEffect(() => {
		if (!open) return
		const handleKey = (e: KeyboardEvent) => {
			if (e.key === "Escape" && !busy) onClose()
		}
		window.addEventListener("keydown", handleKey)
		return () => window.removeEventListener("keydown", handleKey)
	}, [open, busy, onClose])

	if (!open) return null

	async function handleSendPhoneOtp(e?: React.FormEvent) {
		e?.preventDefault()
		setPhoneError(null)
		if (!isValidPhoneInput(country.dialCode, nationalNumber)) {
			setPhoneError(
				country.dialCode === "+91"
					? "Enter a valid 10-digit Indian mobile number."
					: "Enter a valid phone number for the selected country.",
			)
			return
		}
		const e164 = formatE164Phone(country.dialCode, nationalNumber)
		setPhoneSending(true)
		try {
			await sendFirebasePhoneOtp(e164, "ticketed-auth-recaptcha")
			setOtpSentTo(e164)
			setOtp("")
			setResendWait(45)
		} catch (err) {
			setPhoneError(err instanceof Error ? err.message : "Could not send verification OTP.")
		} finally {
			setPhoneSending(false)
		}
	}

	async function handleVerifyPhoneOtp(e?: React.FormEvent) {
		e?.preventDefault()
		if (otp.length !== 6) {
			setPhoneError("Enter the 6-digit verification code.")
			return
		}
		setPhoneError(null)
		setOtpConfirming(true)
		try {
			const { user } = await confirmFirebasePhoneOtp(otp)
			await onPhoneAuthenticated(user)
		} catch (err) {
			setPhoneError(err instanceof Error ? err.message : "Verification failed. Please try again.")
		} finally {
			setOtpConfirming(false)
		}
	}

	const renderGoogleSection = () => (
		<div
			className={`rounded-2xl p-3.5 transition-all ${
				lastAuth?.method === "google"
					? "border-[2px] border-black bg-amber-50/75 space-y-2.5"
					: "space-y-2"
			}`}
		>
			{lastAuth?.method === "google" && (
				<div className="flex items-center justify-between gap-2">
					<span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FFC940] border border-black text-[10px] font-black uppercase tracking-wider text-black">
						Last used
					</span>
					{lastAuth.hint && (
						<span className="text-[11px] font-bold text-black/60 truncate">{lastAuth.hint}</span>
					)}
				</div>
			)}
			<GoogleSignInButton onClick={onGoogleSignIn} loading={loading} disabled={busy} />
		</div>
	)

	const renderPhoneSection = () => (
		<div
			className={`rounded-2xl border-[2px] border-black p-4 space-y-3 ${
				lastAuth?.method === "phone" ? "bg-amber-50/75" : "bg-slate-50"
			}`}
		>
			<div className="flex items-center justify-between gap-2">
				<div className="flex items-center gap-2">
					<Icon as={PhoneSvg} size="sm" color="brand" />
					<span className="text-xs font-black uppercase tracking-wider text-black">
						{otpSentTo ? "Verify Phone OTP" : "Continue with Phone"}
					</span>
				</div>
				{lastAuth?.method === "phone" && (
					<span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FFC940] border border-black text-[10px] font-black uppercase tracking-wider text-black">
						Last used
					</span>
				)}
			</div>

			{!otpSentTo ? (
				<form onSubmit={(e) => void handleSendPhoneOtp(e)} className="space-y-3">
					<TicketedPhoneInput
						id="auth-modal-phone"
						country={country}
						nationalNumber={nationalNumber}
						disabled={busy}
						onCountryChange={(c) => {
							setCountry(c)
							if (phoneError) setPhoneError(null)
						}}
						onNumberChange={(digits) => {
							setNationalNumber(digits)
							if (phoneError) setPhoneError(null)
						}}
					/>

					{!phoneError && nationalNumber.length > 0 && !isValidPhoneInput(country.dialCode, nationalNumber) && (
						<p className="text-[11px] font-bold text-black/55">
							{country.dialCode === "+91"
								? "Enter a 10-digit Indian mobile number."
								: "Enter a valid phone number for the selected country."}
						</p>
					)}

					<button
						type="submit"
						disabled={busy || !isValidPhoneInput(country.dialCode, nationalNumber)}
						className={`w-full h-11 px-5 ${PORTAL_BTN_YELLOW}`}
					>
						{phoneSending ? "Sending OTP…" : "Send OTP"}
					</button>
				</form>
			) : (
				<form onSubmit={(e) => void handleVerifyPhoneOtp(e)} className="space-y-3">
					<p className="text-xs font-semibold text-black/65">
						Enter the 6-digit code sent to{" "}
						<span className="font-mono font-black text-black">{otpSentTo}</span>
					</p>

					<OtpInput
						value={otp}
						onChange={(val) => {
							setOtp(val)
							if (phoneError) setPhoneError(null)
						}}
					/>

					<button
						type="submit"
						disabled={busy || otp.length !== 6}
						className={`w-full h-11 px-5 ${PORTAL_BTN_YELLOW}`}
					>
						{otpConfirming ? "Verifying…" : "Verify & Continue"}
					</button>

					<div className="flex items-center justify-between gap-2 text-xs font-bold">
						<button
							type="button"
							disabled={busy}
							onClick={() => {
								clearFirebasePhoneOtp()
								setOtpSentTo(null)
								setOtp("")
								setPhoneError(null)
							}}
							className="text-black/65 hover:text-black underline cursor-pointer disabled:opacity-50"
						>
							Change number
						</button>
						<button
							type="button"
							disabled={busy || resendWait > 0}
							onClick={() => void handleSendPhoneOtp()}
							className={`px-3 py-1 text-[11px] ${PORTAL_BTN_WHITE}`}
						>
							{resendWait > 0 ? `Resend in ${resendWait}s` : "Resend OTP"}
						</button>
					</div>
				</form>
			)}

			{phoneError && (
				<div className="rounded-xl bg-red-50 border-[2px] border-black px-3 py-2 flex items-start gap-2 animate-pop-in">
					<Icon as={DangerTriangleSvg} size="xs" color="brand" className="mt-0.5 shrink-0" />
					<p className="text-xs font-black text-[#EE2C2C]">{phoneError}</p>
				</div>
			)}
		</div>
	)

	return (
		<div
			className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
			onClick={(e) => {
				if (e.target === e.currentTarget && !busy) onClose()
			}}
		>
			<div id="ticketed-auth-recaptcha" />
			<div
				role="dialog"
				aria-modal="true"
				aria-labelledby="ticket-signin-title"
				className={`w-full max-w-md max-h-[90dvh] overflow-y-auto ${PORTAL_CARD} p-5 sm:p-8 space-y-5 animate-pop-in`}
			>
				<div className="flex items-start justify-between gap-3">
					<div className="space-y-1.5">
						<span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#16A34A] border-[2px] border-black text-white text-[10px] font-black uppercase tracking-wider">
							<Icon as={ShieldCheckSvg} size="xs" color="inverse" />
							Verified Access
						</span>
						<h2
							id="ticket-signin-title"
							className="font-heading text-2xl font-black text-black leading-tight"
						>
							Sign in to <span className="text-[#EE2C2C]">continue</span>
						</h2>
						<p className="text-sm font-semibold text-black/60 leading-relaxed">
							One-time account setup — works across all Meetday events and stays signed in.
						</p>
					</div>

					<button
						type="button"
						disabled={busy}
						onClick={onClose}
						aria-label="Close sign in dialog"
						className="size-9 rounded-xl border-[2px] border-black bg-white hover:bg-slate-100 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-50"
					>
						<Icon as={CloseSvg} size="sm" color="primary" />
					</button>
				</div>

				{externalError && (
					<div className="rounded-2xl bg-red-50 border-[2px] border-black px-3.5 py-2.5 flex items-start gap-2 animate-pop-in">
						<Icon as={DangerTriangleSvg} size="xs" color="brand" className="mt-0.5 shrink-0" />
						<p className="text-xs font-black text-[#EE2C2C]">{externalError}</p>
					</div>
				)}

				{lastAuth?.method === "phone" ? (
					<>
						{renderPhoneSection()}
						<div className="flex items-center gap-3">
							<span className="h-px flex-1 bg-black/15" />
							<span className="text-[11px] font-black uppercase tracking-wider text-black/45">or</span>
							<span className="h-px flex-1 bg-black/15" />
						</div>
						{renderGoogleSection()}
					</>
				) : (
					<>
						{renderGoogleSection()}
						<div className="flex items-center gap-3">
							<span className="h-px flex-1 bg-black/15" />
							<span className="text-[11px] font-black uppercase tracking-wider text-black/45">or</span>
							<span className="h-px flex-1 bg-black/15" />
						</div>
						{renderPhoneSection()}
					</>
				)}

				<p className="text-xs font-semibold text-black/50 leading-relaxed text-center">
					Your community code and ticket selections stay saved while you sign in.
				</p>
			</div>
		</div>
	)
}
