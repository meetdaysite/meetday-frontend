import apiClient from "./axios"
import type { Event, EventDraftPayload, EventsListResponse, ApiEventStatus, EventRevision, UpdatePublishedEventPayload } from "@/types/event"

// ─── Errors ───────────────────────────────────────────────────────────────────

export class UserNotFoundError extends Error {
	constructor() {
		super("User not found")
		this.name = "UserNotFoundError"
	}
}

// ─── Shared types ─────────────────────────────────────────────────────────────

export type UserDetails = {
	id: string
	phone?: string
	email?: string
	firstName?: string
	lastName?: string
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export type AuthMeData = {
	id: string
	email: string | null
	firstName: string | null
	lastName: string | null
	phone: string | null
	avatarUrl: string | null
	isActive: boolean
	role: { name: string }
	// One login can hold host, brand, spaces, and admin access at once — these report what this
	// identity actually has, independent of the single primary `role` above.
	hasHostAccess: boolean
	hasBrandAccess: boolean
	hasSpaceAccess: boolean
	adminRole: string | null
	attendeeProfile: unknown | null
	createdAt: string
	updatedAt: string
}

export async function getAuthMe(): Promise<AuthMeData> {
	const { data } = await apiClient.get<{ success: boolean; data: AuthMeData }>("/auth/me")
	return data.data
}

export type TicketedBuyerProfile = {
	userId: string
	verifiedEmail: string | null
	verifiedPhone: string | null
	emailVerified: boolean
	phoneVerified: boolean
	fullName: string | null
	savedPhoneHint: string | null
}

export async function bootstrapTicketedBuyer(fullName?: string): Promise<TicketedBuyerProfile> {
	const { data } = await apiClient.post<{ success: boolean; data: TicketedBuyerProfile }>(
		"/auth/ticketed/bootstrap",
		fullName ? { fullName } : {},
	)
	return data.data
}

export async function verifyTicketedPhoneProof(payload: {
	phoneProofToken: string
	fullName?: string
}): Promise<{ verifiedPhone: string; phoneVerified: boolean; fullName: string | null }> {
	const { data } = await apiClient.post<{
		success: boolean
		data: { verifiedPhone: string; phoneVerified: boolean; fullName: string | null }
	}>("/auth/ticketed/verify-phone", payload)
	return data.data
}

export async function sendTicketedEmailOtp(
	email: string,
): Promise<{ message: string; expiresInSeconds: number; cooldownSeconds: number }> {
	const { data } = await apiClient.post<{
		success: boolean
		data: { message: string; expiresInSeconds: number; cooldownSeconds: number }
	}>("/auth/ticketed/email-otp/send", { email })
	return data.data
}

export async function verifyTicketedEmailOtp(payload: {
	email: string
	otp: string
	fullName?: string
}): Promise<{ verifiedEmail: string; emailVerified: boolean; fullName: string | null }> {
	const { data } = await apiClient.post<{
		success: boolean
		data: { verifiedEmail: string; emailVerified: boolean; fullName: string | null }
	}>("/auth/ticketed/email-otp/verify", payload)
	return data.data
}

export async function checkPhone(phone: string): Promise<{ exists: boolean }> {
	const { data } = await apiClient.get<{ success: boolean; data: { exists: boolean } }>(
		"/auth/check-phone",
		{ params: { phone } },
	)
	return data.data
}

export type UpdateUserPayload = {
	firstName?: string
	lastName?: string
}

export async function updateUserDetails(payload: UpdateUserPayload): Promise<UserDetails> {
	const { data } = await apiClient.patch<{ success: boolean; data: UserDetails }>("/users/me", payload)
	return data.data
}

export async function deleteAccount(reason?: string): Promise<{ message: string }> {
	const { data } = await apiClient.delete<{ message: string }>("/users/me", {
		data: reason ? { reason } : {},
	})
	return data
}

// ─── Host profile ─────────────────────────────────────────────────────────────

export type HostProfile = {
	id: string
	userId: string
	hostType: "INDIVIDUAL" | "BUSINESS"
	displayName?: string
	legalName?: string
	communityName?: string | null
	avatarUrl?: string | null
	gender?: string
	gstin?: string | null
	hostBio?: string | null
	tagline?: string
	languages?: string[]
	socialLinks?: {
		youtube?: string
		instagram?: string
		linkedin?: string
		website?: string
	}
	portfolioLinks?: string[]
	pan?: string
	kycStatus: "NOT_SUBMITTED" | "PENDING" | "VERIFIED" | "FAILED"
	kycVerifiedAt?: string | null
	kycFailureReason?: string | null
	panVerificationStatus: "NOT_SUBMITTED" | "PENDING" | "VERIFIED" | "FAILED"
	panVerificationReference?: string
	bankVerificationStatus: "NOT_SUBMITTED" | "PENDING" | "VERIFIED" | "FAILED"
	// The host's own previously-submitted bank details — shown back so a pending/rejected
	// submission can be reviewed and edited before resubmitting.
	bankDetails?: {
		status: string
		accountHolderName: string | null
		bankName: string | null
		ifscCode: string | null
		accountNumber: string | null
		rejectionReason: string | null
	} | null
	approvalStatus: "PENDING" | "APPROVED" | "REJECTED"
	approvedAt?: string | null
	approvedBy?: string | null
	rejectionReason?: string | null
	currentPlan?: "DISCOVER" | "COMMUNITY" | "SELL"
	totalEventsHosted?: number
	averageRating?: number | null
	totalReviews?: number
	yearsOfExperience?: number
	totalEventsPreviouslyHosted?: number
	operatingCities?: string[]
	categories?: Array<{
		hostProfileId: string
		categoryId: string
		category: {
			id: string
			name: string
			description: string
			isActive: boolean
		}
	}>
	address?: {
		id?: string
		addressLine1: string
		addressLine2?: string
		city: string
		state: string
		pincode: string
		country?: string
	}
	phone?: string | null
	email?: string | null
}

export type UpdateHostProfilePayload = {
	avatarUrl?: string | null
	displayName?: string
	communityName?: string | null
	email?: string
	hostType?: "INDIVIDUAL" | "BUSINESS"
	hostBio?: string
	tagline?: string
	gender?: string
	pan?: string
	legalName?: string
	gstin?: string | null
	languages?: string[]
	portfolioLinks?: string[]
	yearsOfExperience?: number
	totalEventsPreviouslyHosted?: number
	operatingCities?: string[]
	categoryIds?: string[]
	socialLinks?: {
		youtube?: string
		instagram?: string
		linkedin?: string
		website?: string
	}
	address?: {
		addressLine1: string
		addressLine2?: string
		city: string
		state: string
		pincode: string
		country?: string
	}
}

export async function getHostProfile(): Promise<HostProfile> {
	const { data } = await apiClient.get<{ success: boolean; data: HostProfile }>("/hosts/me")
	return data.data
}

export async function updateHostProfile(payload: UpdateHostProfilePayload): Promise<HostProfile> {
	const { data } = await apiClient.patch<{ success: boolean; data: HostProfile }>("/hosts/profile", payload)
	return data.data
}

export type CompanyType = "BRAND" | "AGENCY"

export type BrandProfile = {
	id: string
	userId: string
	brandName: string
	socialLinks?: {
		instagram?: string
		linkedin?: string
		youtube?: string
		website?: string
	}
	workEmail?: string | null
	contactPhone?: string | null
	logoKey?: string | null
	logoUrl?: string | null
	companyType?: CompanyType | null
	aboutCompany?: string | null
	industry?: string | null
	categories: Category[]
	isProfileComplete: boolean
	approvalStatus?: "PENDING" | "APPROVED" | "REJECTED"
	phone?: string | null
	email?: string | null
	firstName?: string
	lastName?: string
	createdAt?: string
	updatedAt?: string
}

export type UpdateBrandProfilePayload = {
	brandName?: string
	categoryIds?: string[]
	socialLinks?: {
		instagram?: string
		linkedin?: string
		youtube?: string
		website?: string
	}
	workEmail?: string
	contactPhone?: string
	logoKey?: string
	companyType?: CompanyType
	aboutCompany?: string
	industry?: string
}

export async function getBrandProfile(): Promise<BrandProfile> {
	const { data } = await apiClient.get<{ success: boolean; data: BrandProfile }>("/brands/me")
	return data.data
}

export async function updateBrandProfile(payload: UpdateBrandProfilePayload): Promise<BrandProfile> {
	const { data } = await apiClient.patch<{ success: boolean; data: BrandProfile }>("/brands/me", payload)
	return data.data
}

// ─── Team members (shared shape for both Brand and Host/Community accounts) ───

export type TeamMember = {
	id: string
	name: string | null
	email: string
	role: "OWNER" | "MEMBER"
	status: "PENDING" | "ACTIVE"
	canManageMembers: boolean
}

export type TeamMembersList = {
	members: TeamMember[]
	viewerCanManage: boolean
	viewerIsOwner: boolean
}

export async function getBrandTeamMembers(): Promise<TeamMembersList> {
	const { data } = await apiClient.get<{ success: boolean; data: TeamMembersList }>("/brands/members")
	return data.data
}

export async function inviteBrandTeamMember(email: string): Promise<TeamMember> {
	const { data } = await apiClient.post<{ success: boolean; data: TeamMember }>("/brands/members", { email })
	return data.data
}

export async function removeBrandTeamMember(memberId: string): Promise<void> {
	await apiClient.delete(`/brands/members/${memberId}`)
}

export async function setBrandMemberPermission(memberId: string, canManageMembers: boolean): Promise<void> {
	await apiClient.patch(`/brands/members/${memberId}/permission`, { canManageMembers })
}

export type BrandCommunity = {
	id: string
	hostProfileId: string
	name: string
	about: string
	logoUrl: string | null
	size: string
	avgGuestCount: string
	experiencesPerYear: string
	audienceAge?: string | null
	operatingCities: string[]
	socialLinks?: {
		instagram?: string
		linkedin?: string
		youtube?: string
		website?: string
	} | null
	categories: Category[]
	secondaryImageKey?: string | null
	secondaryImageUrl?: string | null
	pastEvents?: PastEvent[]
	brandsWorkedWith?: BrandWorkedWith[]
}

export async function getBrandCommunities(): Promise<{ communities: BrandCommunity[]; total: number }> {
	const { data } = await apiClient.get<{ success: boolean; data: { communities: BrandCommunity[]; total: number } }>(
		"/sponsorships/communities",
	)
	return data.data
}

// ─── Registration ─────────────────────────────────────────────────────────────

export type RegisterPayload = {
	firstName: string
	lastName: string
	email: string
	phone?: string
	accountType: "HOST"
	hostType: "INDIVIDUAL" | "BUSINESS"
	displayName?: string
	communityName?: string
	hostBio?: string
	tagline?: string
	gender?: string
	legalName?: string
	pan?: string
	languages?: string[]
	address?: {
		addressLine1: string
		addressLine2?: string
		city: string
		state: string
		pincode: string
		country?: string
	}
	socialLinks?: {
		instagram?: string
		linkedin?: string
		youtube?: string
		website?: string
	}
	portfolioLinks?: string[]
	categoryIds: string[]
	yearsOfExperience: number
	totalEventsPreviouslyHosted: number
	operatingCities: string[]
}

export async function registerHost(payload: RegisterPayload): Promise<void> {
	await apiClient.post("/auth/register", payload)
}

// Brands are a separate, minimal account type on the backend — just contact identity + brand name.
export type BrandRegisterPayload = {
	firstName: string
	lastName: string
	email: string
	phone?: string
	accountType: "BRAND"
	brandName?: string
	gender?: string
	categoryIds?: string[]
	socialLinks?: {
		instagram?: string
		linkedin?: string
		youtube?: string
		website?: string
	}
}

export async function registerBrand(payload: BrandRegisterPayload): Promise<void> {
	await apiClient.post("/auth/register", payload)
}

// Space Partners are venue/space accounts — minimal signup fields, profile activation happens
// separately via POST /spaces/community (mirrors the host community-profile pattern).
export type SpaceRegisterPayload = {
	firstName: string
	lastName: string
	email: string
	phone?: string
	accountType: "SPACE"
	businessName: string
	operatingCities?: string[]
}

export async function registerSpace(payload: SpaceRegisterPayload): Promise<void> {
	await apiClient.post("/auth/register", payload)
}

// Called right after Firebase signup, before showing the onboarding form — if this email has a
// pending team invite, the UI can skip the full form and show a simple "join <accountName>" step.
// `hostType` (HOST invites only) lets the community onboarding wizard skip the "Individual vs
// Business" step too, since it's inherited from the community being joined.
export async function checkPendingInvite(
	accountType: "HOST" | "BRAND",
): Promise<{ matched: boolean; accountName?: string; hostType?: "INDIVIDUAL" | "BUSINESS" }> {
	const { data } = await apiClient.get<{
		success: boolean
		data: { matched: boolean; accountName?: string; hostType?: "INDIVIDUAL" | "BUSINESS" }
	}>("/auth/pending-invite", { params: { accountType } })
	return data.data
}

// ─── Attendee registration ────────────────────────────────────────────────────

export type AttendeeInterest = {
	interestId: string
	affinity: "LIKED" | "OPEN_TO" | "DISLIKED"
}

export type AttendeeVibeType = "LIFE_OF_PARTY" | "CHILL_OBSERVING" | "HERE_TO_CONNECT" | "OPEN_TO_WHATEVER"
export type AttendeeSocialStyle = "SOLO_EXPLORER" | "OPEN_TO_MEETING" | "BRINGING_GANG"

export type AttendeeRegisterPayload = {
	firstName: string
	lastName: string
	email?: string
	phone?: string
	vibeType?: AttendeeVibeType
	socialStyle?: AttendeeSocialStyle
	interests?: AttendeeInterest[]
}

export async function registerAttendee(payload: AttendeeRegisterPayload): Promise<void> {
	await apiClient.post("/auth/register", { ...payload, accountType: "USER" })
}

// ─── KYC ──────────────────────────────────────────────────────────────────────

export type PanVerifyResult = {
	referenceId: string | null
	panVerificationStatus: "VERIFIED" | "FAILED" | "PENDING"
	failureReason: string | null
}

export async function verifyPan(): Promise<PanVerifyResult> {
	const { data } = await apiClient.post<{ success: boolean; data: PanVerifyResult }>(
		"/hosts/kyc/pan/verify",
	)
	return data.data
}

export type BankVerifyPayload = {
	bankAccount: {
		accountNumber: string
		ifscCode: string
		accountHolderName: string
		bankName: string
	}
}

export type BankKycResult = {
	panReferenceId: string | null
	pennyDropReference: string | null
	kycStatus: "PENDING" | "VERIFIED" | "FAILED"
	panVerificationStatus: "PENDING" | "VERIFIED" | "FAILED"
	bankVerificationStatus: "PENDING" | "VERIFIED" | "FAILED"
	kycFailureReason: string | null
}

export async function verifyBankAccount(payload: BankVerifyPayload): Promise<BankKycResult> {
	const { data } = await apiClient.post<{ success: boolean; data: BankKycResult }>(
		"/hosts/kyc/bank/verify",
		payload,
	)
	return data.data
}

// ─── Reapply ──────────────────────────────────────────────────────────────────

export type ReapplyResult = {
	id: string
	kycStatus: "NOT_SUBMITTED" | "PENDING" | "VERIFIED" | "FAILED"
	panVerificationStatus: "NOT_SUBMITTED" | "PENDING" | "VERIFIED" | "FAILED"
	bankVerificationStatus: "NOT_SUBMITTED" | "PENDING" | "VERIFIED" | "FAILED"
	approvalStatus: "PENDING" | "APPROVED" | "REJECTED"
	kycFailureReason: string | null
	rejectionReason: string | null
}

// Allowed only when kycStatus is FAILED or approvalStatus is REJECTED — resets
// KYC/approval state so the host can resubmit via the KYC verify endpoints.
export async function reapplyAsHost(): Promise<ReapplyResult> {
	const { data } = await apiClient.post<{ success: boolean; data: ReapplyResult }>("/hosts/reapply")
	return data.data
}

// ─── Categories ───────────────────────────────────────────────────────────────

export type Category = {
	id: string
	name: string
	description: string
}

export async function getCategories(type?: "EXPERIENCE" | "SPACE"): Promise<Category[]> {
	const { data } = await apiClient.get<{ success: boolean; data: Category[] }>("/categories", { params: type ? { type } : undefined })
	return data.data
}

// ─── Subscription plans ───────────────────────────────────────────────────────

export type SubscriptionPlan = {
	id: string
	plan: "DISCOVER" | "COMMUNITY" | "SELL"
	yearlyPrice: number | null
	monthlyPrice: number | null
	platformFeeRate: number
	isActive: boolean
}

export async function getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
	const { data } = await apiClient.get<{ success: boolean; data: SubscriptionPlan[] }>(
		"/hosts/subscription/plans",
	)
	return data.data
}

