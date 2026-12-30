"use client"

import { Icon } from "@/components/ui/Icon"
import TicketSvg from "@/icons/filled/ticket.svg"
import type { TicketedEligibleCoupon, TicketedEventTier } from "@/lib/ticketedEventsApi"
import {
	formatCouponDiscountLabel,
	formatInr,
	type EvaluatedCouponMatch,
	type LockedCouponHint,
} from "./ticketedFormatters"
import { PORTAL_BTN_YELLOW, PORTAL_CARD } from "./ticketedPortalStyles"

interface CouponDiscountSummaryRowProps {
	couponCode: string | null | undefined
	couponMeta?: TicketedEligibleCoupon | null
	discountAmount: number
	animate?: boolean
}

export function CouponDiscountSummaryRow({
	couponCode,
	couponMeta = null,
	discountAmount,
	animate = false,
}: CouponDiscountSummaryRowProps) {
	return (
		<div
			className={`flex items-start justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-300 px-3 py-2 text-[#15803D] font-bold${
				animate ? " animate-pop-in" : ""
			}`}
		>
			<div className="min-w-0 space-y-0.5">
				<div className="flex flex-wrap items-center gap-1.5">
					<span>Coupon Discount</span>
					{couponCode && (
						<span className="font-mono text-[11px] font-black uppercase px-1.5 py-0.5 rounded bg-white border border-black/30 text-black">
							{couponCode}
						</span>
					)}
				</div>
				{couponMeta && (
					<p className="text-[11px] font-semibold text-emerald-800/80">
						{formatCouponDiscountLabel(couponMeta)}
						{couponMeta.description ? ` · ${couponMeta.description}` : ""}
					</p>
				)}
			</div>
			<span className="font-black tabular-nums shrink-0">−{formatInr(discountAmount)}</span>
		</div>
	)
}

interface SelectedLineItem {
	tier: TicketedEventTier
	quantity: number
}

interface TicketedOrderSummaryRailProps {
	selectedItems: SelectedLineItem[]
	totalSelected: number
	estimatedSubtotal: number
	activeCoupon?: EvaluatedCouponMatch | null
	nextLockedCoupon?: LockedCouponHint | null
	isComplimentary?: boolean
	loadingTiers: boolean
	onContinue: () => void
}

