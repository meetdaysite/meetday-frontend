"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { toast } from "sonner"
import { OtpInput } from "@/components/auth/OtpInput"
import { Icon } from "@/components/ui/Icon"
import CheckCircleSvg from "@/icons/filled/check-circle.svg"
import DangerTriangleSvg from "@/icons/outlined/danger-triangle.svg"
import TicketSaleSvg from "@/icons/filled/ticket-sale.svg"
import TicketSvg from "@/icons/filled/ticket.svg"
import {
	sendTicketedEmailOtp,
	verifyTicketedEmailOtp,
	verifyTicketedPhoneProof,
} from "@/lib/api"
import { formatE164Phone, isValidPhoneInput, type Country } from "@/lib/countries"
import { getApiErrorMessage } from "@/lib/errors"
import { useAuthStore } from "@/store/authStore"
import type {
	CreatedTicketedOrder,
	TicketedEventTicketsResponse,
	TicketedEventTier,
	TicketedOrderQuote,
} from "@/lib/ticketedEventsApi"
import { formatInr } from "./ticketedFormatters"
import { CouponDiscountSummaryRow } from "./TicketedOrderSummaryRail"
import { TicketedPhoneInput } from "./TicketedPhoneInput"
import {
	PORTAL_BTN_WHITE,
	PORTAL_BTN_YELLOW,
	PORTAL_CARD,
	PORTAL_INPUT,
} from "./ticketedPortalStyles"

interface SelectedItem {
	tier: TicketedEventTier
	quantity: number
}

interface TicketedCheckoutPanelProps {
	ticketsData: TicketedEventTicketsResponse
	verifiedCommunityCode: string
	selectedItems: SelectedItem[]
	buyerEmail: string
	emailVerified: boolean
	buyerName: string
	phoneCountry: Country
	phoneNationalNumber: string
	phoneVerified: boolean
	couponInput: string
	appliedCoupon: string | null
	couponLoading: boolean
	couponError: string | null
	quote: TicketedOrderQuote | null
	quoteLoading: boolean
	quoteError: string | null
	formError: string | null
	paymentError: string | null
	pendingOrder: CreatedTicketedOrder | null
	submitting: boolean
	onBackToBrowse: () => void
	onBuyerEmailChange: (value: string) => void
	onBuyerNameChange: (value: string) => void
	onPhoneCountryChange: (country: Country) => void
	onPhoneNumberChange: (digits: string) => void
	onContactVerified: (patch?: {
		verifiedEmail?: string
		verifiedPhone?: string
		fullName?: string | null
	}) => Promise<void>
	onCouponInputChange: (value: string) => void
	onApplyCoupon: (e: React.FormEvent) => void
	onSelectCoupon: (code: string) => void
	onRemoveCoupon: () => void
	onRetryQuote: () => void
	onPaySubmit: (e: React.FormEvent) => void
}