// ─── Events ───────────────────────────────────────────────────────────────────

export type { Event, EventDraftPayload, EventsListResponse, ApiEventStatus, EventRevision, UpdatePublishedEventPayload }

export async function createEventDraft(payload: EventDraftPayload = {}): Promise<Event> {
	const { data } = await apiClient.post<{ success: boolean; data: Event }>("/events", payload)
	return data.data
}

export async function getMyEvents(params?: {
	status?: ApiEventStatus
	page?: number
	limit?: number
}): Promise<EventsListResponse> {
	let response: EventsListResponse = { events: [], total: 0, page: params?.page || 1, limit: params?.limit || 10 }
	try {
		const { data } = await apiClient.get<{ success: boolean; data: EventsListResponse }>(
			"/events/me",
			{ params },
		)
		response = data.data
	} catch (err) {
		/* ignore and fallback to local mocks */
	}

	try {
		const stored = localStorage.getItem("mock_created_events")
		if (stored) {
			const mockEventsMap: Record<string, Event> = JSON.parse(stored)
			const mockEventsList = Object.values(mockEventsMap)
			const filteredMock = params?.status
				? mockEventsList.filter(e => e.status === params.status)
				: mockEventsList

			// Merge so locally created events show up at the top
			response.events = [...filteredMock, ...response.events.filter(e => !mockEventsMap[e.id])]
			response.total = response.total + filteredMock.length
		}
	} catch {
		/* ignore */
	}

	return response
}

export async function getMyEventDetail(id: string): Promise<Event> {
	try {
		const { data } = await apiClient.get<{ success: boolean; data: Event }>(`/events/me/${id}`)
		return data.data
	} catch (err) {
		try {
			const stored = localStorage.getItem("mock_created_events")
			if (stored) {
				const mockEventsMap: Record<string, Event> = JSON.parse(stored)
				if (mockEventsMap[id]) {
					return mockEventsMap[id]
				}
			}
		} catch {
			/* ignore */
		}
		throw err
	}
}

export async function updateEventDraft(id: string, payload: EventDraftPayload): Promise<Event> {
	const { data } = await apiClient.patch<{ success: boolean; data: Event }>(
		`/events/${id}`,
		payload,
	)
	return data.data
}

export async function reviseEvent(id: string, payload: UpdatePublishedEventPayload): Promise<EventRevision> {
	const { data } = await apiClient.patch<{ success: boolean; data: EventRevision }>(
		`/events/${id}/revision`,
		payload,
	)
	return data.data
}

export async function submitEventForReview(id: string): Promise<Event> {
	const { data } = await apiClient.patch<{ success: boolean; data: Event }>(
		`/events/${id}/submit`,
	)
	return data.data
}

export async function deleteEventDraft(id: string): Promise<void> {
	await apiClient.delete(`/events/${id}`)
}

export async function cancelEvent(id: string, cancellationReason: string): Promise<Event> {
	const { data } = await apiClient.patch<{ success: boolean; data: Event }>(
		`/events/${id}/cancel`,
		{ cancellationReason },
	)
	return data.data
}

// ─── Sponsorship proposals ────────────────────────────────────────────────────

export type SponsorshipStatus = "DRAFT" | "UNDER_REVIEW" | "REJECTED" | "PUBLISHED"

export type SponsorTier = {
	name: string
	price: string
}

export type SponsorshipProposalPayload = {
	name?: string
	about?: string
	imageKey?: string
	eventDate?: string
	eventEndDate?: string
	venue?: string
	venues?: string[]
	venueCities?: string[]
	city?: string
	audienceProfile?: string[]
	ageGroup?: string
	guestCount?: string
	docKey?: string
	videoUrl?: string
	docName?: string
	docType?: string
	docSize?: number
	sponsorTiers?: SponsorTier[]
	sponsorshipType?: "CASH" | "BARTER" | "BOTH"
	// Disambiguates which profile to create/act as when the account has BOTH a Host and a Space
	// Partner profile under the same login — only meaningful on create.
	actorType?: "HOST" | "SPACE" | "BRAND"
}

export type SponsorshipProposal = {
	id: string
	hostProfileId: string | null
	spaceProfileId?: string | null
	brandProfileId?: string | null
	name: string | null
	about: string | null
	imageKey: string | null
	imageUrl?: string | null
	eventDate: string | null
	eventEndDate: string | null
	venue: string | null
	venues: string[]
	venueCities: string[]
	city: string | null
	audienceProfile: string[]
	ageGroup: string | null
	guestCount: string | null
	docKey: string | null
	docUrl?: string | null
	docName: string | null
	docType: string | null
	docSize: number | null
	videoUrl: string | null
	sponsorTiers: SponsorTier[]
	sponsorshipType?: "CASH" | "BARTER" | "BOTH"
	status: SponsorshipStatus
	pendingRevision: (SponsorshipProposalPayload & { imageUrl?: string | null; docUrl?: string | null }) | null
	adminRejectionRemark: string | null
	submittedAt: string | null
	createdAt: string
	updatedAt: string
}

export type SponsorshipProposalsListResponse = {
	proposals: SponsorshipProposal[]
	total: number
	page: number
	limit: number
}

export async function createSponsorshipProposal(
	payload: SponsorshipProposalPayload = {},
): Promise<SponsorshipProposal> {
	const { data } = await apiClient.post<{ success: boolean; data: SponsorshipProposal }>(
		"/sponsorships",
		payload,
	)
	return data.data
}

export async function updateSponsorshipProposal(
	id: string,
	payload: SponsorshipProposalPayload,
): Promise<SponsorshipProposal> {
	const { data } = await apiClient.patch<{ success: boolean; data: SponsorshipProposal }>(
		`/sponsorships/${id}`,
		payload,
	)
	return data.data
}

export async function getMySponsorshipProposals(params?: {
	status?: SponsorshipStatus
	page?: number
	limit?: number
	// Disambiguates which profile's proposals to list when the account has BOTH a Host and a Space
	// Partner profile under the same login.
	actorType?: "HOST" | "SPACE" | "BRAND"
}): Promise<SponsorshipProposalsListResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: SponsorshipProposalsListResponse }>(
		"/sponsorships/me",
		{ params },
	)
	return data.data
}

export async function getSponsorshipProposalDetail(id: string): Promise<SponsorshipProposal> {
	const { data } = await apiClient.get<{ success: boolean; data: SponsorshipProposal }>(
		`/sponsorships/${id}`,
	)
	return data.data
}

export async function submitSponsorshipProposal(id: string): Promise<SponsorshipProposal> {
	const { data } = await apiClient.patch<{ success: boolean; data: SponsorshipProposal }>(
		`/sponsorships/${id}/submit`,
	)
	return data.data
}

export async function deleteSponsorshipProposal(id: string): Promise<void> {
	await apiClient.delete(`/sponsorships/${id}`)
}

// ─── Brand: browse published sponsorship proposals ────────────────────────────

export type PublishedSponsorshipProposal = SponsorshipProposal & {
	ownerType?: "HOST" | "SPACE" | "BRAND"
	hostProfile: {
		id: string
		displayName?: string
		user: { firstName: string; lastName: string }
		categories: Category[]
	} | null
	spaceProfile?: {
		id: string
		businessName?: string
		user: { firstName: string; lastName: string }
		categories: Category[]
	} | null
	brandProfile?: {
		id: string
		brandName: string
		logoKey: string | null
		categories: Category[]
	} | null
}

export type PublishedSponsorshipsResponse = {
	proposals: PublishedSponsorshipProposal[]
	total: number
}

export async function getAllPublishedSponsorships(
	categoryId?: string,
): Promise<PublishedSponsorshipsResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: PublishedSponsorshipsResponse }>(
		"/sponsorships/published",
		{ params: categoryId ? { categoryId } : undefined },
	)
	return data.data
}

export type SponsorshipCommunityProfile = {
	id: string
	name: string
	about: string
	logoUrl: string | null
	size: string
	avgGuestCount: string
	experiencesPerYear: string
	audienceAge?: string | null
	categories: Category[]
}

export type PublishedSponsorshipDetail = SponsorshipProposal & {
	ownerType?: "HOST" | "SPACE" | "BRAND"
	hostProfile: {
		id: string
		displayName?: string
		operatingCities?: string[]
		socialLinks?: {
			instagram?: string
			linkedin?: string
			youtube?: string
			website?: string
		} | null
		user: { firstName: string; lastName: string }
	} | null
	spaceProfile?: {
		id: string
		businessName?: string
		operatingCities?: string[]
		socialLinks?: {
			instagram?: string
			linkedin?: string
			youtube?: string
			website?: string
		} | null
		user: { firstName: string; lastName: string }
	} | null
	brandProfile?: {
		id: string
		brandName: string
		logoUrl?: string | null
		companyType?: CompanyType | null
		aboutCompany?: string | null
		industry?: string | null
		categories: Category[]
		socialLinks?: {
			instagram?: string
			linkedin?: string
			youtube?: string
			website?: string
		} | null
	} | null
	community: SponsorshipCommunityProfile | null
	alreadyInterested?: boolean
}

export async function getPublishedSponsorshipDetail(id: string): Promise<PublishedSponsorshipDetail> {
	const { data } = await apiClient.get<{ success: boolean; data: PublishedSponsorshipDetail }>(
		`/sponsorships/published/${id}`,
	)
	return data.data
}

export async function markSponsorshipInterest(
	id: string,
): Promise<{ message: string; alreadyInterested: boolean }> {
	const { data } = await apiClient.post<{
		success: boolean
		data: { message: string; alreadyInterested: boolean }
	}>(`/sponsorships/published/${id}/interest`)
	return data.data
}

export async function markCampaignInterest(
	id: string,
	role: "HOST" | "SPACE" = "HOST",
): Promise<{ message: string; alreadyInterested: boolean; interestId?: string }> {
	const { data } = await apiClient.post<{
		success: boolean
		data: { message: string; alreadyInterested: boolean; interestId?: string }
	}>(`/campaigns/published/${id}/interest`, undefined, { params: { role } })
	return data.data
}

// ─── TriChat: Host ↔ Brand (+ Admin) chat tied to a sponsorship interest ────────

export type SponsorshipChatStatus = "REQUESTED" | "ACCEPTED"
export type ChatSenderType = "HOST" | "SPACE" | "BRAND" | "ADMIN"

export type SponsorshipChatThread = {
	id: string
	proposalId?: string | null
	proposalName?: string | null
	chatStatus: SponsorshipChatStatus
	createdAt: string
	chatAcceptedAt: string | null
	lastMessageAt: string | null
	lastMessagePreview: string | null
	counterpartName: string
	counterpartAvatarUrl?: string | null
	// Whether the proposal owner (from the Brand's point of view) is a Community or a Space.
	counterpartType?: "HOST" | "SPACE" | "BRAND"
	isOwner?: boolean
	unreadCount: number
	hasUnreadMention?: boolean
	sponsorshipProposalId?: string | null
	campaignId?: string | null
	isCampaign?: boolean
	isDealLocked?: boolean
	isDealClosed?: boolean
}

export type SponsorshipChatReplyTo = {
	id: string
	senderType: ChatSenderType
	content: string
	hasMedia: boolean
}

export type SponsorshipChatMessage = {
	id: string
	senderType: ChatSenderType
	senderId: string
	messageType?: "TEXT" | "SYSTEM"
	content: string
	mediaUrl?: string | null
	editedAt?: string | null
	deletedAt?: string | null
	seenByOther?: boolean
	createdAt: string
	wasRedacted?: boolean
	hostReadAt?: string | null
	brandReadAt?: string | null
	replyTo?: SponsorshipChatReplyTo | null
}

export async function getMySponsorshipChats(
	status?: SponsorshipChatStatus,
	role?: "HOST" | "SPACE" | "BRAND",
): Promise<SponsorshipChatThread[]> {
	const { data } = await apiClient.get<{ success: boolean; data: SponsorshipChatThread[] }>(
		"/sponsorships/chats",
		{
			params: {
				...(status && { status }),
				...(role && { role }),
			},
		},
	)
	return data.data
}

export async function getSponsorshipChatMessages(
	interestId: string,
	role?: "HOST" | "SPACE" | "BRAND",
): Promise<{ messages: SponsorshipChatMessage[]; chatStatus: SponsorshipChatStatus; unreadCount: number; firstUnreadMessageId: string | null }> {
	const { data } = await apiClient.get<{
		success: boolean
		data: { messages: SponsorshipChatMessage[]; chatStatus: SponsorshipChatStatus; unreadCount: number; firstUnreadMessageId: string | null }
	}>(`/sponsorships/chats/${interestId}/messages`, { params: role ? { role } : undefined })
	return data.data
}

export async function markThreadNotificationsRead(threadId: string): Promise<void> {
	await apiClient.patch("/notifications/read-by-thread", { threadId }).catch(() => {})
}

export async function sendSponsorshipChatMessage(
	interestId: string,
	payload: { content?: string; mediaKey?: string; replyToId?: string; messageType?: "TEXT" | "SYSTEM"; asRole?: "HOST" | "SPACE" | "BRAND" },
): Promise<SponsorshipChatMessage> {
	const { data } = await apiClient.post<{ success: boolean; data: SponsorshipChatMessage }>(
		`/sponsorships/chats/${interestId}/messages`,
		payload,
	)
	return data.data
}

export async function editSponsorshipChatMessage(
	interestId: string,
	messageId: string,
	content: string,
): Promise<SponsorshipChatMessage> {
	const { data } = await apiClient.patch<{ success: boolean; data: SponsorshipChatMessage }>(
		`/sponsorships/chats/${interestId}/messages/${messageId}`,
		{ content },
	)
	return data.data
}

export async function deleteSponsorshipChatMessage(interestId: string, messageId: string): Promise<void> {
	await apiClient.delete(`/sponsorships/chats/${interestId}/messages/${messageId}`)
}

export async function acceptSponsorshipChatRequest(
	interestId: string,
): Promise<{ message: string; chatStatus: SponsorshipChatStatus }> {
	const { data } = await apiClient.post<{
		success: boolean
		data: { message: string; chatStatus: SponsorshipChatStatus }
	}>(`/sponsorships/chats/${interestId}/accept`)
	return data.data
}

// ─── Deal Lock: negotiated final terms, host fills in, brand approves ─────────

export type SponsorshipDealStatus = "PENDING_APPROVAL" | "CHANGES_REQUESTED" | "APPROVED"

export type SponsorshipDeal = {
	id: string
	sponsorshipInterestId: string
	projectName: string
	startDate: string
	endDate: string | null
	time: string | null
	venue: string
	sponsorshipAmount: string | number
	deliverables: string
	sponsorshipCategory: string | null
	barterElements: string | null
	status: SponsorshipDealStatus
	version: number
	changeRequestNote: string | null
	approvedAt: string | null
	paymentStatus: "UNPAID" | "PAID"
	platformFeeAmount: string | number | null
	transactionFeeAmount: string | number | null
	taxAmount: string | number | null
	totalAmount: string | number | null
	paymentExpiresAt: string | null
	razorpayOrderId: string | null
	paidAt: string | null
	additionalNotes?: string | null
	otherTerms?: string | null
	invoicePdfKey: string | null
	createdAt: string
	updatedAt: string
}

