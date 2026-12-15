import type { Metadata } from "next"

export const metadata: Metadata = {
	title: "Event Tickets | Meetday",
	robots: {
		index: false,
		follow: false,
	},
}

export default function TicketedEventLayout({ children }: { children: React.ReactNode }) {
	return (
		<div className="min-h-dvh lg:h-full flex bg-[#EE2C2C] p-2 sm:p-4 lg:overflow-hidden">
			<div className="flex-1 flex flex-col min-w-0 min-h-0 bg-white rounded-[22px] sm:rounded-[36px] overflow-x-clip lg:overflow-hidden">
				{children}
			</div>
		</div>
	)
}
