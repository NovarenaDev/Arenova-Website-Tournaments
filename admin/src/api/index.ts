import { get, post, put, patch, del, getAdminToken, apiRequest, extractDataList } from './client';
import { BASE_URL } from './client';

export { extractDataList };

export const adminLogin = (email: string, password: string) =>
  post('/auth/admin/login', { email, password });

export const adminGetMe = () => get('/auth/admin/me');

export const getDashboard = () => get('/admin/dashboard');

export const withAdminDocToken = (url?: string): string => {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;
  const originBase = BASE_URL.replace(/\/api$/, '');
  return trimmed.startsWith('/') ? `${originBase}${trimmed}` : trimmed;
};

export const getCustomers = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/customers${q ? '?' + q : ''}`);
};
export const getCustomer = (id: string) => get(`/admin/customers/${id}`);
export const updateCustomer = (id: string, data: any) => put(`/admin/customers/${id}`, data);
export const updateCustomerStatus = (id: string, status: string) =>
  put(`/admin/customers/${id}/status`, { status });
export const deleteCustomer = (id: string) => del(`/admin/customers/${id}`);

export const getAdminCoaches = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/coaches${q ? '?' + q : ''}`);
};
export const getAdminCoach = (id: string) => get(`/admin/coaches/${id}`);
export const updateAdminCoach = (id: string, data: any) => put(`/admin/coaches/${id}`, data);
export const getAdminBaseChanges = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/base-changes${q ? '?' + q : ''}`);
};
export const getAdminBaseChange = (id: string) =>
  get(`/admin/v2/base-changes/${id}`);
export const reviewAdminBaseChange = (id: string, decision: 'APPROVE' | 'REJECT', reason: string) =>
  patch(`/admin/v2/base-changes/${id}`, { decision, reason });

export const approveKyc = (
  id: string,
  individualPrice?: number,
  groupPricePerPerson?: number,
  financialConsentId?: string
) => {
  const payload: Record<string, any> = {};
  if (typeof individualPrice === 'number' && Number.isFinite(individualPrice) && individualPrice > 0) {
    payload.individualPrice = individualPrice;
  }
  if (typeof groupPricePerPerson === 'number' && Number.isFinite(groupPricePerPerson) && groupPricePerPerson > 0) {
    payload.groupPricePerPerson = groupPricePerPerson;
  }
  if (financialConsentId && financialConsentId.trim()) {
    payload.financialConsentId = financialConsentId.trim();
  }
  return put(`/admin/coaches/${id}/kyc/approve`, payload);
};
export const updateCoachPricing = async (id: string, individualPrice: number, groupPricePerPerson: number) => {
  const payload = {
    individualPrice,
    groupPricePerPerson,
    pricing: {
      individualPrice,
      groupPricePerPerson,
      individual: individualPrice,
      group: groupPricePerPerson,
      sessionPrice: individualPrice
    },
    profile: {
      individualPrice,
      groupPricePerPerson,
      pricing: {
        individualPrice,
        groupPricePerPerson
      }
    },
    sessionFee: individualPrice,
    individualFee: individualPrice
  };

  try {
    const res = await put(`/admin/coaches/${id}`, payload);
    if (res && res.success !== false) return res;
  } catch {}

  try {
    const res = await put(`/admin/coaches/${id}/pricing`, payload);
    if (res && res.success !== false) return res;
  } catch {}

  try {
    const res = await put(`/admin/coaches/${id}/kyc/approve`, { individualPrice, groupPricePerPerson });
    if (res && res.success !== false) return res;
  } catch {}

  return updateAdminCoach(id, payload);
};
export const rejectKyc  = (id: string, reason: string) =>
  put(`/admin/coaches/${id}/kyc/reject`, { reason });
export const banCoach   = (id: string, reason: string) =>
  put(`/admin/coaches/${id}/ban`, { banReason: reason });
export const deleteAdminCoach = (id: string) => del(`/admin/coaches/${id}`);

export const getAdminBookings = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/bookings${q ? '?' + q : ''}`);
};
export const getBooking = (id: string) => get(`/bookings/${id}`);
export const updateBookingStatus = (id: string, status: string) =>
  put(`/admin/bookings/${id}/status`, { status });