export type SponsorshipDealPayload = {
	projectName: string
	startDate: string
	endDate?: string
	time?: string
	venue: string
	sponsorshipAmount: number
	deliverables: string
	sponsorshipCategory?: string
	barterElements?: string
	additionalNotes?: string
	otherTerms?: string
}

export async function getSponsorshipDeal(interestId: string): Promise<SponsorshipDeal | null> {
	const { data } = await apiClient.get<{ success: boolean; data: SponsorshipDeal | null }>(
		`/sponsorships/chats/${interestId}/deal`,
	)
	return data.data
}

export async function createSponsorshipDeal(
	interestId: string,
	payload: SponsorshipDealPayload,
): Promise<SponsorshipDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: SponsorshipDeal }>(
		`/sponsorships/chats/${interestId}/deal`,
		payload,
	)
	return data.data
}

export async function updateSponsorshipDeal(
	interestId: string,
	payload: SponsorshipDealPayload,
): Promise<SponsorshipDeal> {
	const { data } = await apiClient.patch<{ success: boolean; data: SponsorshipDeal }>(
		`/sponsorships/chats/${interestId}/deal`,
		payload,
	)
	return data.data
}

export async function approveSponsorshipDeal(interestId: string): Promise<SponsorshipDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: SponsorshipDeal }>(
		`/sponsorships/chats/${interestId}/deal/approve`,
	)
	return data.data
}

export async function requestSponsorshipDealChanges(
	interestId: string,
	payload: { note?: string },
): Promise<SponsorshipDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: SponsorshipDeal }>(
		`/sponsorships/chats/${interestId}/deal/request-changes`,
		payload,
	)
	return data.data
}

export type SponsorshipDealReport = {
	id: string
	sponsorshipDealId: string
	projectName?: string
	eventDate?: string
	venue?: string
	time?: string | null
	guestCount?: string | null
	ageRange?: string | null
	deliverables?: any
	videoLinks?: string[]
	socialLinks?: string[]
	status?: string
	revisionNote?: string | null
	summary: string
	proofKeys: string[]
	proofUrls: string[]
	notes: string | null
	submittedById: string
	submittedAt: string
	updatedAt: string
}

export function isReportApproved(report?: SponsorshipDealReport | null): boolean {
	if (!report) return false
	if (report.status === "APPROVED") return true
	try {
		const parsed = JSON.parse(report.summary)
		return parsed.status === "APPROVED"
	} catch {
		return false
	}
}

export type SponsorshipDealReportPayload = {
	projectName?: string
	eventDate?: string
	venue?: string
	time?: string
	guestCount?: string
	ageRange?: string
	deliverables?: any
	videoLinks?: string[]
	socialLinks?: string[]
	status?: string
	revisionNote?: string
	summary: string
	proofKeys?: string[]
	notes?: string
}

export async function getSponsorshipDealReport(interestId: string): Promise<SponsorshipDealReport | null> {
	const { data } = await apiClient.get<{ success: boolean; data: SponsorshipDealReport | null }>(
		`/sponsorships/chats/${interestId}/deal/report`,
	)
	return data.data
}

export async function upsertSponsorshipDealReport(
	interestId: string,
	payload: SponsorshipDealReportPayload,
): Promise<SponsorshipDealReport> {
	const { data } = await apiClient.put<{ success: boolean; data: SponsorshipDealReport }>(
		`/sponsorships/chats/${interestId}/deal/report`,
		payload,
	)
	return data.data
}

export type SponsorshipDealPaymentOrder = {
	razorpayOrderId: string
	amount: number
	currency: string
	keyId: string
}

export async function initiateSponsorshipDealPayment(interestId: string): Promise<SponsorshipDealPaymentOrder> {
	const { data } = await apiClient.post<{ success: boolean; data: SponsorshipDealPaymentOrder }>(
		`/sponsorships/chats/${interestId}/deal/payment/initiate`,
	)
	return data.data
}

export async function verifySponsorshipDealPayment(
	interestId: string,
	payload: { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string },
): Promise<SponsorshipDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: SponsorshipDeal }>(
		`/sponsorships/chats/${interestId}/deal/payment/verify`,
		payload,
	)
	return data.data
}

// Row shape for the brand's "Billing" page — one per locked deal, across all chats.
export type SponsorshipDealBillingRow = {
	id: string
	dealId?: string
	dealType?: "SPONSORSHIP" | "CAMPAIGN" | "SPACE" | "BRAND_COMMUNITY"
	interestId?: string
	sponsorshipInterestId: string
	proposalName: string
	communityName: string
	communityLogo?: string | null
	projectName: string
	sponsorshipAmount: string | number
	platformFeeAmount: string | number | null
	transactionFeeAmount: string | number | null
	taxAmount: string | number | null
	totalAmount: string | number | null
	paymentStatus: "UNPAID" | "PAID"
	paymentMode?: "ONLINE" | "OFFLINE" | null
	paymentExpiresAt: string | null
	paidAt: string | null
	approvedAt: string | null
	razorpayPaymentId: string | null
	invoicePdfKey: string | null
	isCampaign?: boolean
	campaignId?: string | null
	sponsorshipProposalId?: string | null
}

export async function getSponsorshipBilling(): Promise<SponsorshipDealBillingRow[]> {
	const { data } = await apiClient.get<{ success: boolean; data: SponsorshipDealBillingRow[] }>(`/sponsorships/billing`)
	return data.data
}

export async function getSponsorshipDealInvoiceUrl(interestId: string): Promise<string> {
	const { data } = await apiClient.get<{ success: boolean; data: { url: string } }>(
		`/sponsorships/chats/${interestId}/deal/invoice`,
	)
	return data.data.url
}

export async function getSponsorshipDealReportPdfUrl(interestId: string): Promise<string> {
	const { data } = await apiClient.get<{ success: boolean; data: { url: string } }>(
		`/sponsorships/chats/${interestId}/deal/report/pdf`,
	)
	return data.data.url
}

export type GenerateProposalPdfPayload = {
	sponsorName: string
	eventTitle: string
	deliverables: string
	timeline: string
	pricingTiers?: { name: string; price: string }[]
	terms: string
	contactName: string
	contactEmail: string
	contactPhone?: string
}

// Stateless — returns the raw PDF bytes to download, not a persisted/presigned URL like the
// invoice/report PDFs above.
export async function generateProposalPdf(payload: GenerateProposalPdfPayload): Promise<Blob> {
	const { data } = await apiClient.post(`/sponsorships/proposals/generate-pdf`, payload, {
		responseType: "blob",
	})
	return data as Blob
}

// ─── "Talk to Meetday" general support chat — one thread per user, separate from TriChat ──

export type MeetdayChatMessage = {
	id: string
	senderType: "USER" | "ADMIN" | "BOT"
	senderId: string | null
	content: string
	mediaUrl?: string | null
	editedAt?: string | null
	deletedAt?: string | null
	createdAt: string
	wasRedacted?: boolean
	hostReadAt?: string | null
	brandReadAt?: string | null
	replyTo?: MeetdayChatReplyTo | null
}

export type MeetdayChatReplyTo = {
	id: string
	senderType: "USER" | "ADMIN" | "BOT"
	content: string
	hasMedia: boolean
}

export type MeetdayChatContext = "HOST" | "BRAND" | "SPACE_PARTNER"

export async function getMyMeetdayChat(context: MeetdayChatContext = "HOST"): Promise<{ messages: MeetdayChatMessage[] }> {
	const { data } = await apiClient.get<{ success: boolean; data: { messages: MeetdayChatMessage[] } }>(
		"/meetday-chat/messages",
		{ params: { context } },
	)
	return data.data
}

export async function sendMeetdayChatMessage(payload: { content?: string; mediaKey?: string; replyToId?: string }, context: MeetdayChatContext = "HOST"): Promise<MeetdayChatMessage> {
	const { data } = await apiClient.post<{ success: boolean; data: MeetdayChatMessage }>(
		"/meetday-chat/messages",
		payload,
		{ params: { context } },
	)
	return data.data
}

export async function editMeetdayChatMessage(messageId: string, content: string): Promise<MeetdayChatMessage> {
	const { data } = await apiClient.patch<{ success: boolean; data: MeetdayChatMessage }>(
		`/meetday-chat/messages/${messageId}`,
		{ content },
	)
	return data.data
}

export async function deleteMeetdayChatMessage(messageId: string): Promise<{ message: string; deleted: boolean }> {
	const { data } = await apiClient.delete<{ success: boolean; data: { message: string; deleted: boolean } }>(
		`/meetday-chat/messages/${messageId}`,
	)
	return data.data
}

// ─── Host community profile (shown to sponsors) ───────────────────────────────

export type HostCommunityProfilePayload = {
	name: string
	about: string
	logoKey: string
	size: string
	avgGuestCount: string
	experiencesPerYear: string
	audienceAge?: string | null
	categoryIds: string[]
	secondaryImageKey?: string | null
	pastEvents?: PastEventPayload[]
	brandsWorkedWith?: BrandWorkedWithPayload[]
}

export type PastEventPayload = {
	name?: string
	description?: string
	imageKeys?: string[]
}

export type PastEvent = {
	name: string | null
	description: string | null
	imageKeys: string[]
	imageUrls: string[]
}

export type BrandWorkedWithPayload = {
	brandName?: string
	logoKey?: string
	url?: string
}

export type BrandWorkedWith = {
	brandName: string | null
	logoKey: string | null
	logoUrl: string | null
	url?: string | null
}

export type HostCommunityProfile = {
	id: string
	hostProfileId: string
	name: string
	about: string
	logoKey: string
	logoUrl: string
	secondaryImageKey?: string | null
	secondaryImageUrl?: string | null
	size: string
	avgGuestCount: string
	experiencesPerYear: string
	audienceAge?: string | null
	categories: Category[]
	pastEvents?: PastEvent[]
	brandsWorkedWith?: BrandWorkedWith[]
	approvalStatus: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED"
	adminRejectionRemark: string | null
	pendingRevision?: Record<string, unknown> | null
	activatedAt: string
	createdAt: string
	updatedAt: string
}

export async function getHostCommunityProfile(): Promise<HostCommunityProfile | null> {
	const { data } = await apiClient.get<{ success: boolean; data: HostCommunityProfile | null }>(
		"/hosts/community",
	)
	return data.data
}

export async function activateHostCommunityProfile(
	payload: HostCommunityProfilePayload,
): Promise<HostCommunityProfile> {
	const { data } = await apiClient.post<{ success: boolean; data: HostCommunityProfile }>(
		"/hosts/community",
		payload,
	)
	return data.data
}

export async function deactivateHostCommunityProfile(): Promise<void> {
	await apiClient.delete("/hosts/community")
}

// ─── Space Partner Profile ───
export type SpaceProfile = {
	id: string
	userId: string
	businessName: string
	operatingCities: string[]
	phone?: string | null
	socialLinks?: {
		instagram?: string
		linkedin?: string
		youtube?: string
		website?: string
	} | null
	user: { id: string; email: string; phone: string | null; firstName: string; lastName: string; avatarUrl: string | null; isActive: boolean }
	createdAt: string
	updatedAt: string
}

export type UpdateSpaceProfilePayload = {
	businessName?: string
	operatingCities?: string[]
	phone?: string
}

export async function getSpaceProfile(): Promise<SpaceProfile> {
	const { data } = await apiClient.get<{ success: boolean; data: SpaceProfile }>("/spaces/me")
	return data.data
}

export async function updateSpaceProfile(payload: UpdateSpaceProfilePayload): Promise<SpaceProfile> {
	const { data } = await apiClient.patch<{ success: boolean; data: SpaceProfile }>("/spaces/me", payload)
	return data.data
}

// ─── Space Community Profile ("Community Space" public listing) ───
export type SpaceCommunityProfilePayload = {
	name: string
	about: string
	logoKey: string
	posterKey?: string | null
	numberOfVenues: string
	venueCapacity: string
	communitySize: string
	experiencesPerYear: string
	activeLocations?: string[]
	centreShowcaseImageKeys?: string[]
	videoLink?: string
	proposalPdfKey?: string | null
	categoryIds: string[]
	pastEvents?: PastEventPayload[]
	brandsWorkedWith?: BrandWorkedWithPayload[]
	// Sponsorship offerings shown alongside every proposal from this space.
	popupDays?: string
	popupPrice?: string
	brandingDays?: string
	brandingPrice?: string
}

export type SpaceCommunityProfile = {
	id: string
	spaceProfileId: string
	name: string
	about: string
	logoKey: string
	logoUrl: string
	posterKey?: string | null
	posterUrl?: string | null
	numberOfVenues: string
	venueCapacity: string
	communitySize: string
	experiencesPerYear: string
	activeLocations: string[]
	centreShowcaseImageKeys: string[]
	centreShowcaseUrls: string[]
	videoLink?: string | null
	proposalPdfKey?: string | null
	categories: Category[]
	pastEvents?: PastEvent[]
	brandsWorkedWith?: BrandWorkedWith[]
	// Sponsorship offerings shown alongside every proposal from this space.
	popupDays?: string | null
	popupPrice?: string | null
	brandingDays?: string | null
	brandingPrice?: string | null
	approvalStatus: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED"
	adminRejectionRemark: string | null
	pendingRevision?: Record<string, unknown> | null
	activatedAt: string
	createdAt: string
	updatedAt: string
}

export async function getSpaceCommunityProfile(): Promise<SpaceCommunityProfile | null> {
	const { data } = await apiClient.get<{ success: boolean; data: SpaceCommunityProfile | null }>("/spaces/community")
	return data.data
}

export async function activateSpaceCommunityProfile(
	payload: SpaceCommunityProfilePayload,
): Promise<SpaceCommunityProfile> {
	const { data } = await apiClient.post<{ success: boolean; data: SpaceCommunityProfile }>(
		"/spaces/community",
		payload,
	)
	return data.data
}

export async function deactivateSpaceCommunityProfile(): Promise<void> {
	await apiClient.delete("/spaces/community")
}

export type BrowseSpaceCommunity = {
	id: string
	spaceProfileId: string
	name: string
	about: string
	logoUrl: string | null
	posterUrl?: string | null
	numberOfVenues: string
	venueCapacity: string
	communitySize: string
	experiencesPerYear: string
	activeLocations: string[]
	centreShowcaseUrls: string[]
	videoLink?: string | null
	businessName: string | null
	operatingCities: string[]
	socialLinks?: {
		instagram?: string
		linkedin?: string
		youtube?: string
		website?: string
	} | null
	categories: Category[]
	pastEvents?: PastEvent[]
	brandsWorkedWith?: BrandWorkedWith[]
}

export async function getCommunitySpacesBrowse(): Promise<{ spaces: BrowseSpaceCommunity[]; total: number }> {
	const { data } = await apiClient.get<{ success: boolean; data: { spaces: BrowseSpaceCommunity[]; total: number } }>(
		"/spaces/community/browse",
	)
	return data.data
}

// ─── Community Space interest + chat (Brand/Community ↔ Space Partner) ────────

export type SpaceChatStatus = "REQUESTED" | "ACCEPTED" | "DECLINED"
export type SpaceChatSenderType = "SPACE" | "BRAND" | "COMMUNITY"
export type SpaceInterestRequesterType = "BRAND" | "COMMUNITY"
export type SpaceChatRole = "BRAND" | "COMMUNITY" | "SPACE"

export type BrandHubInterestType =
	| "NAMING_RIGHTS"
	| "PHYSICAL_BRANDING"
	| "SAMPLING_DEMO"
	| "POPUPS_EXPERIENCES"

export type SpaceChatThread = {
	id: string
	spaceCommunityProfileId: string
	spaceName?: string | null
	requesterType: SpaceInterestRequesterType
	// Raw requester ids — lets a caller cross-reference against the reverse (Space -> Community)
	// SpaceHostInterest feature to detect an existing channel between the same two parties.
	hostProfileId?: string | null
	brandProfileId?: string | null
	chatStatus: SpaceChatStatus
	interestType?: BrandHubInterestType | null
	createdAt: string
	chatAcceptedAt: string | null
	lastMessageAt: string | null
	lastMessagePreview: string | null
	unreadCount: number
	counterpartName: string
	counterpartAvatarUrl: string | null
	isDealLocked?: boolean
	isDealClosed?: boolean
}

