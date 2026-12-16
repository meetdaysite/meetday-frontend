"use client"

import clsx from "clsx"
import { Icon } from "@/components/ui/Icon"
import CheckSvg from "@/icons/outlined/check.svg"
import UsersGroupSvg from "@/icons/filled/users-group-2.svg"
import type { TicketedEventTicketsResponse, TicketedEventTier } from "@/lib/ticketedEventsApi"
import { TicketedOrderSummaryRail } from "./TicketedOrderSummaryRail"
import {
	formatInr,
	type EvaluatedCouponMatch,
	type LockedCouponHint,
} from "./ticketedFormatters"
import {
	PORTAL_BTN_RED,
	PORTAL_BTN_WHITE,
	PORTAL_BTN_YELLOW,
} from "./ticketedPortalStyles"

function parseFeatures(description: string | null): string[] {
	if (!description) return []
	const lines = description
		.split(/\n|•/)
		.map((s) => s.replace(/^[-–—]\s*/, "").trim())
		.filter(Boolean)
	return lines.length > 1 ? lines : []
}

interface TicketedTierSelectorProps {
	ticketsData: TicketedEventTicketsResponse
	quantities: Record<string, number>
	selectedItems: { tier: TicketedEventTier; quantity: number }[]
	totalSelected: number
	effectiveMaxOrder: number
	activeCoupon?: EvaluatedCouponMatch | null
	nextLockedCoupon?: LockedCouponHint | null
	loadingTiers: boolean
	onUpdateQuantity: (tierId: string, delta: number) => void
	onChangeCode: () => void
	onStartPurchase: () => void
}