export const getAdminReviews = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/reviews${q ? '?' + q : ''}`);
};
export const flagReview   = (id: string) => put(`/admin/reviews/${id}/flag`, {});
export const deleteReview = (id: string) => del(`/admin/reviews/${id}`);

export const getAdminSports  = () => get('/admin/sports');
export const createSport     = (data: any) => post('/admin/sports', data);
export const updateSport     = (id: string, data: any) => put(`/admin/sports/${id}`, data);
export const deleteSport     = (id: string) => del(`/admin/sports/${id}`);

export const getTournamentOptions = () => get('/novare/tournaments/options');
export const getPublicTournaments = () => get('/novare/tournaments');

export const getAdminTournaments = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/novare/tournaments${q ? '?' + q : ''}`);
};

export const createTournament = async (formData: FormData) => {
  const res = await fetch(`${BASE_URL}/admin/novare/tournaments`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${getAdminToken()}`
    },
    body: formData
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false) {
    throw new Error(data?.message || data?.error || `Failed to create tournament (HTTP ${res.status})`);
  }
  return data;
};

export const updateTournament = async (id: string, formData: FormData) => {
  const res = await fetch(`${BASE_URL}/admin/novare/tournaments/${id}`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${getAdminToken()}`
    },
    body: formData
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false) {
    throw new Error(data?.message || data?.error || `Failed to update tournament (HTTP ${res.status})`);
  }
  return data;
};

export const deleteTournament    = (id: string) => del(`/admin/novare/tournaments/${id}`);
export const updateTournamentStatus = (id: string, status: string) =>
  apiRequest(`/admin/novare/tournaments/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
export const getTournamentRegistrations = (id: string, params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/novare/tournaments/${id}/registrations${q ? '?' + q : ''}`);
};
export const exportTournamentRegistrations = (id: string) => {
  return fetch(`${BASE_URL}/admin/novare/tournaments/${id}/registrations/export`, {
    headers: {
      'Authorization': `Bearer ${getAdminToken()}`
    }
  });
};

export const getVenues       = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/venues${q ? '?' + q : ''}`);
};
export const getVenue        = (id: string) => get(`/venues/${id}`);
export const getAdminVenues  = () => get('/admin/venues');
export const createVenue     = (data: any) => post('/admin/venues', data);
export const updateVenue     = (id: string, data: any) => put(`/admin/venues/${id}`, data);
export const deleteVenue     = (id: string) => del(`/admin/venues/${id}`);

export const getVenueV2 = (id: string) =>
  get(`/admin/v2/venues/${id}`);
export const updateVenueV2 = (id: string, data: any) =>
  put(`/admin/v2/venues/${id}`, data);
export const getVenueSchedulesV2 = (id: string) =>
  get(`/admin/v2/venues/${id}/schedules`);
export const createVenueScheduleV2 = (id: string, data: any) =>
  post(`/admin/v2/venues/${id}/schedules`, data);
export const updateVenueScheduleV2 = (venueId: string, scheduleId: string, data: any) =>
  patch(`/admin/v2/venues/${venueId}/schedules/${scheduleId}`, data);
export const getVenueCourtsV2 = (venueId: string, params: Record<string, any> = {}) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') q.append(k, String(v));
  }
  const qs = q.toString();
  return get(`/admin/v2/venues/${venueId}/courts${qs ? '?' + qs : ''}`);
};
export const getVenueCourtDetailV2 = (venueId: string, courtId: string) =>
  get(`/admin/v2/venues/${venueId}/courts/${courtId}`);
export const createVenueCourtV2 = (venueId: string, data: { name: string; sport: string; active?: boolean }) =>
  post(`/admin/v2/venues/${venueId}/courts`, data);
export const updateVenueCourtV2 = (venueId: string, courtId: string, data: { name?: string; sport?: string; active?: boolean }) =>
  put(`/admin/v2/venues/${venueId}/courts/${courtId}`, data);
export const deleteVenueCourtV2 = (venueId: string, courtId: string) =>
  del(`/admin/v2/venues/${venueId}/courts/${courtId}`);
export const getVenueOccurrencesV2 = (id: string, params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/venues/${id}/occurrences${q ? '?' + q : ''}`);
};
export const updateSchedulePricingV2 = (venueId: string, scheduleId: string, data: { pricePaise: number; currency: string; expectedRevision: number }) =>
  put(`/admin/v2/venues/${venueId}/schedules/${scheduleId}/pricing`, data);
