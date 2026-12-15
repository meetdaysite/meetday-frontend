interface RazorpayOptions {
	key: string
	amount: number
	currency: string
	order_id: string
	name: string
	description: string
	prefill?: {
		name?: string
		email?: string
		contact?: string
	}
	readonly?: {
		email?: boolean
		contact?: boolean
		name?: boolean
	}
	retry?: {
		enabled: boolean
		max_count?: number
	}
	notes?: Record<string, string>
	handler: (response: RazorpayPaymentResponse) => void
	theme?: { color: string }
	modal?: {
		ondismiss?: () => void
		backdropclose?: boolean
	}
}

interface RazorpayPaymentResponse {
	razorpay_order_id: string
	razorpay_payment_id: string
	razorpay_signature: string
}

interface RazorpayFailureResponse {
	error: {
		code: string
		description: string
		reason: string
		source: string
		step: string
		metadata: { order_id: string; payment_id: string }
	}
}

interface RazorpayInstance {
	open(): void
	on(event: "payment.failed", handler: (response: RazorpayFailureResponse) => void): void
}

interface Window {
	Razorpay: new (options: RazorpayOptions) => RazorpayInstance
}