export function TicketedOrderSummaryRail({
	selectedItems,
	totalSelected,
	estimatedSubtotal,
	activeCoupon = null,
	nextLockedCoupon = null,
	isComplimentary = false,
	loadingTiers,
	onContinue,
}: TicketedOrderSummaryRailProps) {
	const hasSelection = totalSelected > 0
	const allFree = hasSelection && selectedItems.every((i) => i.tier.isFree || i.tier.price === 0)
	const effectiveSubtotal = isComplimentary
		? 0
		: activeCoupon
			? activeCoupon.discountedSubtotal
			: estimatedSubtotal
	const isFinalFree = hasSelection && (isComplimentary || allFree || effectiveSubtotal === 0)

	const checkoutButton = (
		<button
			type="button"
			disabled={!hasSelection || loadingTiers}
			onClick={onContinue}
			className={`w-full h-13 px-6 ${PORTAL_BTN_YELLOW}`}
		>
			<span>{hasSelection ? "Proceed to Checkout" : "Select Tickets First"}</span>
			{hasSelection && <span className="text-base font-bold">➔</span>}
		</button>
	)

	return (
		<div className="space-y-4 lg:sticky lg:top-6">
			<div className={`${PORTAL_CARD} p-4 sm:p-7 flex flex-col gap-5`}>
			{/* Header */}
			<div className="flex items-center justify-between gap-2">
				<h2 className="font-heading text-xl font-black text-black">Order Summary</h2>
				<span className="bg-[#1E1B4B] text-white text-[10px] font-black px-3 py-1 rounded-lg uppercase tracking-wider">
					{totalSelected} Ticket{totalSelected === 1 ? "" : "s"}
				</span>
			</div>

			{/* Selected items */}
			<div className="flex flex-col gap-3">
				{!hasSelection ? (
					<div className="rounded-2xl border-[2px] border-dashed border-black/25 bg-slate-50 px-5 py-7 text-center">
						<p className="text-sm font-black text-black/60">No tickets selected yet</p>
						<p className="text-xs font-semibold text-black/45 mt-1">
							Select tickets to continue.
						</p>
					</div>
				) : (
					selectedItems.map(({ tier, quantity }) => (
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
										{isComplimentary || tier.isFree || tier.price === 0 ? (
											<span className="text-[10px] font-black text-white bg-[#16A34A] border border-black px-2 py-0.5 rounded-full">
												FREE
											</span>
										) : (
											formatInr(tier.price * quantity)
										)}
									</span>
								</div>
								<span className="text-xs font-semibold text-black/55 tabular-nums">
									{quantity} × {isComplimentary || tier.isFree || tier.price === 0 ? "Free" : formatInr(tier.price)}
								</span>
							</div>
						</div>
					))
				)}
			</div>

			{hasSelection && !isComplimentary && !activeCoupon && nextLockedCoupon && (
				<div className="rounded-2xl border-[2px] border-dashed border-black/30 bg-amber-50/70 px-3.5 py-2 text-[11px] font-bold text-amber-900">
					Add items worth <span className="font-black">{formatInr(nextLockedCoupon.shortfall)}</span> more to unlock{" "}
					<span className="font-mono font-black">{nextLockedCoupon.coupon.code}</span> (
					{formatCouponDiscountLabel(nextLockedCoupon.coupon)})
				</div>
			)}

			<div className="border-t-2 border-black/10 pt-4 space-y-2.5 text-sm">
				{hasSelection && isComplimentary && estimatedSubtotal > 0 && (
					<>
						<div className="flex items-center justify-between text-black/65 font-semibold">
							<span>Base Price</span>
							<span className="font-black text-black/50 line-through tabular-nums">
								{formatInr(estimatedSubtotal)}
							</span>
						</div>
						<div className="flex items-center justify-between text-emerald-700 font-bold">
							<span>Partner Pass (100% Off)</span>
							<span className="tabular-nums">-{formatInr(estimatedSubtotal)}</span>
						</div>
					</>
				)}
				{hasSelection && !isComplimentary && activeCoupon && (
					<>
						<div className="flex items-center justify-between text-black/65 font-semibold">
							<span>Base Price</span>
							<span className="font-black text-black tabular-nums">
								{formatInr(estimatedSubtotal)}
							</span>
						</div>
						<CouponDiscountSummaryRow
							couponCode={activeCoupon.coupon.code}
							couponMeta={activeCoupon.coupon}
							discountAmount={activeCoupon.discountAmount}
							animate
						/>
					</>
				)}
				<div
					className={`flex items-baseline justify-between gap-2${
						hasSelection && (activeCoupon || (isComplimentary && estimatedSubtotal > 0))
							? " pt-2.5 border-t-2 border-black/10"
							: ""
					}`}
				>
					<div>
						<span className="block text-sm font-black uppercase tracking-wider text-black">
							{activeCoupon || isComplimentary ? "Total" : "Subtotal"}
						</span>
						{hasSelection && !isFinalFree && (
							<span className="block text-[10px] font-bold text-black/45">
								+ Base fee &amp; GST at checkout
							</span>
						)}
					</div>
					<span className="font-heading text-3xl font-black text-[#EE2C2C] tabular-nums">
						{!hasSelection ? "₹0" : isFinalFree ? "Free" : formatInr(effectiveSubtotal)}
					</span>
				</div>
			</div>

				<div className="hidden lg:block">{checkoutButton}</div>
			</div>

			{/* Mobile separate CTA below Order Summary card (matches checkout page layout) */}
			<div className="lg:hidden">{checkoutButton}</div>
		</div>
	)
}