export const getVenueEligibleCoachesV2 = (id: string, occurrenceId: string) =>
  get(`/admin/v2/venues/${id}/eligible-coaches?occurrenceId=${encodeURIComponent(occurrenceId)}`);
export const assignOccurrenceCoachV2 = (occurrenceId: string, data: { coachId: string; expectedRevision: number }) =>
  put(`/admin/v2/occurrences/${occurrenceId}/assignment`, data);
export const getAdminCoachingSessionsV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/coaching-sessions${q ? '?' + q : ''}`);
};

export const getAdminCommunity    = () => get('/admin/community');
export const removeCommunityPost  = (id: string) => put(`/admin/community/${id}/remove`, {});

export const getAdminCommunities = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/communities${q ? '?' + q : ''}`);
};

export const getAdminCommunityDetail = (id: string) => get(`/admin/communities/${id}`);

export const createCommunity = (data: any) => {
  if (data instanceof FormData) {
    return fetch(`${BASE_URL}/admin/communities`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${getAdminToken()}` },
      body: data
    }).then(res => res.json());
  }
  return post('/admin/communities', data);
};

export const updateCommunity = (id: string, data: any) => {
  if (data instanceof FormData) {
    return fetch(`${BASE_URL}/admin/communities/${id}`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${getAdminToken()}` },
      body: data
    }).then(res => res.json());
  }
  return put(`/admin/communities/${id}`, data);
};

export const updateCommunityStatus = (id: string, status: string) =>
  apiRequest(`/admin/communities/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });

export const addCommunityProgram = (communityId: string, programData: any) =>
  post(`/admin/communities/${communityId}/programs`, programData);

export const updateCommunityProgram = (communityId: string, programId: string, programData: any) =>
  put(`/admin/communities/${communityId}/programs/${programId}`, programData);

export const assignCoachToProgram = (programId: string, coachId: string, salary: number) =>
  post(`/admin/programs/${programId}/coaches`, { coachId, salary });

export const getProgramCoachesHistory = (programId: string) =>
  get(`/admin/programs/${programId}/coaches/history`);

export const updateProgramCoachSalary = (programId: string, coachId: string, salary: number) =>
  put(`/admin/programs/${programId}/coaches/${coachId}/salary`, { salary });

export const removeCoachFromProgram = (programId: string, coachId: string) =>
  del(`/admin/programs/${programId}/coaches/${coachId}`);

export const assignCommunityAdmin = (
  communityId: string,
  data: { adminId: string; permissions: string[]; active: boolean }
) => post(`/admin/communities/${communityId}/admins`, data);

export const getProgramSubscriptions = (programId: string, params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/programs/${programId}/subscriptions${q ? '?' + q : ''}`);
};

export const getProgramSubscribers = (programId: string) =>
  get(`/coach-app/programs/${programId}/subscribers`);

export const subscribePlayerToProgram = (programId: string, userId: string, childId?: string) =>
  post(`/admin/programs/${programId}/subscribers`, { userId, childId });

export const getCommunityLedger = (communityId: string, params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/communities/${communityId}/ledger${q ? '?' + q : ''}`);
};

export const getProgramAttendance = (programId: string, params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/communities/programs/${programId}/attendance${q ? '?' + q : ''}`);
};

export const reviewCommunityAttendance = (
  id: string,
  data: { action: 'ACKNOWLEDGED' | 'EXCUSED' | 'NEEDS_FOLLOW_UP'; reason: string }
) => post(`/admin/community-attendance/${id}/review`, data);

export const getCommunityComplaints = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/community-complaints${q ? '?' + q : ''}`);
};

export const resolveCommunityComplaint = (
  id: string,
  data: { status: 'RESOLVED' | 'MANUAL_REVIEW'; reason: string }
) => post(`/admin/community-complaints/${id}/resolve`, data);

export const cancelCommunityProgram = (programId: string, reason: string) =>
  post(`/admin/programs/${programId}/cancel`, { reason });

export const getProgramCancellation = (programId: string) =>
  get(`/admin/programs/${programId}/cancellation`);

export const retryProgramCancellation = (programId: string, reason: string) =>
  post(`/admin/programs/${programId}/cancellation/retry`, { reason });

export const getCommunityRefunds = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams({ sourceType: 'SUBSCRIPTION', ...params }).toString();
  return get(`/admin/refunds${q ? '?' + q : ''}`);
};

export const reconcileCommunityRefund = (id: string) =>
  post(`/admin/refunds/${id}/reconcile`, {});

export const approveCommunityRefund = (id: string, reason: string, policyReference: string) =>
  post(`/admin/refunds/${id}/approve`, { reason, policyReference });

export const processCoachSalary = (data: {
  coachId: string;
  programId: string;
  month: string;
  approvedAmountPaise?: number;
  approvalReference?: string;
  reason?: string;
}) => post('/admin/salary/process', data);

export const getSalaryPayouts = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/salary-payouts${q ? '?' + q : ''}`);
};

