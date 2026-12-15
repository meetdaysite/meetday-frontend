"use client"

import { Icon } from "@/components/ui/Icon"
import TicketSvg from "@/icons/filled/ticket.svg"
import type { TicketedEventTier } from "@/lib/ticketedEventsApi"
import { formatInr } from "./ticketedFormatters"
import { PORTAL_BTN_YELLOW, PORTAL_CARD } from "./ticketedPortalStyles"

interface SelectedLineItem {
	tier: TicketedEventTier
	quantity: number
}

interface TicketedOrderSummaryRailProps {
	selectedItems: SelectedLineItem[]
	totalSelected: number
	estimatedSubtotal: number
	loadingTiers: boolean
	onContinue: () => void
}

export function TicketedOrderSummaryRail({
	selectedItems,
	totalSelected,
	estimatedSubtotal,
	loadingTiers,
	onContinue,
}: TicketedOrderSummaryRailProps) {
	const hasSelection = totalSelected > 0
	const allFree = hasSelection && selectedItems.every((i) => i.tier.isFree || i.tier.price === 0)

	return (
		<div className={`${PORTAL_CARD} p-6 sm:p-7 flex flex-col gap-5 lg:sticky lg:top-6`}>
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
							Add tickets on the left to continue.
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
										{tier.isFree || tier.price === 0 ? (
											<span className="text-[10px] font-black text-white bg-[#16A34A] border border-black px-2 py-0.5 rounded-full">
												FREE
											</span>
										) : (
											formatInr(tier.price * quantity)
										)}
									</span>
								</div>
								<span className="text-xs font-semibold text-black/55 tabular-nums">
									{quantity} × {tier.isFree || tier.price === 0 ? "Free" : formatInr(tier.price)}
								</span>
							</div>
						</div>
					))
				)}
			</div>

			<div className="border-t-2 border-black/10 pt-4 flex items-baseline justify-between">
				<span className="text-sm font-black uppercase tracking-wider text-black">
					Subtotal
				</span>
				<span className="font-heading text-3xl font-black text-[#EE2C2C] tabular-nums">
					{!hasSelection ? "₹0" : allFree ? "Free" : formatInr(estimatedSubtotal)}
				</span>
			</div>

			<button
				type="button"
				disabled={!hasSelection || loadingTiers}
				onClick={onContinue}
				className={`w-full h-13 px-6 ${PORTAL_BTN_YELLOW}`}
			>
				<span>{hasSelection ? "Proceed to Checkout" : "Select Tickets First"}</span>
				{hasSelection && <span className="text-base font-bold">➔</span>}
			</button>
		</div>
	)
}
