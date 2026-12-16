"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import clsx from "clsx"
import { Icon } from "@/components/ui/Icon"
import AltArrowDownSvg from "@/icons/outlined/alt-arrow-down.svg"
import CheckSvg from "@/icons/outlined/check.svg"

export type FlowVisualStep = "gate" | "tickets" | "checkout" | "confirming" | "confirmed"

interface TicketedTopBarProps {
	flowStep: FlowVisualStep
	authLoading: boolean
	userEmail: string | null
	userDisplayName: string | null
	onOpenAuthModal: () => void
	onSignOut: () => void
}

const PROGRESS_STEPS: { id: "gate" | "tickets" | "checkout"; label: string }[] = [
	{ id: "gate", label: "Access" },
	{ id: "tickets", label: "Tickets" },
	{ id: "checkout", label: "Checkout" },
]

export function TicketedTopBar({
	flowStep,
	authLoading,
	userEmail,
	userDisplayName,
	onOpenAuthModal,
	onSignOut,
}: TicketedTopBarProps) {
	const [menuOpen, setMenuOpen] = useState(false)
	const menuRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		if (!menuOpen) return
		const handleOutside = (e: MouseEvent) => {
			if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
				setMenuOpen(false)
			}
		}
		document.addEventListener("mousedown", handleOutside)
		return () => document.removeEventListener("mousedown", handleOutside)
	}, [menuOpen])

	const activeIndex =
		flowStep === "gate"
			? 0
			: flowStep === "tickets"
				? 1
				: flowStep === "checkout" || flowStep === "confirming"
					? 2
					: 3

	const shortName = userDisplayName?.trim() || userEmail?.split("@")[0] || "Account"
	const initial = shortName.charAt(0).toUpperCase() || "M"

	return (
		<header className="sticky top-0 z-40 shrink-0 bg-white border-b border-black/10 px-4 sm:px-8 lg:px-12 py-3 sm:py-4">
			<div className="w-full max-w-[1440px] mx-auto flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] gap-3 sm:gap-4">
				{/* Left: Official MeetDay logo */}
				<div className="flex items-center gap-4 min-w-0 md:col-start-1 md:justify-self-start">
					<Image
						src="/assets/brand_logo.svg"
						alt="Meetday"
						width={112}
						height={30}
						priority
						className="h-6.5 sm:h-8 w-auto shrink-0"
					/>
					<span className="hidden lg:inline-block h-5 w-px bg-black/15" aria-hidden />
					<p className="hidden lg:block text-sm font-semibold text-black/50 whitespace-nowrap">
						Welcome to <span className="text-[#EE2C2C] font-bold">Meetday</span>
					</p>
				</div>

				{/* Center: Step pill progress */}
				{flowStep !== "confirmed" && (
					<nav
						aria-label="Checkout progress"
						className="hidden md:flex md:col-start-2 md:justify-self-center items-center gap-2 rounded-full bg-slate-50 border-[2px] border-black px-2.5 py-1 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
					>
						{PROGRESS_STEPS.map((step, idx) => {
							const done = idx < activeIndex
							const current = idx === activeIndex
							return (
								<div key={step.id} className="flex items-center gap-2">
									<div
										className={clsx(
											"inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider transition-all duration-150",
											current
												? "bg-[#EE2C2C] text-white border border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
												: done
													? "bg-[#16A34A] text-white border border-black"
													: "text-black/45",
										)}
									>
										{done ? (
											<Icon as={CheckSvg} size="xs" color="inverse" />
										) : (
											<span>{idx + 1}.</span>
										)}
										<span>{step.label}</span>
									</div>
									{idx < PROGRESS_STEPS.length - 1 && (
										<span className="text-black/25 font-bold text-xs" aria-hidden>
											→
										</span>
									)}
								</div>
							)
						})}
					</nav>
				)}

				{/* Right: Account menu pill or Sign in CTA */}
				<div className="flex items-center gap-2 shrink-0 md:col-start-3 md:justify-self-end">
					{!authLoading &&
						(userEmail || userDisplayName ? (
							<div className="relative" ref={menuRef}>
								<button
									type="button"
									onClick={() => setMenuOpen((v) => !v)}
									aria-expanded={menuOpen}
									aria-label="Account menu"
									className="flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full border-[2px] border-black bg-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-amber-50 transition-all duration-150 cursor-pointer"
								>
									<span className="size-7 rounded-full bg-[#EE2C2C] border border-black text-white text-xs font-black flex items-center justify-center shrink-0">
										{initial}
									</span>
									<span className="hidden sm:inline text-xs font-black text-black max-w-36 truncate">
										{shortName}
									</span>
									<Icon
										as={AltArrowDownSvg}
										size="xs"
										color="primary"
										className={clsx("transition-transform duration-150", menuOpen && "rotate-180")}
									/>
								</button>

								{menuOpen && (
									<div className="absolute right-0 top-full mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-2xl border-[3px] border-black bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] py-2 z-50 animate-pop-in">
										{userEmail && (
											<div className="px-4 py-2 border-b border-black/10">
												<p className="text-[10px] font-black uppercase tracking-wider text-black/45">
													Signed in as
												</p>
												<p className="text-xs font-bold text-black truncate mt-0.5">
													{userEmail}
												</p>
											</div>
										)}
										<button
											type="button"
											onClick={() => {
												setMenuOpen(false)
												onSignOut()
											}}
											className="w-full text-left px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#EE2C2C] hover:bg-red-50 transition-colors cursor-pointer"
										>
											Sign out
										</button>
									</div>
								)}
							</div>
						) : (
							<button
								type="button"
								onClick={onOpenAuthModal}
								className="px-3 sm:px-4 py-2 bg-[#FFC940] text-black border-[2px] border-black rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider whitespace-nowrap shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:bg-[#EE2C2C] hover:text-white active:shadow-none active:translate-x-[3px] active:translate-y-[3px] transition-all duration-150 cursor-pointer"
							>
								Sign in / Sign up
							</button>
						))}
				</div>
			</div>

			{/* Mobile compact step bar (< md) */}
			{flowStep !== "confirmed" && (
				<nav
					aria-label="Mobile checkout progress"
					className="md:hidden mt-2.5 pt-2.5 border-t border-black/10 flex items-center justify-between gap-1.5"
				>
					{PROGRESS_STEPS.map((step, idx) => {
						const done = idx < activeIndex
						const current = idx === activeIndex
						return (
							<div
								key={step.id}
								className={clsx(
									"flex-1 inline-flex items-center justify-center gap-1 py-1 px-2 rounded-full text-[10px] font-black uppercase tracking-wider transition-all duration-150",
									current
										? "bg-[#EE2C2C] text-white border border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
										: done
											? "bg-[#16A34A] text-white border border-black"
											: "bg-slate-100 text-black/45 border border-black/15",
								)}
							>
								{done ? (
									<Icon as={CheckSvg} size="xs" color="inverse" />
								) : (
									<span>{idx + 1}.</span>
								)}
								<span>{step.label}</span>
							</div>
						)
					})}
				</nav>
			)}
		</header>
	)
}