export const getAdmins              = () => get('/admin/admins');
export const createAdmin            = (data: { firstName: string; lastName: string; email: string }) => post('/admin/admins', data);
export const updateAdmin            = (id: string, data: { firstName: string; lastName: string }) => put(`/admin/admins/${id}`, data);
export const resendAdminInvitation  = (id: string) => post(`/admin/admins/${id}/resend-invitation`, {});
export const deactivateAdmin        = (id: string) => post(`/admin/admins/${id}/deactivate`, {});
export const reactivateAdmin        = (id: string) => post(`/admin/admins/${id}/reactivate`, {});
export const sendAdminPasswordReset = (id: string) => post(`/admin/admins/${id}/send-password-reset`, {});
export const deleteAdmin            = (id: string) => del(`/admin/admins/${id}`);
export const resetAdminPassword     = (id: string, newPassword: string) =>
  put(`/admin/admins/${id}/reset-password`, { newPassword });

export const uploadImage = async (file: File) => {
  const formData = new FormData();
  formData.append('image', file);
  const token = getAdminToken();
  const res = await fetch(`${BASE_URL}/upload/image`, {
    method: 'POST',
    headers: {
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    },
    body: formData
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    const msg = String(data?.message || '').toLowerCase();
    if (res.status === 401 || msg.includes('user not found') || msg.includes('invalid token') || msg.includes('no token')) {
      throw new Error(
        `Backend upload permission error (HTTP ${res.status}): The /api/upload/image endpoint rejected your Admin token ("${data?.message || 'Invalid token'}"). This endpoint currently only accepts mobile User/Coach tokens. Please paste a direct image URL below, or ask the backend developer to allow Admin tokens on /api/upload/image.`
      );
    }
    throw new Error(data?.message || `Upload failed with HTTP status ${res.status}`);
  }
  return data;
};

export const broadcastNotification = (data: {
  title: string;
  body: string;
  type?: 'booking' | 'review' | 'payment' | 'system' | 'promotion' | 'kyc' | string;
  audience?: string;
}) => post('/admin/notifications/broadcast', data);

export const getAdminWithdrawals = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/withdrawals${q ? '?' + q : ''}`);
};
export const approveWithdrawal = (id: string, remarks?: string) =>
  put(`/admin/withdrawals/${id}/approve`, { remarks });
export const rejectWithdrawal = (id: string, remarks?: string) =>
  put(`/admin/withdrawals/${id}/reject`, { remarks });

export const getMyNotifications = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/notifications${q ? '?' + q : ''}`).catch(() => ({ data: [] }));
};
export const markNotificationRead = (id: string) =>
  put(`/admin/notifications/${id}/read`, {}).catch(() => ({ success: false }));
export const markAllNotificationsRead = () =>
  put('/admin/notifications/read-all', {}).catch(() => ({ success: false }));
export const deleteNotification = (id: string) =>
  del(`/admin/notifications/${id}`).catch(() => ({ success: false }));

export const updateAdminDeviceToken = (fcmToken: string | null) =>
  put('/admin/notifications/device-token', { fcmToken });

export const getAdminNotificationDeliveries = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      q.append(key, String(val).trim());
    }
  }
  const qs = q.toString();
  return get(`/admin/notification-deliveries${qs ? '?' + qs : ''}`);
};

export const getAdminInvoices = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      q.append(key, String(val).trim());
    }
  }
  const qs = q.toString();
  return get(`/admin/invoices${qs ? '?' + qs : ''}`);
};

export const getAdminInvoiceDetail = (id: string) =>
  get(`/admin/invoices/${id}`);

export const downloadAdminInvoice = (id: string) =>
  get(`/admin/invoices/${id}/download`);

