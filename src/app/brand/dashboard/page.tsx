"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { toast } from "sonner"
import { Icon } from "@/components/ui/Icon"
import { useBrandStore } from "@/store/brandStore"
import { Skeleton } from "@/components/ui/Skeleton"
import {
	getAllPublishedSponsorships,
	getMySponsorshipProposals,
	getBrandCommunities,
	getCommunitySpacesBrowse,
	getSponsorshipBilling,
	getMySponsorshipChats,
	getSponsorshipDeal,
	getSponsorshipDealReport,
	getSpaceDeal,
	getSpaceDealReport,
	getBrandCommunityDeal,
	getMyCampaigns,
	type PublishedSponsorshipProposal,
	type SponsorshipProposal,
	type BrandCommunity,
	type BrowseSpaceCommunity,
	type SponsorshipDealBillingRow,
	type SponsorshipDeal,
	type SpaceDeal,
	type BrandCommunityCollaborationDeal,
	type Campaign,
} from "@/lib/api"
import clsx from "clsx"
import { formatProposalDateRange } from "@/lib/eventForm"

import CalendarOutSvg from "@/icons/outlined/calendar.svg"
import DocumentTextSvg from "@/icons/outlined/document-text.svg"
import UsersGroupSvg from "@/icons/outlined/users-group-2.svg"
import { CommunityCard } from "./communities/page"
import { SpaceCard } from "@/components/spaces/CommunitySpacesBrowse"
import { DealDetailsModal, DealReportModal } from "@/components/sponsorship/DealPanel"
import { SpaceDealDetailsModal, SpaceDealReportModal } from "@/components/spaces/SpaceDealPanel"
import { BrandCommunityDealDetailsModal, BrandCommunityDealReportModal } from "@/components/community/BrandCommunityDealPanel"
import { DashboardCampaignCard } from "@/components/campaigns/DashboardCampaignCard"


function parseCommunityAudience(size?: string | null): number {
	if (!size) return 0
	const cleaned = size.trim().toUpperCase().replace(/,/g, "")
	const match = cleaned.match(/^(\d+(?:\.\d+)?)\s*([KM])?/)
	if (!match) return 0
	const num = parseFloat(match[1])
	if (!Number.isFinite(num)) return 0
	if (match[2] === "M") return Math.round(num * 1_000_000)
	if (match[2] === "K") return Math.round(num * 1_000)
	return Math.round(num)
}

function formatCompactReach(value: number): string {
	const formatUpToTwoDecimals = (n: number) => Number(n.toFixed(2)).toString()
	if (value >= 1_000_000_000) return `${formatUpToTwoDecimals(value / 1_000_000_000)}B`
	if (value >= 1_000_000) return `${formatUpToTwoDecimals(value / 1_000_000)}M`
	if (value >= 1_000) return `${formatUpToTwoDecimals(value / 1_000)}K`
	return value.toLocaleString("en-US")
}