export function TicketedCheckoutPanel({
	ticketsData,
	verifiedCommunityCode,
	selectedItems,
	buyerEmail,
	emailVerified,
	buyerName,
	phoneCountry,
	phoneNationalNumber,
	phoneVerified,
	couponInput,
	appliedCoupon,
	couponLoading,
	couponError,
	quote,
	quoteLoading,
	quoteError,
	formError,
	paymentError,
	pendingOrder,
	submitting,
	onBackToBrowse,
	onBuyerEmailChange,
	onBuyerNameChange,
	onPhoneCountryChange,
	onPhoneNumberChange,
	onContactVerified,
	onCouponInputChange,
	onApplyCoupon,
	onSelectCoupon,
	onRemoveCoupon,
	onRetryQuote,
	onPaySubmit,
}: TicketedCheckoutPanelProps) {
	const sendTicketedPhoneProofOtp = useAuthStore((s) => s.sendTicketedPhoneProofOtp)
	const confirmTicketedPhoneProofOtp = useAuthStore((s) => s.confirmTicketedPhoneProofOtp)
	const clearTicketedPhoneProofOtp = useAuthStore((s) => s.clearTicketedPhoneProofOtp)

	const [phoneSending, setPhoneSending] = useState(false)
	const [phoneOtpSentTo, setPhoneOtpSentTo] = useState<string | null>(null)
	const [phoneOtp, setPhoneOtp] = useState("")
	const [phoneConfirming, setPhoneConfirming] = useState(false)
	const [phoneVerifyError, setPhoneVerifyError] = useState<string | null>(null)
	const [phoneResendWait, setPhoneResendWait] = useState(0)

	const [emailSending, setEmailSending] = useState(false)
	const [emailOtpSentTo, setEmailOtpSentTo] = useState<string | null>(null)
	const [emailOtp, setEmailOtp] = useState("")
	const [emailConfirming, setEmailConfirming] = useState(false)
	const [emailVerifyError, setEmailVerifyError] = useState<string | null>(null)
	const [emailResendWait, setEmailResendWait] = useState(0)

	useEffect(() => {
		if (phoneResendWait <= 0) return
		const t = window.setInterval(() => setPhoneResendWait((v) => (v <= 1 ? 0 : v - 1)), 1000)
		return () => window.clearInterval(t)
	}, [phoneResendWait])

	useEffect(() => {
		if (emailResendWait <= 0) return
		const t = window.setInterval(() => setEmailResendWait((v) => (v <= 1 ? 0 : v - 1)), 1000)
		return () => window.clearInterval(t)
	}, [emailResendWait])

	useEffect(() => {
		if (phoneVerified) {
			setPhoneOtpSentTo(null)
			setPhoneOtp("")
			setPhoneVerifyError(null)
			clearTicketedPhoneProofOtp()
		}
	}, [phoneVerified, clearTicketedPhoneProofOtp])

	useEffect(() => {
		if (emailVerified) {
			setEmailOtpSentTo(null)
			setEmailOtp("")
			setEmailVerifyError(null)
		}
	}, [emailVerified])

	async function handleSendPhoneVerifyOtp() {
		setPhoneVerifyError(null)
		if (!isValidPhoneInput(phoneCountry.dialCode, phoneNationalNumber)) {
			setPhoneVerifyError(
				phoneCountry.dialCode === "+91"
					? "Enter a valid 10-digit Indian mobile number."
					: "Enter a valid phone number for the selected country.",
			)
			return
		}
		const e164 = formatE164Phone(phoneCountry.dialCode, phoneNationalNumber)
		setPhoneSending(true)
		try {
			await sendTicketedPhoneProofOtp(e164, "ticketed-checkout-recaptcha")
			setPhoneOtpSentTo(e164)
			setPhoneOtp("")
			setPhoneResendWait(45)
			toast.info(`Verification OTP sent to ${e164}`)
		} catch (err) {
			setPhoneVerifyError(err instanceof Error ? err.message : "Could not send phone OTP.")
		} finally {
			setPhoneSending(false)
		}
	}

	async function handleConfirmPhoneVerifyOtp() {
		if (phoneOtp.length !== 6) {
			setPhoneVerifyError("Enter the 6-digit OTP sent to your phone.")
			return
		}
		setPhoneVerifyError(null)
		setPhoneConfirming(true)
		try {
			const { phoneProofToken } = await confirmTicketedPhoneProofOtp(phoneOtp)
			const verified = await verifyTicketedPhoneProof({
				phoneProofToken,
				fullName: buyerName.trim() || undefined,
			})
			await onContactVerified({
				verifiedPhone: verified.verifiedPhone,
				fullName: verified.fullName,
			})
			toast.success("Phone number verified!")
		} catch (err) {
			setPhoneVerifyError(getApiErrorMessage(err))
		} finally {
			setPhoneConfirming(false)
		}
	}

	async function handleSendEmailVerifyOtp() {
		setEmailVerifyError(null)
		const normalized = buyerEmail.trim().toLowerCase()
		if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
			setEmailVerifyError("Enter a valid email address first.")
			return
		}
		setEmailSending(true)
		try {
			const res = await sendTicketedEmailOtp(normalized)
			setEmailOtpSentTo(normalized)
			setEmailOtp("")
			setEmailResendWait(res.cooldownSeconds ?? 45)
			toast.info(`Verification code emailed to ${normalized}`)
		} catch (err) {
			setEmailVerifyError(getApiErrorMessage(err))
		} finally {
			setEmailSending(false)
		}
	}

	async function handleConfirmEmailVerifyOtp() {
		if (!emailOtpSentTo) return
		if (emailOtp.length !== 6) {
			setEmailVerifyError("Enter the 6-digit code sent to your email.")
			return
		}
		setEmailVerifyError(null)
		setEmailConfirming(true)
		try {
			const verified = await verifyTicketedEmailOtp({
				email: emailOtpSentTo,
				otp: emailOtp,
				fullName: buyerName.trim() || undefined,
			})
			await onContactVerified({
				verifiedEmail: verified.verifiedEmail,
				fullName: verified.fullName,
			})
			toast.success("Email address verified!")
		} catch (err) {
			setEmailVerifyError(getApiErrorMessage(err))
		} finally {
			setEmailConfirming(false)
		}
	}

	const contactsVerified = emailVerified && phoneVerified
	const totalTickets = selectedItems.reduce((sum, i) => sum + i.quantity, 0)
	const cartSubtotal =
		quote?.subtotal ??
		selectedItems.reduce((sum, item) => sum + item.tier.price * item.quantity, 0)

	const ctaLabel = submitting
		? "Processing…"
		: !contactsVerified
			? !emailVerified && !phoneVerified
				? "Verify Email & Phone to Pay"
				: !phoneVerified
					? "Verify Phone to Pay"
					: "Verify Email to Pay"
			: !quote
				? quoteError
					? "Unable to Compute Total"
					: "Calculating…"
				: quote.totalAmount === 0
					? "Confirm Free Tickets"
					: pendingOrder
						? `Retry Payment · ${formatInr(quote.totalAmount)}`
						: `Pay ${formatInr(quote.totalAmount)}`

	const renderSummaryBreakdown = () => (
		<div className={`${PORTAL_CARD} p-4 sm:p-7 flex flex-col gap-5`}>
			<div className="space-y-4 sm:space-y-5">
				<div className="flex items-center justify-between gap-2">
					<h3 className="font-heading text-xl font-black text-black">Order Summary</h3>
					<span className="bg-[#1E1B4B] text-white text-[10px] font-black px-3 py-1 rounded-lg uppercase tracking-wider">
						{totalTickets} Ticket{totalTickets === 1 ? "" : "s"}
					</span>
				</div>

				{/* Selected items */}
				<div className="space-y-3">
					{selectedItems.map(({ tier, quantity }) => (
						<div
							key={tier.id}
							className="flex items-start gap-3 rounded-2xl border-[2px] border-black/15 bg-slate-50 px-4 py-3"
						>
							<div className="size-9 rounded-xl bg-[#EE2C2C] border border-black flex items-center justify-center shrink-0">
								<Icon as={TicketSvg} size="sm" color="inverse" />
							</div>
							<div className="flex-1 min-w-0 leading-tight">
								<div className="flex items-start justify-between gap-2">
									<span className="text-sm font-black text-black truncate">{tier.name}</span>
									<span className="text-sm font-black text-black shrink-0 tabular-nums">
										{tier.price === 0 ? "Free" : formatInr(tier.price * quantity)}
									</span>
								</div>
								<span className="text-xs font-semibold text-black/55 tabular-nums">
									{quantity} × {tier.price === 0 ? "Free" : formatInr(tier.price)}
								</span>
							</div>
						</div>
					))}
				</div>
			</div>

			<div className="space-y-4">
				<div className="border-t-2 border-black/10 pt-4 space-y-2.5 text-sm">
				{quoteLoading ? (
					<div className="space-y-2 py-2 animate-pulse">
						<div className="h-4 w-3/4 rounded bg-black/10" />
						<div className="h-6 w-1/2 rounded bg-black/10" />
					</div>
				) : !quote ? (
					quoteError ? (
						<div className="rounded-2xl bg-red-50 border-[2px] border-black p-4 flex flex-col gap-3">
							<p className="text-xs font-black text-[#EE2C2C]">{quoteError}</p>
							<button
								type="button"
								onClick={onRetryQuote}
								className={`px-4 py-2 ${PORTAL_BTN_WHITE}`}
							>
								Retry Calculation
							</button>
						</div>
					) : (
						<p className="text-xs font-semibold text-black/45">Preparing order summary…</p>
					)
				) : (
					<>
						<div className="flex items-center justify-between text-black/65 font-semibold">
							<span>Base Price</span>
							<span className="font-black text-black tabular-nums">
								{formatInr(quote.subtotal)}
							</span>
						</div>
						{quote.discountAmount > 0 && (
							<CouponDiscountSummaryRow
								couponCode={quote.couponCode}
								couponMeta={
									(ticketsData.availableCoupons ?? []).find(
										(c) => c.code === quote.couponCode,
									) ?? null
								}
								discountAmount={quote.discountAmount}
							/>
						)}
						{quote.platformFee > 0 && (
							<div className="flex items-center justify-between text-black/65 font-semibold">
								<span>Base Fee (5%)</span>
								<span className="font-black text-black tabular-nums">
									{formatInr(quote.platformFee)}
								</span>
							</div>
						)}
						{quote.taxAmount > 0 && (
							<div className="flex items-center justify-between text-black/65 font-semibold">
								<span>GST on Base Fee (18%)</span>
								<span className="font-black text-black tabular-nums">
									{formatInr(quote.taxAmount)}
								</span>
							</div>
						)}
						<div className="flex items-baseline justify-between pt-3 border-t-2 border-black/10">
							<div>
								<span className="block text-sm font-black uppercase tracking-wider text-black">
									Total Amount
								</span>
								<span className="block text-[11px] font-bold text-black/45">
									Amount Payable
								</span>
							</div>
							<span className="font-heading text-2xl sm:text-3xl font-black text-[#EE2C2C] tabular-nums">
								{quote.totalAmount === 0 ? "Free" : formatInr(quote.totalAmount)}
							</span>
						</div>
					</>
				)}
			</div>

				{/* Desktop Pay CTA inside sticky rail */}
				<div className="hidden lg:block pt-1">
					<button
						type="submit"
						form="ticketed-checkout-form"
						disabled={submitting || quoteLoading || !quote || !contactsVerified}
						className={`w-full h-13 px-6 ${PORTAL_BTN_YELLOW}`}
					>
						<span>{ctaLabel}</span>
						{!submitting && quote && contactsVerified && <span className="text-base font-bold">➔</span>}
					</button>
				</div>

				<div className="flex items-center justify-center gap-2 pt-1">
					<span className="text-xs font-bold text-black/50">Secured by</span>
					<Image src="/assets/razorpay-logo.svg" alt="Razorpay" width={78} height={11} />
				</div>
			</div>
		</div>
	)

	return (
		<div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 lg:items-start animate-enter-up">
			{/* Left Column: Buyer Details + Purple Promo Card */}
			<div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-6">
				{/* Buyer Details Card */}
				<form
					id="ticketed-checkout-form"
					onSubmit={onPaySubmit}
					className={`${PORTAL_CARD} p-4 sm:p-8 flex flex-col gap-5 sm:gap-6`}
				>
					<div className="space-y-5 sm:space-y-6">
						<div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black/10 pb-3.5 sm:pb-4">
							<h2 className="font-heading text-xl sm:text-3xl font-black text-black">
								Complete your <span className="text-[#EE2C2C]">booking</span>
							</h2>
							<button
								type="button"
								disabled={submitting}
								onClick={onBackToBrowse}
								className={`h-10 sm:h-11 px-4 sm:px-5 shrink-0 ${PORTAL_BTN_YELLOW}`}
							>
								Edit Tickets
							</button>
						</div>

					<div id="ticketed-checkout-recaptcha" />
					<div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
						<div className="space-y-1.5">
							<div className="flex items-center justify-between gap-2">
								<label
									htmlFor="buyer-email-input"
									className="text-xs font-black uppercase tracking-wider text-black"
								>
									{emailVerified ? "Verified Email" : "Email Address *"}
								</label>
								{emailVerified ? (
									<span className="px-2 py-0.5 rounded-full bg-[#16A34A] border border-black text-[9px] font-black uppercase tracking-wider text-white">
										Verified
									</span>
								) : (
									<span className="px-2 py-0.5 rounded-full bg-[#FFC940] border border-black text-[9px] font-black uppercase tracking-wider text-black">
										OTP Required
									</span>
								)}
							</div>
							{emailVerified ? (
								<input
									id="buyer-email-input"
									type="email"
									readOnly
									disabled
									value={buyerEmail}
									className={PORTAL_INPUT}
								/>
							) : (
								<div className="flex flex-col sm:flex-row gap-2">
									<input
										id="buyer-email-input"
										type="email"
										autoComplete="email"
										required
										disabled={submitting || emailSending || emailConfirming || Boolean(emailOtpSentTo)}
										value={buyerEmail}
										onChange={(e) => {
											onBuyerEmailChange(e.target.value)
											if (emailVerifyError) setEmailVerifyError(null)
										}}
										placeholder="you@example.com"
										className={`${PORTAL_INPUT} flex-1 min-w-0`}
									/>
									{!emailOtpSentTo && (
										<button
											type="button"
											disabled={submitting || emailSending || !buyerEmail.trim()}
											onClick={() => void handleSendEmailVerifyOtp()}
											className={`h-11 px-4 shrink-0 ${PORTAL_BTN_YELLOW}`}
										>
											{emailSending ? "Sending…" : "Verify"}
										</button>
									)}
								</div>
							)}

							{!emailVerified && emailOtpSentTo && (
								<div className="mt-2 rounded-2xl border-[2px] border-black bg-amber-50 p-3.5 space-y-2.5 animate-pop-in">
									<p className="text-[11px] font-bold text-black/75">
										Enter 6-digit OTP sent to{" "}
										<span className="font-mono font-black text-black">{emailOtpSentTo}</span>
									</p>
									<OtpInput
										value={emailOtp}
										onChange={(val) => {
											setEmailOtp(val)
											if (emailVerifyError) setEmailVerifyError(null)
										}}
									/>
									<div className="flex flex-wrap items-center gap-2">
										<button
											type="button"
											disabled={emailConfirming || emailOtp.length !== 6}
											onClick={() => void handleConfirmEmailVerifyOtp()}
											className={`h-9 px-4 text-xs ${PORTAL_BTN_YELLOW}`}
										>
											{emailConfirming ? "Verifying…" : "Confirm Email"}
										</button>
										<button
											type="button"
											disabled={emailConfirming || emailSending || emailResendWait > 0}
											onClick={() => void handleSendEmailVerifyOtp()}
											className={`h-9 px-3 text-[11px] ${PORTAL_BTN_WHITE}`}
										>
											{emailResendWait > 0 ? `Resend ${emailResendWait}s` : "Resend"}
										</button>
										<button
											type="button"
											disabled={emailConfirming || emailSending}
											onClick={() => {
												setEmailOtpSentTo(null)
												setEmailOtp("")
												setEmailVerifyError(null)
											}}
											className="text-[11px] font-bold text-black/60 hover:text-black underline cursor-pointer"
										>
											Change
										</button>
									</div>
								</div>
							)}

							{!emailVerified && emailVerifyError && (
								<div className="rounded-xl bg-red-50 border-[2px] border-black px-3 py-2 text-xs font-black text-[#EE2C2C] animate-pop-in">
									{emailVerifyError}
								</div>
							)}
						</div>

						<div className="space-y-1.5">
							<label className="block text-xs font-black uppercase tracking-wider text-black">
								{ticketsData.isPartner || ticketsData.isComplimentary ? "Partner Name" : "Community Code"}
							</label>
							<input
								type="text"
								readOnly
								disabled
								value={
									ticketsData.isPartner || ticketsData.isComplimentary
										? ticketsData.communityName
										: verifiedCommunityCode || ticketsData.communityName
								}
								className={`${PORTAL_INPUT} ${
									ticketsData.isPartner || ticketsData.isComplimentary
										? "font-bold"
										: "font-mono font-black tracking-wider"
								}`}
							/>
						</div>
					</div>

					<div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
						<div className="space-y-1.5">
							<label
								htmlFor="buyer-name-input"
								className="block text-xs font-black uppercase tracking-wider text-black"
							>
								Full Name *
							</label>
							<input
								id="buyer-name-input"
								type="text"
								autoComplete="name"
								enterKeyHint="next"
								required
								disabled={submitting}
								value={buyerName}
								onChange={(e) => onBuyerNameChange(e.target.value)}
								placeholder="Your full name"
								className={PORTAL_INPUT}
							/>
						</div>

						<div className="space-y-1.5">
							<div className="flex items-center justify-between gap-2">
								<label
									htmlFor="buyer-phone-input"
									className="text-xs font-black uppercase tracking-wider text-black"
								>
									{phoneVerified ? "Verified Phone" : "Phone Number *"}
								</label>
								{phoneVerified ? (
									<span className="px-2 py-0.5 rounded-full bg-[#16A34A] border border-black text-[9px] font-black uppercase tracking-wider text-white">
										Verified
									</span>
								) : (
									<span className="px-2 py-0.5 rounded-full bg-[#FFC940] border border-black text-[9px] font-black uppercase tracking-wider text-black">
										OTP Required
									</span>
								)}
							</div>

							<div className="flex flex-col sm:flex-row gap-2">
								<div className="flex-1 min-w-0">
									<TicketedPhoneInput
										id="buyer-phone-input"
										country={phoneCountry}
										nationalNumber={phoneNationalNumber}
										verified={phoneVerified}
										disabled={phoneVerified || submitting || phoneSending || phoneConfirming || Boolean(phoneOtpSentTo)}
										onCountryChange={(c) => {
											onPhoneCountryChange(c)
											if (phoneVerifyError) setPhoneVerifyError(null)
										}}
										onNumberChange={(digits) => {
											onPhoneNumberChange(digits)
											if (phoneVerifyError) setPhoneVerifyError(null)
										}}
									/>
								</div>
								{!phoneVerified && !phoneOtpSentTo && (
									<button
										type="button"
										disabled={submitting || phoneSending || !isValidPhoneInput(phoneCountry.dialCode, phoneNationalNumber)}
										onClick={() => void handleSendPhoneVerifyOtp()}
										className={`h-11 px-4 shrink-0 ${PORTAL_BTN_YELLOW}`}
									>
										{phoneSending ? "Sending…" : "Verify"}
									</button>
								)}
							</div>

							{!phoneVerified && !phoneOtpSentTo && !phoneVerifyError && phoneNationalNumber.length > 0 && !isValidPhoneInput(phoneCountry.dialCode, phoneNationalNumber) && (
								<p className="text-[11px] font-bold text-black/55">
									{phoneCountry.dialCode === "+91"
										? "Enter a 10-digit Indian mobile number."
										: "Enter a valid phone number for the selected country."}
								</p>
							)}

							{!phoneVerified && phoneOtpSentTo && (
								<div className="mt-2 rounded-2xl border-[2px] border-black bg-amber-50 p-3.5 space-y-2.5 animate-pop-in">
									<p className="text-[11px] font-bold text-black/75">
										Enter 6-digit OTP sent to{" "}
										<span className="font-mono font-black text-black">{phoneOtpSentTo}</span>
									</p>
									<OtpInput
										value={phoneOtp}
										onChange={(val) => {
											setPhoneOtp(val)
											if (phoneVerifyError) setPhoneVerifyError(null)
										}}
									/>
									<div className="flex flex-wrap items-center gap-2">
										<button
											type="button"
											disabled={phoneConfirming || phoneOtp.length !== 6}
											onClick={() => void handleConfirmPhoneVerifyOtp()}
											className={`h-9 px-4 text-xs ${PORTAL_BTN_YELLOW}`}
										>
											{phoneConfirming ? "Verifying…" : "Confirm Phone"}
										</button>
										<button
											type="button"
											disabled={phoneConfirming || phoneSending || phoneResendWait > 0}
											onClick={() => void handleSendPhoneVerifyOtp()}
											className={`h-9 px-3 text-[11px] ${PORTAL_BTN_WHITE}`}
										>
											{phoneResendWait > 0 ? `Resend ${phoneResendWait}s` : "Resend"}
										</button>
										<button
											type="button"
											disabled={phoneConfirming || phoneSending}
											onClick={() => {
												clearTicketedPhoneProofOtp()
												setPhoneOtpSentTo(null)
												setPhoneOtp("")
												setPhoneVerifyError(null)
											}}
											className="text-[11px] font-bold text-black/60 hover:text-black underline cursor-pointer"
										>
											Change
										</button>
									</div>
								</div>
							)}

							{!phoneVerified && phoneVerifyError && (
								<div className="rounded-xl bg-red-50 border-[2px] border-black px-3 py-2 text-xs font-black text-[#EE2C2C] animate-pop-in">
									{phoneVerifyError}
								</div>
							)}
						</div>
					</div>

					{formError && (
						<div className="rounded-2xl bg-red-50 border-[2px] border-black px-4 py-3 flex items-start gap-2.5 animate-pop-in">
							<Icon as={DangerTriangleSvg} size="sm" color="brand" className="mt-0.5 shrink-0" />
							<p className="text-xs font-black text-[#EE2C2C]">{formError}</p>
						</div>
					)}

					{paymentError && (
						<div className="rounded-2xl bg-[#FFF3CD] border-[2px] border-black px-4 py-3 flex items-start gap-2.5 animate-pop-in">
							<Icon as={DangerTriangleSvg} size="sm" color="warning" className="mt-0.5 shrink-0" />
							<p className="text-xs font-black text-amber-900">{paymentError}</p>
						</div>
					)}
					</div>
				</form>

				{/* Purple Promo / Coupon Card */}
				<form
					onSubmit={onApplyCoupon}
					className="shrink-0 border-[3px] border-black bg-purple-100 rounded-[22px] sm:rounded-[24px] p-4 sm:p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col sm:flex-row items-stretch sm:items-start gap-3 sm:gap-4"
				>
					<div className="hidden sm:flex size-11 shrink-0 rounded-xl bg-[#6C32D1] border-[2px] border-black items-center justify-center">
						<Icon as={TicketSaleSvg} size="md" color="inverse" />
					</div>
					<div className="flex-1 min-w-0 space-y-3">
						<div className="flex items-center gap-2.5 sm:block">
							<div className="sm:hidden size-9 shrink-0 rounded-xl bg-[#6C32D1] border-[2px] border-black flex items-center justify-center">
								<Icon as={TicketSaleSvg} size="sm" color="inverse" />
							</div>
							<div className="min-w-0">
								<p className="font-heading text-base font-black text-black">Have a coupon code?</p>
								<p className="text-xs font-semibold text-purple-900/75">
									Optional · Validated for your community
								</p>
							</div>
						</div>

						<div className="flex items-center gap-2.5 sm:gap-3">
							<input
								type="text"
								enterKeyHint="done"
								disabled={couponLoading || submitting || Boolean(appliedCoupon)}
								value={couponInput}
								onChange={(e) => onCouponInputChange(e.target.value.toUpperCase())}
								placeholder="Enter coupon code"
								className="flex-1 min-w-0 h-11 px-3.5 sm:px-4 rounded-xl border-[2px] border-black bg-white text-black font-mono font-bold text-base sm:text-sm uppercase placeholder:normal-case placeholder:font-sans outline-none focus:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all disabled:bg-purple-50"
							/>
							{appliedCoupon ? (
								<button
									type="button"
									disabled={submitting}
									onClick={onRemoveCoupon}
									className={`h-11 px-5 shrink-0 ${PORTAL_BTN_WHITE}`}
								>
									Remove
								</button>
							) : (
								<button
									type="submit"
									disabled={couponLoading || submitting || !couponInput.trim()}
									className={`h-11 px-5 shrink-0 ${PORTAL_BTN_YELLOW}`}
								>
									{couponLoading ? "Checking…" : "Apply"}
								</button>
							)}
						</div>

						{appliedCoupon && (
							<span className="inline-flex items-center gap-1.5 rounded-full bg-[#16A34A] border-[2px] border-black px-3 py-1 text-xs font-black text-white shadow-[1.5px_1.5px_0px_0px_rgba(0,0,0,1)] animate-pop-in">
								<Icon as={CheckCircleSvg} size="xs" color="inverse" />
								Coupon <span className="font-mono">{appliedCoupon}</span> applied
							</span>
						)}

						{couponError && (
							<div className="rounded-xl bg-red-50 border-[2px] border-black px-3.5 py-2 text-xs font-black text-[#EE2C2C] animate-pop-in">
								{couponError}
							</div>
						)}

						{(ticketsData.availableCoupons ?? []).length > 0 && (
							<div className="pt-1 space-y-2">
								<p className="text-[11px] font-black uppercase tracking-wider text-purple-900/70">
									Available Community Coupons
								</p>
								<div className="space-y-2">
									{(ticketsData.availableCoupons ?? []).map((coupon) => {
										const minAmount = coupon.minOrderValue ?? 0
										const shortfall =
											minAmount > 0
												? Math.max(0, Math.round((minAmount - cartSubtotal) * 100) / 100)
												: 0
										const isUnlocked = shortfall <= 0
										const isApplied = appliedCoupon === coupon.code
										const discountLabel =
											coupon.discountType === "PERCENTAGE"
												? `${coupon.discountValue}% OFF${
														coupon.maxDiscountAmount
															? ` (up to ${formatInr(coupon.maxDiscountAmount)})`
															: ""
													}`
												: `${formatInr(coupon.discountValue)} OFF`
										const disabled = !isUnlocked || couponLoading || submitting || isApplied

										return (
											<button
												key={coupon.code}
												type="button"
												disabled={disabled}
												onClick={() => onSelectCoupon(coupon.code)}
												className={`w-full text-left rounded-xl border-[2px] px-3.5 py-2.5 transition-all flex items-center justify-between gap-3 ${
													isApplied
														? "border-black bg-emerald-50 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] animate-pop-in cursor-default"
														: isUnlocked
															? "border-black bg-amber-50/80 hover:bg-[#FFC940]/35 hover:-translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer disabled:opacity-60"
															: "border-dashed border-black/30 bg-neutral-50 text-black/55 cursor-not-allowed"
												}`}
											>
												<div className="min-w-0 space-y-0.5">
													<div className="flex flex-wrap items-center gap-1.5">
														<span className="font-mono text-xs font-black tracking-wide uppercase px-2 py-0.5 rounded-md border border-black/30 bg-white text-black">
															{coupon.code}
														</span>
														<span className="text-xs font-black text-purple-800">
															{discountLabel}
														</span>
													</div>
													<p className="text-[11px] font-bold leading-snug text-black/70">
														{minAmount > 0 ? `Min. cart ${formatInr(minAmount)} · ` : ""}
														{isApplied ? (
															<span className="text-emerald-700 font-black">Applied to your order</span>
														) : isUnlocked ? (
															<span className="text-purple-800 font-black">Tap to apply</span>
														) : (
															<span className="text-amber-800 font-bold">
																Add items worth {formatInr(shortfall)} more to unlock coupon
															</span>
														)}
													</p>
												</div>

												<span
													className={`shrink-0 rounded-full border-[1.5px] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${
														isApplied
															? "border-black bg-[#16A34A] text-white"
															: isUnlocked
																? "border-black bg-[#FFC940] text-black"
																: "border-black/20 bg-neutral-200/80 text-black/50"
													}`}
												>
													{isApplied ? "Applied" : isUnlocked ? "Apply" : "Locked"}
												</span>
											</button>
										)
									})}
								</div>
							</div>
						)}
					</div>
				</form>

				{/* Mobile Summary + Pay Button */}
				<div className="lg:hidden space-y-4">
					{renderSummaryBreakdown()}
					<button
						type="submit"
						form="ticketed-checkout-form"
						disabled={submitting || quoteLoading || !quote || !contactsVerified}
						className={`w-full h-13 px-6 ${PORTAL_BTN_YELLOW}`}
					>
						<span>{ctaLabel}</span>
						{!submitting && quote && contactsVerified && <span className="text-base font-bold">➔</span>}
					</button>
				</div>
			</div>

			{/* Right Column (Desktop sticky rail, compact height) */}
			<aside className="hidden lg:block lg:col-span-5 xl:col-span-4 lg:sticky lg:top-6">
				{renderSummaryBreakdown()}
			</aside>
		</div>
	)
}