export const retryAdminInvoiceByBooking = (bookingId: string) =>
  post(`/admin/invoices/bookings/${bookingId}/retry`, {});

export const getMediaSignedUrl = (key: string) =>
  get(`/media/signed-url?key=${encodeURIComponent(key)}`);

export const getEnquiryStats = () => get('/admin/novare/enquiries/stats');
export const getEnquiries = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/novare/enquiries${q ? '?' + q : ''}`);
};
export const getEnquiry = (id: string) => get(`/admin/novare/enquiries/${id}`);
export const updateEnquiryStatus = (id: string, status: string, adminNotes?: string) =>
  apiRequest(`/admin/novare/enquiries/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, adminNotes })
  });
export const deleteEnquiry = (id: string) => del(`/admin/novare/enquiries/${id}`);

export const verifySubscriptionPayment = (paymentData: any) =>
  post('/subscriptions/verify-payment', paymentData);

export const getAdminTransactions = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/transactions${q ? '?' + q : ''}`);
};

export const getAuditLogs = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      q.append(key, String(val).trim());
    }
  }
  const queryString = q.toString() ? `?${q.toString()}` : '';
  return get(`/admin/audit-logs${queryString}`);
};

export const getAuditLogDetail = (id: string) => {
  return get(`/admin/audit-logs/${id}`);
};

export const getAuditLogsSummary = (params: { startDate?: string; endDate?: string } = {}) => {
  const q = new URLSearchParams();
  if (params.startDate && params.startDate.trim()) q.append('startDate', params.startDate.trim());
  if (params.endDate && params.endDate.trim()) q.append('endDate', params.endDate.trim());
  const queryString = q.toString() ? `?${q.toString()}` : '';
  return get(`/admin/audit-logs/summary${queryString}`);
};

export const getAdminDisputes = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      q.append(key, String(val).trim());
    }
  }
  const queryString = q.toString() ? `?${q.toString()}` : '';
  return get(`/admin/bookings/disputes${queryString}`);
};

export const getSettlementDetail = (bookingId: string) => {
  return get(`/admin/bookings/${bookingId}/settlement`);
};

export const resolveDispute = (
  bookingId: string,
  payload: { action: 'RELEASE_TO_COACH' | 'REFUND_TO_CUSTOMER'; reason?: string; policyReference?: string }
) => {
  return post(`/admin/bookings/${bookingId}/resolve-dispute`, payload);
};

export const getAdminRefunds = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      q.append(key, String(val).trim());
    }
  }
  const queryString = q.toString() ? `?${q.toString()}` : '';
  return get(`/admin/refunds${queryString}`);
};

export const getAdminRefundDetail = (id: string) => get(`/admin/refunds/${id}`);

export const createAdminRefund = (data: { sourceType: 'SESSION' | 'TOURNAMENT' | 'SUBSCRIPTION'; sourceId: string; reason: string }) =>
  post('/admin/refunds', data);

export const getAdminRefundOperations = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/refunds/operations${q ? '?' + q : ''}`);
};

export const retryAdminRefundJob = (jobId: string) =>
  post(`/admin/refunds/jobs/${jobId}/retry`, {});

export const getWalletSettings = () => get('/admin/settings/wallet');

export const approveRefund = (id: string, data: { reason?: string; policyReference?: string } = {}) => {
  return post(`/admin/refunds/${id}/approve`, data);
};

export const rejectRefund = (id: string, reason?: string) => {
  return post(`/admin/refunds/${id}/reject`, { reason });
};

export const reconcileRefund = (id: string, data: any = {}) => {
  return post(`/admin/refunds/${id}/reconcile`, data);
};

export const getAdminBanners = (params: { type?: 'coach' | 'player' } = {}) => {
  const q = new URLSearchParams();
  if (params.type) q.append('type', params.type);
  const qs = q.toString() ? `?${q.toString()}` : '';
  return get(`/admin/banners${qs}`);
};

export const createAdminBanner = (data: {
  type: 'coach' | 'player';
  imageUrl: string;
  link?: string;
  order?: number;
  isActive?: boolean;
  title?: string;
}) => post('/admin/banners', data);

export const updateAdminBanner = (
  id: string,
  data: Partial<{
    type: 'coach' | 'player';
    imageUrl: string;
    link?: string;
    order?: number;
    isActive?: boolean;
    title?: string;
  }>
) => put(`/admin/banners/${id}`, data);