export type SpaceChatReplyTo = {
	id: string
	senderType: SpaceChatSenderType
	content: string
	hasMedia: boolean
}

export type SpaceChatMessage = {
	id: string
	senderType: SpaceChatSenderType
	senderId: string
	content: string
	mediaUrl?: string | null
	deletedAt?: string | null
	createdAt: string
	wasRedacted?: boolean
	replyTo?: SpaceChatReplyTo | null
	messageType?: "TEXT" | "SYSTEM"
}

export async function markSpaceInterest(
	spaceCommunityProfileId: string,
	message?: string,
	asRole?: "BRAND" | "COMMUNITY",
	interestType?: BrandHubInterestType,
): Promise<{ message: string; alreadyInterested: boolean; interestId: string; chatStatus: SpaceChatStatus; interestType?: BrandHubInterestType }> {
	const { data } = await apiClient.post<{
		success: boolean
		data: { message: string; alreadyInterested: boolean; interestId: string; chatStatus: SpaceChatStatus; interestType?: BrandHubInterestType }
	}>(`/spaces/community/${spaceCommunityProfileId}/interest`, {
		...(message && { message }),
		...(asRole && { asRole }),
		...(interestType && { interestType }),
	})
	return data.data
}

export async function getMySpaceChats(status?: SpaceChatStatus, role?: SpaceChatRole): Promise<SpaceChatThread[]> {
	const { data } = await apiClient.get<{ success: boolean; data: SpaceChatThread[] }>("/spaces/chats", {
		params: { ...(status && { status }), ...(role && { role }) },
	})
	return data.data
}

export async function getSpaceChatMessages(
	interestId: string,
	role?: SpaceChatRole,
): Promise<{ messages: SpaceChatMessage[]; chatStatus: SpaceChatStatus }> {
	const { data } = await apiClient.get<{ success: boolean; data: { messages: SpaceChatMessage[]; chatStatus: SpaceChatStatus } }>(
		`/spaces/chats/${interestId}/messages`,
		{ params: role ? { role } : undefined },
	)
	return data.data
}

export async function sendSpaceChatMessage(
	interestId: string,
	payload: { content?: string; mediaKey?: string; replyToId?: string; messageType?: "TEXT" | "SYSTEM" },
	role?: SpaceChatRole,
): Promise<SpaceChatMessage> {
	const { data } = await apiClient.post<{ success: boolean; data: SpaceChatMessage }>(`/spaces/chats/${interestId}/messages`, {
		...payload,
		...(role && { asRole: role }),
	})
	return data.data
}

export async function acceptSpaceChatRequest(interestId: string, role?: SpaceChatRole): Promise<{ message: string; chatStatus: SpaceChatStatus }> {
	const { data } = await apiClient.post<{ success: boolean; data: { message: string; chatStatus: SpaceChatStatus } }>(
		`/spaces/chats/${interestId}/accept`,
		{},
		{ params: role ? { role } : undefined },
	)
	return data.data
}

export async function declineSpaceChatRequest(interestId: string, role?: SpaceChatRole): Promise<{ message: string; chatStatus: SpaceChatStatus }> {
	const { data } = await apiClient.post<{ success: boolean; data: { message: string; chatStatus: SpaceChatStatus } }>(
		`/spaces/chats/${interestId}/decline`,
		{},
		{ params: role ? { role } : undefined },
	)
	return data.data
}

// ─── Space Deal (Lock the Deal in Spaces Chats) ─────────────────────────────

export type SpaceDealStatus = "PENDING_APPROVAL" | "CHANGES_REQUESTED" | "APPROVED"

export type SpaceDealPayload = {
	collaborationType?: BrandHubInterestType
	dealData?: any
	projectName: string
	goals?: string[] | string
	venue?: string
	time?: string
	targetAudience?: string[] | string
	startDate: string
	endDate?: string
	sponsorshipAmount: number
	barterElements?: string
	deliverables: string
	otherTerms?: string
	additionalNotes?: string
}

export type SpaceDeal = {
	id: string
	spaceInterestId: string
	collaborationType?: BrandHubInterestType | null
	dealData?: any
	projectName: string
	goals?: string[] | string | null
	venue?: string | null
	time?: string | null
	targetAudience?: string[] | string | null
	startDate: string
	endDate?: string | null
	sponsorshipAmount: number | string
	barterElements?: string | null
	deliverables: string
	otherTerms?: string | null
	additionalNotes?: string | null
	status: SpaceDealStatus
	changeRequestNote?: string | null
	approvedAt?: string | null
	isBrandDeal?: boolean
	paymentStatus?: "UNPAID" | "PAID"
	paymentMode?: "ONLINE" | "OFFLINE" | null
	platformFeeAmount?: number | string | null
	transactionFeeAmount?: number | string | null
	taxAmount?: number | string | null
	totalAmount?: number | string | null
	paymentExpiresAt?: string | null
	razorpayOrderId?: string | null
	razorpayPaymentId?: string | null
	paidAt?: string | null
	invoicePdfKey?: string | null
	createdById?: string
	report?: SpaceDealReport | null
	createdAt: string
	updatedAt: string
}

export async function getSpaceDeal(interestId: string): Promise<SpaceDeal | null> {
	const { data } = await apiClient.get<{ success: boolean; data: SpaceDeal | null }>(`/spaces/chats/${interestId}/deal`)
	return data.data
}

export async function createSpaceDeal(interestId: string, payload: SpaceDealPayload, role?: SpaceChatRole): Promise<SpaceDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: SpaceDeal }>(`/spaces/chats/${interestId}/deal`, { ...payload, ...(role && { asRole: role }) })
	return data.data
}

export async function updateSpaceDeal(interestId: string, payload: SpaceDealPayload, role?: SpaceChatRole): Promise<SpaceDeal> {
	const { data } = await apiClient.put<{ success: boolean; data: SpaceDeal }>(`/spaces/chats/${interestId}/deal`, { ...payload, ...(role && { asRole: role }) })
	return data.data
}

export async function approveSpaceDeal(interestId: string, role?: SpaceChatRole): Promise<SpaceDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: SpaceDeal }>(`/spaces/chats/${interestId}/deal/approve`, {}, { params: role ? { role } : undefined })
	return data.data
}

export async function requestSpaceDealChanges(interestId: string, payload: { note?: string }, role?: SpaceChatRole): Promise<SpaceDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: SpaceDeal }>(`/spaces/chats/${interestId}/deal/request-changes`, {
		...payload,
		...(role && { asRole: role }),
	})
	return data.data
}

export async function initiateSpaceDealPayment(interestId: string, dealId?: string): Promise<SponsorshipDealPaymentOrder> {
	const { data } = await apiClient.post<{ success: boolean; data: SponsorshipDealPaymentOrder }>(
		`/spaces/chats/${interestId}/deal/payment/initiate`,
		{},
		{ params: dealId ? { dealId } : undefined },
	)
	return data.data
}

export async function verifySpaceDealPayment(
	interestId: string,
	payload: { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string },
	dealId?: string,
): Promise<SpaceDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: SpaceDeal }>(
		`/spaces/chats/${interestId}/deal/payment/verify`,
		payload,
		{ params: dealId ? { dealId } : undefined },
	)
	return data.data
}

export async function getSpaceDealInvoiceUrl(interestId: string, dealId?: string): Promise<string> {
	const { data } = await apiClient.get<{ success: boolean; data: { url: string } }>(
		`/spaces/chats/${interestId}/deal/invoice`,
		{ params: dealId ? { dealId } : undefined },
	)
	return data.data.url
}

export type SpaceDealReport = {
	id: string
	spaceDealId?: string
	spaceInterestId?: string
	projectName?: string
	eventDate?: string
	endDate?: string | null
	venue?: string
	time?: string | null
	guestCount?: string | null
	ageRange?: string | null
	deliverables?: any
	videoLinks?: string[]
	socialLinks?: string[]
	status?: "PENDING" | "APPROVED" | "REVISION_REQUESTED" | string
	revisionNote?: string | null
	summary: string
	reportData?: any
	proofKeys: string[]
	proofUrls?: string[]
	notes?: string | null
	submittedById?: string
	submittedAt?: string
	createdAt?: string
	updatedAt?: string
}

export function isSpaceReportApproved(report?: SpaceDealReport | null): boolean {
	if (!report) return false
	if (report.status === "APPROVED") return true
	try {
		const parsed = JSON.parse(report.summary)
		return parsed.status === "APPROVED"
	} catch {
		return false
	}
}

export type SpaceDealReportPayload = {
	projectName?: string
	eventDate?: string
	endDate?: string
	venue?: string
	time?: string
	guestCount?: string
	ageRange?: string
	deliverables?: any
	videoLinks?: string[]
	socialLinks?: string[]
	status?: "PENDING" | "APPROVED" | "REVISION_REQUESTED" | string
	revisionNote?: string
	summary: string
	reportData?: any
	proofKeys?: string[]
	notes?: string
}

export async function getSpaceDealReport(
	interestId: string,
	role?: SpaceChatRole,
	dealId?: string,
): Promise<SpaceDealReport | null> {
	const params: Record<string, string> = {}
	if (role) params.role = role
	if (dealId) params.dealId = dealId
	const { data } = await apiClient.get<{ success: boolean; data: SpaceDealReport | null }>(
		`/spaces/chats/${interestId}/deal/report`,
		{ params: Object.keys(params).length > 0 ? params : undefined }
	)
	return data.data
}

export async function upsertSpaceDealReport(
	interestId: string,
	payload: SpaceDealReportPayload,
	role?: SpaceChatRole,
): Promise<SpaceDealReport> {
	const { data } = await apiClient.put<{ success: boolean; data: SpaceDealReport }>(
		`/spaces/chats/${interestId}/deal/report`,
		payload,
		{ params: role ? { role } : undefined }
	)
	return data.data
}

export async function getSpaceDealReportPdfUrl(
	interestId: string,
	role?: SpaceChatRole,
	dealId?: string,
): Promise<string> {
	const params: Record<string, string> = {}
	if (role) params.role = role
	if (dealId) params.dealId = dealId
	const { data } = await apiClient.get<{ success: boolean; data: { url: string } | string }>(
		`/spaces/chats/${interestId}/deal/report/pdf`,
		{ params: Object.keys(params).length > 0 ? params : undefined }
	)
	return typeof data.data === "string" ? data.data : data.data.url
}

export async function getPastSpaceDeals(interestId: string, role?: SpaceChatRole): Promise<SpaceDeal[]> {
	const { data } = await apiClient.get<{ success: boolean; data: SpaceDeal[] }>(
		`/spaces/chats/${interestId}/deals/archive`,
		{ params: role ? { role } : undefined }
	)
	return data.data
}

// ─── Space Host Interest (Space Partner <-> Community partnership requests) ─
// Mirrors the Space Deal block above almost exactly — the Space is always the requester and
// always locks the deal/submits the report, the Host/Community is always the target and approves.

export type SpaceHostChatStatus = "REQUESTED" | "ACCEPTED" | "DECLINED"
export type SpaceHostChatSenderType = "SPACE" | "HOST" | "ADMIN"
export type SpaceHostChatRole = "HOST" | "SPACE"

export type SpaceHostChatThread = {
	id: string
	hostProfileId: string
	spaceProfileId: string
	chatStatus: SpaceHostChatStatus
	createdAt: string
	chatAcceptedAt: string | null
	lastMessageAt: string | null
	lastMessagePreview: string | null
	unreadCount: number
	counterpartName: string
	counterpartAvatarUrl: string | null
	isDealLocked?: boolean
	isDealClosed?: boolean
}

export type SpaceHostChatReplyTo = {
	id: string
	senderType: SpaceHostChatSenderType
	content: string
	hasMedia: boolean
}

export type SpaceHostChatMessage = {
	id: string
	senderType: SpaceHostChatSenderType
	senderId: string
	content: string
	mediaUrl?: string | null
	deletedAt?: string | null
	createdAt: string
	wasRedacted?: boolean
	replyTo?: SpaceHostChatReplyTo | null
	messageType?: "TEXT" | "SYSTEM"
}

export async function markSpaceHostInterest(
	hostProfileId: string,
	message?: string,
): Promise<{ message: string; alreadyInterested: boolean; interestId: string; chatStatus: SpaceHostChatStatus }> {
	const { data } = await apiClient.post<{
		success: boolean
		data: { message: string; alreadyInterested: boolean; interestId: string; chatStatus: SpaceHostChatStatus }
	}>(`/space-host/communities/${hostProfileId}/interest`, { ...(message && { message }) })
	return data.data
}

export async function getMySpaceHostChats(status?: SpaceHostChatStatus, role?: SpaceHostChatRole): Promise<SpaceHostChatThread[]> {
	const { data } = await apiClient.get<{ success: boolean; data: SpaceHostChatThread[] }>("/space-host/chats", {
		params: { ...(status && { status }), ...(role && { role }) },
	})
	return data.data
}

export async function getSpaceHostChatMessages(
	interestId: string,
	role?: SpaceHostChatRole,
): Promise<{ messages: SpaceHostChatMessage[]; chatStatus: SpaceHostChatStatus }> {
	const { data } = await apiClient.get<{ success: boolean; data: { messages: SpaceHostChatMessage[]; chatStatus: SpaceHostChatStatus } }>(
		`/space-host/chats/${interestId}/messages`,
		{ params: role ? { role } : undefined },
	)
	return data.data
}

export async function sendSpaceHostChatMessage(
	interestId: string,
	payload: { content?: string; mediaKey?: string; replyToId?: string; messageType?: "TEXT" | "SYSTEM" },
	role?: SpaceHostChatRole,
): Promise<SpaceHostChatMessage> {
	const { data } = await apiClient.post<{ success: boolean; data: SpaceHostChatMessage }>(`/space-host/chats/${interestId}/messages`, {
		...payload,
		...(role && { asRole: role }),
	})
	return data.data
}

export async function acceptSpaceHostChatRequest(interestId: string, role?: SpaceHostChatRole): Promise<{ message: string; chatStatus: SpaceHostChatStatus }> {
	const { data } = await apiClient.post<{ success: boolean; data: { message: string; chatStatus: SpaceHostChatStatus } }>(
		`/space-host/chats/${interestId}/accept`,
		{},
		{ params: role ? { role } : undefined },
	)
	return data.data
}

export async function declineSpaceHostChatRequest(interestId: string, role?: SpaceHostChatRole): Promise<{ message: string; chatStatus: SpaceHostChatStatus }> {
	const { data } = await apiClient.post<{ success: boolean; data: { message: string; chatStatus: SpaceHostChatStatus } }>(
		`/space-host/chats/${interestId}/decline`,
		{},
		{ params: role ? { role } : undefined },
	)
	return data.data
}

export type SpaceHostDealStatus = "PENDING_APPROVAL" | "CHANGES_REQUESTED" | "APPROVED"

export type SpaceHostDealPayload = {
	projectName: string
	goals?: string[] | string
	venue: string
	time?: string
	targetAudience?: string[] | string
	startDate: string
	endDate?: string
	sponsorshipAmount: number
	barterElements?: string
	deliverables: string
	otherTerms?: string
	additionalNotes?: string
}

export type SpaceHostDeal = {
	id: string
	spaceHostInterestId: string
	projectName: string
	goals?: string[] | string | null
	venue: string
	time?: string | null
	targetAudience?: string[] | string | null
	startDate: string
	endDate?: string | null
	sponsorshipAmount: number | string
	barterElements?: string | null
	deliverables: string
	otherTerms?: string | null
	additionalNotes?: string | null
	status: SpaceHostDealStatus
	changeRequestNote?: string | null
	approvedAt?: string | null
	createdById?: string
	createdAt: string
	updatedAt: string
}

