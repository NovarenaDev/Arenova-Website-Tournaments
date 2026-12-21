import { useState, useEffect, useCallback } from 'react';
import { CalendarDays, CheckCircle, Clock, XCircle, AlertTriangle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Badge, Button, SearchBar, FilterPill, StatCard, Table, Thead, Tbody, Th, Td, Tr, EmptyState, Pagination, usePagination, TableSkeleton, Modal, StructuredDataView } from '../../components/ui';
import {
  getAdminBookings,
  updateBookingStatus,
  getAdminCoaches,
  getCustomers,
  extractDataList,
  getAdminCoachingSessionsV2,
  getAdminSessionParticipantsV2,
  getAdminSessionReviewsV2,
  getAdminSessionReviewDetailV2,
  getAdminNoShowsV2,
  getAdminNoShowEvidenceV2,
  reviewAdminNoShowV2,
  getAdminCompletionsV2,
  cancelAdminSessionV2,
  getAdminBookingsV2,
  getAdminBookingDetailV2,
  verifySessionAttendanceV2,
  verifySessionCompleteV2,
  getSessionAttendanceV2,
  getAdminInvoices,
  getAdminInvoiceDetail,
  downloadAdminInvoice,
  retryAdminInvoiceByBooking,
  getAdminBookingsV3,
  getAdminBookingDetailV3,
  getReplacementCandidatesV3,
  proposeReplacementCoachV3,
  closeNoReplacementV3,
  resolveBookingReviewV3
} from '../../api';
import { useAuth } from '../../contexts/AuthContext';
import type { Booking, BookingStatus } from '../../types';

const STATUS_MAP: Record<string, string> = {
  requested: 'badge-amber', accepted: 'badge-blue', confirmed: 'badge-blue',
  completed: 'badge-green', cancelled: 'badge-red', no_show: 'badge-gray',
};
const FILTERS: BookingStatus[] = ['requested','accepted','confirmed','completed','cancelled','no_show'];

const getBookingId = (b: any) => b._id || b.id || '';

const getBookingUserName = (b: any, userMap: Record<string, string> = {}) => {
  if (!b) return 'User';
  if (b.customerName) return b.customerName;
  if (b.userName) return b.userName;
  if (b.playerName) return b.playerName;
  if (b.bookedBy && typeof b.bookedBy === 'object') {
    const n = b.bookedBy.name || `${b.bookedBy.firstName || ''} ${b.bookedBy.lastName || ''}`.trim();
    if (n) return n;
  }
  if (typeof b.user === 'object' && b.user !== null) {
    const fn = b.user.name || b.user.fullName || b.user.firstName || '';
    const ln = b.user.lastName || '';
    const full = `${fn} ${ln}`.trim();
    if (full) return full;
    if (b.user.email) return b.user.email.split('@')[0];
  }
  const idStr = String(b.user || b.userId || b.customerId || '');
  if (idStr && userMap[idStr]) return userMap[idStr];
  if (/^[0-9a-fA-F]{24}$/.test(idStr)) {
    return `Player #${idStr.slice(-4).toUpperCase()}`;
  }
  if (idStr && idStr !== '[object Object]') return idStr;
  return 'Customer';
};

const getBookingCoachName = (b: any, coachMap: Record<string, string> = {}) => {
  if (!b) return 'Coach';
  if (b.coachName) return b.coachName;
  if (b.coachDetails?.name) return b.coachDetails.name;
  if (b.coachProfile?.name) return b.coachProfile.name;
  if (typeof b.coach === 'object' && b.coach !== null) {
    const fn = b.coach.name || b.coach.fullName || b.coach.firstName || '';
    const ln = b.coach.lastName || '';
    const full = `${fn} ${ln}`.trim();
    if (full) return full;
    if (b.coach.email) return b.coach.email.split('@')[0];
  }
  const idStr = String(b.coach || b.coachId || '');
  if (idStr && coachMap[idStr]) return coachMap[idStr];
  if (/^[0-9a-fA-F]{24}$/.test(idStr)) {
    return `Coach #${idStr.slice(-4).toUpperCase()}`;
  }
  if (idStr && idStr !== '[object Object]') return idStr;
  return 'Coach';
};

const getBookingSport = (b: any) => {
  if (!b || !b.sport) return 'General';
  if (typeof b.sport === 'object') return b.sport.name || 'General';
  return String(b.sport);
};

const getBookingLocation = (b: any) => {
  if (!b) return '—';
  const venueObj = (typeof b.venue === 'object' && b.venue) || b.occurrence?.venue || b.session?.venue || (typeof b.venueId === 'object' ? b.venueId : null);
  if (b.venueName) return String(b.venueName);
  if (venueObj?.name) return String(venueObj.name);
  if (venueObj?.address) return String(venueObj.address);
  if (venueObj?.city) return String(venueObj.city);
  if (typeof b.venue === 'string' && b.venue.trim() && !/^[0-9a-fA-F]{24}$/.test(b.venue.trim())) return b.venue.trim();
  if (b.location) {
    if (typeof b.location === 'object') {
      if (b.location.name || b.location.address || b.location.city) {
        return String(b.location.name || b.location.address || b.location.city);
      }
      if (Array.isArray(b.location.coordinates) && b.location.coordinates.length >= 2) {
        return `${Number(b.location.coordinates[1]).toFixed(4)}, ${Number(b.location.coordinates[0]).toFixed(4)}`;
      }
      if (b.location.lat !== undefined && b.location.lng !== undefined) {
        return `${Number(b.location.lat).toFixed(4)}, ${Number(b.location.lng).toFixed(4)}`;
      }
    } else if (typeof b.location === 'string' && b.location.trim()) {
      return b.location.trim();
    }
  }
  if (b.address) return String(b.address);
  if (b.city) return String(b.city);
  if (b.lat !== undefined && b.lng !== undefined) {
    return `${Number(b.lat).toFixed(4)}, ${Number(b.lng).toFixed(4)}`;
  }
  return '—';
};