export const deleteAdminBanner = (id: string) => del(`/admin/banners/${id}`);

export const reorderAdminBanners = (banners: Array<{ id: string; order: number }>) =>
  put('/admin/banners/reorder', { banners });

export const getAdminSessionParticipantsV2 = (id: string) =>
  get(`/admin/v2/sessions/${id}/participants`);
export const getAdminSessionReviewsV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/session-reviews${q ? '?' + q : ''}`);
};
export const getAdminSessionReviewDetailV2 = (id: string) =>
  get(`/admin/v2/sessions/${id}/review`);
export const getAdminNoShowsV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/no-shows${q ? '?' + q : ''}`);
};
export const getAdminNoShowEvidenceV2 = (claimId: string) =>
  get(`/admin/v2/no-shows/${claimId}/evidence`);
export const reviewAdminNoShowV2 = (sessionId: string, claimId: string, decision: 'APPROVE' | 'REJECT', reason: string) =>
  post(`/admin/v2/sessions/${sessionId}/no-show/${claimId}/review`, { decision, reason });
export const getAdminCompletionsV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/completions${q ? '?' + q : ''}`);
};

export const cancelAdminSessionV2 = (id: string, reason: string, idempotencyKey: string, expectedRevision?: number) =>
  post(`/admin/v2/sessions/${id}/cancel`, {
    reason,
    idempotencyKey,
    ...(expectedRevision !== undefined ? { expectedRevision } : {})
  });
export const getAdminSwapsV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/swaps${q ? '?' + q : ''}`);
};
export const getAdminSwapCandidatesV2 = (id: string) =>
  get(`/admin/v2/swaps/${id}/candidates`);
export const assignSwapReplacementV2 = (id: string, coachId: string) =>
  post(`/admin/v2/swaps/${id}/replacement`, { coachId });
export const getAdminSwapDecisionsV2 = (id: string) =>
  get(`/admin/v2/swaps/${id}/decisions`);

export const getAdminRefundsV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/refunds${q ? '?' + q : ''}`);
};
export const getAdminRefundDetailV2 = (id: string) =>
  get(`/admin/v2/refunds/${id}`);
export const reconcileAdminRefundV2 = (id: string, reason: string) =>
  post(`/admin/v2/refunds/${id}/reconcile`, { reason });

export const getAdminDisputesV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/disputes${q ? '?' + q : ''}`);
};
export const openSessionDisputeV2 = (sessionId: string, reason: string) =>
  post(`/admin/v2/sessions/${sessionId}/dispute`, { reason });
export const resolveAdminDisputeV2 = (id: string, decision: string, reason: string) =>
  post(`/admin/v2/disputes/${id}/resolve`, { decision, reason });

export const getCheckoutReconciliationV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/checkout/reconciliation${q ? '?' + q : ''}`);
};
export const refundCheckoutReconciliationV2 = (id: string, reason: string) =>
  post(`/admin/v2/checkout/reconciliation/${id}/refund`, { reason });

export const getCoachEmploymentV2 = (id: string) =>
  get(`/admin/v2/coaches/${id}/employment`);
export const updateCoachEmploymentV2 = (id: string, month: string, payload: { type: 'TEMPORARY' | 'PERMANENT'; salaryPaise?: number }) =>
  put(`/admin/v2/coaches/${id}/employment/${month}`, payload);

export const getAdminLeavesV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/leave${q ? '?' + q : ''}`);
};
export const getAdminLeaveAffectedWorkV2 = (id: string) =>
  get(`/admin/v2/leave/${id}/affected-work`);
export const reviewAdminLeaveV2 = (
  id: string,
  decision: 'APPROVE' | 'REJECT',
  reason: string,
  extra: { paidCategory?: 'ADDITIONAL' | 'STATUTORY'; statutoryReference?: string } = {}
) => patch(`/admin/v2/leave/${id}`, { decision, reason, ...extra });