export async function getSpaceHostDeal(interestId: string): Promise<SpaceHostDeal | null> {
	const { data } = await apiClient.get<{ success: boolean; data: SpaceHostDeal | null }>(`/space-host/chats/${interestId}/deal`)
	return data.data
}

export async function createSpaceHostDeal(interestId: string, payload: SpaceHostDealPayload, role?: SpaceHostChatRole): Promise<SpaceHostDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: SpaceHostDeal }>(`/space-host/chats/${interestId}/deal`, { ...payload, ...(role && { asRole: role }) })
	return data.data
}

export async function updateSpaceHostDeal(interestId: string, payload: SpaceHostDealPayload, role?: SpaceHostChatRole): Promise<SpaceHostDeal> {
	const { data } = await apiClient.put<{ success: boolean; data: SpaceHostDeal }>(`/space-host/chats/${interestId}/deal`, { ...payload, ...(role && { asRole: role }) })
	return data.data
}

export async function approveSpaceHostDeal(interestId: string, role?: SpaceHostChatRole): Promise<SpaceHostDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: SpaceHostDeal }>(`/space-host/chats/${interestId}/deal/approve`, {}, { params: role ? { role } : undefined })
	return data.data
}

export async function requestSpaceHostDealChanges(interestId: string, payload: { note?: string }, role?: SpaceHostChatRole): Promise<SpaceHostDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: SpaceHostDeal }>(`/space-host/chats/${interestId}/deal/request-changes`, {
		...payload,
		...(role && { asRole: role }),
	})
	return data.data
}

export type SpaceHostDealReport = {
	id: string
	spaceHostDealId?: string
	spaceHostInterestId?: string
	projectName?: string
	eventDate?: string
	venue?: string
	time?: string | null
	guestCount?: string | null
	ageRange?: string | null
	deliverables?: any
	videoLinks?: string[]
	socialLinks?: string[]
	status?: "PENDING" | "APPROVED" | "REVISION_REQUESTED" | string
	revisionNote?: string | null
	summary: string
	proofKeys: string[]
	proofUrls?: string[]
	notes?: string | null
	submittedById?: string
	submittedAt?: string
	createdAt?: string
	updatedAt?: string
}

export function isSpaceHostReportApproved(report?: SpaceHostDealReport | null): boolean {
	if (!report) return false
	if (report.status === "APPROVED") return true
	try {
		const parsed = JSON.parse(report.summary)
		return parsed.status === "APPROVED"
	} catch {
		return false
	}
}

export type SpaceHostDealReportPayload = {
	projectName?: string
	eventDate?: string
	venue?: string
	time?: string
	guestCount?: string
	ageRange?: string
	deliverables?: any
	videoLinks?: string[]
	socialLinks?: string[]
	status?: "PENDING" | "APPROVED" | "REVISION_REQUESTED" | string
	revisionNote?: string
	summary: string
	proofKeys?: string[]
	notes?: string
}

export async function getSpaceHostDealReport(interestId: string, role?: SpaceHostChatRole): Promise<SpaceHostDealReport | null> {
	const { data } = await apiClient.get<{ success: boolean; data: SpaceHostDealReport | null }>(
		`/space-host/chats/${interestId}/deal/report`,
		{ params: role ? { role } : undefined }
	)
	return data.data
}

export async function upsertSpaceHostDealReport(
	interestId: string,
	payload: SpaceHostDealReportPayload,
	role?: SpaceHostChatRole,
): Promise<SpaceHostDealReport> {
	const { data } = await apiClient.put<{ success: boolean; data: SpaceHostDealReport }>(
		`/space-host/chats/${interestId}/deal/report`,
		payload,
		{ params: role ? { role } : undefined }
	)
	return data.data
}

// ─── Community Collaboration ──────────────────────────────────────────────────

export type CommunityCollaborationStatus = "REQUESTED" | "ACCEPTED" | "DECLINED"

export type CommunityCollaborationThread = {
	id: string
	requesterCommunityId: string
	targetCommunityId: string
	communityId: string
	hostId: string
	counterpartCommunityId: string
	counterpartHostProfileId: string
	mySenderType: "REQUESTER" | "TARGET"
	direction: "INCOMING" | "OUTGOING"
	communityName: string
	hostName: string
	counterpartName: string
	communityAvatarUrl: string | null
	hostAvatarUrl: string | null
	counterpartAvatarUrl: string | null
	chatStatus: CommunityCollaborationStatus
	lastMessagePreview?: string | null
	lastMessageAt?: string | null
	createdAt: string
	unreadCount: number
}

export type CommunityCollaborationMessage = {
	id: string
	communityCollaborationId: string
	senderType: "REQUESTER" | "TARGET"
	senderId: string
	sender?: {
		id: string
		firstName: string
		lastName: string
		avatarUrl?: string | null
	}
	messageType: "TEXT" | "IMAGE" | "FILE"
	content: string
	mediaKey?: string | null
	mediaUrl?: string | null
	replyToId?: string | null
	replyTo?: {
		id: string
		content: string
		sender?: {
			firstName: string
			lastName: string
		}
	} | null
	deletedAt?: string | null
	createdAt: string
}

export async function getCommunityCollaborationCommunities(): Promise<{ communities: BrandCommunity[]; total: number }> {
	const { data } = await apiClient.get<{ success: boolean; data: { communities: BrandCommunity[]; total: number } }>(
		"/community-collaboration/communities",
	)
	return data.data
}

export async function markCommunityCollaborationInterest(
	targetCommunityId: string,
): Promise<{ message: string; alreadyInterested: boolean; interestId: string; chatStatus: CommunityCollaborationStatus }> {
	const { data } = await apiClient.post<{
		success: boolean
		data: { message: string; alreadyInterested: boolean; interestId: string; chatStatus: CommunityCollaborationStatus }
	}>(`/community-collaboration/interest/${targetCommunityId}`)
	return data.data
}

export async function getMyCommunityCollaborationChats(
	status?: CommunityCollaborationStatus,
): Promise<CommunityCollaborationThread[]> {
	const { data } = await apiClient.get<{ success: boolean; data: CommunityCollaborationThread[] }>(
		"/community-collaboration/chats",
		{ params: status ? { status } : undefined }
	)
	return data.data
}

export async function getCommunityCollaborationChatMessages(
	interestId: string,
): Promise<{
	messages: CommunityCollaborationMessage[]
	chatStatus: CommunityCollaborationStatus
	mySenderType: "REQUESTER" | "TARGET"
	counterpartName: string
	counterpartAvatarUrl: string | null
}> {
	const { data } = await apiClient.get<{
		success: boolean
		data: {
			messages: CommunityCollaborationMessage[]
			chatStatus: CommunityCollaborationStatus
			mySenderType: "REQUESTER" | "TARGET"
			counterpartName: string
			counterpartAvatarUrl: string | null
		}
	}>(`/community-collaboration/chats/${interestId}/messages`)
	return data.data
}

export async function acceptCommunityCollaborationRequest(
	interestId: string,
): Promise<{ message: string; chatStatus: CommunityCollaborationStatus }> {
	const { data } = await apiClient.post<{
		success: boolean
		data: { message: string; chatStatus: CommunityCollaborationStatus }
	}>(`/community-collaboration/chats/${interestId}/accept`)
	return data.data
}

export async function declineCommunityCollaborationRequest(
	interestId: string,
): Promise<{ message: string; chatStatus: CommunityCollaborationStatus }> {
	const { data } = await apiClient.post<{
		success: boolean
		data: { message: string; chatStatus: CommunityCollaborationStatus }
	}>(`/community-collaboration/chats/${interestId}/decline`)
	return data.data
}

export async function sendCommunityCollaborationMessage(
	interestId: string,
	payload: { content?: string; mediaKey?: string; replyToId?: string },
): Promise<CommunityCollaborationMessage> {
	const { data } = await apiClient.post<{ success: boolean; data: CommunityCollaborationMessage }>(
		`/community-collaboration/chats/${interestId}/messages`,
		payload,
	)
	return data.data
}

export async function getCommunityCollaborationChatByPartner(
	partnerId: string,
): Promise<CommunityCollaborationThread | null> {
	const { data } = await apiClient.get<{ success: boolean; data: CommunityCollaborationThread | null }>(
		`/community-collaboration/chats/partner/${partnerId}`
	)
	return data.data
}

export type BrandCommunityInterestDomain = "SPONSORSHIP" | "BRANDED_CONTENT" | "SAMPLING"

export type BrandCommunityCollaborationThread = {
	id: string
	collaborationType: "BRAND_COMMUNITY"
	requesterBrandId: string
	targetCommunityId: string
	mySenderType: "REQUESTER" | "TARGET"
	direction: "INCOMING" | "OUTGOING"
	counterpartName: string
	counterpartAvatarUrl: string | null
	chatStatus: CommunityCollaborationStatus
	interestDomain?: BrandCommunityInterestDomain
	lastMessagePreview?: string | null
	lastMessageAt?: string | null
	createdAt: string
	unreadCount: number
}

export async function markBrandCommunityCollaborationInterest(
	targetCommunityId: string,
	domain?: BrandCommunityInterestDomain,
): Promise<{ message: string; alreadyInterested: boolean; interestId: string; chatStatus: CommunityCollaborationStatus; interestDomain?: BrandCommunityInterestDomain }> {
	const { data } = await apiClient.post<{ success: boolean; data: { message: string; alreadyInterested: boolean; interestId: string; chatStatus: CommunityCollaborationStatus; interestDomain?: BrandCommunityInterestDomain } }>(
		`/brand-community-collaboration/interest/${targetCommunityId}`,
		domain ? { domain } : {},
	)
	return data.data
}

export async function getMyBrandCommunityCollaborationChats(
	status?: CommunityCollaborationStatus,
	asRole?: "BRAND" | "COMMUNITY",
): Promise<BrandCommunityCollaborationThread[]> {
	const { data } = await apiClient.get<{ success: boolean; data: BrandCommunityCollaborationThread[] }>(
		"/brand-community-collaboration/chats",
		{ params: status || asRole ? { ...(status ? { status } : {}), ...(asRole ? { asRole } : {}) } : undefined },
	)
	return data.data
}

export async function getBrandCommunityCollaborationChatMessages(interestId: string, asRole?: "BRAND" | "COMMUNITY") {
	const { data } = await apiClient.get<{ success: boolean; data: { messages: CommunityCollaborationMessage[]; chatStatus: CommunityCollaborationStatus; mySenderType: "REQUESTER" | "TARGET"; counterpartName: string; counterpartAvatarUrl: string | null } }>(
		`/brand-community-collaboration/chats/${interestId}/messages`,
		{ params: asRole ? { asRole } : undefined },
	)
	return data.data
}

export async function acceptBrandCommunityCollaborationRequest(interestId: string, asRole?: "BRAND" | "COMMUNITY") {
	const { data } = await apiClient.post<{ success: boolean; data: { message: string; chatStatus: CommunityCollaborationStatus } }>(
		`/brand-community-collaboration/chats/${interestId}/accept`,
		{},
		{ params: asRole ? { asRole } : undefined },
	)
	return data.data
}

export async function declineBrandCommunityCollaborationRequest(interestId: string, asRole?: "BRAND" | "COMMUNITY") {
	const { data } = await apiClient.post<{ success: boolean; data: { message: string; chatStatus: CommunityCollaborationStatus } }>(
		`/brand-community-collaboration/chats/${interestId}/decline`,
		{},
		{ params: asRole ? { asRole } : undefined },
	)
	return data.data
}

export async function sendBrandCommunityCollaborationMessage(
	interestId: string,
	payload: { content?: string; mediaKey?: string; replyToId?: string },
	asRole?: "BRAND" | "COMMUNITY",
) {
	const { data } = await apiClient.post<{ success: boolean; data: CommunityCollaborationMessage }>(
		`/brand-community-collaboration/chats/${interestId}/messages`,
		payload,
		{ params: asRole ? { asRole } : undefined },
	)
	return data.data
}

export type BrandCommunityCollaborationDeal = {
	id: string
	collaborationInterestId: string
	collaborationType: BrandCommunityInterestDomain
	projectName: string
	startDate: string
	endDate?: string | null
	time?: string | null
	sponsorshipCategory?: string | null
	sponsorshipAmount: number | string
	venue: string
	barterElements?: string | null
	deliverables: string
	otherTerms?: string | null
	additionalNotes?: string | null
	dealData?: any
	status: SponsorshipDealStatus
	version: number
	changeRequestNote?: string | null
	createdById: string
	approvedAt?: string | null
	paymentStatus?: "UNPAID" | "PAID"
	paymentMode?: "ONLINE" | "OFFLINE" | null
	platformFeeAmount?: number | string | null
	transactionFeeAmount?: number | string | null
	taxAmount?: number | string | null
	totalAmount?: number | string | null
	paymentExpiresAt?: string | null
	razorpayOrderId?: string | null
	razorpayPaymentId?: string | null
	paidAt?: string | null
	invoicePdfKey?: string | null
	createdAt: string
	updatedAt: string
	report?: BrandCommunityCollaborationDealReport | null
}

export type BrandCommunityCollaborationDealReport = {
	id: string
	dealId: string
	projectName: string
	eventDate: string
	venue: string
	time?: string | null
	guestCount?: string | null
	ageRange?: string | null
	deliverables?: any
	videoLinks?: string[]
	socialLinks?: string[]
	mediaKeys?: string[]
	proofUrls?: string[]
	summary?: string | null
	reportData?: any
	status: string
	revisionNote?: string | null
	createdAt: string
	updatedAt: string
}

export async function getBrandCommunityDeal(
	interestId: string,
	asRole?: "BRAND" | "COMMUNITY",
): Promise<BrandCommunityCollaborationDeal | null> {
	const { data } = await apiClient.get<{ success: boolean; data: BrandCommunityCollaborationDeal | null }>(
		`/brand-community-collaboration/chats/${interestId}/deal`,
		{ params: asRole ? { asRole } : undefined },
	)
	return data.data
}

export async function lockBrandCommunityDeal(
	interestId: string,
	payload: any,
	asRole?: "BRAND" | "COMMUNITY",
): Promise<BrandCommunityCollaborationDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: BrandCommunityCollaborationDeal }>(
		`/brand-community-collaboration/chats/${interestId}/deal`,
		payload,
		{ params: asRole ? { asRole } : undefined },
	)
	return data.data
}

export async function approveBrandCommunityDeal(
	interestId: string,
	asRole?: "BRAND" | "COMMUNITY",
): Promise<BrandCommunityCollaborationDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: BrandCommunityCollaborationDeal }>(
		`/brand-community-collaboration/chats/${interestId}/deal/approve`,
		{},
		{ params: asRole ? { asRole } : undefined },
	)
	return data.data
}

export async function requestBrandCommunityDealChanges(
	interestId: string,
	payload: { note?: string },
	asRole?: "BRAND" | "COMMUNITY",
): Promise<BrandCommunityCollaborationDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: BrandCommunityCollaborationDeal }>(
		`/brand-community-collaboration/chats/${interestId}/deal/request-changes`,
		payload,
		{ params: asRole ? { asRole } : undefined },
	)
	return data.data
}

export async function submitBrandCommunityDealReport(
	interestId: string,
	payload: any,
	asRole?: "BRAND" | "COMMUNITY",
): Promise<BrandCommunityCollaborationDealReport> {
	const { data } = await apiClient.post<{ success: boolean; data: BrandCommunityCollaborationDealReport }>(
		`/brand-community-collaboration/chats/${interestId}/deal/report`,
		payload,
		{ params: asRole ? { asRole } : undefined },
	)
	return data.data
}

export async function getBrandCommunityPastDeals(
	interestId: string,
	asRole?: "BRAND" | "COMMUNITY",
): Promise<BrandCommunityCollaborationDeal[]> {
	const { data } = await apiClient.get<{ success: boolean; data: BrandCommunityCollaborationDeal[] }>(
		`/brand-community-collaboration/chats/${interestId}/deals/archive`,
		{ params: asRole ? { asRole } : undefined },
	)
	return data.data || []
}

