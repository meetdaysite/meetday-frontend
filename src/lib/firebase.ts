import { initializeApp, getApps } from "firebase/app"
import { browserLocalPersistence, getAuth, setPersistence } from "firebase/auth"

const firebaseConfig = {
	apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
	authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
	projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
	storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
	messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
	appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
export const auth = getAuth(app)

if (typeof window !== "undefined") {
	// Persist sign-in across tab closes and browser restarts until explicit sign-out
	void setPersistence(auth, browserLocalPersistence).catch(() => undefined)

	if (
		(window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") &&
		process.env.NEXT_PUBLIC_FIREBASE_TEST_PHONE_MODE === "true"
	) {
		console.log("Firebase: Disabling app verification for test phone numbers on localhost.")
		auth.settings.appVerificationDisabledForTesting = true
	}
}