export const getAdminPayrollsV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/payroll${q ? '?' + q : ''}`);
};
export const createAdminPayrollV2 = (data: { coachId: string; month: string; reason: string }) =>
  post('/admin/v2/payroll', data);
export const calculateAdminPayrollV2 = (id: string, reason: string) =>
  post(`/admin/v2/payroll/${id}/calculate`, { reason });
export const approveAdminPayrollV2 = (id: string, expectedRevision: number, reason: string) =>
  post(`/admin/v2/payroll/${id}/approve`, { expectedRevision, reason });
export const recordAdminPayrollPaymentV2 = (id: string, data: { paymentReference: string; amountPaise: number; paidAt: string; reason: string }) =>
  post(`/admin/v2/payroll/${id}/record-payment`, data);
export const closeAdminPayrollV2 = (id: string, reason: string) =>
  post(`/admin/v2/payroll/${id}/close`, { reason });

export const getAdminCancellationsV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/cancellations${q ? '?' + q : ''}`);
};
export const reviewAdminCancellationV2 = (id: string, data: { decision: string; reason: string }) =>
  post(`/admin/v2/cancellations/${id}/review`, data);
export const adjustAdminCancellationV2 = (id: string, data: { reason: string; amountPaise?: number }) =>
  post(`/admin/v2/cancellations/${id}/adjustment`, data);
export const getAdminPayrollAdjustmentsV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/payroll-adjustments${q ? '?' + q : ''}`);
};
export const reviewAdminPayrollAdjustmentV2 = (id: string, data: { decision: string; reason: string }) =>
  post(`/admin/v2/payroll-adjustments/${id}/review`, data);

export const getAdminOperationsSummaryV2 = () => get('/admin/v2/operations/summary');
export const getAdminCutoverPreflightV2 = () => get('/admin/v2/subscriptions/cutover-preflight');

export const getAdminHolidaysV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/holidays${q ? '?' + q : ''}`);
};
export const createAdminHolidayV2 = (data: { date: string; name: string; reason?: string }) =>
  post('/admin/v2/holidays', data);
export const deleteAdminHolidayV2 = (id: string) =>
  del(`/admin/v2/holidays/${id}`);

export const getAdminWorkPoliciesV2 = () => get('/admin/v2/work-policies');
export const updateAdminWorkPoliciesV2 = (data: Record<string, any>) =>
  post('/admin/v2/work-policies', data);

export const getAdminOvertimeV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/overtime${q ? '?' + q : ''}`);
};
export const reviewAdminOvertimeV2 = (id: string, data: { decision: 'APPROVE' | 'REJECT'; reason: string }) =>
  post(`/admin/v2/overtime/${id}/review`, data);

export const getAdminBookingsV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/bookings${q ? '?' + q : ''}`);
};
export const getAdminBookingDetailV2 = (bookingId: string) =>
  get(`/admin/v2/bookings/${bookingId}`);

export const verifySessionAttendanceV2 = (id: string, data: Record<string, any> = {}) =>
  post(`/admin/v2/sessions/${id}/attendance/verify`, data);
export const verifySessionCompleteV2 = (id: string, data: Record<string, any> = {}) =>
  post(`/admin/v2/sessions/${id}/complete/verify`, data);

export const getAdminEarningsV2 = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams(params).toString();
  return get(`/admin/v2/earnings${q ? '?' + q : ''}`);
};
export const getSessionSettlementV2 = (id: string) =>
  get(`/admin/v2/sessions/${id}/settlement`);
export const releaseSessionSettlementV2 = (id: string, data: { reason?: string } = {}) =>
  post(`/admin/v2/sessions/${id}/settlement/release`, data);

export const getAdminPermissionsCatalog = () => get('/admin/admins/permissions');
export const updateAdminAccess = (id: string, data: { role: string; permissions: string[] | null }) =>
  put(`/admin/admins/${id}/access`, data);
export const getVenueLegacyMappingsV2 = (id: string) =>
  get(`/admin/v2/venues/${id}/legacy-mappings`);
export const updateVenueLegacyMappingsV2 = (id: string, data: Record<string, any>) =>
  put(`/admin/v2/venues/${id}/legacy-mappings`, data);
export const deleteCoachingSessionV2 = (id: string) =>
  del(`/admin/v2/coaching-sessions/${id}`);
export const getCoachAvailabilityV2 = (id: string) =>
  get(`/admin/v2/coaches/${id}/availability`);
export const getSessionAttendanceV2 = (id: string) =>
  get(`/admin/v2/sessions/${id}/attendance`);