const getBookingDateTime = (b: any) => {
  if (!b) return '—';
  const rawDate = b.date || b.sessionDate || b.occurrence?.date || b.session?.date;
  const rawTime = b.time || b.startTime || b.occurrence?.startTime || b.session?.startTime;
  if (rawDate) {
    const parsed = new Date(rawDate);
    const dateStr = !isNaN(parsed.getTime()) && String(rawDate).includes('T')
      ? parsed.toLocaleDateString('en-IN')
      : String(rawDate);
    return `${dateStr}${rawTime ? ` ${rawTime}` : ''}`.trim();
  }
  const iso = b.startAt || b.scheduledAt || b.occurrence?.startAt || b.session?.startAt || b.slot?.startAt || b.createdAt;
  if (iso) {
    const d = new Date(iso);
    if (!isNaN(d.getTime())) {
      const dateStr = d.toLocaleDateString('en-IN');
      const timeStr = rawTime || d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      return `${dateStr} ${timeStr}`.trim();
    }
  }
  return rawTime ? String(rawTime) : '—';
};

const getBookingAmount = (b: any) => {
  if (!b) return 0;
  return b.amountInr ?? b.amount ?? b.price ?? 0;
};

export default function BookingsPage() {
  const { can, isSuperAdmin } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [coachMap, setCoachMap] = useState<Record<string, string>>({});
  const [userMap, setUserMap]   = useState<Record<string, string>>({});
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [filter, setFilter]     = useState<BookingStatus | 'All'>('All');
  const [viewTab, setViewTab]   = useState<'bookings' | 'direct' | 'prepaid' | 'calendar' | 'reviews' | 'noshows' | 'completions' | 'invoices'>('bookings');
  const [directBookings, setDirectBookings] = useState<any[]>([]);
  const [directStatus, setDirectStatus] = useState('');
  const [directScope, setDirectScope] = useState('');
  const [directLimit, setDirectLimit] = useState('20');
  const [directOffset, setDirectOffset] = useState('0');
  const [directLoading, setDirectLoading] = useState(false);
  const [directMsg, setDirectMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [directActionModal, setDirectActionModal] = useState<{
    bookingId: string;
    detail: any;
    candidates: any[];
    selectedCoachId: string;
    reason: string;
    reviewDecision: 'RETAIN' | 'FULL_REFUND' | 'REJECT_EVIDENCE';
    saving: boolean;
  } | null>(null);
  const [v2Sessions, setV2Sessions] = useState<any[]>([]);
  const [v2Loading, setV2Loading]   = useState(false);
  const [v2Bookings, setV2Bookings] = useState<any[]>([]);
  const [v2Invoices, setV2Invoices] = useState<any[]>([]);
  const [invoiceBookingId, setInvoiceBookingId] = useState('');
  const [v2Reviews, setV2Reviews]   = useState<any[]>([]);
  const [v2NoShows, setV2NoShows]   = useState<any[]>([]);
  const [v2Completions, setV2Completions] = useState<any[]>([]);
  const [v2TabLoading, setV2TabLoading] = useState(false);
  const [detailModal, setDetailModal] = useState<{ open: boolean; title: string; data: any }>({ open: false, title: '', data: null });
  const [actionModal, setActionModal] = useState<{ open: boolean; type: 'cancel' | 'noshow'; sessionId: string; claimId?: string; decision?: 'APPROVE' | 'REJECT'; revision?: number; reason: string; saving: boolean }>({ open: false, type: 'cancel', sessionId: '', reason: '', saving: false });

  const loadV2Sessions = useCallback(async () => {
    setV2Loading(true);
    try {
      const res = await getAdminCoachingSessionsV2();
      setV2Sessions(extractDataList<any>(res));
    } catch {
      setV2Sessions([]);
    } finally {
      setV2Loading(false);
    }
  }, []);

  const loadV2Tab = useCallback(async (tab: 'prepaid' | 'reviews' | 'noshows' | 'completions' | 'invoices') => {
    try {
      setV2TabLoading(true);
      if (tab === 'prepaid') {
        const res = await getAdminBookingsV2({ limit: 100 });
        setV2Bookings(extractDataList(res));
      } else if (tab === 'invoices') {
        const res = await getAdminInvoices({
          page: 1,
          limit: 20,
          ...(invoiceBookingId.trim() ? { bookingId: invoiceBookingId.trim() } : {}),
        });
        setV2Invoices(extractDataList(res));
      } else if (tab === 'reviews') {
        const res = await getAdminSessionReviewsV2({ limit: 100 });
        setV2Reviews(extractDataList(res));
      } else if (tab === 'noshows') {
        const res = await getAdminNoShowsV2({ limit: 100 });
        setV2NoShows(extractDataList(res));
      } else {
        const res = await getAdminCompletionsV2({ limit: 100 });
        setV2Completions(extractDataList(res));
      }
    } catch {
      if (tab === 'prepaid') setV2Bookings([]);
      else if (tab === 'invoices') setV2Invoices([]);
      else if (tab === 'reviews') setV2Reviews([]);
      else if (tab === 'noshows') setV2NoShows([]);
      else setV2Completions([]);
    } finally {
      setV2TabLoading(false);
    }
  }, [invoiceBookingId]);

  const loadDirectBookings = useCallback(async () => {
    if (!isSuperAdmin) return;
    setDirectLoading(true);
    setDirectMsg(null);
    try {
      const res = await getAdminBookingsV3({
        status: directStatus || undefined,
        scope: directScope || undefined,
        limit: directLimit || '20',
        offset: directOffset || '0',
      });
      setDirectBookings(extractDataList<any>(res));
    } catch (err: any) {
      setDirectBookings([]);
      setDirectMsg({ type: 'err', text: err?.message || 'Failed to load direct bookings' });
    } finally {
      setDirectLoading(false);
    }
  }, [isSuperAdmin, directStatus, directScope, directLimit, directOffset]);

  useEffect(() => {
    if (viewTab === 'direct') loadDirectBookings();
    else if (viewTab === 'calendar') loadV2Sessions();
    else if (viewTab === 'prepaid' || viewTab === 'reviews' || viewTab === 'noshows' || viewTab === 'completions' || viewTab === 'invoices') loadV2Tab(viewTab);
  }, [viewTab, loadDirectBookings, loadV2Sessions, loadV2Tab]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [bRes, cRes, uRes] = await Promise.allSettled([
        getAdminBookings({ limit: 200 }),
        getAdminCoaches({ limit: 200 }),
        getCustomers({ limit: 200 })
      ]);

      if (cRes.status === 'fulfilled') {
        const rawC = extractDataList(cRes.value);
        const cm: Record<string, string> = {};
        for (const c of rawC) {
          const id = String(c.id || c._id || '');
          const n = c.name || `${c.firstName || ''} ${c.lastName || ''}`.trim();
          if (id && n) cm[id] = n;
        }
        setCoachMap(cm);
      }

      if (uRes.status === 'fulfilled') {
        const rawU = extractDataList(uRes.value);
        const um: Record<string, string> = {};
        for (const u of rawU) {
          const id = String(u.id || u._id || '');
          const n = u.name || `${u.firstName || ''} ${u.lastName || ''}`.trim();
          if (id && n) um[id] = n;
        }
        setUserMap(um);
      }

      if (bRes.status === 'fulfilled') {
        const rawData = extractDataList<Booking>(bRes.value);
        const seen = new Set<string>();
        const unique: Booking[] = [];
        for (const b of rawData) {
          const id = b.id || (b as any)._id;
          if (id && !seen.has(String(id))) {
            seen.add(String(id));
            unique.push(b);
          } else if (!id) {
            unique.push(b);
          }
        }
        setBookings(unique);
      } else {
        setBookings([]);
      }
    } catch (e: any) {
      console.warn('Failed to load bookings:', e?.message || e);
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = bookings.filter(b => {
    const userStr = getBookingUserName(b, userMap);
    const coachStr = getBookingCoachName(b, coachMap);
    const sportStr = getBookingSport(b);
    const locStr = getBookingLocation(b);
    const idStr = getBookingId(b);

    const matchSearch = search === '' ||
      `${idStr} ${userStr} ${coachStr} ${sportStr} ${locStr}`.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'All' || b.status === filter;
    return matchSearch && matchFilter;
  });

  const handleStatus = async (id: string, status: BookingStatus) => {
    if (!id) return;
    try {
      await updateBookingStatus(id, status);
      setBookings(prev => prev.map(b => getBookingId(b) === id ? { ...b, status } : b));
    } catch (err: any) {
      alert(err.message || 'Failed to update booking');
    }
  };

  const handleViewParticipants = async (sessionId: string) => {
    try {
      const res: any = await getAdminSessionParticipantsV2(sessionId);
      setDetailModal({ open: true, title: `Session Participants (${sessionId})`, data: res?.data ?? res });
    } catch (err: any) {
      alert(err?.message || 'Failed to load participants');
    }
  };

  const handleViewReviewDetail = async (sessionId: string) => {
    try {
      const res: any = await getAdminSessionReviewDetailV2(sessionId);
      setDetailModal({ open: true, title: `Session Review (${sessionId})`, data: res?.data ?? res });
    } catch (err: any) {
      alert(err?.message || 'Failed to load review detail');
    }
  };

  const handleViewNoShowEvidence = async (claimId: string) => {
    try {
      const res: any = await getAdminNoShowEvidenceV2(claimId);
      setDetailModal({ open: true, title: `No-Show Evidence (${claimId})`, data: res?.data ?? res });
    } catch (err: any) {
      alert(err?.message || 'Failed to load evidence');
    }
  };

  const handleActionSubmit = async () => {
    if (!actionModal.reason.trim()) {
      alert('Please enter a reason');
      return;
    }
    try {
      setActionModal(prev => ({ ...prev, saving: true }));
      if (actionModal.type === 'cancel') {
        const key = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `cancel-${Date.now()}`;
        await cancelAdminSessionV2(actionModal.sessionId, actionModal.reason.trim(), key, actionModal.revision);
        await loadV2Sessions();
      } else if (actionModal.type === 'noshow' && actionModal.claimId && actionModal.decision) {
        await reviewAdminNoShowV2(actionModal.sessionId, actionModal.claimId, actionModal.decision, actionModal.reason.trim());
        await loadV2Tab('noshows');
      }
      setActionModal({ open: false, type: 'cancel', sessionId: '', reason: '', saving: false });
    } catch (err: any) {
      alert(err?.message || 'Action failed');
      setActionModal(prev => ({ ...prev, saving: false }));
    }
  };

  const stats = {
    total:     bookings.length,
    pending:   bookings.filter(b => b.status === 'requested' || b.status === 'accepted').length,
    completed: bookings.filter(b => b.status === 'completed').length,
    cancelled: bookings.filter(b => b.status === 'cancelled').length,
    noShow:    bookings.filter(b => b.status === 'no_show').length,
  };

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems, startIdx, endIdx } = usePagination(filtered, 10);
  const v2Pager = usePagination(v2Sessions, 10);

  return (
    <div className="flex flex-col gap-4 sm:gap-5 p-3 sm:p-5 min-w-0 max-w-full">

      <div className="flex gap-2 flex-wrap">
        <FilterPill label="Bookings" active={viewTab === 'bookings'} onClick={() => setViewTab('bookings')} />
        {isSuperAdmin && (
          <FilterPill label="Direct Bookings" active={viewTab === 'direct'} onClick={() => setViewTab('direct')} />
        )}
        <FilterPill label="Prepaid Bookings" active={viewTab === 'prepaid'} onClick={() => setViewTab('prepaid')} />
        <FilterPill label="Master Coaching Calendar" active={viewTab === 'calendar'} onClick={() => setViewTab('calendar')} />
        <FilterPill label="Session Reviews" active={viewTab === 'reviews'} onClick={() => setViewTab('reviews')} />
        <FilterPill label="No-Show Claims" active={viewTab === 'noshows'} onClick={() => setViewTab('noshows')} />
        <FilterPill label="Completions" active={viewTab === 'completions'} onClick={() => setViewTab('completions')} />
        {isSuperAdmin && (
          <FilterPill label="Coaching Invoices" active={viewTab === 'invoices'} onClick={() => setViewTab('invoices')} />
        )}
      </div>

      {viewTab === 'direct' && isSuperAdmin ? (
        <Card>
          <CardHeader>
            <CardTitle>Direct Coaching Bookings ({directBookings.length})</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <select className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white" value={directStatus} onChange={e => setDirectStatus(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="CONFIRMED">CONFIRMED</option>
                <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                <option value="REPLACEMENT_PROPOSED">REPLACEMENT_PROPOSED</option>
                <option value="CANCELLED">CANCELLED</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
              <select className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white" value={directScope} onChange={e => setDirectScope(e.target.value)}>
                <option value="">All Scopes</option>
                <option value="UPCOMING">UPCOMING</option>
                <option value="REVIEW">REVIEW</option>
                <option value="REPLACEMENT">REPLACEMENT</option>
                <option value="HISTORY">HISTORY</option>
              </select>
              <input type="number" min={1} max={100} value={directLimit} onChange={e => setDirectLimit(e.target.value)} className="w-16 rounded-lg border border-slate-200 px-2 py-1.5 text-xs" title="Limit" />
              <input type="number" min={0} value={directOffset} onChange={e => setDirectOffset(e.target.value)} className="w-16 rounded-lg border border-slate-200 px-2 py-1.5 text-xs" title="Offset" />
              <Button variant="outline" className="h-8 text-xs" onClick={loadDirectBookings}>Refresh</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {directMsg && (
              <div className={directMsg.type === 'ok'
                ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800'
                : 'rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700'}>
                {directMsg.text}
              </div>
            )}
            {directLoading ? (
              <TableSkeleton rows={5} cols={6} />
            ) : directBookings.length === 0 ? (
              <EmptyState icon={<CalendarDays className="h-8 w-8 text-slate-300" />} title="No direct bookings match filters" />
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>Booking ID</Th>
                    <Th>Player / Parent</Th>
                    <Th>Coach</Th>
                    <Th>Sport</Th>
                    <Th>Status</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {directBookings.map((b: any, idx: number) => {
                    const bid = String(b._id || b.id || idx);
                    return (
                      <Tr key={bid}>
                        <Td className="font-mono text-xs font-semibold">#{bid.slice(-8)}</Td>
                        <Td className="text-xs">{b.customer?.name || b.playerName || b.user?.name || '—'}</Td>
                        <Td className="text-xs">{b.coach?.name || b.coachName || '—'}</Td>
                        <Td><Badge className="badge-blue">{b.sport || 'Sport'}</Badge></Td>
                        <Td><Badge className="badge-amber">{b.status || '—'}</Badge></Td>
                        <Td>
                          <Button variant="outline" className="h-7 text-[10px] px-2.5" onClick={async () => {
                            try {
                              const [detRes, candRes] = await Promise.all([
                                getAdminBookingDetailV3(bid),
                                getReplacementCandidatesV3(bid).catch(() => ({ data: [] })),
                              ]);
                              const detail = detRes?.data || detRes;
                              const candidates = extractDataList<any>(candRes);
                              setDirectActionModal({
                                bookingId: bid,
                                detail,
                                candidates,
                                selectedCoachId: candidates[0] ? String(candidates[0]._id || candidates[0].id) : '',
                                reason: '',
                                reviewDecision: 'RETAIN',
                                saving: false,
                              });
                            } catch (e: any) {
                              setDirectMsg({ type: 'err', text: e?.message || 'Failed to load booking detail' });
                            }
                          }}>Inspect / Manage</Button>
                        </Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : viewTab === 'invoices' && isSuperAdmin ? (
        <Card>
          <CardHeader>
            <CardTitle>Coaching Invoices ({v2Invoices.length})</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <SearchBar value={invoiceBookingId} onChange={setInvoiceBookingId} placeholder="Filter by Booking ID..." />
              <Button variant="outline" className="h-8 text-xs" onClick={() => loadV2Tab('invoices')}>Refresh</Button>
            </div>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {v2TabLoading ? (
              <TableSkeleton rows={5} cols={6} />
            ) : v2Invoices.length === 0 ? (
              <EmptyState icon={<CalendarDays className="h-8 w-8 text-slate-300" />} title="No invoices found" />
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>Invoice ID</Th>
                    <Th>Booking ID</Th>
                    <Th>Amount</Th>
                    <Th>Status</Th>
                    <Th>Created</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {v2Invoices.map((inv: any, idx: number) => {
                    const invId = String(inv._id || inv.id || idx);
                    const bId = String(inv.bookingId || '');
                    const amt = inv.totalAmountPaise ? `₹${(inv.totalAmountPaise / 100).toFixed(2)}` : inv.amountPaise ? `₹${(inv.amountPaise / 100).toFixed(2)}` : inv.totalAmount ? `₹${inv.totalAmount}` : '—';
                    const st = String(inv.status || 'DONE').toUpperCase();
                    return (
                      <Tr key={invId}>
                        <Td className="font-mono text-xs text-slate-700">{inv.invoiceNumber || invId}</Td>
                        <Td className="font-mono text-xs text-slate-600">{bId || '—'}</Td>
                        <Td className="text-xs font-semibold text-slate-900">{amt}</Td>
                        <Td><Badge className={st === 'DONE' || st === 'ISSUED' ? 'badge-green' : st === 'REVIEW_REQUIRED' || st === 'FAILED' ? 'badge-red' : 'badge-amber'}>{st}</Badge></Td>
                        <Td className="text-xs text-slate-500">{inv.createdAt ? new Date(inv.createdAt).toLocaleDateString('en-IN') : '—'}</Td>
                        <Td>
                          <div className="flex gap-1.5 flex-wrap">
                            <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                              try {
                                const res: any = await getAdminInvoiceDetail(invId);
                                setDetailModal({ open: true, title: `Invoice Detail (${invId})`, data: res?.data ?? res });
                              } catch (e: any) { alert(e?.message || 'Failed to load invoice'); }
                            }}>Detail</Button>
                            <Button variant="primary" className="h-7 text-[10px] px-2" onClick={async () => {
                              try {
                                const res: any = await downloadAdminInvoice(invId);
                                const url = res?.data?.downloadUrl || res?.downloadUrl;
                                if (url) window.open(url, '_blank', 'noopener,noreferrer');
                                else alert('Invoice PDF is not ready yet.');
                              } catch (e: any) { alert(e?.message || 'Unable to download invoice'); }
                            }}>Download PDF</Button>
                            {bId && (
                              <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                                try {
                                  await retryAdminInvoiceByBooking(bId);
                                  await loadV2Tab('invoices');
                                } catch (e: any) { alert(e?.message || 'Retry failed'); }
                              }}>Retry</Button>
                            )}
                          </div>
                        </Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : viewTab === 'prepaid' ? (
        <Card>
          <CardHeader>
            <CardTitle>Prepaid Bookings ({v2Bookings.length})</CardTitle>
            <Button variant="outline" className="h-8 text-xs" onClick={() => loadV2Tab('prepaid')}>Refresh</Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {v2TabLoading ? (
              <TableSkeleton rows={5} cols={9} />
            ) : v2Bookings.length === 0 ? (
              <EmptyState icon={<CalendarDays className="h-8 w-8 text-slate-300" />} title="No prepaid bookings found" />
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>Booking ID</Th>
                    <Th>Participant</Th>
                    <Th>Coach</Th>
                    <Th>Sport</Th>
                    <Th>Date & Time</Th>
                    <Th>Location</Th>
                    <Th>Amount</Th>
                    <Th>Status</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {v2Bookings.map((b: any, idx: number) => {
                    const bid = String(b._id || b.id || b.bookingId || idx);
                    const amt = b.amountPaise ? `₹${(b.amountPaise / 100).toFixed(2)}` : b.amount ? `₹${b.amount}` : '—';
                    const resolvedCoach = b.coach?.name || b.coachName || coachMap[String(b.currentCoachId || b.coachId || '')] || b.currentCoachId || b.coachId || '—';
                    return (
                      <Tr key={bid}>
                        <Td className="font-mono text-xs text-slate-700">{bid}</Td>
                        <Td className="text-xs text-slate-800">{b.participant?.name || b.participantName || b.user?.name || '—'}</Td>
                        <Td className="text-xs text-slate-700">{resolvedCoach}</Td>
                        <Td><Badge className="badge-blue">{getBookingSport(b)}</Badge></Td>
                        <Td className="text-xs text-slate-600 whitespace-nowrap">{getBookingDateTime(b)}</Td>
                        <Td className="text-xs text-slate-600 max-w-[160px] truncate" title={getBookingLocation(b)}>{getBookingLocation(b)}</Td>
                        <Td className="text-xs font-semibold text-slate-900">{amt}</Td>
                        <Td><Badge className="badge-blue">{b.status || 'CONFIRMED'}</Badge></Td>
                        <Td>
                          <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                            try {
                              const res: any = await getAdminBookingDetailV2(bid);
                              setDetailModal({ open: true, title: `Booking Detail (${bid})`, data: res?.data ?? res });
                            } catch (e: any) { alert(e?.message || 'Failed to load booking detail'); }
                          }}>View Detail</Button>
                        </Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : viewTab === 'calendar' ? (
        <Card>
          <CardHeader>
            <CardTitle>Master Coaching Calendar ({v2Sessions.length})</CardTitle>
            <Button variant="outline" className="h-8 text-xs" onClick={loadV2Sessions}>Refresh</Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {v2Loading ? (
              <TableSkeleton rows={6} cols={7} />
            ) : v2Sessions.length === 0 ? (
              <EmptyState icon={<CalendarDays className="h-8 w-8 text-slate-300" />} title="No coaching sessions found" />
            ) : (
              <>
              <Table>
                <Thead>
                  <Tr>
                    <Th>Date & Time</Th>
                    <Th>Sport</Th>
                    <Th>Venue</Th>
                    <Th>Coach</Th>
                    <Th>Attendance</Th>
                    <Th>Status</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {v2Pager.paginatedItems.map((s: any) => {
                    const sid = String(s._id || s.id || Math.random());
                    const st = String(s.status || 'scheduled').toLowerCase();
                    return (
                      <Tr key={sid}>
                        <Td className="text-xs text-slate-700 whitespace-nowrap">
                          {s.date || (s.startAt ? new Date(s.startAt).toLocaleDateString('en-IN') : '—')} {s.startTime || ''}
                        </Td>
                        <Td><Badge className="badge-blue">{s.sport || '—'}</Badge></Td>
                        <Td className="text-xs font-medium text-slate-900">{s.venue?.name || s.venueName || '—'}</Td>
                        <Td className="text-xs text-slate-700">{s.coach?.name || s.coachName || 'Unassigned'}</Td>
                        <Td className="text-xs text-slate-600">{s.attendanceStatus ?? s.attendanceCount ?? '—'}</Td>
                        <Td><Badge className={STATUS_MAP[st] || 'badge-gray'}>{st}</Badge></Td>
                        <Td>
                          <div className="flex gap-1.5 flex-wrap">
                            <Button variant="outline" className="h-7 text-[10px] px-2" onClick={() => handleViewParticipants(sid)}>Participants</Button>
                            <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                              try {
                                const res: any = await getSessionAttendanceV2(sid);
                                setDetailModal({ open: true, title: `Session Attendance (${sid})`, data: res?.data ?? res });
                              } catch (e: any) { alert(e?.message || 'Failed to load attendance'); }
                            }}>Attendance</Button>
                            {isSuperAdmin && st !== 'cancelled' && st !== 'completed' && (
                              <>
                                <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                                  try { await verifySessionAttendanceV2(sid, { decision: 'VERIFY', reason: 'Verified by Super Admin', ...(typeof s.revision === 'number' ? { expectedRevision: s.revision } : {}) }); await loadV2Sessions(); }
                                  catch (e: any) { alert(e?.message || 'Attendance verification failed'); }
                                }}>Verify Attendance</Button>
                                <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                                  try { await verifySessionAttendanceV2(sid, { decision: 'RETURN_FOR_CORRECTION', reason: 'Returned for correction', ...(typeof s.revision === 'number' ? { expectedRevision: s.revision } : {}) }); await loadV2Sessions(); }
                                  catch (e: any) { alert(e?.message || 'Return for correction failed'); }
                                }}>Return Attendance</Button>
                                <Button variant="primary" className="h-7 text-[10px] px-2" onClick={async () => {
                                  try { await verifySessionCompleteV2(sid, { verified: true }); await loadV2Sessions(); }
                                  catch (e: any) { alert(e?.message || 'Completion verification failed'); }
                                }}>Verify Complete</Button>
                                <Button variant="danger" className="h-7 text-[10px] px-2" onClick={() => setActionModal({ open: true, type: 'cancel', sessionId: sid, revision: typeof s.revision === 'number' ? s.revision : undefined, reason: '', saving: false })}>Cancel</Button>
                              </>
                            )}
                          </div>
                        </Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
              <Pagination
                page={v2Pager.page}
                totalPages={v2Pager.totalPages}
                totalItems={v2Pager.totalItems}
                pageSize={v2Pager.pageSize}
                startIdx={v2Pager.startIdx}
                endIdx={v2Pager.endIdx}
                onPageChange={v2Pager.setPage}
                onPageSizeChange={v2Pager.setPageSize}
                noun="sessions"
              />
              </>
            )}
          </CardContent>
        </Card>
      ) : viewTab === 'reviews' ? (
        <Card>
          <CardHeader>
            <CardTitle>Session Reviews ({v2Reviews.length})</CardTitle>
            <Button variant="outline" className="h-8 text-xs" onClick={() => loadV2Tab('reviews')}>Refresh</Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {v2TabLoading ? (
              <TableSkeleton rows={5} cols={6} />
            ) : v2Reviews.length === 0 ? (
              <EmptyState icon={<CalendarDays className="h-8 w-8 text-slate-300" />} title="No session reviews found" />
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>Session ID</Th>
                    <Th>Coach</Th>
                    <Th>Sport</Th>
                    <Th>Status</Th>
                    <Th>Summary</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {v2Reviews.map((r: any, idx: number) => {
                    const sid = String(r.sessionId || r._id || r.id || idx);
                    return (
                      <Tr key={sid}>
                        <Td className="font-mono text-xs text-slate-700">{sid}</Td>
                        <Td className="text-xs text-slate-700">{r.coach?.name || r.coachName || '—'}</Td>
                        <Td><Badge className="badge-blue">{r.sport || '—'}</Badge></Td>
                        <Td><Badge className="badge-amber">{r.status || 'PENDING'}</Badge></Td>
                        <Td className="text-xs text-slate-600 max-w-[220px] truncate">{r.reason || r.notes || '—'}</Td>
                        <Td>
                          <Button variant="outline" className="h-7 text-[10px] px-2" onClick={() => handleViewReviewDetail(sid)}>View Detail</Button>
                        </Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : viewTab === 'noshows' ? (
        <Card>
          <CardHeader>
            <CardTitle>No-Show Claims ({v2NoShows.length})</CardTitle>
            <Button variant="outline" className="h-8 text-xs" onClick={() => loadV2Tab('noshows')}>Refresh</Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {v2TabLoading ? (
              <TableSkeleton rows={5} cols={6} />
            ) : v2NoShows.length === 0 ? (
              <EmptyState icon={<AlertTriangle className="h-8 w-8 text-slate-300" />} title="No no-show claims found" />
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>Claim ID</Th>
                    <Th>Session ID</Th>
                    <Th>Reported By</Th>
                    <Th>Status</Th>
                    <Th>Reason</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {v2NoShows.map((n: any, idx: number) => {
                    const cid = String(n._id || n.id || n.claimId || idx);
                    const sid = String(n.sessionId || n.session?._id || '');
                    const st = String(n.status || 'PENDING').toUpperCase();
                    return (
                      <Tr key={cid}>
                        <Td className="font-mono text-xs text-slate-700">{cid}</Td>
                        <Td className="font-mono text-xs text-slate-600">{sid || '—'}</Td>
                        <Td className="text-xs text-slate-700">{n.reportedBy || n.reporterRole || '—'}</Td>
                        <Td><Badge className={st === 'APPROVED' ? 'badge-green' : st === 'REJECTED' ? 'badge-red' : 'badge-amber'}>{st}</Badge></Td>
                        <Td className="text-xs text-slate-600 max-w-[200px] truncate">{n.reason || '—'}</Td>
                        <Td>
                          <div className="flex gap-1.5">
                            {isSuperAdmin && (
                              <Button variant="outline" className="h-7 text-[10px] px-2" onClick={() => handleViewNoShowEvidence(cid)}>Evidence</Button>
                            )}
                            {isSuperAdmin && sid && st === 'PENDING' && (
                              <>
                                <Button variant="primary" className="h-7 text-[10px] px-2" onClick={() => setActionModal({ open: true, type: 'noshow', sessionId: sid, claimId: cid, decision: 'APPROVE', reason: '', saving: false })}>Approve</Button>
                                <Button variant="danger" className="h-7 text-[10px] px-2" onClick={() => setActionModal({ open: true, type: 'noshow', sessionId: sid, claimId: cid, decision: 'REJECT', reason: '', saving: false })}>Reject</Button>
                              </>
                            )}
                          </div>
                        </Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : viewTab === 'completions' ? (
        <Card>
          <CardHeader>
            <CardTitle>Session Completions ({v2Completions.length})</CardTitle>
            <Button variant="outline" className="h-8 text-xs" onClick={() => loadV2Tab('completions')}>Refresh</Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {v2TabLoading ? (
              <TableSkeleton rows={5} cols={5} />
            ) : v2Completions.length === 0 ? (
              <EmptyState icon={<CheckCircle className="h-8 w-8 text-slate-300" />} title="No completions found" />
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>Session ID</Th>
                    <Th>Coach</Th>
                    <Th>Sport</Th>
                    <Th>Completed At</Th>
                    <Th>Status</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {v2Completions.map((c: any, idx: number) => (
                    <Tr key={String(c._id || c.id || idx)}>
                      <Td className="font-mono text-xs text-slate-700">{c.sessionId || c._id || c.id || '—'}</Td>
                      <Td className="text-xs text-slate-700">{c.coach?.name || c.coachName || '—'}</Td>
                      <Td><Badge className="badge-blue">{c.sport || '—'}</Badge></Td>
                      <Td className="text-xs text-slate-600">{c.completedAt ? new Date(c.completedAt).toLocaleString('en-IN') : '—'}</Td>
                      <Td><Badge className="badge-green">{c.status || 'COMPLETED'}</Badge></Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : (
      <>

      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total Bookings"  value={String(stats.total)}     sub="All recorded sessions"  icon={<CalendarDays className="h-4 w-4 text-blue-600" />}    iconBg="bg-blue-100/80"    tone="blue"    subColor="text-slate-600" onClick={() => setFilter('All')} active={filter === 'All'} />
        <StatCard label="Pending Action"  value={String(stats.pending)}   sub="Requested & accepted"   icon={<Clock        className="h-4 w-4 text-amber-600" />}   iconBg="bg-amber-100/80"   tone="amber"   subColor="text-amber-600" onClick={() => setFilter('requested')} active={filter === 'requested'} />
        <StatCard label="Completed"       value={String(stats.completed)} sub="Delivered sessions"     icon={<CheckCircle  className="h-4 w-4 text-emerald-600" />} iconBg="bg-emerald-100/80" tone="emerald" subColor="text-emerald-600" onClick={() => setFilter('completed')} active={filter === 'completed'} />
        <StatCard label="Cancelled"       value={String(stats.cancelled)} sub="Refunds & cancellations" icon={<XCircle      className="h-4 w-4 text-rose-600" />}   iconBg="bg-rose-100/80"    tone="rose"    subColor="text-rose-600" onClick={() => setFilter('cancelled')} active={filter === 'cancelled'} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Bookings ({filtered.length})</CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <SearchBar value={search} onChange={setSearch} placeholder="Search by customer, coach, sport..." />
            <div className="flex gap-1 flex-wrap">
              <FilterPill label="All" active={filter === 'All'} onClick={() => setFilter('All')} />
              {FILTERS.map(f => (
                <FilterPill key={f} label={f.replace('_', ' ')} active={filter === f} onClick={() => setFilter(f)} />
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {loading ? (
            <TableSkeleton rows={6} cols={8} />
          ) : filtered.length === 0 ? (
            <EmptyState icon={<CalendarDays className="h-8 w-8 text-slate-300" />} title="No bookings found" />
          ) : (
            <>
            <Table>
              <Thead>
                <Tr>
                  <Th>Booking ID</Th>
                  <Th>User / Customer</Th>
                  <Th>Coach</Th>
                  <Th>Sport</Th>
                  <Th>Date & Time</Th>
                  <Th>Location</Th>
                  <Th>Amount</Th>
                  <Th>Status</Th>
                  {can('bookings_write') && <Th className="text-right">Actions</Th>}
                </Tr>
              </Thead>
              <Tbody>
                {paginatedItems.map(b => {
                  const bId = getBookingId(b);
                  const userName = getBookingUserName(b, userMap);
                  const coachName = getBookingCoachName(b, coachMap);
                  const sportName = getBookingSport(b);
                  const locName = getBookingLocation(b);
                  const amount = getBookingAmount(b);
                  const statusStr = String(b.status || 'requested');

                  return (
                    <Tr key={bId || Math.random()}>
                      <Td>
                        <span className="text-[11px] font-mono font-bold text-slate-700">
                          #{bId ? bId.slice(-6).toUpperCase() : 'N/A'}
                        </span>
                      </Td>
                      <Td>
                        <span className="text-sm font-semibold text-slate-900 truncate max-w-[150px] block" title={userName}>
                          {userName}
                        </span>
                      </Td>
                      <Td>
                        <span className="text-sm font-semibold text-slate-900 truncate max-w-[150px] block" title={coachName}>
                          {coachName}
                        </span>
                      </Td>
                      <Td><Badge className="badge-blue">{sportName}</Badge></Td>
                      <Td><span className="text-xs text-slate-600 whitespace-nowrap">{getBookingDateTime(b)}</span></Td>
                      <Td><span className="text-xs text-slate-600 truncate max-w-[140px] block" title={locName}>{locName}</span></Td>
                      <Td><span className="text-sm font-bold text-slate-900">₹{amount.toLocaleString()}</span></Td>
                      <Td><Badge className={STATUS_MAP[statusStr] || 'badge-gray'}>{statusStr.replace('_', ' ')}</Badge></Td>
                      {can('bookings_write') && (
                        <Td className="text-right">
                          {statusStr === 'requested' && (
                            <div className="flex justify-end gap-1 whitespace-nowrap">
                              <Button variant="primary" className="h-7 text-[10px] px-2.5"
                                onClick={() => handleStatus(bId, 'confirmed')}>Confirm</Button>
                              <Button variant="danger" className="h-7 text-[10px] px-2.5"
                                onClick={() => handleStatus(bId, 'cancelled')}>Cancel</Button>
                            </div>
                          )}
                          {statusStr === 'confirmed' && (
                            <div className="flex justify-end whitespace-nowrap">
                              <Button variant="primary" className="h-7 text-[10px] px-2.5"
                                onClick={() => handleStatus(bId, 'completed')}>Mark Done</Button>
                            </div>
                          )}
                        </Td>
                      )}
                    </Tr>
                  );
                })}
              </Tbody>
            </Table>
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              startIdx={startIdx}
              endIdx={endIdx}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              noun="bookings"
            />
            </>
          )}
        </CardContent>
      </Card>
      </>
      )}

      <Modal open={detailModal.open} onClose={() => setDetailModal({ open: false, title: '', data: null })} title={detailModal.title}>
        <StructuredDataView data={detailModal.data} />
      </Modal>

      <Modal open={!!directActionModal} onClose={() => setDirectActionModal(null)} title={`Direct Booking #${directActionModal?.bookingId.slice(-8) || ''}`} size="lg">
        {directActionModal && (
          <div className="space-y-4">
            <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 p-3 bg-slate-50">
              <StructuredDataView data={directActionModal.detail} />
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 bg-white">
              <p className="text-xs font-bold text-slate-800">Action Reason (Required)</p>
              <textarea
                rows={2}
                className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                value={directActionModal.reason}
                onChange={e => setDirectActionModal(prev => prev ? { ...prev, reason: e.target.value } : null)}
                placeholder="Enter reason for replacement, closure, or review decision..."
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-800">Coach Replacement Flow</p>
                  <p className="text-[11px] text-slate-500">Propose a replacement coach (awaits replacement Coach consent before customer consent) or close with no replacement.</p>
                  <select
                    className="input-field text-xs"
                    value={directActionModal.selectedCoachId}
                    onChange={e => setDirectActionModal(prev => prev ? { ...prev, selectedCoachId: e.target.value } : null)}
                  >
                    <option value="">Select replacement candidate ({directActionModal.candidates.length})</option>
                    {directActionModal.candidates.map((c: any) => (
                      <option key={c._id || c.id} value={c._id || c.id}>{c.name || c.email || c._id}</option>
                    ))}
                  </select>
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      variant="primary"
                      className="h-8 text-xs"
                      disabled={directActionModal.saving || !directActionModal.selectedCoachId || !directActionModal.reason.trim()}
                      onClick={async () => {
                        setDirectActionModal(p => p ? { ...p, saving: true } : null);
                        try {
                          await proposeReplacementCoachV3(directActionModal.bookingId, {
                            coachId: directActionModal.selectedCoachId,
                            reason: directActionModal.reason.trim(),
                          });
                          setDirectMsg({ type: 'ok', text: 'Replacement proposal sent (waiting for replacement Coach consent).' });
                          setDirectActionModal(null);
                          loadDirectBookings();
                        } catch (e: any) {
                          setDirectMsg({ type: 'err', text: e?.message || 'Replacement proposal failed' });
                          setDirectActionModal(p => p ? { ...p, saving: false } : null);
                        }
                      }}
                    >Propose Replacement</Button>
                    <Button
                      variant="danger"
                      className="h-8 text-xs"
                      disabled={directActionModal.saving || !directActionModal.reason.trim()}
                      onClick={async () => {
                        setDirectActionModal(p => p ? { ...p, saving: true } : null);
                        try {
                          await closeNoReplacementV3(directActionModal.bookingId, { reason: directActionModal.reason.trim() });
                          setDirectMsg({ type: 'ok', text: 'Closed with no replacement.' });
                          setDirectActionModal(null);
                          loadDirectBookings();
                        } catch (e: any) {
                          setDirectMsg({ type: 'err', text: e?.message || 'No-replacement closure failed' });
                          setDirectActionModal(p => p ? { ...p, saving: false } : null);
                        }
                      }}
                    >Close (No Replacement)</Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-800">Resolve Review</p>
                  <select
                    className="input-field text-xs"
                    value={directActionModal.reviewDecision}
                    onChange={e => setDirectActionModal(prev => prev ? { ...prev, reviewDecision: e.target.value as any } : null)}
                  >
                    <option value="RETAIN">RETAIN</option>
                    <option value="FULL_REFUND">FULL_REFUND</option>
                    <option value="REJECT_EVIDENCE">REJECT_EVIDENCE</option>
                  </select>
                  <Button
                    variant="outline"
                    className="h-8 text-xs"
                    disabled={directActionModal.saving || !directActionModal.reason.trim()}
                    onClick={async () => {
                      setDirectActionModal(p => p ? { ...p, saving: true } : null);
                      try {
                        await resolveBookingReviewV3(directActionModal.bookingId, {
                          decision: directActionModal.reviewDecision,
                          reason: directActionModal.reason.trim(),
                        });
                        setDirectMsg({ type: 'ok', text: `Review resolved with ${directActionModal.reviewDecision}.` });
                        setDirectActionModal(null);
                        loadDirectBookings();
                      } catch (e: any) {
                        setDirectMsg({ type: 'err', text: e?.message || 'Review resolution failed' });
                        setDirectActionModal(p => p ? { ...p, saving: false } : null);
                      }
                    }}
                  >Submit Review Resolution</Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={actionModal.open}
        onClose={() => setActionModal(prev => ({ ...prev, open: false }))}
        title={actionModal.type === 'cancel' ? 'Cancel Coaching Session' : `${actionModal.decision === 'APPROVE' ? 'Approve' : 'Reject'} No-Show Claim`}
      >
        <div className="flex flex-col gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reason *</label>
            <textarea
              className="w-full rounded-lg border border-slate-200 p-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              value={actionModal.reason}
              onChange={e => setActionModal(prev => ({ ...prev, reason: e.target.value }))}
              placeholder="Enter reason..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setActionModal(prev => ({ ...prev, open: false }))} disabled={actionModal.saving}>Cancel</Button>
            <Button
              variant={actionModal.type === 'cancel' || actionModal.decision === 'REJECT' ? 'danger' : 'primary'}
              onClick={handleActionSubmit}
              disabled={actionModal.saving}
            >
              {actionModal.saving ? 'Submitting...' : 'Confirm'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