export default function BrandDashboardWelcomePage() {
	const router = useRouter()
	const { profile } = useBrandStore()
	const displayName = profile?.brandName || "Brand"

	const [proposals, setProposals] = useState<PublishedSponsorshipProposal[]>([])
	const [communities, setCommunities] = useState<BrandCommunity[]>([])
	const [communitySpaces, setCommunitySpaces] = useState<BrowseSpaceCommunity[]>([])
	const [lockedDeals, setLockedDeals] = useState<(SponsorshipDealBillingRow & { communityLogo?: string | null; hasReport?: boolean })[]>([])

	// Modal states for Lock Deal and Report forms
	const [selectedDeal, setSelectedDeal] = useState<{ deal: SponsorshipDeal; interestId: string } | null>(null)
	const [selectedSpaceDeal, setSelectedSpaceDeal] = useState<{ deal: SpaceDeal; interestId: string } | null>(null)
	const [selectedBrandCommunityDeal, setSelectedBrandCommunityDeal] = useState<{ deal: BrandCommunityCollaborationDeal; interestId: string } | null>(null)
	const [selectedInterestIdForReport, setSelectedInterestIdForReport] = useState<string | null>(null)
	const [selectedSpaceReportInterestId, setSelectedSpaceReportInterestId] = useState<string | null>(null)
	const [selectedBrandCommunityReport, setSelectedBrandCommunityReport] = useState<{ deal: BrandCommunityCollaborationDeal; interestId: string } | null>(null)
	const [loadingDealDetailId, setLoadingDealDetailId] = useState<string | null>(null)
	const [loadingProposals, setLoadingProposals] = useState(true)
	const [loadingCommunities, setLoadingCommunities] = useState(true)
	const [loadingCommunitySpaces, setLoadingCommunitySpaces] = useState(true)
	const [loadingLockedDeals, setLoadingLockedDeals] = useState(true)
	const [campaigns, setCampaigns] = useState<Campaign[]>([])
	const [loadingCampaigns, setLoadingCampaigns] = useState(true)
	const [myProposals, setMyProposals] = useState<SponsorshipProposal[]>([])
	const [loadingMyProposals, setLoadingMyProposals] = useState(true)

	useEffect(() => {
		setLoadingMyProposals(true)
		getMySponsorshipProposals({ actorType: "BRAND" })
			.then((res) => {
				const published = (res.proposals || []).filter((p) => p.status === "PUBLISHED")
				setMyProposals(published)
			})
			.catch((err) => {
				console.error("Failed to fetch my proposals for brand dashboard", err)
			})
			.finally(() => {
				setLoadingMyProposals(false)
			})
		setLoadingProposals(true)
		getAllPublishedSponsorships()
			.then((res) => {
				const all = res.proposals || []
				setProposals(all)
			})
			.catch((err) => {
				console.error("Failed to fetch proposals for dashboard", err)
			})
			.finally(() => {
				setLoadingProposals(false)
			})

		setLoadingCommunities(true)
		getBrandCommunities()
			.then((res) => {
				setCommunities(res.communities || [])
			})
			.catch((err) => {
				console.error("Failed to fetch communities for dashboard", err)
			})
			.finally(() => {
				setLoadingCommunities(false)
			})

		setLoadingCommunitySpaces(true)
		getCommunitySpacesBrowse()
			.then((res) => {
				setCommunitySpaces(res.spaces || [])
			})
			.catch((err) => {
				console.error("Failed to fetch community spaces for dashboard", err)
			})
			.finally(() => {
				setLoadingCommunitySpaces(false)
			})

		setLoadingLockedDeals(true)
		Promise.all([
			getSponsorshipBilling().catch(() => []),
			getMySponsorshipChats().catch(() => []), // fetch all chats to map logos reliably
		])
			.then(async ([billing, chats]) => {
				const mappedPromises = billing.map(async (b) => {
					const interestId = b.interestId || b.sponsorshipInterestId
					const chat = chats.find((c) => c.id === interestId)
					let hasReport = false
					try {
						if (b.dealType === "SPACE") {
							const rep = await getSpaceDealReport(interestId, "BRAND", b.dealId || b.id)
							if (rep) hasReport = true
						} else if (b.dealType === "BRAND_COMMUNITY") {
							const dealObj = await getBrandCommunityDeal(interestId, "BRAND")
							if (dealObj?.report) hasReport = true
						} else {
							const rep = await getSponsorshipDealReport(interestId)
							if (rep) hasReport = true
						}
					} catch {}
					return {
						...b,
						communityLogo: b.communityLogo ?? (chat ? chat.counterpartAvatarUrl : null),
						hasReport,
					}
				})
				const resolved = await Promise.all(mappedPromises)
				setLockedDeals(resolved)
			})
			.catch((err) => {
				console.error("Failed to fetch billing/locked deals for brand dashboard", err)
			})
			.finally(() => {
				setLoadingLockedDeals(false)
			})

		setLoadingCampaigns(true)
		getMyCampaigns()
			.then((res) => {
				const approved = (res || []).filter((c) => c.status === "PUBLISHED")
				setCampaigns(approved)
			})
			.catch((err) => {
				console.error("Failed to fetch campaigns for dashboard", err)
			})
			.finally(() => {
				setLoadingCampaigns(false)
			})
	}, [])

	const totalCommunities = communities.length
	const totalAudience = communities.reduce((sum, c) => sum + parseCommunityAudience(c.size), 0)

	return (
		<div className="flex flex-col min-h-full bg-white">
			{/* Top Nav / Subheader */}
			<div className="hidden sm:block border-b border-black/10 shrink-0">
				<div className="max-w-6xl mx-auto w-full px-4 lg:px-6 py-3.5 flex justify-between items-baseline gap-4">
					<p className="text-sm font-semibold text-black/50">
						Welcome to <span className="text-[#EE2C2C] font-bold">Meetday</span>
					</p>
					<p className="text-sm sm:text-base font-semibold text-black/60 text-right">
						<span className="text-xl sm:text-2xl font-heading font-black text-[#EE2C2C] tabular-nums">
							{loadingCommunities ? "…" : formatCompactReach(totalAudience)}
						</span>{" "}
						<span className="font-bold text-black bg-[#FCD116]/60 px-1.5 py-0.5 rounded-md">
							audience
						</span>{" "}
						across{" "}
						<span className="text-xl sm:text-2xl font-heading font-black text-[#EE2C2C] tabular-nums">
							{loadingCommunities ? "…" : totalCommunities.toLocaleString("en-US")}
						</span>{" "}
						<span className="font-bold text-black bg-[#FCD116]/60 px-1.5 py-0.5 rounded-md">
							communities
						</span>
					</p>
				</div>
			</div>

			<div className="px-4 lg:px-6 py-4 max-w-6xl mx-auto w-full flex-1 flex flex-col gap-6">
				{/* Welcome Header */}
				<div className="text-center mt-2">
					<h1 className="text-3xl md:text-4xl font-heading font-black tracking-tight text-black leading-tight">
						Unlock real-world reach across top <span className="text-[#EE2C2C]">IRL communities & hubs.</span>
					</h1>
					<p className="text-base sm:text-lg font-bold text-black/60 mt-2.5 max-w-2xl mx-auto">
						1.5M+ real-world audience is waiting for you to connect.
					</p>
				</div>

				{/* Interactive Showcase Boxes: IRL Communities & Community Hubs */}
				<div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full relative z-20">
					{/* Box 1: IRL Communities */}
					<div className="group bg-white border-[3px] border-black rounded-[28px] p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-all duration-200 flex flex-col relative">
						<div className="flex items-center justify-between w-full mb-4">
							<Link
								href="/brand/dashboard/communities"
								className="text-lg font-heading font-black text-black group-hover:text-[#EE2C2C] transition-colors flex items-center gap-2"
							>
								IRL Communities
								<span className="text-sm">→</span>
							</Link>
							<span className="bg-[#1E1B4B] text-white text-[9px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider badge-zoom-pulse">
								OFFERINGS
							</span>
						</div>

						{/* 2 rows of badges (2 per row) */}
						<div className="grid grid-cols-2 gap-3 w-full">
							{[
								{
									label: "Sponsorship",
									desc: "Sponsor verified offline communities over targeted periods to deeply engage high-intent audiences.",
									arrowAlign: "left",
									openUp: false,
								},
								{
									label: "Branded Content",
									desc: "Co-create authentic branded content with trusted community leaders at live offline events.",
									arrowAlign: "right",
									openUp: false,
								},
								{
									label: "Sampling",
									desc: "Run targeted product trials and get real feedback directly from verified community members.",
									arrowAlign: "left",
									openUp: true,
								},
								{
									label: "Curated Experiences",
									desc: "Partner with curated events and bespoke experiences to acquire new customers.",
									arrowAlign: "right",
									openUp: true,
								},
							].map((item, idx) => (
								<div key={idx} className="relative group/badge h-11">
									{/* Default Badge in Flow: Meetday Yellow (#FFC940), enlarges when hovered */}
									<div className="w-full h-full bg-[#FFC940] border-2 border-black rounded-xl px-3 flex items-center justify-center text-center shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all duration-200 group-hover/badge:scale-105 group-hover/badge:shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] group-hover/badge:bg-[#FFD566] select-none cursor-pointer">
										<span className="text-xs sm:text-[13px] font-black text-black truncate">
											{item.label}
										</span>
									</div>

									{/* Hover Popover: positioned with protruding triangular arrow */}
									<div
										className={`absolute ${
											item.openUp
												? "bottom-[calc(100%+10px)] origin-bottom-right"
												: "top-[calc(100%+10px)] origin-top-right"
										} right-0 z-50 w-72 pointer-events-none group-hover/badge:pointer-events-auto opacity-0 group-hover/badge:opacity-100 scale-95 group-hover/badge:scale-100 transition-all duration-200 ease-out`}
									>
										{/* Triangle arrow pointing to the badge */}
										{item.openUp ? (
											<>
												<div
													className={`absolute -bottom-2 ${
														item.arrowAlign === "left" ? "left-12" : "right-12"
													} w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[8px] border-t-black`}
												/>
												<div
													className={`absolute -bottom-[6px] ${
														item.arrowAlign === "left" ? "left-[49px]" : "right-[49px]"
													} w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[7px] border-t-[#EE2C2C] z-10`}
												/>
											</>
										) : (
											<>
												<div
													className={`absolute -top-2 ${
														item.arrowAlign === "left" ? "left-12" : "right-12"
													} w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-b-[8px] border-b-black`}
												/>
												<div
													className={`absolute -top-[6px] ${
														item.arrowAlign === "left" ? "left-[49px]" : "right-[49px]"
													} w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[7px] border-b-[#EE2C2C] z-10`}
												/>
											</>
										)}

										<div className="bg-[#EE2C2C] text-white border-[2.5px] border-black rounded-2xl p-3 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]">
											<p className="text-xs font-semibold text-white leading-relaxed">
												{item.desc}
											</p>
										</div>
									</div>
								</div>
							))}
						</div>
					</div>

					{/* Box 2: Community Hubs */}
					<div className="group bg-white border-[3px] border-black rounded-[28px] p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-all duration-200 flex flex-col relative">
						<div className="flex items-center justify-between w-full mb-4">
							<Link
								href="/brand/dashboard/community-spaces"
								className="text-lg font-heading font-black text-black group-hover:text-[#EE2C2C] transition-colors flex items-center gap-2"
							>
								Community Hubs
								<span className="text-sm">→</span>
							</Link>
							<span className="bg-[#1E1B4B] text-white text-[9px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider badge-zoom-pulse">
								OFFERINGS
							</span>
						</div>

						{/* 2 rows of badges (2 per row) */}
						<div className="grid grid-cols-2 gap-3 w-full">
							{[
								{
									label: "Naming Rights",
									desc: "Build long-term brand equity with exclusive naming rights for premier community hubs.",
									arrowAlign: "left",
									openUp: false,
								},
								{
									label: "Physical Branding",
									desc: "Drive awareness through physical branding within high-footfall experiential spaces.",
									arrowAlign: "right",
									openUp: false,
								},
								{
									label: "Sampling & Demo",
									desc: "Demo and sample your products to high-intent audiences at active physical venues.",
									arrowAlign: "left",
									openUp: true,
								},
								{
									label: "Pop-ups & Experiences",
									desc: "Host sales pop-ups and experiential brand booths at live hubs & events.",
									arrowAlign: "right",
									openUp: true,
								},
							].map((item, idx) => (
								<div key={idx} className="relative group/badge h-11">
									{/* Default Badge in Flow: Meetday Yellow (#FFC940), enlarges when hovered */}
									<div className="w-full h-full bg-[#FFC940] border-2 border-black rounded-xl px-3 flex items-center justify-center text-center shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all duration-200 group-hover/badge:scale-105 group-hover/badge:shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] group-hover/badge:bg-[#FFD566] select-none cursor-pointer">
										<span className="text-xs sm:text-[13px] font-black text-black truncate">
											{item.label}
										</span>
									</div>

									{/* Hover Popover: positioned with protruding triangular arrow */}
									<div
										className={`absolute ${
											item.openUp
												? "bottom-[calc(100%+10px)] origin-bottom-right"
												: "top-[calc(100%+10px)] origin-top-right"
										} right-0 z-50 w-72 pointer-events-none group-hover/badge:pointer-events-auto opacity-0 group-hover/badge:opacity-100 scale-95 group-hover/badge:scale-100 transition-all duration-200 ease-out`}
									>
										{/* Triangle arrow pointing to the badge */}
										{item.openUp ? (
											<>
												<div
													className={`absolute -bottom-2 ${
														item.arrowAlign === "left" ? "left-12" : "right-12"
													} w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[8px] border-t-black`}
												/>
												<div
													className={`absolute -bottom-[6px] ${
														item.arrowAlign === "left" ? "left-[49px]" : "right-[49px]"
													} w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[7px] border-t-[#EE2C2C] z-10`}
												/>
											</>
										) : (
											<>
												<div
													className={`absolute -top-2 ${
														item.arrowAlign === "left" ? "left-12" : "right-12"
													} w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-b-[8px] border-b-black`}
												/>
												<div
													className={`absolute -top-[6px] ${
														item.arrowAlign === "left" ? "left-[49px]" : "right-[49px]"
													} w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[7px] border-b-[#EE2C2C] z-10`}
												/>
											</>
										)}

										<div className="bg-[#EE2C2C] text-white border-[2.5px] border-black rounded-2xl p-3 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]">
											<p className="text-xs font-semibold text-white leading-relaxed">
												{item.desc}
											</p>
										</div>
									</div>
								</div>
							))}
						</div>
					</div>
				</div>

				<div className="w-full flex items-center justify-center my-2">
					<div className="w-full border-t-2 border-black/20" />
				</div>

				{/* Two CTAs grid */}
				<div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
					{/* CTA 1: Launch a Brand Campaign */}
					<div className="bg-white border-[3px] border-black rounded-[28px] p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col relative h-full min-h-[220px] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-all duration-200">
						<div className="flex items-center justify-between w-full mb-4">
							<h2 className="text-lg font-heading font-black text-black">
								Launch a Brand Campaign
							</h2>
							<span className="bg-[#1E1B4B] text-white text-[9px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider badge-zoom-pulse">
								LIST NOW
							</span>
						</div>
						<p className="text-xs font-semibold text-black/50 mb-8 flex-grow leading-relaxed">
							Share your offline marketing requirements with active communities and get matched instantly.
						</p>
						<Link
							href="/brand/dashboard/campaigns"
							className="w-full py-3 bg-[#FFC940] text-black border-[3px] border-black rounded-2xl font-black text-center text-xs tracking-wider shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[3px] hover:translate-y-[3px] hover:bg-[#EE2C2C] hover:text-white transition-all flex items-center justify-center gap-2 select-none"
						>
							POST A BRIEF →
						</Link>
					</div>

					{/* CTA 2: Find a Brand Partner */}
					<div className="bg-white border-[3px] border-black rounded-[28px] p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col relative h-full min-h-[220px] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-all duration-200">
						<div className="flex items-center justify-between w-full mb-4">
							<h2 className="text-lg font-heading font-black text-black">
								Find a Brand Partner
							</h2>
							<span className="bg-[#1E1B4B] text-white text-[9px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider badge-zoom-pulse">
								LIST NOW
							</span>
						</div>
						<p className="text-xs font-semibold text-black/50 mb-8 flex-grow leading-relaxed">
							Connect with a non-competing brand to partner and scale your brand’s community experience.
						</p>
						<Link
							href="/brand/dashboard/my-proposals"
							className="w-full py-3 bg-[#FFC940] text-black border-[3px] border-black rounded-2xl font-black text-center text-xs tracking-wider shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[3px] hover:translate-y-[3px] hover:bg-[#EE2C2C] hover:text-white transition-all flex items-center justify-center gap-2 select-none"
						>
							LIST AN EXPERIENCE
							<span className="text-base font-bold">➔</span>
						</Link>
					</div>
				</div>

				<style>{`
					@keyframes zoom-pulse {
						0%, 100% {
							transform: scale(1);
						}
						50% {
							transform: scale(1.15);
						}
					}
					.badge-zoom-pulse {
						animation: zoom-pulse 2s infinite ease-in-out;
						display: inline-block;
					}
				`}</style>

				<hr className="border-black/10 my-2" />

				{/* Overview Section */}
				<div className="flex flex-col gap-10 pb-8">
					{/* 1. Active Communities */}
					<div className="flex flex-col w-full">
						<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full mb-4 gap-2 sm:gap-0">
							<div>
								<h2 className="text-xl font-heading font-black text-black">Active Communities</h2>
								<p className="text-xs font-semibold text-black/50 mt-1">Discover communities on Meetday.</p>
							</div>
							<Link href="/brand/dashboard/communities" className="text-xs font-black text-[#6C32D1] hover:text-[#6C32D1]/80 inline-flex items-center gap-1 self-start sm:self-auto">
								View All Communities &gt;
							</Link>
						</div>

						{loadingCommunities ? (
							<div className="flex flex-col divide-y divide-black/10 border-[3px] border-black rounded-[24px] bg-white overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
								{Array.from({ length: 2 }).map((_, i) => (
									<div key={i} className="flex items-center gap-4 px-5 h-20 animate-pulse bg-white">
										<div className="size-12 rounded-xl bg-black/5 shrink-0" />
										<div className="flex-1 flex flex-col gap-1.5 min-w-0">
											<div className="h-4 bg-black/5 rounded w-32" />
											<div className="h-3 bg-black/5 rounded w-20" />
										</div>
									</div>
								))}
							</div>
						) : communities.length === 0 ? (
							<div className="w-full border-[3px] border-dashed border-black/30 rounded-[24px] bg-white py-12 flex flex-col items-center justify-center text-center gap-2">
								<p className="text-sm font-black text-black/80">No communities active yet</p>
								<p className="text-[11px] font-semibold text-black/40">Check back later for newly onboarded communities.</p>
							</div>
						) : (
							<div className="flex flex-row overflow-x-auto gap-6 pb-6 pt-2 px-2 w-full custom-scrollbar">
								{communities.map((comm) => (
									<Link key={comm.id} href={`/brand/dashboard/communities?communityId=${comm.id}`} className="block shrink-0 w-[180px]">
										<CommunityCard community={comm} />
									</Link>
								))}
							</div>
						)}
					</div>

					{/* 2. Curated Experiences */}
					<div className="flex flex-col w-full">
						<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full mb-4 gap-2 sm:gap-0">
							<div>
								<h2 className="text-xl font-heading font-black text-black">Curated Experiences</h2>
								<p className="text-xs font-semibold text-black/50 mt-1">Browse active curated experiences and sponsorship proposals.</p>
							</div>
							<Link href="/brand/dashboard/proposals" className="text-xs font-black text-[#6C32D1] hover:text-[#6C32D1]/80 inline-flex items-center gap-1 self-start sm:self-auto">
								View All Curated Experiences &gt;
							</Link>
						</div>

						{loadingProposals ? (
							<div className="flex flex-col divide-y divide-black/10 border-[3px] border-black rounded-[24px] bg-white overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
								{Array.from({ length: 2 }).map((_, i) => (
									<div key={i} className="flex items-center gap-4 px-5 h-20 animate-pulse bg-white">
										<div className="size-12 rounded-xl bg-black/5 shrink-0" />
										<div className="flex-1 flex flex-col gap-1.5 min-w-0">
											<div className="h-4 bg-black/5 rounded w-32" />
											<div className="h-3 bg-black/5 rounded w-20" />
										</div>
									</div>
								))}
							</div>
						) : proposals.filter((p) => !profile?.id || (p.brandProfileId !== profile.id && p.brandProfile?.id !== profile.id)).length === 0 ? (
							<div className="w-full border-[3px] border-dashed border-black/30 rounded-[24px] bg-white py-12 flex flex-col items-center justify-center text-center gap-2">
								<p className="text-sm font-black text-black/80">No curated experiences yet</p>
								<p className="text-[11px] font-semibold text-black/40">Check back later for new experiences and sponsorship opportunities.</p>
							</div>
						) : (
							<div className="flex flex-row overflow-x-auto gap-4 pb-4 w-full">
								{proposals
									.filter((p) => !profile?.id || (p.brandProfileId !== profile.id && p.brandProfile?.id !== profile.id))
									.map((prop) => {
									const imgUrl = prop.imageUrl || null
									const displayDate = formatProposalDateRange(prop.eventDate, prop.eventEndDate)

									return (
										<Link
											key={prop.id}
											href={`/brand/dashboard/proposal/${prop.id}`}
											className="group relative cursor-pointer bg-white border-[3px] border-black rounded-[20px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] transition-all overflow-hidden flex flex-row w-[380px] shrink-0"
										>
											{/* Image / Logo */}
											<div className="relative w-[120px] aspect-[4/5] shrink-0 overflow-hidden bg-slate-50 border-r-[3px] border-black rounded-l-[17px]">
												{imgUrl ? (
													// eslint-disable-next-line @next/next/no-img-element
													<img
														src={imgUrl}
														alt={prop.name || "Proposal"}
														className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300 rounded-l-[14px]"
													/>
												) : (
													<div className="w-full h-full bg-slate-100 flex items-center justify-center text-black/40 font-black text-sm">
														{prop.name ? prop.name.substring(0, 2).toUpperCase() : "MD"}
													</div>
												)}

												{/* Sponsorship Type Badge(s) */}
												<div className="absolute top-2 left-2 flex flex-wrap gap-1 z-10">
													{(prop.sponsorshipType === "CASH" || prop.sponsorshipType === "BOTH" || !prop.sponsorshipType) && (
														<span className="text-[7px] font-black px-1.5 py-0.5 border-[2px] border-black rounded-full uppercase tracking-wider shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] bg-emerald-100 text-emerald-900">
															Cash
														</span>
													)}
													{(prop.sponsorshipType === "BARTER" || prop.sponsorshipType === "BOTH") && (
														<span className="text-[7px] font-black px-1.5 py-0.5 border-[2px] border-black rounded-full uppercase tracking-wider shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] bg-[#FFC940] text-black">
															Barter
														</span>
													)}
												</div>
											</div>

											{/* Content & Footer info */}
											<div className="flex-1 p-3 flex flex-col justify-between min-w-0">
												<div className="flex flex-col gap-1">
													<h3 className="font-heading font-black text-base text-black truncate group-hover:text-[#EE2C2C] transition-colors">
														{prop.name}
													</h3>
													<p className="text-[11px] font-bold text-black/50 truncate">
														{prop.city} • {prop.venue}
													</p>
													<p className="text-[11px] font-semibold text-black/70 line-clamp-2 mt-0.5 leading-normal">
														{prop.about}
													</p>
												</div>

												<div className="flex flex-wrap gap-1.5 mt-2">
													{displayDate && (
														<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-[#6C32D1] text-white border border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
															{displayDate}
														</span>
													)}
													{prop.guestCount && (
														<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-[#EE2C2C] text-white border border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
															{prop.guestCount} Guests
														</span>
													)}
												</div>
											</div>
										</Link>
									)
								})}
							</div>
						)}
					</div>

					{/* 3. Active Community Hubs */}
					<div className="flex flex-col w-full">
						<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full mb-4 gap-2 sm:gap-0">
							<div>
								<h2 className="text-xl font-heading font-black text-black">Active Community Hubs</h2>
								<p className="text-xs font-semibold text-black/50 mt-1">Discover venues and hubs for offline activations and community events.</p>
							</div>
							<Link href="/brand/dashboard/community-spaces" className="text-xs font-black text-[#6C32D1] hover:text-[#6C32D1]/80 inline-flex items-center gap-1 self-start sm:self-auto">
								View All Hubs &gt;
							</Link>
						</div>

						{loadingCommunitySpaces ? (
							<div className="flex flex-col divide-y divide-black/10 border-[3px] border-black rounded-[24px] bg-white overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
								{Array.from({ length: 2 }).map((_, i) => (
									<div key={i} className="flex items-center gap-4 px-5 h-20 animate-pulse bg-white">
										<div className="size-12 rounded-xl bg-black/5 shrink-0" />
										<div className="flex-1 flex flex-col gap-1.5 min-w-0">
											<div className="h-4 bg-black/5 rounded w-32" />
											<div className="h-3 bg-black/5 rounded w-20" />
										</div>
									</div>
								))}
							</div>
						) : communitySpaces.length === 0 ? (
							<div className="w-full border-[3px] border-dashed border-black/30 rounded-[20px] bg-transparent py-10 flex flex-col items-center justify-center text-center gap-2">
								<p className="font-heading font-black text-black/40 text-lg">No community hubs found</p>
								<p className="text-sm font-semibold text-black/30 max-w-sm">Check back later for newly listed partner hubs and event venues.</p>
							</div>
						) : (
							<div className="flex flex-row overflow-x-auto gap-6 pb-6 pt-2 px-2 w-full custom-scrollbar">
								{communitySpaces.map((space) => (
									<Link key={space.id} href={`/brand/dashboard/community-spaces?spaceId=${space.id}`} className="block shrink-0 w-[180px]">
										<SpaceCard space={space} />
									</Link>
								))}
							</div>
						)}
					</div>

					{/* 4. Published Campaigns */}
					<div className="flex flex-col w-full">
						<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full mb-4 gap-2 sm:gap-0">
							<div>
								<h2 className="text-xl font-heading font-black text-black">Published Campaigns</h2>
								<p className="text-xs font-semibold text-black/50 mt-1">Your active and approved campaigns on Meetday.</p>
							</div>
							<Link href="/brand/dashboard/campaigns" className="text-xs font-black text-[#6C32D1] hover:text-[#6C32D1]/80 inline-flex items-center gap-1 self-start sm:self-auto">
								Manage Campaigns &gt;
							</Link>
						</div>

						{loadingCampaigns ? (
							<div className="flex flex-col divide-y divide-black/10 border-[3px] border-black rounded-[24px] bg-white overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
								{Array.from({ length: 2 }).map((_, i) => (
									<div key={i} className="flex items-center gap-4 px-5 h-20 animate-pulse bg-white">
										<div className="size-12 rounded-xl bg-black/5 shrink-0" />
										<div className="flex-1 flex flex-col gap-1.5 min-w-0">
											<div className="h-4 bg-black/5 rounded w-32" />
											<div className="h-3 bg-black/5 rounded w-20" />
										</div>
									</div>
								))}
							</div>
						) : campaigns.length === 0 ? (
							<div className="w-full border-[3px] border-dashed border-black/30 rounded-[24px] bg-white py-12 flex flex-col items-center justify-center text-center gap-2">
								<p className="text-sm font-black text-black/80">No published campaigns yet</p>
								<p className="text-[11px] font-semibold text-black/40">Create and publish a brand campaign to connect with communities and hubs.</p>
							</div>
						) : (
							<div className="flex flex-row overflow-x-auto gap-4 pb-4 w-full">
								{campaigns.map((c) => (
									<DashboardCampaignCard
										key={c.id}
										campaign={c}
										href={`/brand/dashboard/campaigns?campaignId=${c.id}`}
										fallbackLogo={profile?.logoUrl}
										fallbackBrandName={profile?.brandName}
									/>
								))}
							</div>
						)}
					</div>

					{/* 5. Published Proposals */}
					<div className="flex flex-col w-full">
						<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full mb-4 gap-2 sm:gap-0">
							<div>
								<h2 className="text-xl font-heading font-black text-black">Published Proposals</h2>
								<p className="text-xs font-semibold text-black/50 mt-1">Your active and approved experiences raising sponsorship on Meetday.</p>
							</div>
							<Link href="/brand/dashboard/my-proposals" className="text-xs font-black text-[#6C32D1] hover:text-[#6C32D1]/80 inline-flex items-center gap-1 self-start sm:self-auto">
								Manage Experiences &gt;
							</Link>
						</div>

						{loadingMyProposals ? (
							<div className="flex flex-col divide-y divide-black/10 border-[3px] border-black rounded-[24px] bg-white overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
								{Array.from({ length: 2 }).map((_, i) => (
									<div key={i} className="flex items-center gap-4 px-5 h-20 animate-pulse bg-white">
										<div className="size-12 rounded-xl bg-black/5 shrink-0" />
										<div className="flex-1 flex flex-col gap-1.5 min-w-0">
											<div className="h-4 bg-black/5 rounded w-32" />
											<div className="h-3 bg-black/5 rounded w-20" />
										</div>
									</div>
								))}
							</div>
						) : myProposals.length === 0 ? (
							<div className="w-full border-[3px] border-dashed border-black/30 rounded-[24px] bg-white py-12 flex flex-col items-center justify-center text-center gap-2">
								<p className="text-sm font-black text-black/80">No published proposals yet</p>
								<p className="text-[11px] font-semibold text-black/40">Submit and publish experiences to start receiving brand sponsorships.</p>
							</div>
						) : (
							<div className="flex flex-row overflow-x-auto gap-4 pb-4 w-full">
								{myProposals.map((prop) => {
									const imgUrl = prop.imageUrl || null
									const displayDate = formatProposalDateRange(prop.eventDate, prop.eventEndDate)

									return (
										<Link
											key={prop.id}
											href={`/brand/dashboard/my-proposals?proposalId=${prop.id}`}
											className="group relative cursor-pointer bg-white border-[3px] border-black rounded-[20px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] transition-all overflow-hidden flex flex-row w-[380px] shrink-0"
										>
											{/* Image / Logo */}
											<div className="relative w-[120px] aspect-[4/5] shrink-0 overflow-hidden bg-slate-50 border-r-[3px] border-black rounded-l-[17px]">
												{imgUrl ? (
													// eslint-disable-next-line @next/next/no-img-element
													<img
														src={imgUrl}
														alt={prop.name || "Proposal"}
														className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300 rounded-l-[14px]"
													/>
												) : (
													<div className="w-full h-full bg-slate-100 flex items-center justify-center text-black/40 font-black text-sm">
														{prop.name ? prop.name.substring(0, 2).toUpperCase() : "MD"}
													</div>
												)}

												{/* Sponsorship Type Badge(s) */}
												<div className="absolute top-2 left-2 flex flex-wrap gap-1 z-10">
													{(prop.sponsorshipType === "CASH" || prop.sponsorshipType === "BOTH" || !prop.sponsorshipType) && (
														<span className="text-[7px] font-black px-1.5 py-0.5 border-[2px] border-black rounded-full uppercase tracking-wider shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] bg-emerald-100 text-emerald-900">
															Cash
														</span>
													)}
													{(prop.sponsorshipType === "BARTER" || prop.sponsorshipType === "BOTH") && (
														<span className="text-[7px] font-black px-1.5 py-0.5 border-[2px] border-black rounded-full uppercase tracking-wider shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] bg-[#FFC940] text-black">
															Barter
														</span>
													)}
												</div>
											</div>

											{/* Content & Footer info */}
											<div className="flex-1 p-3 flex flex-col justify-between min-w-0">
												<div className="flex flex-col gap-1">
													<h3 className="font-heading font-black text-base text-black truncate group-hover:text-[#EE2C2C] transition-colors">
														{prop.name}
													</h3>
													<p className="text-[11px] font-bold text-black/50 truncate">
														{prop.city || prop.venueCities?.[0]} {prop.venue || prop.venues?.[0] ? `• ${prop.venue || prop.venues?.[0]}` : ""}
													</p>
													<p className="text-[11px] font-semibold text-black/70 line-clamp-2 mt-0.5 leading-normal">
														{prop.about}
													</p>
												</div>

												<div className="flex flex-wrap gap-1.5 mt-2">
													{displayDate && (
														<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-[#6C32D1] text-white border border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
															{displayDate}
														</span>
													)}
													{prop.guestCount && (
														<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-[#EE2C2C] text-white border border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
															{prop.guestCount} Guests
														</span>
													)}
												</div>
											</div>
										</Link>
									)
								})}
							</div>
						)}
					</div>

					{/* 6. Locked Deals & Reports */}
					<div className="flex flex-col w-full">
						<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full mb-4 gap-2 sm:gap-0">
							<div>
								<h2 className="text-xl font-heading font-black text-black">Locked Deals & Reports</h2>
								<p className="text-xs font-semibold text-black/50 mt-1">View locked deal terms and submitted deliverables reports.</p>
							</div>
							<Link href="/brand/dashboard/billing" className="text-xs font-black text-[#6C32D1] hover:text-[#6C32D1]/80 inline-flex items-center gap-1 self-start sm:self-auto">
								View Billing &gt;
							</Link>
						</div>

						{loadingLockedDeals ? (
							<div className="flex flex-col divide-y divide-black/10 border-[3px] border-black rounded-[24px] bg-white overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
								{Array.from({ length: 2 }).map((_, i) => (
									<div key={i} className="flex items-center gap-4 px-5 h-20 animate-pulse bg-white">
										<div className="size-12 rounded-xl bg-black/5 shrink-0" />
										<div className="flex-1 flex flex-col gap-1.5 min-w-0">
											<div className="h-4 bg-black/5 rounded w-32" />
											<div className="h-3 bg-black/5 rounded w-20" />
										</div>
									</div>
								))}
							</div>
						) : lockedDeals.length === 0 ? (
							<div className="w-full border-[3px] border-dashed border-black/30 rounded-[24px] bg-white py-12 flex flex-col items-center justify-center text-center gap-2">
								<p className="text-sm font-black text-black/80">No locked deals yet</p>
								<p className="text-[11px] font-semibold text-black/40">Once a deal is locked in chat, it will show up here.</p>
							</div>
						) : (
							<div className="flex flex-row overflow-x-auto gap-4 pb-4 w-full">
								{lockedDeals.map((deal) => {
									const isPaid = deal.paymentStatus === "PAID"
									const interestId = deal.interestId || deal.sponsorshipInterestId
									const chatUrl =
										deal.dealType === "SPACE"
											? `/brand/dashboard/chats?category=spaces&interestId=${interestId}`
											: deal.dealType === "BRAND_COMMUNITY"
												? `/brand/dashboard/chats?category=communities&interestId=${interestId}`
												: `/brand/dashboard/chats?interestId=${interestId}`
									return (
										<div
											key={deal.id}
											onClick={(e) => {
												const target = e.target as HTMLElement
												if (target.closest("button") || target.closest("a")) return
												router.push(chatUrl)
											}}
											className="group relative cursor-pointer bg-white border-[3px] border-black rounded-[20px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all p-4 w-[300px] shrink-0 flex flex-col justify-between"
										>
											<div>
												<div className="flex items-center justify-between gap-2 mb-2">
													<div className="flex items-center gap-2.5 min-w-0">
														<div className="w-8 h-8 rounded-full border-[2px] border-black overflow-hidden bg-neutral-100 flex items-center justify-center shrink-0">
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
														<span className="font-heading font-black text-base text-black truncate max-w-[150px]">
															{deal.communityName}
														</span>
													</div>
													{isPaid && (
														<span className="px-2 py-0.5 border-2 border-black rounded-full text-[8px] font-black uppercase shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] bg-green-400 text-black">
															PAID
														</span>
													)}
												</div>
												<p className="text-xs text-black/50 font-semibold truncate mt-2">
													Project: {deal.proposalName}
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
																if (deal.dealType === "SPACE") {
																	const dealObj = await getSpaceDeal(interestId)
																	if (dealObj) setSelectedSpaceDeal({ deal: dealObj, interestId })
																	else toast.error("Deal terms are not active yet.")
																} else if (deal.dealType === "BRAND_COMMUNITY") {
																	const dealObj = await getBrandCommunityDeal(interestId, "BRAND")
																	if (dealObj) setSelectedBrandCommunityDeal({ deal: dealObj, interestId })
																	else toast.error("Deal terms are not active yet.")
																} else {
																	const dealObj = await getSponsorshipDeal(interestId)
																	if (dealObj) setSelectedDeal({ deal: dealObj, interestId })
																	else toast.error("Deal terms are not active yet.")
																}
															} catch {
																toast.error("Failed to load deal terms.")
															} finally {
																setLoadingDealDetailId(null)
															}
														}}
														className="py-1.5 px-2 bg-[#FFC940] text-black border-2 border-black rounded-xl text-[10px] font-black tracking-wider shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all select-none text-center"
													>
														{loadingDealDetailId === deal.id ? "..." : "Locked Deal"}
													</button>
													{deal.hasReport && (
														<button
															type="button"
															onClick={async () => {
																if (deal.dealType === "SPACE") {
																	setSelectedSpaceReportInterestId(interestId)
																} else if (deal.dealType === "BRAND_COMMUNITY") {
																	const dealObj = await getBrandCommunityDeal(interestId, "BRAND").catch(() => null)
																	if (dealObj) setSelectedBrandCommunityReport({ deal: dealObj, interestId })
																} else {
																	setSelectedInterestIdForReport(interestId)
																}
															}}
															className="py-1.5 px-2 bg-white text-black border-2 border-black rounded-xl text-[10px] font-black tracking-wider shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all select-none text-center"
														>
															Report
														</button>
													)}
												</div>
											</div>
										</div>
									)
								})}
							</div>
						)}
					</div>
				</div>
			</div>

			{selectedDeal && (
				<DealDetailsModal
					interestId={selectedDeal.interestId}
					deal={selectedDeal.deal}
					role="BRAND"
					onClose={() => setSelectedDeal(null)}
					onUpdated={(updatedDeal) => {
						setSelectedDeal({ deal: updatedDeal, interestId: selectedDeal.interestId })
						setLockedDeals((prev) =>
							prev.map((d) => (d.id === updatedDeal.id ? { ...d, paymentStatus: updatedDeal.paymentStatus, totalAmount: updatedDeal.totalAmount ?? d.totalAmount } : d))
						)
					}}
				/>
			)}

			{selectedSpaceDeal && (
				<SpaceDealDetailsModal
					interestId={selectedSpaceDeal.interestId}
					deal={selectedSpaceDeal.deal}
					role="BRAND"
					onClose={() => setSelectedSpaceDeal(null)}
					onUpdated={(updatedDeal) => {
						setSelectedSpaceDeal({ deal: updatedDeal, interestId: selectedSpaceDeal.interestId })
						setLockedDeals((prev) =>
							prev.map((d) =>
								d.id === updatedDeal.id
									? { ...d, paymentStatus: updatedDeal.paymentStatus ?? d.paymentStatus, totalAmount: updatedDeal.totalAmount ?? d.totalAmount }
									: d
							)
						)
					}}
				/>
			)}

			{selectedBrandCommunityDeal && (
				<BrandCommunityDealDetailsModal
					interestId={selectedBrandCommunityDeal.interestId}
					deal={selectedBrandCommunityDeal.deal}
					role="BRAND"
					onClose={() => setSelectedBrandCommunityDeal(null)}
					onUpdated={(updatedDeal) => {
						setSelectedBrandCommunityDeal({ deal: updatedDeal, interestId: selectedBrandCommunityDeal.interestId })
						setLockedDeals((prev) =>
							prev.map((d) =>
								d.id === updatedDeal.id
									? { ...d, paymentStatus: updatedDeal.paymentStatus ?? d.paymentStatus, totalAmount: updatedDeal.totalAmount ?? d.totalAmount }
									: d
							)
						)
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

			{selectedSpaceReportInterestId && (
				<SpaceDealReportModal
					interestId={selectedSpaceReportInterestId}
					role="BRAND"
					onClose={() => setSelectedSpaceReportInterestId(null)}
				/>
			)}

			{selectedBrandCommunityReport && (
				<BrandCommunityDealReportModal
					interestId={selectedBrandCommunityReport.interestId}
					deal={selectedBrandCommunityReport.deal}
					report={selectedBrandCommunityReport.deal.report ?? null}
					role="BRAND"
					onClose={() => setSelectedBrandCommunityReport(null)}
					onSaved={() => {}}
				/>
			)}
		</div>
	)
}