export const triggerSessionSettlementV2 = (id: string, data: Record<string, any> = {}) =>
  post(`/admin/v2/sessions/${id}/settlement`, data);
export const disableAdminHolidayV2 = (id: string, reason?: string) =>
  post(`/admin/v2/holidays/${id}/disable`, { reason });
export const createAdminOvertimeV2 = (data: Record<string, any>) =>
  post('/admin/v2/overtime', data);
export const recheckAdminSwapV2 = (id: string) =>
  post(`/admin/v2/swaps/${id}/recheck`, {});
export const fundAdminEarningV2 = (id: string, data: Record<string, any> = {}) =>
  post(`/admin/v2/earnings/${id}/fund`, data);

const buildQuery = (params: Record<string, any> = {}) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') q.append(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
};

export const getAdminBookingsV3 = (params: Record<string, any> = {}) =>
  get(`/admin/v3/bookings${buildQuery(params)}`);
export const getAdminBookingDetailV3 = (id: string) =>
  get(`/admin/v3/bookings/${id}`);
export const getReplacementCandidatesV3 = (id: string) =>
  get(`/admin/v3/bookings/${id}/replacement-candidates`);
export const proposeReplacementCoachV3 = (id: string, data: { coachId: string; reason: string }) =>
  post(`/admin/v3/bookings/${id}/replacement-proposal`, data);
export const closeNoReplacementV3 = (id: string, data: { reason: string }) =>
  post(`/admin/v3/bookings/${id}/no-replacement`, data);
export const resolveBookingReviewV3 = (id: string, data: { decision: 'RETAIN' | 'FULL_REFUND' | 'REJECT_EVIDENCE'; reason: string }) =>
  post(`/admin/v3/bookings/${id}/review-resolution`, data);
export const flagRatingV3 = (id: string, data: { reason: string }) =>
  post(`/admin/v3/ratings/${id}/flag`, data);

export const getPaymentExceptionsV3 = (params: Record<string, any> = {}) =>
  get(`/admin/v3/payments/exceptions${buildQuery(params)}`);
export const reconcilePaymentV3 = (orderId: string, data: { settlementDate?: string } = {}) =>
  post(`/admin/v3/payments/${orderId}/reconcile`, data);
export const getRefundsV3 = (params: Record<string, any> = {}) =>
  get(`/admin/v3/refunds${buildQuery(params)}`);
export const reconcileRefundV3 = (id: string, data: { action: 'APPROVE_REQUESTED' | 'RECONCILE' | 'RETRY_FAILED'; reason: string }) =>
  post(`/admin/v3/refunds/${id}/reconcile`, data);

export const getBankAccountsV3 = (params: Record<string, any> = {}) =>
  get(`/admin/v3/bank-accounts${buildQuery(params)}`);
export const getBankAccountDetailV3 = (id: string) =>
  get(`/admin/v3/bank-accounts/${id}`);
export const reviewBankAccountV3 = (id: string, data: { decision: 'VERIFIED' | 'REJECTED'; reason: string }) =>
  post(`/admin/v3/bank-accounts/${id}/review`, data);

export const getWithdrawalsV3 = (params: Record<string, any> = {}) =>
  get(`/admin/v3/withdrawals${buildQuery(params)}`);
export const getWithdrawalDetailV3 = (id: string) =>
  get(`/admin/v3/withdrawals/${id}`);
export const decideWithdrawalV3 = (id: string, data: { action: 'APPROVE' | 'PAID'; reason: string; amountPaise?: number; paidAt?: string; paymentReference?: string }) =>
  post(`/admin/v3/withdrawals/${id}/decision`, data);

export const getOperationsReportV3 = (params: Record<string, any> = {}) =>
  get(`/admin/v3/reports/operations${buildQuery(params)}`);
export const getFinancialPolicyV3 = () =>
  get('/admin/v3/reports/financial-policy');
export const updateCoachFinancialEligibilityV3 = (id: string, data: Record<string, any> = {}) =>
  put(`/admin/v3/coaches/${id}/financial-eligibility`, data);

export const getLegacyCoachingOrders = (params: Record<string, any> = {}) =>
  get(`/admin/legacy-coaching/orders${buildQuery(params)}`);
export const reconcileLegacyCoachingOrder = (orderId: string, data: Record<string, any> = {}) =>
  post(`/admin/legacy-coaching/orders/${orderId}/reconcile`, data);

