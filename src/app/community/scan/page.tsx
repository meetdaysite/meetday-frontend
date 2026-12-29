"use client"

import { Suspense, useEffect, useState } from "react"
import Image from "next/image"
import { useSearchParams } from "next/navigation"
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth"
import { auth } from "@/lib/firebase"
import { verifySession } from "@/lib/scannerApi"
import type { VerifySessionResponse, ScanResult } from "@/lib/scannerApi"
import { Button } from "@/components/ui/Button"
import { ScanInvalidToken } from "./_components/ScanInvalidToken"
import { ScanHome } from "./_components/ScanHome"
import { ScanCamera } from "./_components/ScanCamera"
import { ScanResultApproved } from "./_components/ScanResultApproved"
import { ScanResultGroup } from "./_components/ScanResultGroup"
import { ScanResultDuplicate } from "./_components/ScanResultDuplicate"
import { ScanManual } from "./_components/ScanManual"
import { ScanResultInvalid } from "./_components/ScanResultInvalid"

type AppState =
	| { screen: "AUTH_LOADING" }
	| { screen: "SIGN_IN_REQUIRED"; error?: string }
	| { screen: "WRONG_ACCOUNT"; email: string | null; message?: string }
	| { screen: "VALIDATING" }
	| { screen: "INVALID"; message?: string }
	| { screen: "LOAD_ERROR" }
	| { screen: "HOME" }
	| { screen: "SCANNING" }
	| { screen: "MANUAL" }
	| { screen: "APPROVED"; result: Extract<ScanResult, { status: "APPROVED" }> }
	| { screen: "GROUP"; result: Extract<ScanResult, { status: "GROUP_PARTIAL" }> }
	| { screen: "DUPLICATE"; result: Extract<ScanResult, { status: "DUPLICATE" }> }
	| { screen: "TICKET_INVALID"; message?: string }

function isLinkDeadStatus(status: number | undefined): boolean {
	return status === 401 || status === 410
}

