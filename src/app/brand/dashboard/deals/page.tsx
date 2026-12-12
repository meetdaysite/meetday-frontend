"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import clsx from "clsx"
import { toast } from "sonner"
import { useBrandStore } from "@/store/brandStore"
import {
	getMySponsorshipChats,
	getSponsorshipDeal,
	getSponsorshipDealReport,
	getMySpaceChats,
	getSpaceDeal,
	getSpaceDealReport,
	type SponsorshipDeal,
	type SpaceDeal,
	type SpaceChatThread,
} from "@/lib/api"
import { DealDetailsModal, DealReportModal } from "@/components/sponsorship/DealPanel"
import { SpaceDealDetailsModal, SpaceDealReportModal } from "@/components/spaces/SpaceDealPanel"

type LockedDealItem = SponsorshipDeal & {
	proposalName: string
	communityName: string
	communityLogo?: string | null
	sponsorshipInterestId: string
	hasReport: boolean
	isCampaign: boolean
	campaignId?: string | null
	proposalId?: string | null
}

type LockedSpaceDealItem = SpaceDeal & {
	counterpartName: string
	counterpartAvatarUrl?: string | null
	thread: SpaceChatThread
	hasReport: boolean
}

export default function BrandLockedDealsPage() {
	const router = useRouter()
	const { profile } = useBrandStore()
	const brandId = profile?.id

	const [lockedDeals, setLockedDeals] = useState<LockedDealItem[]>([])
	const [lockedSpaceDeals, setLockedSpaceDeals] = useState<LockedSpaceDealItem[]>([])
	const [loading, setLoading] = useState(true)
	const [loadingDealDetailId, setLoadingDealDetailId] = useState<string | null>(null)
	const [loadingSpaceDealId, setLoadingSpaceDealId] = useState<string | null>(null)

	// Sponsorship/Campaign modals
	const [selectedDeal, setSelectedDeal] = useState<{ deal: LockedDealItem; interestId: string } | null>(null)
	const [selectedInterestIdForReport, setSelectedInterestIdForReport] = useState<string | null>(null)

	// Space Deal modals
	const [selectedSpaceDeal, setSelectedSpaceDeal] = useState<{ deal: SpaceDeal; thread: SpaceChatThread } | null>(null)
	const [selectedSpaceReport, setSelectedSpaceReport] = useState<{ deal: SpaceDeal; thread: SpaceChatThread } | null>(null)

	useEffect(() => {
		if (!brandId) return
		setLoading(true)

		Promise.all([
			getMySponsorshipChats("ACCEPTED", "BRAND").catch(() => []),
			getMySpaceChats(undefined, "BRAND").catch(() => []),
		])
			.then(async ([sponsorshipThreads, spaceThreads]) => {
				// 1. Sponsorship and Campaign Deals
				const dealsPromises = sponsorshipThreads.map(async (thread) => {
					try {
						const deal = await getSponsorshipDeal(thread.id)
						if (deal && deal.status === "APPROVED") {
							let hasReport = false
							try {
								const rep = await getSponsorshipDealReport(thread.id)
								if (rep) hasReport = true
							} catch {}
							const isCampaign = Boolean(thread.campaignId)
							return {
								...deal,
								proposalName: thread.proposalName || (isCampaign ? "Campaign Deal" : "Untitled Project"),
								communityName: thread.counterpartName,
								communityLogo: thread.counterpartAvatarUrl,
								sponsorshipInterestId: thread.id,
								hasReport,
								isCampaign,
								campaignId: thread.campaignId,
								proposalId: thread.proposalId ?? thread.sponsorshipProposalId,
							}
						}
					} catch (e) {
						console.error("error fetching sponsorship deal", e)
					}
					return null
				})

				// 2. Space Deals
				const spaceDealsPromises = spaceThreads.map(async (thread) => {
					try {
						const deal = await getSpaceDeal(thread.id)
						if (deal && deal.status === "APPROVED") {
							let hasReport = false
							try {
								const rep = await getSpaceDealReport(thread.id, "BRAND")
								if (rep) hasReport = true
							} catch {}
							return {
								...deal,
								counterpartName: thread.counterpartName || "Space Partner",
								counterpartAvatarUrl: thread.counterpartAvatarUrl,
								thread,
								hasReport,
							}
						}
					} catch (e) {
						console.error("error fetching space deal", e)
					}
					return null
				})

				const [resolvedDeals, resolvedSpaceDeals] = await Promise.all([
					Promise.all(dealsPromises),
					Promise.all(spaceDealsPromises),
				])

				setLockedDeals(resolvedDeals.filter((d): d is NonNullable<typeof d> => d !== null))
				setLockedSpaceDeals(resolvedSpaceDeals.filter((d): d is NonNullable<typeof d> => d !== null))
			})
			.catch((err) => {
				console.error("Failed to fetch accepted chats/deals", err)
			})
			.finally(() => {
				setLoading(false)
			})
	}, [brandId])

	const sponsorshipDeals = lockedDeals.filter((d) => !d.isCampaign)
	const campaignDeals = lockedDeals.filter((d) => d.isCampaign)
	const totalDealsCount = lockedDeals.length + lockedSpaceDeals.length

	function renderSponsorshipOrCampaignDealCard(deal: LockedDealItem) {
		const isPaid = deal.paymentStatus === "PAID"
		return (
			<div
				key={deal.id}
				onClick={(e) => {
					const target = e.target as HTMLElement
					if (target.closest("button") || target.closest("a")) return
					router.push(`/brand/dashboard/chats?type=${deal.isCampaign ? "campaign" : "sponsorship"}&interestId=${deal.sponsorshipInterestId}`)
				}}
				className="group relative cursor-pointer bg-white border-[3px] border-black rounded-[20px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] transition-all p-4 sm:p-5 flex flex-col justify-between"
			>
				<div>
					<div className="flex items-center justify-between gap-2 mb-2">
						<div className="flex items-center gap-2.5 min-w-0">
							<div className="w-9 h-9 rounded-full border-[2px] border-black overflow-hidden bg-neutral-100 flex items-center justify-center shrink-0">
								{deal.communityLogo ? (
									// eslint-disable-next-line @next/next/no-img-element
									<img
										src={deal.communityLogo}
										alt={deal.communityName}
										className="w-full h-full object-cover"
									/>
								) : (
									<span className="font-bold text-xs text-black/60">
										{deal.communityName.charAt(0).toUpperCase()}
									</span>
								)}
							</div>
							<div className="min-w-0">
								<span className="font-heading font-black text-sm sm:text-base text-black truncate block">
									{deal.communityName}
								</span>
								<span className="text-[10px] font-bold text-black/50 uppercase">
									{deal.isCampaign ? "Brand Campaign" : "Sponsorship"}
								</span>
							</div>
						</div>
						{isPaid && (
							<span className="px-2 py-0.5 border-2 border-black rounded-full text-[8px] font-black uppercase shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] bg-green-400 text-black">
								PAID
							</span>
						)}
					</div>
					<p className="text-xs text-black/60 font-semibold truncate mt-2">
						{deal.isCampaign ? "Campaign: " : "Project: "}
						<span className="text-black font-bold">{deal.projectName || deal.proposalName}</span>
					</p>
				</div>
				<div className="mt-4 pt-3 border-t-2 border-black/5 flex flex-col gap-2">
					<div className="flex justify-between items-center text-xs font-black text-black">
						<span>Amount:</span>
						<span>₹{Number(deal.totalAmount ?? deal.sponsorshipAmount).toLocaleString("en-IN")}</span>
					</div>
					<div className={clsx("grid gap-2 mt-1", deal.hasReport ? "grid-cols-2" : "grid-cols-1")}>
						<button
							type="button"
							disabled={loadingDealDetailId === deal.id}
							onClick={async () => {
								setLoadingDealDetailId(deal.id)
								try {
									const dealObj = await getSponsorshipDeal(deal.sponsorshipInterestId)
									if (dealObj) {
										setSelectedDeal({ deal: { ...deal, ...dealObj }, interestId: deal.sponsorshipInterestId })
									} else {
										toast.error("Deal terms are not active yet.")
									}
								} catch {
									toast.error("Failed to load deal terms.")
								} finally {
									setLoadingDealDetailId(null)
								}
							}}
							className="py-2 px-2 bg-[#FFC940] text-black border-2 border-black rounded-xl text-[10px] font-black tracking-wider shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all select-none text-center cursor-pointer"
						>
							{loadingDealDetailId === deal.id ? "..." : "Locked Deal"}
						</button>
						{deal.hasReport && (
							<button
								type="button"
								onClick={() => {
									setSelectedInterestIdForReport(deal.sponsorshipInterestId)
								}}
								className="py-2 px-2 bg-white text-black border-2 border-black rounded-xl text-[10px] font-black tracking-wider shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all select-none text-center cursor-pointer"
							>
								Report
							</button>
						)}
					</div>
				</div>
			</div>
		)
	}

	function renderSpaceDealCard(deal: LockedSpaceDealItem) {
		const isPaid = deal.paymentStatus === "PAID"
		return (
			<div
				key={deal.id}
				onClick={(e) => {
					const target = e.target as HTMLElement
					if (target.closest("button") || target.closest("a")) return
					router.push(`/brand/dashboard/space-chats?threadId=${deal.spaceInterestId}`)
				}}
				className="group relative cursor-pointer bg-white border-[3px] border-black rounded-[20px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] transition-all p-4 sm:p-5 flex flex-col justify-between"
			>
				<div>
					<div className="flex items-center justify-between gap-2 mb-2">
						<div className="flex items-center gap-2.5 min-w-0">
							<div className="w-9 h-9 rounded-full border-[2px] border-black overflow-hidden bg-neutral-100 flex items-center justify-center shrink-0">
								{deal.counterpartAvatarUrl ? (
									// eslint-disable-next-line @next/next/no-img-element
									<img
										src={deal.counterpartAvatarUrl}
										alt={deal.counterpartName}
										className="w-full h-full object-cover"
									/>
								) : (
									<span className="font-bold text-xs text-black/60">
										{deal.counterpartName.charAt(0).toUpperCase()}
									</span>
								)}
							</div>
							<div className="min-w-0">
								<span className="font-heading font-black text-sm sm:text-base text-black truncate block">
									{deal.counterpartName}
								</span>
								<span className="text-[10px] font-bold text-black/50 uppercase">
									Hub Partner Deal
								</span>
							</div>
						</div>
						{isPaid && (
							<span className="px-2 py-0.5 border-2 border-black rounded-full text-[8px] font-black uppercase shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] bg-green-400 text-black">
								PAID
							</span>
						)}
					</div>
					<p className="text-xs text-black/60 font-semibold truncate mt-2">
						Project: <span className="text-black font-bold">{deal.projectName}</span>
					</p>
					{deal.venue && (
						<p className="text-[11px] text-black/40 font-semibold truncate mt-0.5">
							Venue: {deal.venue}
						</p>
					)}
				</div>
				<div className="mt-4 pt-3 border-t-2 border-black/5 flex flex-col gap-2">
					<div className="flex justify-between items-center text-xs font-black text-black">
						<span>Amount:</span>
						<span>₹{Number(deal.totalAmount ?? deal.sponsorshipAmount ?? 0).toLocaleString("en-IN")}</span>
					</div>
					<div className={clsx("grid gap-2 mt-1", deal.hasReport ? "grid-cols-2" : "grid-cols-1")}>
						<button
							type="button"
							disabled={loadingSpaceDealId === deal.id}
							onClick={async () => {
								setLoadingSpaceDealId(deal.id)
								try {
									const dealObj = await getSpaceDeal(deal.spaceInterestId)
									if (dealObj) {
										setSelectedSpaceDeal({ deal: dealObj, thread: deal.thread })
									} else {
										toast.error("Deal terms are not active yet.")
									}
								} catch {
									toast.error("Failed to load deal terms.")
								} finally {
									setLoadingSpaceDealId(null)
								}
							}}
							className="py-2 px-2 bg-[#FFC940] text-black border-2 border-black rounded-xl text-[10px] font-black tracking-wider shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all select-none text-center cursor-pointer"
						>
							{loadingSpaceDealId === deal.id ? "..." : "Locked Deal"}
						</button>
						{deal.hasReport && (
							<button
								type="button"
								onClick={() => {
									setSelectedSpaceReport({ deal, thread: deal.thread })
								}}
								className="py-2 px-2 bg-white text-black border-2 border-black rounded-xl text-[10px] font-black tracking-wider shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all select-none text-center cursor-pointer"
							>
								Report
							</button>
						)}
					</div>
				</div>
			</div>
		)
	}

	return (
		<div className="flex flex-col min-h-full bg-white">
			{/* Top Nav / Subheader */}
			<div className="hidden sm:flex justify-between items-center px-8 py-4 border-b border-black/10 shrink-0">
				<p className="text-sm font-semibold text-black/50 mx-auto">
					Welcome to <span className="text-[#EE2C2C] font-bold">Meetday</span>
				</p>
			</div>

			{/* Page Header */}
			<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 lg:px-8 py-5 border-b border-black/10 gap-2">
				<div>
					<h1 className="text-2xl font-heading font-black text-black">Locked Deals</h1>
					<p className="text-xs font-semibold text-black/50 mt-0.5">
						All locked sponsorship agreements, campaign deals, hub partner deals, and deliverables reports.
					</p>
				</div>
				<Link
					href="/brand/dashboard/chats"
					className="text-xs font-black text-[#6C32D1] hover:text-[#6C32D1]/80 inline-flex items-center gap-1 self-start sm:self-auto"
				>
					Go to Chats &gt;
				</Link>
			</div>

			<div className="px-6 lg:px-8 py-6 max-w-7xl mx-auto w-full flex-1 flex flex-col">
				{loading ? (
					<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
						{[1, 2, 3].map((col) => (
							<div key={col} className="flex flex-col gap-4">
								<div className="h-7 bg-black/10 rounded-lg w-40 animate-pulse" />
								<div className="flex flex-col gap-4">
									{[1, 2].map((i) => (
										<div
											key={i}
											className="border-[3px] border-black rounded-[20px] bg-white p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] animate-pulse flex flex-col gap-4"
										>
											<div className="flex items-center gap-3">
												<div className="size-10 rounded-full bg-black/10 shrink-0" />
												<div className="flex-1 flex flex-col gap-1.5">
													<div className="h-4 bg-black/10 rounded w-28" />
													<div className="h-3 bg-black/10 rounded w-20" />
												</div>
											</div>
											<div className="h-4 bg-black/10 rounded w-full" />
											<div className="h-8 bg-black/10 rounded-xl w-full mt-2" />
										</div>
									))}
								</div>
							</div>
						))}
					</div>
				) : totalDealsCount === 0 ? (
					<div className="my-auto py-16 border-[3px] border-dashed border-black/30 rounded-[28px] bg-white flex flex-col items-center justify-center text-center p-8 gap-3 max-w-md mx-auto w-full">
						<div className="size-14 rounded-full bg-[#FFC940] border-[3px] border-black flex items-center justify-center shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
							<svg className="size-6 text-black" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
								<rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
								<path d="M7 11V7a5 5 0 0 1 10 0v4" />
							</svg>
						</div>
						<h2 className="text-lg font-heading font-black text-black">No locked deals yet</h2>
						<p className="text-xs font-semibold text-black/50 leading-relaxed">
							Once a sponsorship, campaign, or hub deal is approved and locked in your chats, your active agreements and reports will appear here.
						</p>
						<Link
							href="/brand/dashboard/chats"
							className="mt-2 py-2.5 px-5 bg-[#FFC940] text-black border-[3px] border-black rounded-2xl text-xs font-black tracking-wider shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
						>
							OPEN CHATS
						</Link>
					</div>
				) : (
					<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
						{/* Column 1: Sponsorship Deals */}
						<div className="flex flex-col gap-4">
							<div className="flex items-center justify-between pb-3 border-b-[3px] border-black">
								<div className="flex items-center gap-2">
									<h2 className="text-base font-black text-black">Sponsorship Deals</h2>
									<span className="px-2 py-0.5 rounded-full bg-[#FFC940] text-black text-xs font-black border border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
										{sponsorshipDeals.length}
									</span>
								</div>
							</div>

							{sponsorshipDeals.length === 0 ? (
								<div className="py-12 border-2 border-dashed border-black/20 rounded-[20px] bg-neutral-50 flex flex-col items-center justify-center text-center p-6 gap-2">
									<p className="text-xs font-bold text-black/40">No locked sponsorship proposal deals yet</p>
								</div>
							) : (
								<div className="flex flex-col gap-4">
									{sponsorshipDeals.map(renderSponsorshipOrCampaignDealCard)}
								</div>
							)}
						</div>

						{/* Column 2: Campaign Deals */}
						<div className="flex flex-col gap-4">
							<div className="flex items-center justify-between pb-3 border-b-[3px] border-black">
								<div className="flex items-center gap-2">
									<h2 className="text-base font-black text-black">Campaign Deals</h2>
									<span className="px-2 py-0.5 rounded-full bg-[#EE2C2C] text-white text-xs font-black border border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
										{campaignDeals.length}
									</span>
								</div>
							</div>

							{campaignDeals.length === 0 ? (
								<div className="py-12 border-2 border-dashed border-black/20 rounded-[20px] bg-neutral-50 flex flex-col items-center justify-center text-center p-6 gap-2">
									<p className="text-xs font-bold text-black/40">No locked brand campaign deals yet</p>
								</div>
							) : (
								<div className="flex flex-col gap-4">
									{campaignDeals.map(renderSponsorshipOrCampaignDealCard)}
								</div>
							)}
						</div>

						{/* Column 3: Hub Deals */}
						<div className="flex flex-col gap-4">
							<div className="flex items-center justify-between pb-3 border-b-[3px] border-black">
								<div className="flex items-center gap-2">
									<h2 className="text-base font-black text-black">Hub Deals</h2>
									<span className="px-2 py-0.5 rounded-full bg-black text-white text-xs font-black border border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
										{lockedSpaceDeals.length}
									</span>
								</div>
							</div>

							{lockedSpaceDeals.length === 0 ? (
								<div className="py-12 border-2 border-dashed border-black/20 rounded-[20px] bg-neutral-50 flex flex-col items-center justify-center text-center p-6 gap-2">
									<p className="text-xs font-bold text-black/40">No locked hub partner deals yet</p>
								</div>
							) : (
								<div className="flex flex-col gap-4">
									{lockedSpaceDeals.map(renderSpaceDealCard)}
								</div>
							)}
						</div>
					</div>
				)}
			</div>

			{/* Sponsorship & Campaign Deals Modals */}
			{selectedDeal && (
				<DealDetailsModal
					interestId={selectedDeal.interestId}
					deal={selectedDeal.deal}
					role="BRAND"
					isCampaign={selectedDeal.deal.isCampaign}
					campaignId={selectedDeal.deal.campaignId ?? undefined}
					onClose={() => setSelectedDeal(null)}
					onUpdated={(updatedDeal) => {
						const merged = { ...selectedDeal.deal, ...updatedDeal }
						setSelectedDeal({ deal: merged, interestId: selectedDeal.interestId })
						setLockedDeals((prev) => prev.map((d) => (d.id === merged.id ? merged : d)))
					}}
				/>
			)}

			{selectedInterestIdForReport && (
				<DealReportModal
					interestId={selectedInterestIdForReport}
					role="BRAND"
					onClose={() => setSelectedInterestIdForReport(null)}
				/>
			)}

			{/* Space Deals Modals */}
			{selectedSpaceDeal && (
				<SpaceDealDetailsModal
					interestId={selectedSpaceDeal.deal.spaceInterestId}
					deal={selectedSpaceDeal.deal}
					role="BRAND"
					onClose={() => setSelectedSpaceDeal(null)}
					onUpdated={(updated) => {
						setSelectedSpaceDeal({ deal: updated, thread: selectedSpaceDeal.thread })
						setLockedSpaceDeals((prev) => prev.map((d) => (d.id === updated.id ? { ...d, ...updated } : d)))
					}}
				/>
			)}

			{selectedSpaceReport && (
				<SpaceDealReportModal
					interestId={selectedSpaceReport.deal.spaceInterestId}
					role="BRAND"
					onClose={() => setSelectedSpaceReport(null)}
				/>
			)}
		</div>
	)
}