export async function initiateBrandCommunityDealPayment(
	interestId: string,
	dealId?: string,
): Promise<SponsorshipDealPaymentOrder> {
	const { data } = await apiClient.post<{ success: boolean; data: SponsorshipDealPaymentOrder }>(
		`/brand-community-collaboration/chats/${interestId}/deal/payment/initiate`,
		{},
		{ params: dealId ? { dealId } : undefined },
	)
	return data.data
}

export async function verifyBrandCommunityDealPayment(
	interestId: string,
	payload: { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string },
	dealId?: string,
): Promise<BrandCommunityCollaborationDeal> {
	const { data } = await apiClient.post<{ success: boolean; data: BrandCommunityCollaborationDeal }>(
		`/brand-community-collaboration/chats/${interestId}/deal/payment/verify`,
		payload,
		{ params: dealId ? { dealId } : undefined },
	)
	return data.data
}

export async function getBrandCommunityDealInvoiceUrl(
	interestId: string,
	asRole?: "BRAND" | "COMMUNITY",
	dealId?: string,
): Promise<string> {
	const { data } = await apiClient.get<{ success: boolean; data: { url: string } }>(
		`/brand-community-collaboration/chats/${interestId}/deal/invoice`,
		{ params: { ...(asRole ? { asRole } : {}), ...(dealId ? { dealId } : {}) } },
	)
	return data.data.url
}


export async function getHostTeamMembers(): Promise<TeamMembersList> {
	const { data } = await apiClient.get<{ success: boolean; data: TeamMembersList }>("/hosts/community/members")
	return data.data
}

export async function inviteHostTeamMember(email: string): Promise<TeamMember> {
	const { data } = await apiClient.post<{ success: boolean; data: TeamMember }>("/hosts/community/members", { email })
	return data.data
}

export async function removeHostTeamMember(memberId: string): Promise<void> {
	await apiClient.delete(`/hosts/community/members/${memberId}`)
}

export async function setHostMemberPermission(memberId: string, canManageMembers: boolean): Promise<void> {
	await apiClient.patch(`/hosts/community/members/${memberId}/permission`, { canManageMembers })
}

// ─── Scanner sessions ─────────────────────────────────────────────────────────

export type CreateScannerSessionPayload = {
	name: string
	email: string
	phone?: string
	label?: string
}

export type ScannerSession = {
	id: string
	eventId: string
	staffName: string
	staffEmail: string
	staffPhone?: string
	label?: string
	isActive: boolean
	expiresAt: string
	createdAt: string
	scannerUrl: string
}

export async function createScannerSession(
	eventId: string,
	payload: CreateScannerSessionPayload,
): Promise<ScannerSession> {
	const { data } = await apiClient.post<{ success: boolean; data: ScannerSession }>(
		`/events/${eventId}/scanner-sessions`,
		payload,
	)
	return data.data
}

export async function getScannerSessions(eventId: string): Promise<ScannerSession[]> {
	const { data } = await apiClient.get<{ success: boolean; data: ScannerSession[] }>(
		`/events/${eventId}/scanner-sessions`,
	)
	return data.data
}

export async function deactivateScannerSession(eventId: string, sessionId: string): Promise<void> {
	await apiClient.patch(`/events/${eventId}/scanner-sessions/${sessionId}/deactivate`)
}

export type CheckInStats = {
	totalAttendees: number
	checkedIn: number
	remaining: number
	bySession: Array<{ sessionId: string; label: string | null; checkedIn: number }>
}

export async function getCheckInStats(eventId: string): Promise<CheckInStats> {
	const { data } = await apiClient.get<{ success: boolean; data: CheckInStats }>(
		`/events/${eventId}/check-in-stats`,
	)
	return data.data
}

export type EventAttendee = {
	firstName: string
	lastName: string
	ticketType: string
	bookingDate: string
	bookingId: string
	amountPaid: string
	isCheckedIn: boolean
	checkedInAt: string | null
}

export type EventAttendeesResponse = {
	attendees: EventAttendee[]
	total: number
	page: number
	limit: number
}

export async function getEventAttendees(
	eventId: string,
	page = 1,
	limit = 20,
): Promise<EventAttendeesResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: EventAttendeesResponse }>(
		`/events/me/${eventId}/attendees`,
		{ params: { page, limit } },
	)
	return data.data
}

// ─── Public events ────────────────────────────────────────────────────────────

import type { ExploreEventsResponse, PublicEventDetails, SavedEventsResponse } from "@/types/attendee"

export type PublicEventsParams = {
	city?: string
	categoryId?: string
	interestSlugs?: string[]
	isFree?: boolean
	dateFrom?: string
	dateTo?: string
	search?: string
	sortBy?: "date" | "price"
	sortOrder?: "asc" | "desc"
	page?: number
	limit?: number
}

export async function getPublicEventDetails(id: string): Promise<PublicEventDetails | null> {
	try {
		const { data } = await apiClient.get<{ success: boolean; data: PublicEventDetails }>(`/events/${id}/public`)
		return data.data ?? null
	} catch {
		return null
	}
}

export async function getPublicEvents(params?: PublicEventsParams): Promise<ExploreEventsResponse> {
	const { interestSlugs, ...rest } = params ?? {}
	const { data } = await apiClient.get<{ success: boolean; data: ExploreEventsResponse }>("/events", {
		params: { ...rest, ...(interestSlugs?.length ? { interestSlugs } : {}) },
		paramsSerializer: { indexes: null },
	})
	return data.data
}

export async function getSavedEvents(params?: { page?: number; limit?: number }): Promise<SavedEventsResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: SavedEventsResponse }>("/events/saved", { params })
	return data.data
}

export async function saveEvent(eventId: string): Promise<void> {
	await apiClient.post(`/events/${eventId}/save`)
}

export async function unsaveEvent(eventId: string): Promise<void> {
	await apiClient.delete(`/events/${eventId}/save`)
}

import type { VibeMatchResponse, CrowdPulseResponse } from "@/types/attendee"

export async function getEventVibeMatch(eventId: string): Promise<VibeMatchResponse> {
	const { data } = await apiClient.post<{ success: boolean; data: VibeMatchResponse }>(
		`/events/${eventId}/vibe-match`,
		{},
	)
	return data.data
}

export async function getEventCrowdPulse(eventId: string): Promise<CrowdPulseResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: CrowdPulseResponse }>(
		`/events/${eventId}/crowd-pulse`,
	)
	return data.data
}

// ─── Attendee profile ─────────────────────────────────────────────────────────

import type { AttendeeProfile } from "@/types/attendee"

export async function getAttendeeProfile(): Promise<AttendeeProfile> {
	const { data } = await apiClient.get<{ success: boolean; data: AttendeeProfile }>("/attendee/profile/me")
	return data.data
}

// Fields mirror the POST/PATCH /attendee/profile request body. Response shapes for
// these two endpoints aren't strictly typed yet — kept generic (AttendeeProfile) pending
// backend confirmation of the full enum lists for ageRange/gender/privacy.
export type UpdateAttendeeProfilePayload = {
	username?: string
	bio?: string
	city?: string
	ageRange?: string
	gender?: string
	profession?: string
	vibeType?: AttendeeVibeType
	socialStyle?: AttendeeSocialStyle
	privacy?: string
	avatarKey?: string
}

export async function updateAttendeeProfile(payload: UpdateAttendeeProfilePayload): Promise<AttendeeProfile> {
	const { data } = await apiClient.patch<{ success: boolean; data: AttendeeProfile }>(
		"/attendee/profile",
		payload,
	)
	return data.data
}

// ─── Interests ────────────────────────────────────────────────────────────────

export type Interest = {
	id: string
	name: string
	slug: string
	description: string
	image: string
}

export async function getInterests(): Promise<Interest[]> {
	const { data } = await apiClient.get<{ success: boolean; data: Interest[] }>("/interests")
	return data.data
}

export type AttendeeInterestAffinity = {
	interestId: string
	name: string
	slug: string
	image: string
	affinity: "LIKED" | "OPEN_TO" | "DISLIKED"
}

export async function getAttendeeInterests(): Promise<AttendeeInterestAffinity[]> {
	const { data } = await apiClient.get<{ success: boolean; data: { interests: AttendeeInterestAffinity[]; total: number } }>(
		"/attendee/interests",
	)
	return data.data.interests
}

export async function updateAttendeeInterests(interests: AttendeeInterest[]): Promise<AttendeeInterestAffinity[]> {
	const { data } = await apiClient.put<{ success: boolean; data: { interests: AttendeeInterestAffinity[]; total: number } }>(
		"/attendee/interests",
		{ interests },
	)
	return data.data.interests
}

// ─── Host dashboard ───────────────────────────────────────────────────────────

import type { DashboardData, DashboardPeriod } from "@/types/dashboard"

export async function getHostDashboard(period?: DashboardPeriod): Promise<DashboardData> {
	const { data } = await apiClient.get<{ success: boolean; data: DashboardData }>(
		"/hosts/me/dashboard",
		{ params: period ? { period } : undefined },
	)
	return data.data
}

// ─── Notifications ────────────────────────────────────────────────────────────

import type { Notification, NotificationsResponse, NotificationsParams } from "@/types/notification"

export async function getNotifications(params?: NotificationsParams): Promise<NotificationsResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: NotificationsResponse }>(
		"/notifications",
		{ params },
	)
	return data.data
}

export async function getUnreadCount(): Promise<number> {
	const { data } = await apiClient.get<{ success: boolean; data: { unreadCount: number } }>(
		"/notifications/unread-count",
	)
	return data.data.unreadCount
}

export async function markNotificationRead(id: string): Promise<void> {
	await apiClient.patch(`/notifications/${id}/read`)
}

export async function markAllNotificationsRead(): Promise<void> {
	await apiClient.patch("/notifications/read-all")
}

export type { Notification, NotificationsResponse }

// ─── Public communities ───────────────────────────────────────────────────────

export type PublicCommunity = {
	id: string
	name: string
	slug: string
	description: string
	type: string
	access: string
	primaryCity: string
	communityCities: string[]
	memberCount: number
	experienceCount: number
	category: { id: string; name: string }
	coverImageUrl: string
	iconUrl: string
	isMember: boolean
}

export type PublicCommunitiesParams = {
	city?: string
	categoryId?: string
	search?: string
	page?: number
	limit?: number
}

export type PublicCommunitiesResponse = {
	data: PublicCommunity[]
	total: number
	page: number
	limit: number
}

export async function getPublicCommunities(params?: PublicCommunitiesParams): Promise<PublicCommunitiesResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: PublicCommunitiesResponse }>(
		"/communities",
		{ params },
	)
	return data.data
}

export type CommunityDetailResponse = {
	id: string
	slug: string
	name: string
	description: string
	type: string
	status: string
	access: string
	memberVisibility: string
	categoryId: string
	primaryCity: string
	communityCities: string[]
	interestTags: string[]
	coverImageKey: string
	iconKey: string
	autoAddMatchingEvents: boolean
	memberCount: number
	experienceCount: number
	createdBy: string
	publishedAt: string | null
	deletedAt: string | null
	createdAt: string
	updatedAt: string
	settings: {
		id: string
		communityId: string
		chatEnabled: boolean
		feedEnabled: boolean
		announcementsEnabled: boolean
		memberDirectoryEnabled: boolean
		experiencesTabEnabled: boolean
		feedPosting: string
		chat: string
		spamDetection: boolean
		toxicContentDetection: boolean
		linkFiltering: boolean
		duplicateContentDetection: boolean
		reportThreshold: number
		dmPolicy: string
		photoSharing: string
		createdAt: string
		updatedAt: string
	}
	category: { id: string; name: string }
	interests: Array<{
		communityId: string
		interestId: string
		interest: { id: string; name: string; slug: string }
	}>
	members: Array<{
		id: string
		communityId: string
		userId: string
		role: string
		status: string
		joinedAt: string
		user: { id: string; firstName: string; lastName: string; email: string; avatarUrl: string | null }
	}>
	events: Array<{
		id: string
		communityId: string
		eventId: string
		source: string
		addedAt: string
		event: { id: string; title: string; city: string; eventDate: string; status: string }
	}>
	coverImageUrl: string
	iconUrl: string
	isMember: boolean
	isSaved: boolean
}

export async function getCommunityBySlug(slug: string): Promise<CommunityDetailResponse | null> {
	try {
		const { data } = await apiClient.get<{ success: boolean; data: CommunityDetailResponse }>(
			`/communities/${slug}`,
		)
		return data.data
	} catch {
		return null
	}
}

export async function getRecommendedCommunities(params?: PublicCommunitiesParams): Promise<PublicCommunitiesResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: PublicCommunitiesResponse }>(
		"/communities/recommended",
		{ params },
	)
	return data.data
}

export type ProfileVisibility = "EVENT_ATTENDEES_ONLY" | "COMMUNITY_MEMBERS" | "PRIVATE"

export type JoinCommunityResponse = {
	status: "ACTIVE" | "PENDING"
	profileVisibility: ProfileVisibility
	community: {
		id: string
		name: string
		slug: string
		memberCount: number
		experienceCount: number
		primaryCity: string
		iconUrl: string
	}
}

export async function joinCommunity(
	communityId: string,
	profileVisibility: ProfileVisibility,
): Promise<JoinCommunityResponse> {
	const { data } = await apiClient.post<{ success: boolean; data: JoinCommunityResponse }>(
		`/communities/${communityId}/join`,
		{ profileVisibility, guidelinesAccepted: true },
	)
	return data.data
}

export async function leaveCommunity(communityId: string): Promise<{ success: boolean }> {
	const { data } = await apiClient.delete<{ success: boolean; data: { success: boolean } }>(
		`/communities/${communityId}/leave`,
	)
	return data.data
}

export async function saveCommunity(communityId: string): Promise<{ saved: boolean }> {
	const { data } = await apiClient.post<{ success: boolean; data: { saved: boolean } }>(
		`/communities/${communityId}/save`,
	)
	return data.data
}

export async function unsaveCommunity(communityId: string): Promise<{ saved: boolean }> {
	const { data } = await apiClient.delete<{ success: boolean; data: { saved: boolean } }>(
		`/communities/${communityId}/save`,
	)
	return data.data
}

export interface SavedCommunity extends PublicCommunity {
	isSaved: true
}

export interface CommunitiesPageResponse {
	data: PublicCommunity[]
	total: number
	page: number
	limit: number
}

export async function getJoinedCommunities(params?: {
	page?: number
	limit?: number
}): Promise<CommunitiesPageResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: CommunitiesPageResponse }>(
		"/communities/joined",
		{ params },
	)
	return data.data
}

export async function getSavedCommunities(params?: {
	page?: number
	limit?: number
}): Promise<CommunitiesPageResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: CommunitiesPageResponse }>(
		"/communities/saved",
		{ params },
	)
	return data.data
}

export type CommunityRole = "OWNER" | "MANAGER" | "HOST" | "MODERATOR" | "MEMBER"

export type CommunityMember = {
	userId: string
	firstName: string
	lastName: string
	avatarUrl: string | null
	role: CommunityRole
	badge?: MemberBadge | null
	isOnline?: boolean
	isMe?: boolean
	joinedAt: string
	city?: string | null
	interestTags?: { id: string; name: string }[]
	eventsAttendedCount?: number
}

export type CommunityMembersResponse = {
	data: CommunityMember[]
	total: number
	page: number
	limit: number
}

export async function getCommunityMembers(
	communityId: string,
	params?: { page?: number; limit?: number; filter?: string; sort?: string; search?: string },
): Promise<CommunityMembersResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: CommunityMembersResponse }>(
		`/communities/${communityId}/members`,
		{ params },
	)
	return data.data
}

export type MemberBadge = "NEW_MEMBER" | "TOP_CONTRIBUTOR" | "ACTIVE_MEMBER"

