/**
 * Shared Brand / Community Portal class primitives for `/t/[slug]`.
 * Display/form cards remain grounded cleanly (no misleading lift on static containers),
 * while interactive buttons use tactile offset-shadow press animations.
 */

export const PORTAL_CARD =
	"bg-white border-[3px] border-black rounded-[28px] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]"

export const PORTAL_BTN_YELLOW =
	"inline-flex items-center justify-center gap-2 bg-[#FFC940] text-black border-[3px] border-black rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[3px] hover:translate-y-[3px] hover:bg-[#EE2C2C] hover:text-white active:shadow-none active:translate-x-[4px] active:translate-y-[4px] transition-all duration-150 select-none cursor-pointer disabled:opacity-50 disabled:pointer-events-none"

export const PORTAL_BTN_RED =
	"inline-flex items-center justify-center gap-2 bg-[#EE2C2C] text-white border-[3px] border-black rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[3px] hover:translate-y-[3px] hover:bg-[#D12525] active:shadow-none active:translate-x-[4px] active:translate-y-[4px] transition-all duration-150 select-none cursor-pointer disabled:opacity-50 disabled:pointer-events-none"

export const PORTAL_BTN_WHITE =
	"inline-flex items-center justify-center gap-2 bg-white text-black border-[2px] border-black rounded-xl font-black text-xs uppercase tracking-wider shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] hover:bg-slate-50 active:translate-x-[2px] active:translate-y-[2px] transition-all duration-150 select-none cursor-pointer disabled:opacity-45 disabled:pointer-events-none"

export const PORTAL_INPUT =
	"w-full h-12 px-4 rounded-xl border-[2px] border-black/20 bg-slate-50 text-black font-semibold text-base sm:text-sm placeholder:text-black/40 outline-none focus:border-black focus:bg-white hover:border-black/40 transition-colors disabled:bg-slate-100 disabled:text-black/60 disabled:cursor-not-allowed"