export function TicketedTierSelector({
	ticketsData,
	quantities,
	selectedItems,
	totalSelected,
	effectiveMaxOrder,
	activeCoupon = null,
	nextLockedCoupon = null,
	loadingTiers,
	onUpdateQuantity,
	onChangeCode,
	onStartPurchase,
}: TicketedTierSelectorProps) {
	const estimatedSubtotal = selectedItems.reduce(
		(sum, item) => sum + item.tier.price * item.quantity,
		0,
	)
	const effectiveSubtotal = activeCoupon ? activeCoupon.discountedSubtotal : estimatedSubtotal

	return (
		<div className="space-y-6 animate-enter-up">
			<div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
				{/* Left Column: Community Ribbon + Spacious Tier Cards */}
				<div className="lg:col-span-7 xl:col-span-8 space-y-6">
					{/* Unlocked Community Strip */}
					<div className="bg-amber-50 border-[3px] border-black rounded-[22px] sm:rounded-[24px] p-4 sm:px-6 sm:py-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-wrap items-center justify-between gap-3 sm:gap-4">
						<div className="flex items-center gap-3 min-w-0">
							<div className="size-10 sm:size-11 rounded-2xl bg-[#FFC940] border-[2px] border-black flex items-center justify-center shrink-0">
								<Icon as={UsersGroupSvg} size="md" color="primary" />
							</div>
							<div className="min-w-0">
								<p className="text-[10px] font-black uppercase tracking-wider text-black/50">
									Community Pass
								</p>
								<p className="font-heading text-base sm:text-lg font-black text-black truncate">
									{ticketsData.communityName}
								</p>
							</div>
						</div>

						<button
							type="button"
							onClick={onChangeCode}
							className={`px-3.5 sm:px-4 py-2 ${PORTAL_BTN_WHITE}`}
						>
							Change Code
						</button>
					</div>

					{/* Section Heading */}
					<div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
						<h2 className="font-heading text-2xl sm:text-3xl font-black text-black">
							Choose your <span className="text-[#EE2C2C]">passes</span>
						</h2>
						<span className="text-xs font-bold text-black/50">
							Max {effectiveMaxOrder} per order
						</span>
					</div>

					{/* Tiers Grid/Stack — static cards (no misleading hover lift on containers) */}
					{ticketsData.tiers.length === 0 ? (
						<div className="border-[3px] border-dashed border-black/30 rounded-[28px] p-12 text-center bg-transparent">
							<p className="font-heading text-lg font-black text-black/45">
								No ticket tiers available right now
							</p>
						</div>
					) : (
						<div className="flex flex-col gap-5">
							{ticketsData.tiers.map((tier) => {
								const qty = quantities[tier.id] ?? 0
								const soldOut = tier.isSoldOut || tier.available <= 0
								const capReachedForMore =
									totalSelected >= effectiveMaxOrder || qty >= tier.available
								const isSelected = qty > 0
								const isLowStock = !soldOut && tier.available <= 10
								const features = parseFeatures(tier.description)

								return (
									<div
										key={tier.id}
										className={clsx(
											"rounded-[22px] sm:rounded-[24px] border-[3px] border-black p-4 sm:p-6 transition-colors duration-150",
											soldOut
												? "bg-slate-100 opacity-65 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.4)]"
												: isSelected
													? "bg-amber-50/75 shadow-[6px_6px_0px_0px_rgba(238,44,44,1)]"
													: "bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]",
										)}
									>
										<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
											{/* Tier info */}
											<div className="flex-1 min-w-0 space-y-2">
												<div className="flex flex-wrap items-center gap-2.5">
													<h3 className="font-heading text-xl font-black text-black leading-snug">
														{tier.name}
													</h3>

													{soldOut ? (
														<span className="px-2.5 py-0.5 rounded-full bg-slate-200 border border-black text-[10px] font-black uppercase tracking-wider text-black">
															Sold Out
														</span>
													) : isLowStock ? (
														<span className="px-2.5 py-0.5 rounded-full bg-[#FFC940] border border-black text-[10px] font-black uppercase tracking-wider text-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
															Only {tier.available} left
														</span>
													) : (
														<span className="px-2.5 py-0.5 rounded-full bg-purple-100 border border-black/20 text-[11px] font-bold text-[#6C32D1]">
															{tier.available.toLocaleString("en-IN")} left
														</span>
													)}
												</div>

												{tier.description && features.length === 0 && (
													<p className="text-sm font-semibold text-black/60 leading-relaxed">
														{tier.description}
													</p>
												)}

												{features.length > 0 && (
													<ul className="space-y-1.5 pt-1">
														{features.map((feat, i) => (
															<li key={i} className="flex items-start gap-2">
																<Icon
																	as={CheckSvg}
																	size="sm"
																	color="success"
																	className="mt-0.5 shrink-0"
																/>
																<span className="text-xs sm:text-sm font-semibold text-black/70 leading-snug">
																	{feat}
																</span>
															</li>
														))}
													</ul>
												)}
											</div>

											{/* Price & Stepper Controls — uniform width & aligned column across all tiers */}
											<div className="flex items-center justify-between gap-4 pt-4 sm:pt-0 border-t-2 sm:border-t-0 sm:border-l-2 border-black/10 sm:pl-6 sm:w-[248px] shrink-0">
												<div className="flex-1 min-w-0 sm:text-right">
													{tier.isFree || tier.price === 0 ? (
														<span className="inline-flex items-center px-3 py-1 rounded-full bg-[#16A34A] border-[2px] border-black text-xs font-black text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
															FREE
														</span>
													) : (
														<p className="font-heading text-2xl font-black text-[#EE2C2C] tabular-nums">
															{formatInr(tier.price)}
														</p>
													)}
												</div>

												<div className="w-[120px] shrink-0 flex justify-end">
													{soldOut ? (
														<span className="w-full h-11 inline-flex items-center justify-center rounded-xl border-[2px] border-black/30 bg-slate-200 text-[11px] font-black uppercase tracking-wider text-black/45">
															Unavailable
														</span>
													) : qty === 0 ? (
														<button
															type="button"
															disabled={capReachedForMore || loadingTiers}
															onClick={() => onUpdateQuantity(tier.id, 1)}
															className={`w-full h-11 px-4 ${PORTAL_BTN_YELLOW}`}
														>
															Add +
														</button>
													) : (
														<div className="w-full h-11 inline-flex items-center justify-between gap-1 rounded-2xl border-[3px] border-black bg-white px-1.5 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] animate-pop-in">
															<button
																type="button"
																disabled={qty <= 0 || loadingTiers}
																onClick={() => onUpdateQuantity(tier.id, -1)}
																aria-label={`Decrease quantity for ${tier.name}`}
																className="size-8 rounded-xl bg-slate-100 border-[2px] border-black flex items-center justify-center text-base font-black text-black hover:bg-[#FFC940] active:scale-90 transition-all cursor-pointer disabled:opacity-40"
															>
																−
															</button>
															<span className="flex-1 text-center font-heading text-base font-black text-black tabular-nums">
																{qty}
															</span>
															<button
																type="button"
																disabled={capReachedForMore || loadingTiers}
																onClick={() => onUpdateQuantity(tier.id, 1)}
																aria-label={`Increase quantity for ${tier.name}`}
																className="size-8 rounded-xl bg-[#EE2C2C] border-[2px] border-black text-white flex items-center justify-center text-base font-black hover:bg-[#D12525] active:scale-90 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
															>
																+
															</button>
														</div>
													)}
												</div>
											</div>
										</div>
									</div>
								)
							})}
						</div>
					)}
				</div>

				{/* Right Rail: Order Summary (desktop only; mobile uses sticky bottom bar) */}
				<aside className="hidden lg:block lg:col-span-5 xl:col-span-4">
					<TicketedOrderSummaryRail
						selectedItems={selectedItems}
						totalSelected={totalSelected}
						estimatedSubtotal={estimatedSubtotal}
						activeCoupon={activeCoupon}
						nextLockedCoupon={nextLockedCoupon}
						loadingTiers={loadingTiers}
						onContinue={onStartPurchase}
					/>
				</aside>
			</div>

			{/* Mobile Sticky Bottom Checkout Bar */}
			{totalSelected > 0 && (
				<div className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t-[3px] border-black bg-white px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(0,0,0,0.12)] animate-enter-up">
					<div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
						<div className="min-w-0">
							<div className="flex flex-wrap items-center gap-1.5">
								<p className="text-xs font-bold uppercase tracking-wider text-black/50">
									{totalSelected} {totalSelected === 1 ? "ticket" : "tickets"}
								</p>
								{activeCoupon && (
									<span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-emerald-100 border border-black text-[10px] font-mono font-black text-emerald-900">
										{activeCoupon.coupon.code} (−{formatInr(activeCoupon.discountAmount)})
									</span>
								)}
							</div>
							<div className="flex items-baseline gap-2">
								<p className="font-heading text-2xl font-black text-black tabular-nums">
									{effectiveSubtotal === 0 ? "Free" : formatInr(effectiveSubtotal)}
								</p>
								{activeCoupon && estimatedSubtotal > effectiveSubtotal && (
									<span className="text-xs font-bold text-black/40 line-through tabular-nums">
										{formatInr(estimatedSubtotal)}
									</span>
								)}
							</div>
						</div>
						<button
							type="button"
							disabled={loadingTiers}
							onClick={onStartPurchase}
							className={`px-6 h-12 shrink-0 ${PORTAL_BTN_RED}`}
						>
							<span>Continue</span>
							<span className="text-base font-bold">➔</span>
						</button>
					</div>
				</div>
			)}
		</div>
	)
}
