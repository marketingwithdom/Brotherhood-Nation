/**
 * API Service — Frontend wrapper for calling Supabase Edge Functions
 * 
 * Provides typed functions for:
 * - joinChapter: Request to join a chapter
 * - approveMember: Approve or reject a chapter membership request
 * - submitAffiliateApplication: Submit a new affiliate application
 * - reviewAffiliateApplication: Review/update an affiliate application status
 * - scheduleMeeting: Request a 1-on-1 meeting
 * - updateMeetingStatus: Accept/decline/complete/cancel meetings
 * - createReferral: Send a business referral
 * - updateReferralStatus: Track referral lifecycle
 * - getChapterStats: Get KPI data for a chapter
 * - getAffiliateStats: Get aggregated KPI data for an organization
 * - manageChapter: Create or update a chapter
 */

import { supabase } from './supabase';

const EDGE_FUNCTION_URL = import.meta.env.VITE_SUPABASE_URL + '/functions/v1';

/**
 * Gets the current auth session token for edge function calls
 */
async function getAuthToken(): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    throw new Error('Not authenticated');
  }
  return session.access_token;
}

/**
 * Generic edge function caller
 */
async function callEdgeFunction<T>(functionName: string, body: Record<string, unknown>): Promise<T> {
  const token = await getAuthToken();
  
  const response = await fetch(`${EDGE_FUNCTION_URL}/${functionName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `Edge function ${functionName} returned ${response.status}`);
  }

  return data as T;
}

// ============================================================================
// Chapter Membership
// ============================================================================

/**
 * Request to join a chapter
 * Creates a pending chapter_members record
 */
export async function joinChapter(chapterId: string) {
  return callEdgeFunction<{
    message: string;
    data: {
      id: string;
      chapter_id: string;
      user_id: string;
      membership_status: string;
      created_at: string;
    };
  }>('join-chapter', { chapter_id: chapterId });
}

/**
 * Approve or reject a chapter membership request
 * Approved members auto-get the 'member' role via DB trigger
 */
export async function approveMember(membershipId: string, action: 'approved' | 'rejected') {
  return callEdgeFunction<{
    message: string;
    data: {
      id: string;
      membership_status: string;
    };
  }>('approve-member', { membership_id: membershipId, action });
}

// ============================================================================
// Affiliate Applications
// ============================================================================

/**
 * Submit a new affiliate application
 */
export async function submitAffiliateApplication(cityRegion: string) {
  return callEdgeFunction<{
    message: string;
    data: {
      id: string;
      user_id: string;
      city_region: string;
      status: string;
      created_at: string;
    };
  }>('affiliate-application', { action: 'submit', city_region: cityRegion });
}

/**
 * Review/update an affiliate application status
 * Only platform admins can perform this action
 * Valid transitions: pending → under_review → approved → onboarding
 */
export async function reviewAffiliateApplication(
  applicationId: string,
  status: 'under_review' | 'approved' | 'rejected' | 'onboarding'
) {
  return callEdgeFunction<{
    message: string;
    data: {
      id: string;
      status: string;
    };
  }>('affiliate-application', {
    action: 'review',
    application_id: applicationId,
    status,
  });
}

// ============================================================================
// Meetings
// ============================================================================

export type MeetingType = 'coffee' | 'lunch' | 'virtual' | 'phone' | 'other';
export type MeetingStatus = 'pending' | 'accepted' | 'completed' | 'cancelled' | 'declined';

export interface MeetingData {
  id: string;
  chapter_id: string;
  requester_id: string;
  receiver_id: string;
  type: MeetingType;
  status: MeetingStatus;
  notes: string | null;
  scheduled_at: string | null;
  meeting_link: string | null;
  location_details: string | null;
  duration_minutes: number | null;
  feedback: string | null;
  rating: number | null;
  created_at: string;
  requester?: { full_name: string | null; business_name: string | null };
  receiver?: { full_name: string | null; business_name: string | null };
}

/**
 * Schedule a 1-on-1 meeting with another chapter member
 */
export async function scheduleMeeting(params: {
  chapter_id: string;
  receiver_id: string;
  type: MeetingType;
  notes?: string;
}) {
  return callEdgeFunction<{
    message: string;
    data: MeetingData;
  }>('schedule-meeting', params as Record<string, unknown>);
}

/**
 * Update a meeting's status (accept, decline, complete, cancel)
 */
export async function updateMeetingStatus(params: {
  meeting_id: string;
  action: 'accepted' | 'declined' | 'completed' | 'cancelled';
  scheduled_at?: string;
  meeting_link?: string;
  location_details?: string;
  duration_minutes?: number;
  feedback?: string;
  rating?: number;
  cancelled_reason?: string;
}) {
  return callEdgeFunction<{
    message: string;
    data: MeetingData;
  }>('update-meeting-status', params as Record<string, unknown>);
}

// ============================================================================
// Referrals
// ============================================================================

export type ReferralStatus = 'open' | 'in_progress' | 'closed_won' | 'closed_lost';
export type ReferralType = 'client' | 'partner' | 'vendor' | 'employee' | 'investor' | 'other';
export type ReferralSource = 'chapter_meeting' | 'event' | 'direct' | 'online' | 'other';

export interface ReferralData {
  id: string;
  chapter_id: string;
  sender_id: string;
  receiver_id: string;
  description: string;
  estimated_value: number | null;
  referral_type: ReferralType | null;
  referral_source: ReferralSource | null;
  status: ReferralStatus;
  outcome: string | null;
  notes: string | null;
  follow_up_date: string | null;
  tags: string[] | null;
  commission_value: number | null;
  created_at: string;
  sender?: { full_name: string | null; business_name: string | null };
  receiver?: { full_name: string | null; business_name: string | null };
}

/**
 * Create a new business referral
 */
export async function createReferral(params: {
  chapter_id: string;
  receiver_id: string;
  description: string;
  estimated_value?: number;
  referral_type?: ReferralType;
  referral_source?: ReferralSource;
  follow_up_date?: string;
  notes?: string;
  tags?: string[];
}) {
  return callEdgeFunction<{
    message: string;
    data: ReferralData;
  }>('create-referral', params as Record<string, unknown>);
}

/**
 * Update a referral's status and tracking info
 */
export async function updateReferralStatus(params: {
  referral_id: string;
  status: ReferralStatus;
  estimated_value?: number;
  outcome?: string;
  notes?: string;
  follow_up_date?: string;
  commission_value?: number;
}) {
  return callEdgeFunction<{
    message: string;
    data: ReferralData;
  }>('update-referral-status', params as Record<string, unknown>);
}

/**
 * Get KPI statistics for a chapter (dashboard data)
 */
export async function getChapterStats(chapterId: string) {
  return callEdgeFunction<{
    referral_stats: {
      total_referrals: number;
      total_estimated_value: number;
      total_closed_value: number;
      closed_won_count: number;
      closed_lost_count: number;
      win_rate: number;
    };
    meeting_stats: {
      total_meetings: number;
      completed_meetings: number;
      pending_meetings: number;
      cancelled_meetings: number;
      avg_rating: number;
    };
    referral_monthly_trend: Array<Record<string, unknown>>;
    meeting_monthly_trend: Array<Record<string, unknown>>;
    recent_referrals: ReferralData[];
    upcoming_meetings: MeetingData[];
  }>('referral-stats', { chapter_id: chapterId });
}

// ============================================================================
// Events
// ============================================================================

export interface EventData {
  id: string;
  chapter_id: string;
  title: string;
  description: string | null;
  category: string | null;
  type: string | null;
  start_time: string;
  end_time: string | null;
  location: string | null;
  is_virtual: boolean;
  virtual_meeting_url: string | null;
  address_line1: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  max_attendees: number | null;
  attendee_count: number | null;
  cover_image_url: string | null;
  is_approved: boolean;
  requires_moderation: boolean;
  created_at: string;
}

/**
 * Create a new chapter event
 */
export async function createEvent(params: {
  chapter_id: string;
  title: string;
  description?: string;
  category?: string;
  start_time: string;
  end_time?: string;
  is_virtual?: boolean;
  virtual_meeting_url?: string;
  address_line1?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  max_attendees?: number;
  cover_image_url?: string;
}) {
  return callEdgeFunction<{ message: string; data: EventData }>('create-event', params as Record<string, unknown>);
}

/**
 * Update an event (chapter leaders only)
 */
export async function updateEvent(params: {
  event_id: string;
  title?: string;
  description?: string;
  category?: string;
  start_time?: string;
  end_time?: string;
  is_virtual?: boolean;
  virtual_meeting_url?: string;
  address_line1?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  max_attendees?: number;
  cover_image_url?: string;
  is_approved?: boolean;
}) {
  return callEdgeFunction<{ message: string; data: EventData }>('update-event', params as Record<string, unknown>);
}

/**
 * RSVP to an event
 */
export async function eventRsvp(params: {
  event_id: string;
  action: 'rsvp' | 'update' | 'cancel';
  status?: 'going' | 'maybe' | 'not_going';
}) {
  return callEdgeFunction<{ message: string; data: unknown }>('event-rsvp', params as Record<string, unknown>);
}

// ============================================================================
// Opportunities
// ============================================================================

export interface OpportunityData {
  id: string;
  chapter_id: string;
  author_id: string;
  title: string | null;
  description: string | null;
  type: string | null;
  company_name: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  location_city: string | null;
  location_state: string | null;
  compensation: string | null;
  urgency: string | null;
  status: string;
  is_approved: boolean;
  requires_review: boolean;
  created_at: string;
}

/**
 * Create or update a business opportunity
 */
export async function manageOpportunity(params: {
  action: 'create' | 'update';
  chapter_id?: string;
  title?: string;
  description?: string;
  type?: string;
  company_name?: string;
  contact_name?: string;
  contact_email?: string;
  contact_phone?: string;
  location_city?: string;
  location_state?: string;
  compensation?: string;
  urgency?: string;
  requires_review?: boolean;
  opportunity_id?: string;
  status?: string;
}) {
  return callEdgeFunction<{ message: string; data: OpportunityData }>('manage-opportunity', params as Record<string, unknown>);
}

/**
 * Approve or reject an opportunity (chapter leaders only)
 */
export async function approveOpportunity(params: {
  opportunity_id: string;
  action: 'approved' | 'rejected';
  reviewer_notes?: string;
}) {
  return callEdgeFunction<{ message: string; data: OpportunityData }>('approve-opportunity', params as Record<string, unknown>);
}

// ============================================================================
// Collaborative Projects
// ============================================================================

export interface ProjectData {
  id: string;
  chapter_id: string;
  leader_id: string;
  name: string;
  description: string | null;
  problem: string | null;
  solution: string | null;
  business_model: string | null;
  status: string;
  visibility: string;
  tags: string[] | null;
  target_audience: string | null;
  key_metrics: string | null;
  resources_needed: string | null;
  github_url: string | null;
  slack_channel: string | null;
  website_url: string | null;
  logo_url: string | null;
  start_date: string | null;
  target_completion_date: string | null;
  member_count: number;
  created_at: string;
}

export interface ProjectMemberData {
  id: string;
  project_id: string;
  user_id: string;
  role: string;
  joined_at: string;
}

export interface ProjectTaskData {
  id: string;
  project_id: string;
  created_by: string;
  assigned_to: string | null;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  created_at: string;
}

export async function manageProject(params: {
  action: 'create' | 'update';
  chapter_id?: string;
  name?: string;
  project_id?: string;
  description?: string;
  problem?: string;
  solution?: string;
  business_model?: string;
  status?: string;
  visibility?: string;
  tags?: string[];
  target_audience?: string;
  key_metrics?: string;
  resources_needed?: string;
  github_url?: string;
  slack_channel?: string;
  website_url?: string;
  logo_url?: string;
  start_date?: string;
  target_completion_date?: string;
}) {
  return callEdgeFunction<{ message: string; data: ProjectData }>('manage-project', params as Record<string, unknown>);
}

export async function manageProjectMember(params: {
  action: 'add' | 'remove' | 'join' | 'leave';
  project_id: string;
  target_user_id?: string;
  role?: string;
}) {
  return callEdgeFunction<{ message: string; data?: ProjectMemberData }>('manage-project-member', params as Record<string, unknown>);
}

export async function projectTasks(params: {
  action: 'create' | 'update' | 'delete';
  project_id?: string;
  task_id?: string;
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  assigned_to?: string;
  due_date?: string;
}) {
  return callEdgeFunction<{ message: string; data?: ProjectTaskData }>('project-tasks', params as Record<string, unknown>);
}

// ============================================================================
// Stripe Payments & Subscriptions
// ============================================================================

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string | null;
  plan_type: 'chapter_license' | 'member_dues';
  stripe_price_id: string;
  amount: number;
  currency: string;
  interval: string;
  trial_days: number;
  features: Record<string, unknown>;
  is_active: boolean;
}

export interface ChapterSubscription {
  id: string;
  chapter_id: string;
  affiliate_id: string;
  status: string;
  current_period_start: string | null;
  current_period_end: string | null;
  trial_end: string | null;
}

export interface MemberSubscription {
  id: string;
  member_id: string;
  chapter_id: string;
  status: string;
  current_period_start: string | null;
  current_period_end: string | null;
}

export async function createStripeCheckout(params: {
  price_id: string;
  subscription_type: 'chapter_license' | 'member_dues';
  chapter_id: string;
  success_url?: string;
  cancel_url?: string;
}) {
  return callEdgeFunction<{ url: string; session_id: string }>('create-stripe-checkout', params as Record<string, unknown>);
}

export async function manageSubscription(params: {
  action: 'cancel' | 'portal';
  subscription_type: 'chapter_license' | 'member_dues';
  subscription_id?: string;
}) {
  return callEdgeFunction<{ message?: string; url?: string }>('manage-subscription', params as Record<string, unknown>);
}

// ============================================================================
// Affiliate Management
// ============================================================================

export interface AffiliateStats {
  chapters: Array<{
    id: string;
    name: string;
    city: string | null;
    state: string | null;
    status: string;
    visibility: string;
    member_count: number;
    created_at: string;
  }>;
  stats: {
    total_chapters: number;
    active_chapters: number;
    suspended_chapters: number;
    total_members: number;
    avg_members_per_chapter: number;
    total_referrals: number;
    total_estimated_value: number;
    closed_won: number;
    closed_lost: number;
    win_rate: number;
    total_meetings: number;
    completed_meetings: number;
    pending_member_requests: number;
  };
  recent_activity: Array<{
    id: string;
    activity_type: string;
    description: string;
    metadata: Record<string, unknown>;
    created_at: string;
  }>;
}

/**
 * Get KPI statistics for an affiliate organization
 */
export async function getAffiliateStats() {
  return callEdgeFunction<AffiliateStats>('affiliate-stats', {});
}

/**
 * Create or update a chapter, or assign a leader
 */
export async function manageChapter(params: {
  action: 'create' | 'update' | 'assign_leader';
  org_id?: string;
  chapter_id?: string;
  name?: string;
  slug?: string;
  city?: string;
  state?: string;
  region?: string;
  description?: string;
  status?: string;
  visibility?: string;
  meeting_day?: string;
  meeting_time?: string;
  meeting_frequency?: string;
  max_members?: number;
  leader_user_id?: string;
}) {
  return callEdgeFunction<{ message: string; data: any }>('manage-chapter', params as Record<string, unknown>);
}

// ============================================================================
// Super Admin Portal
// ============================================================================

export interface AdminOverview {
  total_organizations: number;
  total_chapters: number;
  active_chapters: number;
  suspended_chapters: number;
  total_users: number;
  total_affiliates: number;
  total_chapter_leaders: number;
  total_members: number;
  total_admins: number;
}

export interface AdminEngagement {
  total_referrals: number;
  total_referral_value: number;
  closed_won: number;
  win_rate: number;
  total_meetings: number;
  completed_meetings: number;
  total_events: number;
}

export async function getAdminStats() {
  return callEdgeFunction<{
    overview: AdminOverview;
    engagement: AdminEngagement;
    pending: { license_applications: number; member_requests: number };
    monthly_signups: Record<string, number>;
    recent_activity: Array<Record<string, unknown>>;
    recent_applications: Array<Record<string, unknown>>;
  }>('admin-stats', {});
}

export async function adminManage(params: {
  action: string;
  entity: string;
  org_id?: string;
  chapter_id?: string;
  user_id?: string;
  plan_id?: string;
  role?: string;
  name?: string;
  status?: string;
  slug?: string;
  stripe_price_id?: string;
  stripe_product_id?: string;
  amount?: number;
  plan_type?: string;
  interval?: string;
  trial_days?: number;
}) {
  return callEdgeFunction<{ message?: string; data: unknown }>('admin-manage', params as Record<string, unknown>);
}

export async function adminApplications(params: {
  action: 'list' | 'update';
  status?: string;
  limit?: number;
  application_id?: string;
}) {
  return callEdgeFunction<{ message?: string; data: unknown }>('admin-applications', params as Record<string, unknown>);
}
