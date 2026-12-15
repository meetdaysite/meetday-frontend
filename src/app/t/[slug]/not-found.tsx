import Image from "next/image"

export default function TicketedEventNotFound() {
	return (
		<div className="flex-1 flex flex-col min-h-0 bg-white overflow-y-auto">
			<header className="flex items-center justify-between px-5 sm:px-8 lg:px-12 py-4 border-b border-black/10 shrink-0 bg-white">
				<Image
					src="/assets/brand_logo.svg"
					alt="Meetday"
					width={120}
					height={32}
					priority
					className="h-8 w-auto"
				/>
			</header>

			<main className="flex-1 flex items-center justify-center px-5 sm:px-8 lg:px-12 py-10">
				<div className="w-full max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-10 lg:gap-14">
					<div className="w-full max-w-md lg:w-1/2 flex items-center justify-center order-first lg:order-last">
						<Image
							src="/assets/errors/404.png"
							alt="Event not found"
							width={640}
							height={640}
							priority
							className="w-full h-auto"
						/>
					</div>

					<div className="w-full lg:w-1/2 flex flex-col items-center lg:items-start gap-5 text-center lg:text-left">
						<span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FFC940] border-[2px] border-black text-xs font-black uppercase tracking-wider text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
							Ticketing Unavailable
						</span>
						<h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-black text-black leading-tight tracking-tight">
							This ticket link isn&apos;t <span className="text-[#EE2C2C]">active.</span>
						</h1>
						<p className="text-sm sm:text-base font-semibold text-black/60 max-w-md leading-relaxed">
							The event URL may be incorrect, unpublished, or its sales window has closed.
						</p>
					</div>
				</div>
			</main>
		</div>
	)
}