export type MemberDetailCard = {
	userId: string
	firstName: string
	lastName: string
	avatarUrl: string | null
	role: CommunityRole
	badge: MemberBadge | null
	isOnline: boolean
	joinedAt: string
	dmStatus: "none" | "intro_sent" | "intro_received" | "connected"
	city: string | null
	restricted: boolean
	// present when restricted === false
	vibe?: string | null
	sharedInterests?: Array<{ id: string; name: string }>
	sharedExperiences?: Array<{
		id: string
		title: string
		date: string
		imageUrl: string
		status: "going" | "interested"
	}>
	communityActivity?: {
		joinedAgo: string
		experiencesAttended: number
		posts: number
		chatReplies: number
	}
	conversationId?: string | null
}

export async function getCommunityMemberDetail(
	communityId: string,
	userId: string,
): Promise<MemberDetailCard> {
	const { data } = await apiClient.get<{ success: boolean; data: MemberDetailCard }>(
		`/communities/${communityId}/members/${userId}`,
	)
	return data.data
}

export type CommunityEvent = {
	id: string
	title: string
	eventDate: string
	startTime: string
	endTime: string
	city: string
	venueName: string
	fullAddress: string
	isFree: boolean
	minPrice: number
	attendeeCount: number
	status: string
	eventType: string | null
	tags: string[]
	coverImageUrl: string
	source: string
	host: {
		id: string
		displayName: string
		userId: string
		firstName: string
		lastName: string
		avatarUrl: string | null
	}
}

export type CommunityEventsResponse = {
	data: CommunityEvent[]
	total: number
	page: number
	limit: number
}

export type CommunityStats = {
	memberCount: number
	experienceCount: number
	pendingCount: number
	newMembersThisWeek: number
	hostCount: number
}

export async function getCommunityStats(slug: string): Promise<CommunityStats> {
	const { data } = await apiClient.get<{ success: boolean; data: CommunityStats }>(
		`/communities/${slug}/stats`,
	)
	return data.data
}

export type CommunityHost = {
	userId: string
	firstName: string
	lastName: string
	avatarUrl: string | null
	displayName: string | null
	eventCount: number
}

export async function getCommunityHosts(slug: string): Promise<CommunityHost[]> {
	const { data } = await apiClient.get<{ success: boolean; data: CommunityHost[] }>(
		`/communities/${slug}/hosts`,
	)
	return data.data
}

export async function getCommunityEvents(
	slug: string,
	params?: {
		upcoming?: boolean
		page?: number
		limit?: number
		dateFilter?: string
		eventType?: string
		categoryId?: string
		interestSlugs?: string[]
		sortBy?: string
		sortOrder?: string
	},
): Promise<CommunityEventsResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: CommunityEventsResponse }>(
		`/communities/${slug}/events`,
		{ params },
	)
	return data.data
}

export type CommunityAnnouncement = {
	id: string
	communityId: string
	authorId: string
	authorRole: "ADMIN" | "HOST" | string
	category: "EVENT_DROP" | "EVENT_REMINDER" | "COMMUNITY_UPDATE" | "COMMUNITY_REMINDER"
	title: string
	body: string
	imageKey: string | null
	isPinned: boolean
	pinnedAt: string | null
	likeCount: number
	bookmarkCount: number
	publishedAt: string
	deletedAt: string | null
	createdAt: string
	updatedAt: string
	author: {
		id: string
		name: string
		avatarUrl: string | null
		isBrand: boolean
	}
	likedByMe: boolean
	bookmarkedByMe: boolean
	imageUrl: string | null
}

export type CommunityAnnouncementsResponse = {
	items: CommunityAnnouncement[]
	nextCursor: string | null
}

export async function getAnnouncementUnreadCount(communityId: string): Promise<number> {
	const { data } = await apiClient.get<{ success: boolean; data: { count: number } }>(
		`/communities/${communityId}/announcements/unread-count`,
	)
	return data.data.count
}

export async function likeAnnouncement(communityId: string, announcementId: string): Promise<void> {
	await apiClient.post(`/communities/${communityId}/announcements/${announcementId}/like`)
}

export async function unlikeAnnouncement(communityId: string, announcementId: string): Promise<void> {
	await apiClient.delete(`/communities/${communityId}/announcements/${announcementId}/like`)
}

export async function bookmarkAnnouncement(communityId: string, announcementId: string): Promise<void> {
	await apiClient.post(`/communities/${communityId}/announcements/${announcementId}/bookmark`)
}

export async function unbookmarkAnnouncement(communityId: string, announcementId: string): Promise<void> {
	await apiClient.delete(`/communities/${communityId}/announcements/${announcementId}/bookmark`)
}

export async function getAnnouncementBookmarks(
	communityId: string,
	params?: { cursor?: string; limit?: number },
): Promise<CommunityAnnouncementsResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: CommunityAnnouncement[] }>(
		`/communities/${communityId}/announcements/bookmarks`,
		{ params },
	)
	return { items: data.data, nextCursor: null }
}

export async function markAnnouncementsRead(communityId: string): Promise<void> {
	await apiClient.post(`/communities/${communityId}/announcements/mark-read`)
}

export async function getCommunityAnnouncements(
	communityId: string,
	params?: { cursor?: string; limit?: number },
): Promise<CommunityAnnouncementsResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: CommunityAnnouncementsResponse }>(
		`/communities/${communityId}/announcements`,
		{ params },
	)
	return data.data
}

// ─── Storage ──────────────────────────────────────────────────────────────────

export type UploadUrlPayload = {
	context: "EVENT_MEDIA" | "USER_AVATAR" | "HOST_DOCUMENT" | "REVIEW_PHOTO" | "COMMUNITY_DM_MEDIA" | "COMMUNITY_FEED_MEDIA" | "SPONSORSHIP_MEDIA" | "SPONSORSHIP_DOCUMENT" | "SPACE_PROPOSAL_DOCUMENT" | "SPONSORSHIP_CHAT_MEDIA" | "SPACE_CHAT_MEDIA" | "SPACE_HOST_CHAT_MEDIA" | "MEETDAY_CHAT_MEDIA" | "COMMUNITY_PAST_EVENT_MEDIA" | "SPONSORSHIP_DEAL_REPORT_MEDIA" | "SPACE_DEAL_REPORT_MEDIA" | "SPACE_HOST_DEAL_REPORT_MEDIA" | "COMMUNITY_BRAND_LOGO_MEDIA" | "COMMUNITY_COLLABORATION_CHAT_MEDIA" | "BRAND_COMMUNITY_DEAL_REPORT_MEDIA"
	contentType: string
	resourceId?: string
	mediaType?: string
}

export type UploadUrlResponse = {
	url: string
	key: string
}

export async function getUploadUrl(payload: UploadUrlPayload): Promise<UploadUrlResponse> {
	const { data } = await apiClient.post<{ success: boolean; data: { uploadUrl: string; key: string } }>(
		"/storage/upload-url",
		payload,
	)
	return { url: data.data.uploadUrl, key: data.data.key }
}

// ─── Community Feed ───────────────────────────────────────────────────────────

export type FeedPostType = "TEXT" | "PHOTO" | "POLL"
export type FeedPostCategory = "GENERAL" | "MEMORIES" | "RECOMMENDATION" | "QUESTION" | "POLL"

export type CreateFeedPostPayload = {
	postType: FeedPostType
	category: FeedPostCategory
	content?: string
	mediaKeys?: string[]
	topic?: string
	eventId?: string
	pollOptions?: string[]
}

export type FeedPollOption = {
	id: string
	text: string
	voteCount: number
}

export type FeedPost = {
	id: string
	communityId: string
	postType: FeedPostType
	category: FeedPostCategory
	topic: string | null
	content: string | null
	mediaUrls: string[]
	author: {
		id: string
		name: string
		avatarUrl: string | null
		badge: string | null
	}
	event: {
		id: string
		title: string
		eventDate: string
		city: string
	} | null
	poll: {
		totalVotes: number
		myVote: string | null
		options: FeedPollOption[]
	} | null
	isPinned: boolean
	counts: {
		reactions: number
		comments: number
		shares: number
		views: number
		bookmarks: number
	}
	reactedByMe: boolean
	myReactions: string[]
	bookmarkedByMe: boolean
	sharedByMe: boolean
	createdAt: string
}

export async function createCommunityFeedPost(
	communityId: string,
	payload: CreateFeedPostPayload,
): Promise<FeedPost> {
	const { data } = await apiClient.post<{ success: boolean; data: FeedPost }>(
		`/communities/${communityId}/feed/posts`,
		payload,
	)
	return data.data
}

export type UpdateFeedPostPayload = {
	content?: string
	mediaKeys?: string[]
	category?: FeedPostCategory
	topic?: string
}

export async function updateCommunityFeedPost(
	communityId: string,
	postId: string,
	payload: UpdateFeedPostPayload,
): Promise<FeedPost> {
	const { data } = await apiClient.patch<{ success: boolean; data: FeedPost }>(
		`/communities/${communityId}/feed/posts/${postId}`,
		payload,
	)
	return data.data
}

export type FeedPostsParams = {
	cursor?: string
	limit?: number
	category?: FeedPostCategory
	topic?: string
}

export type FeedPostsResponse = {
	items: FeedPost[]
	nextCursor: string | null
}

export async function getCommunityFeedPosts(
	communityId: string,
	params?: FeedPostsParams,
): Promise<FeedPostsResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: FeedPostsResponse }>(
		`/communities/${communityId}/feed/posts`,
		{ params },
	)
	return data.data
}

export async function getCommunityFeedPost(communityId: string, postId: string): Promise<FeedPost> {
	const { data } = await apiClient.get<{ success: boolean; data: FeedPost }>(
		`/communities/${communityId}/feed/posts/${postId}`,
	)
	return data.data
}

export type TrendingTopic = {
	topic: string
	postCount: number
}

export async function getCommunityTrendingTopics(
	communityId: string,
	params?: { windowDays?: number; limit?: number },
): Promise<TrendingTopic[]> {
	const { data } = await apiClient.get<{ success: boolean; data: TrendingTopic[] }>(
		`/communities/${communityId}/feed/trending-topics`,
		{ params },
	)
	return data.data
}

export async function getCommunityPopularPosts(
	communityId: string,
	params?: { windowDays?: number; limit?: number },
): Promise<FeedPost[]> {
	const { data } = await apiClient.get<{ success: boolean; data: FeedPost[] }>(
		`/communities/${communityId}/feed/popular`,
		{ params },
	)
	return data.data
}

export async function viewFeedPost(communityId: string, postId: string): Promise<void> {
	await apiClient.post(`/communities/${communityId}/feed/posts/${postId}/view`)
}

// ─── Feed Comments ─────────────────────────────────────────────────────────────

export type FeedComment = {
	id: string
	postId: string
	content: string
	createdAt: string
	author: { id: string; name: string; avatarUrl: string | null }
}

export type FeedCommentsResponse = {
	comments: FeedComment[]
	nextCursor: string | null
}

export async function getFeedPostComments(
	communityId: string,
	postId: string,
	params?: { cursor?: string; limit?: number },
): Promise<FeedCommentsResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: FeedCommentsResponse }>(
		`/communities/${communityId}/feed/posts/${postId}/comments`,
		{ params },
	)
	return data.data
}

export async function addFeedPostComment(
	communityId: string,
	postId: string,
	content: string,
): Promise<FeedComment> {
	const { data } = await apiClient.post<{ success: boolean; data: FeedComment }>(
		`/communities/${communityId}/feed/posts/${postId}/comments`,
		{ content },
	)
	return data.data
}

export async function deleteFeedPostComment(
	communityId: string,
	postId: string,
	commentId: string,
): Promise<void> {
	await apiClient.delete(`/communities/${communityId}/feed/posts/${postId}/comments/${commentId}`)
}

export async function voteFeedPoll(communityId: string, postId: string, optionId: string): Promise<void> {
	await apiClient.post(`/communities/${communityId}/feed/posts/${postId}/poll/vote`, { optionId })
}

export async function pinFeedPost(communityId: string, postId: string): Promise<void> {
	await apiClient.post(`/communities/${communityId}/feed/posts/${postId}/pin`)
}

export async function unpinFeedPost(communityId: string, postId: string): Promise<void> {
	await apiClient.delete(`/communities/${communityId}/feed/posts/${postId}/pin`)
}

export async function addFeedPostReaction(communityId: string, postId: string, emoji: string): Promise<void> {
	await apiClient.post(`/communities/${communityId}/feed/posts/${postId}/reactions`, { emoji })
}

export async function removeFeedPostReaction(communityId: string, postId: string, emoji: string): Promise<void> {
	await apiClient.delete(`/communities/${communityId}/feed/posts/${postId}/reactions`, { data: { emoji } })
}

export async function bookmarkFeedPost(communityId: string, postId: string): Promise<void> {
	await apiClient.post(`/communities/${communityId}/feed/posts/${postId}/bookmark`)
}

export async function unbookmarkFeedPost(communityId: string, postId: string): Promise<void> {
	await apiClient.delete(`/communities/${communityId}/feed/posts/${postId}/bookmark`)
}

export async function getCommunityBookmarkedPosts(communityId: string): Promise<FeedPost[]> {
	const { data } = await apiClient.get<{ success: boolean; data: FeedPost[] }>(
		`/communities/${communityId}/feed/bookmarks`,
	)
	return data.data
}

// ─── AI Copilot ───────────────────────────────────────────────────────────────

export type CopilotTicketTier = {
	name: string
	price: number
	currency: string
	total_capacity: number | null
	max_per_person: number
	description: string
	insight: string
}

export type CopilotDraft = {
	title: string
	description: string
	what_to_expect: string[]
	who_should_attend: string[]
	category: string
	category_id: string
	event_type: string
	event_format: string
	language: string
	tags: string[]
	ticket_tiers: CopilotTicketTier[]
	tier_count_reasoning: string
	category_reasoning: string
	suggested_day: string
	suggested_time_of_day: string
	suggested_start_time: string
	suggested_end_time: string
	time_suggestion_reason: string
	confidence_score: number
	ai_suggestions_used: string[]
}

export async function generateEventDraft(prompt: string): Promise<CopilotDraft> {
	const { data } = await apiClient.post<{ success: boolean; data: CopilotDraft }>(
		"/events/copilot/generate-draft",
		{ prompt },
	)
	return data.data
}

// ─── AI Copilot — sponsorship proposals ────────────────────────────────────────

export type ProposalCopilotSponsorTier = {
	name: string
	price: string
}

export type ProposalCopilotDraft = {
	name: string
	about: string
	audience_profile: string[]
	age_group: string
	guest_count: string
	sponsor_tiers: ProposalCopilotSponsorTier[]
	tier_reasoning: string | null
	confidence_score: number
	ai_suggestions_used: string[]
}

export async function generateProposalDraft(prompt: string): Promise<ProposalCopilotDraft> {
	const { data } = await apiClient.post<{ success: boolean; data: ProposalCopilotDraft }>(
		"/sponsorships/copilot/generate-draft",
		{ prompt },
	)
	return data.data
}

export async function extractProposalCopilotDocument(file: File): Promise<string> {
	const formData = new FormData()
	formData.append("file", file)
	const { data } = await apiClient.post<{ success: boolean; data: { text: string } }>(
		"/sponsorships/copilot/extract-document",
		formData,
		{ headers: { "Content-Type": "multipart/form-data" } },
	)
	return data.data.text
}

// ─── AI Copilot — campaigns ────────────────────────────────────────────────────

export type CampaignCopilotDraft = {
	name: string
	goal: string
	locations: string[]
	audience: string[]
	offer_type: "CASH" | "BARTER" | "BOTH"
	budget_amount: number
	budget_currency: string
	barter_elements: string | null
	description: string | null
	confidence_score: number
	ai_suggestions_used: string[]
}

export async function generateCampaignDraft(prompt: string): Promise<CampaignCopilotDraft> {
	const { data } = await apiClient.post<{ success: boolean; data: CampaignCopilotDraft }>(
		"/campaigns/copilot/generate-draft",
		{ prompt },
	)
	return data.data
}