function ScanPageInner() {
	const searchParams = useSearchParams()
	const token = searchParams.get("token") ?? ""
	const [firebaseUser, setFirebaseUser] = useState<User | null>(null)
	const [authReady, setAuthReady] = useState(false)
	const [signingIn, setSigningIn] = useState(false)
	const [sessionData, setSessionData] = useState<VerifySessionResponse | null>(null)
	const [state, setState] = useState<AppState>({ screen: "AUTH_LOADING" })

	useEffect(() => {
		const unsub = onAuthStateChanged(auth, (user) => {
			setFirebaseUser(user)
			setAuthReady(true)
		})
		return () => unsub()
	}, [])

	function loadSession(currentUser: User | null) {
		if (!token) {
			setState({ screen: "INVALID" })
			return
		}
		if (!currentUser) {
			setSessionData(null)
			setState({ screen: "SIGN_IN_REQUIRED" })
			return
		}
		setState({ screen: "VALIDATING" })
		verifySession(token)
			.then((data) => {
				setSessionData(data)
				setState({ screen: "HOME" })
			})
			.catch((err: unknown) => {
				const status = (err as { status?: number }).status
				const message = err instanceof Error ? err.message : undefined
				if (status === 403) {
					setSessionData(null)
					setState({ screen: "WRONG_ACCOUNT", email: currentUser.email, message })
				} else if (isLinkDeadStatus(status)) {
					setSessionData(null)
					setState({ screen: "INVALID", message: status === 410 ? "expired" : message })
				} else {
					setState({ screen: "LOAD_ERROR" })
				}
			})
	}

	useEffect(() => {
		if (!authReady) return
		// eslint-disable-next-line react-hooks/set-state-in-effect
		loadSession(firebaseUser)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [token, authReady, firebaseUser?.uid])

	async function handleGoogleSignIn() {
		setSigningIn(true)
		try {
			const provider = new GoogleAuthProvider()
			provider.setCustomParameters({ prompt: "select_account" })
			await signInWithPopup(auth, provider)
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Could not sign in with Google."
			setState({ screen: "SIGN_IN_REQUIRED", error: msg })
		} finally {
			setSigningIn(false)
		}
	}

	async function handleSwitchAccount() {
		await signOut(auth)
		setSessionData(null)
		setState({ screen: "SIGN_IN_REQUIRED" })
	}

	if (state.screen === "AUTH_LOADING" || state.screen === "VALIDATING") return <ValidatingScreen />

	if (state.screen === "SIGN_IN_REQUIRED") {
		return (
			<ScannerSignInGate
				loading={signingIn}
				error={state.error}
				onGoogleSignIn={() => void handleGoogleSignIn()}
			/>
		)
	}

	if (state.screen === "WRONG_ACCOUNT") {
		return (
			<WrongAccountScreen
				email={state.email}
				message={state.message}
				onSwitchAccount={() => void handleSwitchAccount()}
			/>
		)
	}

	if (state.screen === "INVALID") return <ScanInvalidToken message={state.message} />

	if (state.screen === "LOAD_ERROR") return <LoadErrorScreen onRetry={() => loadSession(firebaseUser)} />

	if (!sessionData) return <ValidatingScreen />

	function handleSessionExpired() {
		setState({ screen: "INVALID", message: "expired" })
	}

	function handleScanResult(result: ScanResult) {
		if (result.status === "APPROVED") {
			setState({ screen: "APPROVED", result })
		} else if (result.status === "GROUP_PARTIAL") {
			setState({ screen: "GROUP", result })
		} else if (result.status === "DUPLICATE") {
			setState({ screen: "DUPLICATE", result })
		} else {
			setState({ screen: "TICKET_INVALID", message: result.message })
		}
	}

	switch (state.screen) {
		case "HOME":
			return (
				<ScanHome
					sessionData={sessionData}
					token={token}
					onStartScanning={() => setState({ screen: "SCANNING" })}
					onManualCheckIn={() => setState({ screen: "MANUAL" })}
					onSessionExpired={handleSessionExpired}
				/>
			)
		case "SCANNING":
			return (
				<ScanCamera
					sessionData={sessionData}
					token={token}
					onResult={handleScanResult}
					onPause={() => setState({ screen: "HOME" })}
					onManualCheckIn={() => setState({ screen: "MANUAL" })}
					onSessionExpired={handleSessionExpired}
				/>
			)
		case "APPROVED":
			return (
				<ScanResultApproved
					result={state.result}
					onScanNext={() => setState({ screen: "SCANNING" })}
				/>
			)
		case "GROUP":
			return (
				<ScanResultGroup
					result={state.result}
					sessionData={sessionData}
					onScanNextMember={() => setState({ screen: "SCANNING" })}
					onFinishLater={() => setState({ screen: "HOME" })}
				/>
			)
		case "DUPLICATE":
			return (
				<ScanResultDuplicate
					result={state.result}
					sessionData={sessionData}
					onScanNext={() => setState({ screen: "SCANNING" })}
				/>
			)
		case "TICKET_INVALID":
			return (
				<ScanResultInvalid
					message={state.message}
					onScanNext={() => setState({ screen: "SCANNING" })}
				/>
			)

		case "MANUAL":
			return (
				<ScanManual
					sessionData={sessionData}
					token={token}
					onResult={handleScanResult}
					onBack={() => setState({ screen: "SCANNING" })}
				/>
			)
	}
}

export default function ScanPage() {
	return (
		<Suspense fallback={<ValidatingScreen />}>
			<ScanPageInner />
		</Suspense>
	)
}

function LoadErrorScreen({ onRetry }: { onRetry: () => void }) {
	return (
		<div className="min-h-screen flex flex-col items-center justify-center p-8 bg-surface-canvas gap-6">
			<div className="size-20 rounded-avatar bg-surface-warning-soft flex items-center justify-center">
				<svg width="36" height="36" viewBox="0 0 24 24" fill="none" className="text-text-warning" aria-hidden>
					<path d="M1 4v6h6M23 20v-6h-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
					<path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
				</svg>
			</div>
			<div className="text-center max-w-xs">
				<h1 className="text-title-md text-text-primary mb-2">Connection problem</h1>
				<p className="text-body-sm text-text-secondary leading-relaxed">
					Could not reach the server. Check your connection and try again.
				</p>
			</div>
			<Button onClick={onRetry} size="lg" radius="lg">
				Try again
			</Button>
		</div>
	)
}

function ValidatingScreen() {
	return (
		<div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-surface-canvas px-4">
			<Image src="/assets/brand_logo.svg" alt="Meetday" width={120} height={32} className="h-8 w-auto" priority />
			<div className="size-8 rounded-avatar border-2 border-action-primary border-t-transparent animate-spin" />
			<p className="text-label-sm text-text-tertiary">Verifying your access…</p>
		</div>
	)
}

function ScannerSignInGate({
	loading,
	error,
	onGoogleSignIn,
}: {
	loading: boolean
	error?: string
	onGoogleSignIn: () => void
}) {
	return (
		<div className="min-h-screen flex flex-col items-center justify-center p-6 bg-surface-canvas gap-6">
			<Image src="/assets/brand_logo.svg" alt="Meetday" width={120} height={32} className="h-8 w-auto" priority />
			<div className="w-full max-w-sm rounded-2xl border-2 border-black bg-white p-6 text-center space-y-4 shadow-[4px_4px_0px_#000]">
				<div className="space-y-1.5">
					<h1 className="text-title-md text-text-primary">Sign in to scan tickets</h1>
					<p className="text-body-sm text-text-secondary leading-relaxed">
						Sign in with the email address this scanner link was sent to, or with an admin account.
					</p>
				</div>
				{error && (
					<p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>
				)}
				<button
					type="button"
					disabled={loading}
					onClick={onGoogleSignIn}
					className="w-full h-11 rounded-xl border-2 border-black bg-[#FFC940] px-4 text-sm font-bold text-black hover:bg-[#f5be2e] disabled:opacity-50 transition-colors"
				>
					{loading ? "Signing in…" : "Continue with Google"}
				</button>
			</div>
		</div>
	)
}

function WrongAccountScreen({
	email,
	message,
	onSwitchAccount,
}: {
	email: string | null
	message?: string
	onSwitchAccount: () => void
}) {
	return (
		<div className="min-h-screen flex flex-col items-center justify-center p-6 bg-surface-canvas gap-6">
			<Image src="/assets/brand_logo.svg" alt="Meetday" width={120} height={32} className="h-8 w-auto" priority />
			<div className="w-full max-w-sm rounded-2xl border-2 border-black bg-white p-6 text-center space-y-4 shadow-[4px_4px_0px_#000]">
				<div className="space-y-1.5">
					<h1 className="text-title-md text-text-primary">Access denied</h1>
					<p className="text-body-sm text-text-secondary leading-relaxed">
						{message ??
							"This scanner link is assigned to a different email account. Sign in with the approved email or an admin account."}
					</p>
					{email && (
						<p className="text-xs font-semibold text-text-primary pt-1">
							Signed in as: <span className="font-mono">{email}</span>
						</p>
					)}
				</div>
				<button
					type="button"
					onClick={onSwitchAccount}
					className="w-full h-11 rounded-xl border-2 border-black bg-[#FFC940] px-4 text-sm font-bold text-black hover:bg-[#f5be2e] transition-colors"
				>
					Switch Account
				</button>
			</div>
		</div>
	)
}
