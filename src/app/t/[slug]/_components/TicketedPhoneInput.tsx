"use client"

import { CountrySelect } from "@/components/auth/PhoneField"
import { getMaxPhoneDigits, type Country } from "@/lib/countries"

interface TicketedPhoneInputProps {
	id?: string
	country: Country
	nationalNumber: string
	disabled?: boolean
	verified?: boolean
	placeholder?: string
	onCountryChange: (country: Country) => void
	onNumberChange: (digits: string) => void
	onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
}

export function TicketedPhoneInput({
	id,
	country,
	nationalNumber,
	disabled = false,
	verified = false,
	placeholder = "98765 43210",
	onCountryChange,
	onNumberChange,
	onKeyDown,
}: TicketedPhoneInputProps) {
	const maxDigits = getMaxPhoneDigits(country.dialCode)

	return (
		<div
			className={`relative flex items-stretch h-11 rounded-xl border-[2px] border-black transition-all ${
				verified
					? "bg-slate-100 opacity-85"
					: disabled
						? "bg-slate-100 opacity-65"
						: "bg-white focus-within:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
			}`}
		>
			<CountrySelect
				value={country}
				onChange={(nextCountry) => {
					onCountryChange(nextCountry)
					const nextMax = getMaxPhoneDigits(nextCountry.dialCode)
					if (nationalNumber.length > nextMax) {
						onNumberChange(nationalNumber.slice(0, nextMax))
					}
				}}
				disabled={disabled}
			/>
			<input
				id={id}
				type="tel"
				inputMode="tel"
				autoComplete="tel-national"
				maxLength={maxDigits}
				disabled={disabled}
				readOnly={disabled}
				value={nationalNumber}
				onChange={(e) => onNumberChange(e.target.value.replace(/\D/g, "").slice(0, maxDigits))}
				onKeyDown={onKeyDown}
				placeholder={placeholder}
				className="flex-1 min-w-0 h-full px-3 rounded-r-xl bg-transparent text-black font-semibold text-base sm:text-sm outline-none placeholder:text-black/35 tabular-nums disabled:cursor-not-allowed"
			/>
		</div>
	)
}