export async function extractCampaignCopilotDocument(file: File): Promise<string> {
	const formData = new FormData()
	formData.append("file", file)
	const { data } = await apiClient.post<{ success: boolean; data: { text: string } }>(
		"/campaigns/copilot/extract-document",
		formData,
		{ headers: { "Content-Type": "multipart/form-data" } },
	)
	return data.data.text
}

// ─── Host communities â€“ overview ─────────────────────────────────────────────

export type HostCommunityOverviewCommunity = {
	id: string
	slug: string
	name: string
	description: string
	type: string
	access: HostCommunityAccess
	isVerified: boolean
	primaryCity: string
	communityCities: string[]
	coverImageUrl: string
	iconUrl: string
	interestTags: { id: string; name: string; slug: string }[]
	category: { id: string; name: string }
}

export type HostCommunityOverviewAudience = {
	matchScore: number | null
	matchLabel: "Great match!" | "High engagement" | null
	matchDescription: string | null
	memberCount: number
	memberGrowthPct: number
	topAgeGroup: { label: string; pct: number } | null
	genderSplit: {
		male: number
		female: number
		nonBinary: number
		malePct: number
		femalePct: number
		nonBinaryPct: number
	} | null
	topCities: string[]
	cityCount: number
}

export type HostCommunityRole = "OWNER" | "MANAGER" | "HOST" | "MODERATOR" | "MEMBER"

export type HostCommunityOverviewHostContext = {
	isMember: boolean
	isPending: boolean
	role: HostCommunityRole | null
	permissions: {
		canSubmitExperiences: boolean
		canReplyToComments: boolean
		canViewAnalytics: boolean
		canReceiveUpdates: boolean
	}
}

export type HostCommunityOverviewStats = {
	totalViews: number
	experiencesPublished: number
	monthlyActiveMembers: number
	avgEngagementRate: number
}

export type HostCommunityUpcomingExperience = {
	id: string
	title: string
	eventDate: string
	startTime: string
	city: string
	coverImageUrl: string
	interestedCount: number
}

export type HostCommunityOverviewResponse = {
	community: HostCommunityOverviewCommunity
	audience: HostCommunityOverviewAudience
	hostContext: HostCommunityOverviewHostContext
	stats: HostCommunityOverviewStats
	upcomingExperiences: HostCommunityUpcomingExperience[]
}

export async function getHostCommunityOverview(communityId: string): Promise<HostCommunityOverviewResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: HostCommunityOverviewResponse }>(
		`/communities/${communityId}/host/overview`,
	)
	return data.data
}

// ─── Host communities â€“ feed ─────────────────────────────────────────────────

export async function getHostCommunityFeedPosts(
	communityId: string,
	params?: FeedPostsParams,
): Promise<FeedPostsResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: FeedPostsResponse }>(
		`/communities/${communityId}/host/feed/posts`,
		{ params },
	)
	return data.data
}

// ─── Host communities â€“ event attachment ─────────────────────────────────────

export type AddHostCommunityEventResponse = {
	success: boolean
	communityId: string
	eventId: string
}

export async function addHostCommunityEvent(
	communityId: string,
	eventId: string,
): Promise<AddHostCommunityEventResponse> {
	const { data } = await apiClient.post<{ success: boolean; data: AddHostCommunityEventResponse }>(
		`/communities/${communityId}/host/events`,
		{ eventId },
	)
	return data.data
}

// ─── Host communities â€“ feed sidebar ─────────────────────────────────────────

export type HostCommunityFeedSidebarResponse = {
	about: {
		description: string
		interestTags: { id: string; name: string; slug: string }[]
	}
	stats: {
		membersCount: number
		experiencesThisMonth: number
		monthlyViews: number
		monthlyComments: number
		monthlyShares: number
		audienceMatchPct: number | null
	}
	upcomingExperiences: HostCommunityUpcomingExperience[]
	trendingDiscussions: {
		id: string
		content: string
		category: FeedPostCategory
		commentCount: number
	}[]
}

export async function getHostCommunityFeedSidebar(communityId: string): Promise<HostCommunityFeedSidebarResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: HostCommunityFeedSidebarResponse }>(
		`/communities/${communityId}/host/feed/sidebar`,
	)
	return data.data
}

// ─── Host communities â€“ eligible events ──────────────────────────────────────

export type HostCommunityEligibleEvent = {
	id: string
	title: string
	eventDate: string
	city: string
	coverImageUrl: string
	category: { id: string; name: string }
}

export type HostCommunityEligibleEventsParams = {
	search?: string
	page?: number
	limit?: number
}

export type HostCommunityEligibleEventsResponse = {
	data: HostCommunityEligibleEvent[]
	total: number
	page: number
	limit: number
}

export async function getHostCommunityEligibleEvents(
	communityId: string,
	params?: HostCommunityEligibleEventsParams,
): Promise<HostCommunityEligibleEventsResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: HostCommunityEligibleEventsResponse }>(
		`/communities/${communityId}/host/eligible-events`,
		{ params },
	)
	return data.data
}

// ─── Host communities â€“ experiences ──────────────────────────────────────────

export type HostCommunityExperienceSource = "MANUAL" | "AUTO"

export type HostCommunityExperience = {
	id: string
	title: string
	description: string
	eventDate: string
	startTime: string
	city: string
	coverImageUrl: string
	communityEventId: string
	addedAt: string
	source: HostCommunityExperienceSource
	stats: {
		views: number
		interestedCount: number
		goingCount: number
	}
}

export type HostCommunityExperiencesParams = {
	page?: number
	limit?: number
}

export type HostCommunityExperiencesResponse = {
	data: HostCommunityExperience[]
	total: number
	page: number
	limit: number
}

export async function getHostCommunityExperiences(
	communityId: string,
	params?: HostCommunityExperiencesParams,
): Promise<HostCommunityExperiencesResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: HostCommunityExperiencesResponse }>(
		`/communities/${communityId}/host/experiences`,
		{ params },
	)
	return data.data
}

// ─── Host communities â€“ announcements ────────────────────────────────────────

export type HostAnnouncementStatus = "DRAFT" | "SCHEDULED" | "PUBLISHED"

export type HostCommunityAnnouncement = {
	id: string
	communityId: string
	authorId: string
	authorRole: string
	category: "EVENT_DROP" | "EVENT_REMINDER" | "COMMUNITY_UPDATE" | "COMMUNITY_REMINDER"
	title: string
	body: string
	imageKey: string | null
	imageUrl: string | null
	status: HostAnnouncementStatus
	scheduledAt: string | null
	isPinned: boolean
	pinnedAt: string | null
	likeCount: number
	bookmarkCount: number
	reachCount: number
	publishedAt: string | null
	deletedAt: string | null
	createdAt: string
	updatedAt: string
	author: {
		id: string
		name: string
		avatarUrl: string | null
		isBrand: boolean
	}
	likedByMe: boolean
	bookmarkedByMe: boolean
}

export type HostCommunityAnnouncementsParams = {
	status?: HostAnnouncementStatus
	page?: number
	limit?: number
}

export type HostCommunityAnnouncementsResponse = {
	items: HostCommunityAnnouncement[]
	total: number
	page: number
	limit: number
	totalPages: number
}

export type HostAnnouncementStats = {
	published: number
	scheduled: number
	drafts: number
	totalReach: {
		value: number
		changePercent: number | null
		windowDays: number
	}
}

export async function getHostCommunityAnnouncementStats(
	communityId: string,
): Promise<HostAnnouncementStats> {
	const { data } = await apiClient.get<{ success: boolean; data: HostAnnouncementStats }>(
		`/communities/${communityId}/host/announcements/stats`,
	)
	return data.data
}

export type CreateHostAnnouncementPayload = {
	category: "EVENT_DROP" | "EVENT_REMINDER" | "COMMUNITY_UPDATE" | "COMMUNITY_REMINDER"
	title: string
	body: string
	imageKey?: string | null
	status: HostAnnouncementStatus
	scheduledAt?: string | null
}

export async function createHostCommunityAnnouncement(
	communityId: string,
	payload: CreateHostAnnouncementPayload,
): Promise<HostCommunityAnnouncement> {
	const { data } = await apiClient.post<{ success: boolean; data: HostCommunityAnnouncement }>(
		`/communities/${communityId}/host/announcements`,
		payload,
	)
	return data.data
}

export async function pinHostCommunityAnnouncement(
	communityId: string,
	announcementId: string,
): Promise<HostCommunityAnnouncement> {
	const { data } = await apiClient.post<{ success: boolean; data: HostCommunityAnnouncement }>(
		`/communities/${communityId}/host/announcements/${announcementId}/pin`,
	)
	return data.data
}

export async function unpinHostCommunityAnnouncement(
	communityId: string,
	announcementId: string,
): Promise<HostCommunityAnnouncement> {
	const { data } = await apiClient.delete<{ success: boolean; data: HostCommunityAnnouncement }>(
		`/communities/${communityId}/host/announcements/${announcementId}/pin`,
	)
	return data.data
}

export async function deleteHostCommunityAnnouncement(
	communityId: string,
	announcementId: string,
): Promise<{ success: boolean }> {
	const { data } = await apiClient.delete<{ success: boolean; data: { success: boolean } }>(
		`/communities/${communityId}/host/announcements/${announcementId}`,
	)
	return data.data
}

export type UpdateHostAnnouncementPayload = Partial<CreateHostAnnouncementPayload>

export async function updateHostCommunityAnnouncement(
	communityId: string,
	announcementId: string,
	payload: UpdateHostAnnouncementPayload,
): Promise<HostCommunityAnnouncement> {
	const { data } = await apiClient.patch<{ success: boolean; data: HostCommunityAnnouncement }>(
		`/communities/${communityId}/host/announcements/${announcementId}`,
		payload,
	)
	return data.data
}

export async function getHostCommunityAnnouncements(
	communityId: string,
	params?: HostCommunityAnnouncementsParams,
): Promise<HostCommunityAnnouncementsResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: HostCommunityAnnouncementsResponse }>(
		`/communities/${communityId}/host/announcements`,
		{ params },
	)
	return data.data
}

// ─── Host communities â€“ audience ─────────────────────────────────────────────

export type AudienceAgeRange = "UNDER_18" | "AGE_18_24" | "AGE_25_34" | "AGE_35_44" | "AGE_45_54" | "AGE_55_PLUS"

export type HostCommunityAudienceStats = {
	totalMembers: number
	totalMemberGrowthPct: number
	newMembersThisMonth: number
	newMemberGrowthPct: number
	engagementRate: number
	engagementRateDelta: number
	avgExperienceRating: number
	avgExperienceRatingDelta: number
}

export type HostCommunityAudienceDemographics = {
	ageDistribution: {
		range: AudienceAgeRange
		label: string
		count: number
		pct: number
	}[]
	genderSplit: {
		male: number
		female: number
		nonBinary: number
		malePct: number
		femalePct: number
		nonBinaryPct: number
	}
}

export type HostCommunityAudienceResponse = {
	stats: HostCommunityAudienceStats
	demographics: HostCommunityAudienceDemographics
	topCities: { city: string; count: number; pct: number }[]
	interests: { id: string; name: string; slug: string; memberPct: number }[]
	activity: {
		eventViews: { total: number; growthPct: number }
		comments: { total: number; growthPct: number }
		shares: { total: number; growthPct: number }
	}
	highlights: string[]
}

export async function getHostCommunityAudience(communityId: string): Promise<HostCommunityAudienceResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: HostCommunityAudienceResponse }>(
		`/communities/${communityId}/host/audience`,
	)
	return data.data
}

// ─── Host communities â€“ activity ─────────────────────────────────────────────

export type HostCommunityActivity = {
	communitiesJoined: number
	accessRequests: number
	pendingReviews: number
	experiencesInCommunities: number
	totalCommunityViews: number
}

export async function getHostCommunityActivity(): Promise<HostCommunityActivity> {
	const { data } = await apiClient.get<{ success: boolean; data: HostCommunityActivity }>(
		"/communities/host/activity",
	)
	return data.data
}

// ─── Host communities â€“ browse ────────────────────────────────────────────────

export type HostCommunityAudienceSize = "SMALL" | "MEDIUM" | "LARGE" | "VERY_LARGE"
export type HostCommunityAccess = "PUBLIC" | "APPROVAL_REQUIRED" | "INVITE_ONLY"
export type HostCommunityBrowseTab = "ALL" | "PUBLIC" | "APPROVAL_REQUIRED" | "INVITE_ONLY" | "MY_COMMUNITIES"

export type HostBrowseCommunitiesParams = {
	search?: string
	categoryId?: string
	city?: string
	audienceSize?: HostCommunityAudienceSize
	access?: HostCommunityAccess
	tab?: HostCommunityBrowseTab
	page?: number
	limit?: number
}

export type HostBrowseCommunity = {
	id: string
	slug: string
	name: string
	description: string
	type: string
	access: HostCommunityAccess
	primaryCity: string
	communityCities: string[]
	coverImageUrl: string
	iconUrl: string
	memberCount: number
	experienceCount: number
	category: { id: string; name: string }
	isVerified: boolean
	experiencesThisMonth: number
	avgHostRating: number | null
	matchScore: number | null
	matchLabel: "Great match!" | "High engagement" | null
	isMember: boolean
	isPending: boolean
}

export type HostBrowseCommunitiesResponse = {
	data: HostBrowseCommunity[]
	total: number
	page: number
	limit: number
	totalPages: number
}

export async function getHostBrowseCommunities(
	params?: HostBrowseCommunitiesParams,
): Promise<HostBrowseCommunitiesResponse> {
	const { data } = await apiClient.get<{ success: boolean; data: HostBrowseCommunitiesResponse }>(
		"/communities/host/browse",
		{ params },
	)
	return data.data
}

// ─── Brand Campaigns ──────────────────────────────────────────────────────────

export type CampaignStatus = "DRAFT" | "UNDER_REVIEW" | "REJECTED" | "PUBLISHED"

export type CampaignPayload = {
	name?: string
	goal?: string
	locations?: string[]
	audience?: string[]
	startDate?: string
	endDate?: string
	offerType?: string // "CASH" | "BARTER" | "BOTH"
	budgetAmount?: number
	budgetCurrency?: string
	barterElements?: string
	description?: string
	status?: CampaignStatus
}

export type Campaign = {
	id: string
	brandProfileId: string
	name: string
	goal: string
	locations: string[]
	audience: string[]
	startDate: string
	endDate: string
	offerType: string
	budgetAmount: number
	budgetCurrency: string
	barterElements: string | null
	description: string | null
	status: CampaignStatus
	adminRejectionRemark?: string | null
	createdAt: string
	updatedAt: string
	brandProfile?: {
		id: string
		brandName: string
		logoUrl?: string | null
		user: {
			firstName: string
			lastName: string
			email: string
		}
	}
}

export async function createCampaign(payload: CampaignPayload = {}): Promise<Campaign> {
	const { data } = await apiClient.post<{ success: boolean; data: Campaign }>("/campaigns", payload)
	return data.data
}

export async function getMyCampaigns(): Promise<Campaign[]> {
	const { data } = await apiClient.get<{ success: boolean; data: Campaign[] }>("/campaigns")
	return data.data
}

export async function getCampaignDetail(id: string): Promise<Campaign> {
	const { data } = await apiClient.get<{ success: boolean; data: Campaign }>(`/campaigns/${id}`)
	return data.data
}

export async function updateCampaign(id: string, payload: CampaignPayload): Promise<Campaign> {
	const { data } = await apiClient.patch<{ success: boolean; data: Campaign }>(`/campaigns/${id}`, payload)
	return data.data
}

export async function deleteCampaign(id: string): Promise<void> {
	await apiClient.delete(`/campaigns/${id}`)
}

export async function getPublishedCampaigns(): Promise<Campaign[]> {
	const { data } = await apiClient.get<{ success: boolean; data: Campaign[] }>("/campaigns/published")
	return data.data
}

export async function getPublishedCampaignDetail(id: string): Promise<Campaign> {
	const { data } = await apiClient.get<{ success: boolean; data: Campaign }>(`/campaigns/published/${id}`)
	return data.data
}



