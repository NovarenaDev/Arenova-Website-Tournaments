import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert, AlertTriangle, CheckCircle2, XCircle, RefreshCw,
  Search, Filter, Clock, DollarSign, ArrowRight, UserCheck,
  CreditCard, RotateCcw, FileText, Check, X, Shield, Lock,
  ChevronRight, Calendar, Info, Layers
} from 'lucide-react';
import {
  getAdminDisputes, getSettlementDetail, resolveDispute,
  getAdminWithdrawals, approveWithdrawal, rejectWithdrawal, getWalletSettings,
  getAdminRefunds, getAdminRefundDetail, createAdminRefund, getAdminRefundOperations, retryAdminRefundJob, approveRefund, rejectRefund, reconcileRefund,
  getAdminCoaches, getCustomers, getAdminBookings,
  extractDataList,
  getAdminSwapsV2, getAdminSwapCandidatesV2, assignSwapReplacementV2, getAdminSwapDecisionsV2, recheckAdminSwapV2,
  getAdminRefundsV2, getAdminRefundDetailV2, reconcileAdminRefundV2,
  getAdminDisputesV2, resolveAdminDisputeV2,
  getCheckoutReconciliationV2, refundCheckoutReconciliationV2,
  getAdminEarningsV2, getSessionSettlementV2, releaseSessionSettlementV2, fundAdminEarningV2, triggerSessionSettlementV2,
  getAdminInvoiceDetail, downloadAdminInvoice,
  getRefundsV3, reconcileRefundV3,
  getBankAccountsV3, getBankAccountDetailV3, reviewBankAccountV3,
  getWithdrawalsV3, getWithdrawalDetailV3, decideWithdrawalV3,
  getOperationsReportV3, getFinancialPolicyV3, updateCoachFinancialEligibilityV3,
  getMediaSignedUrl
} from '../../api';
import { DisputeItem, SettlementDetail, RefundItem } from '../../types';
import {
  Card, CardHeader, CardTitle, CardContent, Badge, Button,
  StatCard, Table, Thead, Tbody, Th, Td, Tr, EmptyState, Modal, ConfirmDialog,
  Pagination, usePagination, TableSkeleton, StructuredDataView
} from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { clsx } from 'clsx';

const getRefundStatusLabel = (status?: string) => {
  const s = String(status || '').toUpperCase();
  if (s === 'REQUESTED' || s === 'PENDING') return 'Waiting for review';
  if (s === 'APPROVED') return 'Approved; waiting for processing';
  if (s === 'PROCESSING') return 'Refund processing';
  if (s === 'COMPLETED' || s === 'PROCESSED' || s === 'RECONCILED') return 'Refund processed';
  if (s === 'FAILED' || s === 'MANUAL_REVIEW') return 'Refund needs attention';
  if (s === 'REJECTED') return 'Refund rejected';
  return status || 'Waiting for review';
};

type ActiveTab = 'disputes' | 'withdrawals' | 'refunds' | 'swaps_v4' | 'disputes_v4' | 'refunds_v4' | 'earnings' | 'direct_refunds' | 'bank_review' | 'direct_withdrawals' | 'ops_reports';

export default function SettlementsPage() {
  const { admin, hasPermission } = useAuth();
  const isSuperAdmin = admin?.role === 'super_admin';
  const isAdminOrSuper = admin?.role === 'super_admin' || (admin?.role as any) === 'admin' || hasPermission('payments');

  const [activeTab, setActiveTab] = useState<ActiveTab>('disputes');
  const [v4Swaps, setV4Swaps] = useState<any[]>([]);
  const [v4Disputes, setV4Disputes] = useState<any[]>([]);
  const [v4Recon, setV4Recon] = useState<any[]>([]);
  const [v4Refunds, setV4Refunds] = useState<any[]>([]);
  const [v4Earnings, setV4Earnings] = useState<any[]>([]);
  const [v4Loading, setV4Loading] = useState(false);
  const [v3Msg, setV3Msg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [v3Refunds, setV3Refunds] = useState<any[]>([]);
  const [v3Banks, setV3Banks] = useState<any[]>([]);
  const [v3Withdrawals, setV3Withdrawals] = useState<any[]>([]);
  const [opsReport, setOpsReport] = useState<any>(null);
  const [opsFrom, setOpsFrom] = useState(() => new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0]);
  const [opsTo, setOpsTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [opsLimit, setOpsLimit] = useState('20');
  const [opsOffset, setOpsOffset] = useState('0');
  const [financialPolicy, setFinancialPolicy] = useState<any>(null);
  const [eligCoachId, setEligCoachId] = useState('');
  const [eligEnabled, setEligEnabled] = useState(true);
  const [eligReason, setEligReason] = useState('');
  const [v3Loading, setV3Loading] = useState(false);
  const [bankStatusFilter, setBankStatusFilter] = useState<'ALL' | 'PENDING' | 'VERIFIED' | 'REJECTED'>('ALL');
  const [bankProofUrl, setBankProofUrl] = useState<string>('');
  const [bankProofLoading, setBankProofLoading] = useState(false);
  const [bankProofError, setBankProofError] = useState<string>('');
  const [v3Modal, setV3Modal] = useState<{
    kind: 'refund' | 'bank' | 'withdrawal';
    id: string;
    detail: any;
    action: string;
    reason: string;
    amountPaise: string;
    paidAt: string;
    paymentReference: string;
    saving: boolean;
  } | null>(null);
  const [v4DetailModal, setV4DetailModal] = useState<{ open: boolean; title: string; data: any }>({ open: false, title: '', data: null });
  const [v4SwapModal, setV4SwapModal] = useState<{ open: boolean; swapId: string; candidates: any[]; coachId: string; saving: boolean }>({ open: false, swapId: '', candidates: [], coachId: '', saving: false });
  const [v4ActionModal, setV4ActionModal] = useState<{ open: boolean; type: 'dispute' | 'refund_v4' | 'recon_refund'; id: string; decision: string; reason: string; saving: boolean }>({ open: false, type: 'dispute', id: '', decision: 'RELEASE_TO_COACH', reason: '', saving: false });

  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [loadingDisputes, setLoadingDisputes] = useState(false);
  const [disputeHoldFilter, setDisputeHoldFilter] = useState<'all' | 'holds'>('all');
  const [disputeSearch, setDisputeSearch] = useState('');
  const [selectedDispute, setSelectedDispute] = useState<DisputeItem | null>(null);

  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false);
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const [evidence, setEvidence] = useState<SettlementDetail | null>(null);

  const [resolveActionModal, setResolveActionModal] = useState<{
    bookingId: string;
    action: 'RELEASE_TO_COACH' | 'REFUND_TO_CUSTOMER';
    reason: string;
    policyReference: string;
  } | null>(null);
  const [resolving, setResolving] = useState(false);

  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loadingWithdrawals, setLoadingWithdrawals] = useState(false);
  const [withdrawalStatusFilter, setWithdrawalStatusFilter] = useState<string>('pending');
  const [withdrawalActionModal, setWithdrawalActionModal] = useState<{
    id: string;
    action: 'approve' | 'reject';
    remarks: string;
    coachName?: string;
    amount?: number;
  } | null>(null);
  const [processingWithdrawal, setProcessingWithdrawal] = useState(false);

  const [refunds, setRefunds] = useState<RefundItem[]>([]);
  const [loadingRefunds, setLoadingRefunds] = useState(false);
  const [refundStatusFilter, setRefundStatusFilter] = useState<string>('all');
  const [refundSourceType, setRefundSourceType] = useState<'SESSION' | 'TOURNAMENT' | 'SUBSCRIPTION'>('SESSION');
  const [refundReviewOnly, setRefundReviewOnly] = useState(false);
  const [walletSettings, setWalletSettings] = useState<any>(null);
  const [refundCaseDetail, setRefundCaseDetail] = useState<{ open: boolean; loading: boolean; data: any }>({ open: false, loading: false, data: null });
  const [createRefundModal, setCreateRefundModal] = useState<{ open: boolean; sourceId: string; reason: string; saving: boolean }>({ open: false, sourceId: '', reason: '', saving: false });
  const [refundActionModal, setRefundActionModal] = useState<{
    id: string;
    action: 'approve' | 'reject' | 'reconcile';
    reason?: string;
    gatewayRef?: string;
    notes?: string;
  } | null>(null);
  const [processingRefund, setProcessingRefund] = useState(false);

  const [coachMap, setCoachMap] = useState<Record<string, string>>({});
  const [userMap, setUserMap]   = useState<Record<string, string>>({});
  const [coachInfoMap, setCoachInfoMap] = useState<Record<string, { name: string; email?: string }>>({});
  const [userInfoMap, setUserInfoMap]   = useState<Record<string, { name: string; email?: string }>>({});
  const [bookingInfoMap, setBookingInfoMap] = useState<Record<string, any>>({});

  useEffect(() => {
    Promise.allSettled([
      getAdminCoaches({ limit: 300 }),
      getCustomers({ limit: 300 }),
      getAdminBookings({ limit: 300 })
    ]).then(([cRes, uRes, bRes]) => {
      if (cRes.status === 'fulfilled') {
        const rawC = extractDataList(cRes.value);
        const cm: Record<string, string> = {};
        const cim: Record<string, { name: string; email?: string }> = {};
        for (const c of rawC) {
          const id = String(c.id || c._id || '');
          const uid = typeof c.userId === 'object' ? String(c.userId?._id || c.userId?.id || '') : String(c.userId || '');
          const n = c.name || `${c.firstName || ''} ${c.lastName || ''}`.trim();
          const email = c.email || c.user?.email || c.userId?.email || '';
          if (id && n) { cm[id] = n; cim[id] = { name: n, email }; }
          if (uid && n) { cm[uid] = n; cim[uid] = { name: n, email }; }
        }
        setCoachMap(cm);
        setCoachInfoMap(cim);
      }
      if (uRes.status === 'fulfilled') {
        const rawU = extractDataList(uRes.value);
        const um: Record<string, string> = {};
        const uim: Record<string, { name: string; email?: string }> = {};
        for (const u of rawU) {
          const id = String(u.id || u._id || '');
          const n = u.name || `${u.firstName || ''} ${u.lastName || ''}`.trim();
          const email = u.email || '';
          if (id && n) { um[id] = n; uim[id] = { name: n, email }; }
        }
        setUserMap(um);
        setUserInfoMap(uim);
      }
      if (bRes.status === 'fulfilled') {
        const rawB = extractDataList(bRes.value);
        const bm: Record<string, any> = {};
        for (const b of rawB) {
          const id = String(b.id || b._id || '');
          if (id) bm[id] = b;
        }
        setBookingInfoMap(bm);
      }
    });
  }, []);

  const loadDisputes = useCallback(async () => {
    try {
      setLoadingDisputes(true);
      const params: Record<string, any> = { page: 1, limit: 50 };
      if (disputeHoldFilter === 'holds') {
        params.financialHold = true;
      }
      const res = await getAdminDisputes(params);
      const list = extractDataList<DisputeItem>(res);
      setDisputes(list);
    } catch (err) {
      console.warn('Failed to load disputes queue:', err);
      setDisputes([]);
    } finally {
      setLoadingDisputes(false);
    }
  }, [disputeHoldFilter]);

  const loadWithdrawals = useCallback(async () => {
    try {
      setLoadingWithdrawals(true);
      const params: Record<string, any> = {};
      if (withdrawalStatusFilter && withdrawalStatusFilter !== 'all') {
        params.status = withdrawalStatusFilter;
      }
      const res = await getAdminWithdrawals(params);
      const list = extractDataList(res);
      setWithdrawals(list);
    } catch (err) {
      console.warn('Failed to load coach withdrawals:', err);
      setWithdrawals([]);
    } finally {
      setLoadingWithdrawals(false);
    }
  }, [withdrawalStatusFilter]);

  const loadRefunds = useCallback(async () => {
    try {
      setLoadingRefunds(true);
      const params: Record<string, any> = { sourceType: refundSourceType };
      if (refundStatusFilter && refundStatusFilter !== 'all') {
        params.status = refundStatusFilter;
      }
      if (refundReviewOnly) {
        params.reviewRequired = 'true';
      }
      const res = await getAdminRefunds(params);
      const list = extractDataList<RefundItem>(res);
      setRefunds(list);
    } catch (err) {
      console.warn('Failed to load refunds:', err);
      setRefunds([]);
    } finally {
      setLoadingRefunds(false);
    }
  }, [refundStatusFilter, refundSourceType, refundReviewOnly]);

  const loadV4Tab = useCallback(async (tab: 'swaps_v4' | 'disputes_v4' | 'refunds_v4' | 'earnings') => {
    try {
      setV4Loading(true);
      if (tab === 'swaps_v4') {
        const res = await getAdminSwapsV2({ limit: 100 });
        setV4Swaps(extractDataList(res));
      } else if (tab === 'disputes_v4') {
        const [dRes, rRes] = await Promise.allSettled([
          getAdminDisputesV2({ limit: 100 }),
          getCheckoutReconciliationV2({ limit: 100 })
        ]);
        setV4Disputes(dRes.status === 'fulfilled' ? extractDataList(dRes.value) : []);
        setV4Recon(rRes.status === 'fulfilled' ? extractDataList(rRes.value) : []);
      } else if (tab === 'earnings') {
        const res = await getAdminEarningsV2({ limit: 100 });
        setV4Earnings(extractDataList(res));
      } else {
        const res = await getAdminRefundsV2({ limit: 100 });
        setV4Refunds(extractDataList(res));
      }
    } catch {
      if (tab === 'swaps_v4') setV4Swaps([]);
      else if (tab === 'disputes_v4') { setV4Disputes([]); setV4Recon([]); }
      else if (tab === 'earnings') setV4Earnings([]);
      else setV4Refunds([]);
    } finally {
      setV4Loading(false);
    }
  }, []);

  const loadBankAccountsQueue = useCallback(async (statusFilter: 'ALL' | 'PENDING' | 'VERIFIED' | 'REJECTED' = bankStatusFilter) => {
    setV3Loading(true);
    setV3Msg(null);
    try {
      const res = await getBankAccountsV3(statusFilter !== 'ALL' ? { status: statusFilter } : {});
      let list = extractDataList<any>(res);
      if (list.length === 0 && statusFilter === 'ALL') {
        const pendingRes = await getBankAccountsV3({ status: 'PENDING' }).catch(() => null);
        if (pendingRes) list = extractDataList<any>(pendingRes);
      }
      setV3Banks(list);
    } catch (e: any) {
      setV3Banks([]);
      setV3Msg({ type: 'err', text: e?.message || 'Failed to load bank accounts' });
    } finally {
      setV3Loading(false);
    }
  }, [bankStatusFilter]);

  useEffect(() => {
    if (activeTab === 'disputes') loadDisputes();
    else if (activeTab === 'withdrawals') {
      loadWithdrawals();
      if (isSuperAdmin) {
        getWalletSettings().then((r: any) => setWalletSettings(r?.data ?? r ?? null)).catch(() => {});
      }
    }
    else if (activeTab === 'refunds') loadRefunds();
    else if (activeTab === 'bank_review') {
      loadBankAccountsQueue();
    } else if (activeTab === 'swaps_v4' || activeTab === 'disputes_v4' || activeTab === 'refunds_v4' || activeTab === 'earnings') {
      loadV4Tab(activeTab);
    }
  }, [activeTab, isSuperAdmin, loadDisputes, loadWithdrawals, loadRefunds, loadV4Tab, loadBankAccountsQueue]);

  const handleOpenSwapCandidates = async (swapId: string) => {
    try {
      const res: any = await getAdminSwapCandidatesV2(swapId);
      const list = extractDataList(res);
      setV4SwapModal({ open: true, swapId, candidates: list, coachId: list[0]?._id || list[0]?.id || list[0]?.coachId || '', saving: false });
    } catch (err: any) {
      alert(err?.message || 'Failed to load swap candidates');
    }
  };

  const handleAssignReplacement = async () => {
    if (!v4SwapModal.coachId) {
      alert('Please select or enter a coach ID');
      return;
    }
    try {
      setV4SwapModal(prev => ({ ...prev, saving: true }));
      await assignSwapReplacementV2(v4SwapModal.swapId, v4SwapModal.coachId);
      setV4SwapModal({ open: false, swapId: '', candidates: [], coachId: '', saving: false });
      await loadV4Tab('swaps_v4');
    } catch (err: any) {
      alert(err?.message || 'Failed to assign replacement coach');
      setV4SwapModal(prev => ({ ...prev, saving: false }));
    }
  };

  const handleViewSwapDecisions = async (swapId: string) => {
    try {
      const res: any = await getAdminSwapDecisionsV2(swapId);
      setV4DetailModal({ open: true, title: `Swap Decisions (${swapId})`, data: res?.data ?? res });
    } catch (err: any) {
      alert(err?.message || 'Failed to load swap decisions');
    }
  };

  const handleViewV4RefundDetail = async (refundId: string) => {
    try {
      const res: any = await getAdminRefundDetailV2(refundId);
      setV4DetailModal({ open: true, title: `Refund Detail (${refundId})`, data: res?.data ?? res });
    } catch (err: any) {
      alert(err?.message || 'Failed to load refund detail');
    }
  };

  const handleV4ActionSubmit = async () => {
    if (!v4ActionModal.reason.trim()) {
      alert('Please enter a reason');
      return;
    }
    try {
      setV4ActionModal(prev => ({ ...prev, saving: true }));
      if (v4ActionModal.type === 'dispute') {
        await resolveAdminDisputeV2(v4ActionModal.id, v4ActionModal.decision, v4ActionModal.reason.trim());
        await loadV4Tab('disputes_v4');
      } else if (v4ActionModal.type === 'recon_refund') {
        await refundCheckoutReconciliationV2(v4ActionModal.id, v4ActionModal.reason.trim());
        await loadV4Tab('disputes_v4');
      } else {
        await reconcileAdminRefundV2(v4ActionModal.id, v4ActionModal.reason.trim());
        await loadV4Tab('refunds_v4');
      }
      setV4ActionModal({ open: false, type: 'dispute', id: '', decision: 'RELEASE_TO_COACH', reason: '', saving: false });
    } catch (err: any) {
      alert(err?.message || 'Action failed');
      setV4ActionModal(prev => ({ ...prev, saving: false }));
    }
  };

  const openSettlementDetail = async (dispute: DisputeItem) => {
    setSelectedDispute(dispute);
    setEvidenceModalOpen(true);
    setEvidenceLoading(true);
    const bookingId = dispute.bookingId || dispute.id || dispute._id || '';

    try {
      const res = await getSettlementDetail(bookingId);
      const detail = res?.data || res?.settlement || res;
      setEvidence(detail);
    } catch (err: any) {
      console.warn('Failed to load settlement detail:', err);

      setEvidence({
        bookingId,
        grossPaid: dispute.grossPaid ?? dispute.amount ?? 0,
        platformCommission: dispute.commission ?? 0,
        coachNetAmount: dispute.coachNetAmount ?? (dispute.amount ? Math.round(dispute.amount * 0.85) : 0),
        disputeStatus: dispute.status,
        financialHold: dispute.financialHold,
        customerComplaints: dispute.complaint ? [{ text: dispute.complaint }] : dispute.reason ? [{ text: dispute.reason }] : []
      });
    } finally {
      setEvidenceLoading(false);
    }
  };

  const handleResolveDispute = async () => {
    if (!resolveActionModal) return;
    const { bookingId, action, reason, policyReference } = resolveActionModal;
    try {
      setResolving(true);
      const payload: any = { action, reason: reason.trim() };
      if (action === 'REFUND_TO_CUSTOMER') {
        payload.policyReference = policyReference.trim();
      }
      await resolveDispute(bookingId, payload);
      alert(`Dispute successfully resolved with action: ${action === 'RELEASE_TO_COACH' ? 'Release to Coach' : 'Refund to Customer'}`);
      setResolveActionModal(null);
      setEvidenceModalOpen(false);
      loadDisputes();
    } catch (err: any) {
      alert(err.message || 'Failed to resolve dispute');
    } finally {
      setResolving(false);
    }
  };

  const handleWithdrawalAction = async () => {
    if (!withdrawalActionModal) return;
    const { id, action, remarks } = withdrawalActionModal;
    try {
      setProcessingWithdrawal(true);
      if (action === 'approve') {
        await approveWithdrawal(id, remarks);
      } else {
        await rejectWithdrawal(id, remarks);
      }
      setWithdrawalActionModal(null);
      loadWithdrawals();
    } catch (err: any) {
      alert(err.message || `Failed to ${action} withdrawal`);
    } finally {
      setProcessingWithdrawal(false);
    }
  };

  const handleRefundAction = async () => {
    if (!refundActionModal) return;
    const { id, action, reason, gatewayRef, notes } = refundActionModal;
    try {
      setProcessingRefund(true);
      if (action === 'approve') {
        await approveRefund(id, { reason: notes || reason || 'Approved by admin', policyReference: gatewayRef || 'ADMIN_REVIEW' });
      } else if (action === 'reject') {
        await rejectRefund(id, reason);
      } else {
        await reconcileRefund(id, { gatewayReference: gatewayRef, notes });
      }
      setRefundActionModal(null);
      loadRefunds();
    } catch (err: any) {
      alert(err.message || `Failed to process refund ${action}`);
    } finally {
      setProcessingRefund(false);
    }
  };

  const filteredDisputes = disputes.filter(d => {
    if (disputeHoldFilter === 'holds' && !d.financialHold) return false;
    if (!disputeSearch.trim()) return true;
    const q = disputeSearch.toLowerCase();
    const bId = String(d.bookingId || d.id || '').toLowerCase();
    const cust = `${d.customer?.name || ''} ${d.customer?.email || ''}`.toLowerCase();
    const coach = `${d.coach?.name || ''} ${d.coach?.email || ''}`.toLowerCase();
    const sp = String(d.sport || '').toLowerCase();
    return bId.includes(q) || cust.includes(q) || coach.includes(q) || sp.includes(q);
  });

  const disputePager = usePagination(filteredDisputes, 10);
  const withdrawalPager = usePagination(withdrawals, 10);
  const refundPager = usePagination(refunds, 10);

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F05A22]/10 text-[#F05A22] border border-[#F05A22]/20">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Review & Settlement Tools</h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Super Admin financial hold resolution, dispute arbitration, coach payouts & refund operations
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="text-xs h-9"
            onClick={() => {
              if (activeTab === 'disputes') loadDisputes();
              else if (activeTab === 'withdrawals') loadWithdrawals();
              else loadRefunds();
            }}
          >
            <RefreshCw className={clsx("h-3.5 w-3.5", (loadingDisputes || loadingWithdrawals || loadingRefunds) && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-1 sm:gap-2 border-b border-slate-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab('disputes')}
          className={clsx(
            "flex items-center gap-2 pb-3 pt-1 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0",
            activeTab === 'disputes'
              ? "border-[#F05A22] text-[#F05A22]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <AlertTriangle className="h-4 w-4" />
          Dispute Queue
          {disputes.length > 0 && (
            <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] bg-[#F05A22]/10 text-[#F05A22] font-bold">
              {disputes.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('withdrawals')}
          className={clsx(
            "flex items-center gap-2 pb-3 pt-1 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0",
            activeTab === 'withdrawals'
              ? "border-[#F05A22] text-[#F05A22]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <CreditCard className="h-4 w-4" />
          Withdrawals Review
          {withdrawals.filter(w => w.status === 'pending').length > 0 && (
            <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] bg-amber-500/10 text-amber-600 font-bold">
              {withdrawals.filter(w => w.status === 'pending').length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('refunds')}
          className={clsx(
            "flex items-center gap-2 pb-3 pt-1 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0",
            activeTab === 'refunds'
              ? "border-[#F05A22] text-[#F05A22]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <RotateCcw className="h-4 w-4" />
          Refund Operations
          {refunds.length > 0 && (
            <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] bg-blue-500/10 text-blue-600 font-bold">
              {refunds.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('swaps_v4')}
          className={clsx(
            "flex items-center gap-2 pb-3 pt-1 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0",
            activeTab === 'swaps_v4'
              ? "border-[#F05A22] text-[#F05A22]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <UserCheck className="h-4 w-4" />
          Coach Swaps
        </button>

        <button
          onClick={() => setActiveTab('disputes_v4')}
          className={clsx(
            "flex items-center gap-2 pb-3 pt-1 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0",
            activeTab === 'disputes_v4'
              ? "border-[#F05A22] text-[#F05A22]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <ShieldAlert className="h-4 w-4" />
          Disputes & Recon
        </button>

        <button
          onClick={() => setActiveTab('refunds_v4')}
          className={clsx(
            "flex items-center gap-2 pb-3 pt-1 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0",
            activeTab === 'refunds_v4'
              ? "border-[#F05A22] text-[#F05A22]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <RotateCcw className="h-4 w-4" />
          Session Refunds
        </button>

        <button
          onClick={() => setActiveTab('earnings')}
          className={clsx(
            "flex items-center gap-2 pb-3 pt-1 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0",
            activeTab === 'earnings'
              ? "border-[#F05A22] text-[#F05A22]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <DollarSign className="h-4 w-4" />
          Earnings & Release
        </button>

        {isSuperAdmin && (
          <>
            <button
              onClick={async () => {
                setActiveTab('direct_refunds');
                setV3Loading(true);
                try { const res = await getRefundsV3(); setV3Refunds(extractDataList<any>(res)); }
                catch (e: any) { setV3Msg({ type: 'err', text: e?.message || 'Failed to load refunds' }); }
                finally { setV3Loading(false); }
              }}
              className={clsx(
                "flex items-center gap-2 pb-3 pt-1 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0",
                activeTab === 'direct_refunds' ? "border-[#F05A22] text-[#F05A22]" : "border-transparent text-slate-500 hover:text-slate-800"
              )}
            >
              <RotateCcw className="h-4 w-4" /> Direct Refunds
            </button>
            <button
              onClick={() => setActiveTab('bank_review')}
              className={clsx(
                "flex items-center gap-2 pb-3 pt-1 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0",
                activeTab === 'bank_review' ? "border-[#F05A22] text-[#F05A22]" : "border-transparent text-slate-500 hover:text-slate-800"
              )}
            >
              <Shield className="h-4 w-4" /> Bank Review
            </button>
            <button
              onClick={async () => {
                setActiveTab('direct_withdrawals');
                setV3Loading(true);
                try { const res = await getWithdrawalsV3(); setV3Withdrawals(extractDataList<any>(res)); }
                catch (e: any) { setV3Msg({ type: 'err', text: e?.message || 'Failed to load withdrawals' }); }
                finally { setV3Loading(false); }
              }}
              className={clsx(
                "flex items-center gap-2 pb-3 pt-1 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0",
                activeTab === 'direct_withdrawals' ? "border-[#F05A22] text-[#F05A22]" : "border-transparent text-slate-500 hover:text-slate-800"
              )}
            >
              <CreditCard className="h-4 w-4" /> Direct Withdrawals
            </button>
            <button
              onClick={async () => {
                setActiveTab('ops_reports');
                setV3Loading(true);
                try {
                  const [opRes, polRes] = await Promise.all([
                    getOperationsReportV3({ from: opsFrom, to: opsTo, limit: opsLimit, offset: opsOffset }),
                    getFinancialPolicyV3(),
                  ]);
                  setOpsReport(opRes?.data || opRes);
                  setFinancialPolicy(polRes?.data || polRes);
                } catch (e: any) {
                  setV3Msg({ type: 'err', text: e?.message || 'Failed to load operations report' });
                } finally {
                  setV3Loading(false);
                }
              }}
              className={clsx(
                "flex items-center gap-2 pb-3 pt-1 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0",
                activeTab === 'ops_reports' ? "border-[#F05A22] text-[#F05A22]" : "border-transparent text-slate-500 hover:text-slate-800"
              )}
            >
              <FileText className="h-4 w-4" /> Operations & Policy
            </button>
          </>
        )}
      </div>

      {v3Msg && (
        <div className={v3Msg.type === 'ok'
          ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800'
          : 'rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700'}>
          {v3Msg.text}
        </div>
      )}

      {activeTab === 'disputes' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard
              label="Active Disputes"
              value={String(disputes.length)}
              sub="Requiring super admin arbitration"
              subColor="text-amber-600"
              icon={<AlertTriangle className="h-4 w-4 text-amber-500" />}
              iconBg="bg-amber-500/10"
            />
            <StatCard
              label="Financial Holds"
              value={String(disputes.filter(d => d.financialHold).length)}
              sub="Payouts blocked until resolution"
              subColor="text-rose-600"
              icon={<Lock className="h-4 w-4 text-rose-500" />}
              iconBg="bg-rose-500/10"
            />
            <StatCard
              label="Resolved Today"
              value={String(disputes.filter(d => d.status === 'resolved' || d.status === 'released' || d.status === 'refunded').length)}
              sub="Arbitrations settled"
              subColor="text-emerald-600"
              icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />}
              iconBg="bg-emerald-500/10"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setDisputeHoldFilter('all')}
                className={clsx(
                  "px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer",
                  disputeHoldFilter === 'all'
                    ? "bg-[#F05A22] text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                All Cases ({disputes.length})
              </button>
              <button
                onClick={() => setDisputeHoldFilter('holds')}
                className={clsx(
                  "px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5",
                  disputeHoldFilter === 'holds'
                    ? "bg-rose-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                <Lock className="h-3 w-3" />
                Active Financial Holds ({disputes.filter(d => d.financialHold).length})
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search booking, customer, coach..."
                value={disputeSearch}
                onChange={e => setDisputeSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#F05A22] focus:bg-white text-slate-800"
              />
            </div>
          </div>

          <Card>
            {loadingDisputes ? (
              <TableSkeleton rows={6} cols={8} />
            ) : (
            <>
            <Table>
              <Thead>
                <tr>
                  <Th>Booking ID</Th>
                  <Th>Customer</Th>
                  <Th>Coach</Th>
                  <Th>Sport / Session</Th>
                  <Th>Gross Paid</Th>
                  <Th>Net Coach</Th>
                  <Th>Hold Status</Th>
                  <Th>Dispute Status</Th>
                  <Th className="text-right">Action</Th>
                </tr>
              </Thead>
              <Tbody>
                {filteredDisputes.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400 text-xs">
                      <Shield className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                      No dispute cases found matching this criteria.
                    </td>
                  </tr>
                ) : (
                  disputePager.paginatedItems.map(d => {
                    const bId = d.bookingId || d.id || d._id;
                    const linkedB = bookingInfoMap[String(bId || '')] || d.booking || {};
                    const rawCustId = typeof d.customer === 'string' ? d.customer : ((d.customer as any)?._id || d.customer?.id || (d as any).userId?._id || (d as any).userId || linkedB.userId?._id || linkedB.userId || linkedB.user?._id || '');
                    const rawCoachId = typeof d.coach === 'string' ? d.coach : ((d.coach as any)?._id || d.coach?.id || (d as any).coachId?._id || (d as any).coachId || linkedB.coachId?._id || linkedB.coachId || linkedB.coach?._id || '');
                    const custObj = (typeof d.customer === 'object' && d.customer) ? d.customer : ((typeof (d as any).user === 'object' && (d as any).user) ? (d as any).user : (typeof linkedB.user === 'object' ? linkedB.user : null));
                    const coachObj = (typeof d.coach === 'object' && d.coach) ? d.coach : (typeof linkedB.coach === 'object' ? linkedB.coach : null);
                    const custName =
                      custObj?.name ||
                      (custObj?.firstName ? `${custObj.firstName} ${custObj.lastName || ''}`.trim() : '') ||
                      (d as any).customerName ||
                      userInfoMap[String(rawCustId)]?.name ||
                      userMap[String(rawCustId)] ||
                      'Customer';
                    const custEmail = custObj?.email || userInfoMap[String(rawCustId)]?.email || '—';
                    const coachName =
                      coachObj?.name ||
                      (coachObj?.firstName ? `${coachObj.firstName} ${coachObj.lastName || ''}`.trim() : '') ||
                      (d as any).coachName ||
                      coachInfoMap[String(rawCoachId)]?.name ||
                      coachMap[String(rawCoachId)] ||
                      'Coach';
                    const coachEmail = coachObj?.email || coachInfoMap[String(rawCoachId)]?.email || '—';
                    const sportLabel = (typeof d.sport === 'object' ? (d.sport as any)?.name : d.sport) || (typeof linkedB.sport === 'object' ? linkedB.sport?.name : linkedB.sport) || 'Session';
                    const grossAmount = d.grossPaid ?? d.amount ?? linkedB.totalAmount ?? linkedB.amount ?? (linkedB.pricePaise ? Math.round(linkedB.pricePaise / 100) : 0);
                    const isHold = d.financialHold;

                    return (
                      <Tr key={bId}>
                        <Td>
                          <span className="font-mono text-xs font-semibold text-slate-900">
                            #{String(bId).slice(-8)}
                          </span>
                        </Td>
                        <Td>
                          <p className="font-medium text-slate-900 text-xs">{custName}</p>
                          <p className="text-[10px] text-slate-400">{custEmail}</p>
                        </Td>
                        <Td>
                          <p className="font-medium text-slate-900 text-xs">{coachName}</p>
                          <p className="text-[10px] text-slate-400">{coachEmail}</p>
                        </Td>
                        <Td>
                          <span className="text-xs text-slate-700">{sportLabel}</span>
                        </Td>
                        <Td>
                          <span className="font-semibold text-slate-900 text-xs">
                            ₹{Number(grossAmount || 0).toLocaleString()}
                          </span>
                        </Td>
                        <Td>
                          <span className="font-semibold text-emerald-600 text-xs">
                            ₹{(d.coachNetAmount ?? (d.amount ? Math.round(d.amount * 0.85) : 0)).toLocaleString()}
                          </span>
                        </Td>
                        <Td>
                          {isHold ? (
                            <Badge className="bg-rose-500/10 text-rose-600 border border-rose-500/20">
                              <Lock className="h-2.5 w-2.5 mr-1" /> Financial Hold
                            </Badge>
                          ) : (
                            <Badge className="bg-slate-100 text-slate-600 border border-slate-200">
                              No Hold
                            </Badge>
                          )}
                        </Td>
                        <Td>
                          <Badge className={clsx(
                            d.status === 'under_review' ? 'badge-amber' :
                            d.status === 'resolved' || d.status === 'released' ? 'badge-green' :
                            d.status === 'refunded' ? 'badge-blue' : 'badge-gray'
                          )}>
                            {d.status || 'Pending'}
                          </Badge>
                        </Td>
                        <Td className="text-right">
                          <Button
                            variant="primary"
                            className="text-xs py-1 px-3 h-7"
                            onClick={() => openSettlementDetail(d)}
                          >
                            Review Evidence
                            <ChevronRight className="h-3 w-3" />
                          </Button>
                        </Td>
                      </Tr>
                    );
                  })
                )}
              </Tbody>
            </Table>
            <Pagination
              page={disputePager.page}
              totalPages={disputePager.totalPages}
              totalItems={disputePager.totalItems}
              pageSize={disputePager.pageSize}
              startIdx={disputePager.startIdx}
              endIdx={disputePager.endIdx}
              onPageChange={disputePager.setPage}
              onPageSizeChange={disputePager.setPageSize}
              noun="disputes"
            />
            </>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'withdrawals' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard
              label="Pending Payouts"
              value={String(withdrawals.filter(w => w.status === 'pending').length)}
              sub="Awaiting admin approval"
              subColor="text-amber-600"
              icon={<Clock className="h-4 w-4 text-amber-500" />}
              iconBg="bg-amber-500/10"
            />
            <StatCard
              label="Approved This Month"
              value={String(withdrawals.filter(w => w.status === 'approved' || w.status === 'completed').length)}
              sub="Transferred to coach bank"
              subColor="text-emerald-600"
              icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />}
              iconBg="bg-emerald-500/10"
            />
            <StatCard
              label="Total Payout Volume"
              value={`₹${withdrawals.reduce((sum, w) => sum + (Number(w.amount) || 0), 0).toLocaleString()}`}
              sub="Aggregate coach withdrawals"
              subColor="text-slate-600"
              icon={<DollarSign className="h-4 w-4 text-[#F05A22]" />}
              iconBg="bg-[#F05A22]/10"
            />
          </div>

          <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              {['pending', 'approved', 'rejected', 'all'].map(st => (
                <button
                  key={st}
                  onClick={() => setWithdrawalStatusFilter(st)}
                  className={clsx(
                    "px-3 py-1.5 rounded-xl text-xs font-medium capitalize transition-colors cursor-pointer",
                    withdrawalStatusFilter === st
                      ? "bg-[#F05A22] text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
            {isSuperAdmin && walletSettings && (
              <Button variant="outline" className="h-8 text-xs" onClick={() => setV4DetailModal({ open: true, title: 'Wallet Settings', data: walletSettings })}>
                Wallet Settings
              </Button>
            )}
          </div>

          <Card>
            {loadingWithdrawals ? (
              <TableSkeleton rows={6} cols={7} />
            ) : (
            <>
            <Table>
              <Thead>
                <tr>
                  <Th>Withdrawal ID</Th>
                  <Th>Coach</Th>
                  <Th>Amount</Th>
                  <Th>Method / Account</Th>
                  <Th>Requested At</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </Thead>
              <Tbody>
                {withdrawals.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 text-xs">
                      <CreditCard className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                      No withdrawal records found.
                    </td>
                  </tr>
                ) : (
                  withdrawalPager.paginatedItems.map(w => {
                    const id = w.id || w._id;
                    const coachName = w.coach?.name || (w.coach && typeof w.coach === 'string' && coachMap[w.coach]) || w.coachName || (w.coachId && coachMap[w.coachId]) || 'Coach';
                    const isPending = w.status === 'pending';

                    return (
                      <Tr key={id}>
                        <Td>
                          <span className="font-mono text-xs font-semibold text-slate-900">
                            #{String(id).slice(-8)}
                          </span>
                        </Td>
                        <Td>
                          <p className="font-medium text-slate-900 text-xs">{coachName}</p>
                          <p className="text-[10px] text-slate-400">{w.coach?.email || w.coachEmail || '—'}</p>
                        </Td>
                        <Td>
                          <span className="font-bold text-slate-900 text-sm">
                            ₹{(Number(w.amount) || 0).toLocaleString()}
                          </span>
                        </Td>
                        <Td>
                          <p className="text-xs text-slate-700">{w.method || w.payoutMethod || 'Bank Transfer'}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{w.account || w.accountNumber || '—'}</p>
                        </Td>
                        <Td>
                          <span className="text-xs text-slate-500">
                            {w.createdAt ? new Date(w.createdAt).toLocaleDateString() : '—'}
                          </span>
                        </Td>
                        <Td>
                          <Badge className={clsx(
                            w.status === 'approved' || w.status === 'completed' ? 'badge-green' :
                            w.status === 'pending' ? 'badge-amber' :
                            w.status === 'rejected' ? 'badge-red' : 'badge-gray'
                          )}>
                            {w.status || 'pending'}
                          </Badge>
                        </Td>
                        <Td className="text-right">
                          {isPending ? (
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              <Button
                                variant="primary"
                                className="text-xs py-1 px-2.5 h-7 bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white"
                                onClick={() => setWithdrawalActionModal({
                                  id,
                                  action: 'approve',
                                  remarks: '',
                                  coachName,
                                  amount: Number(w.amount) || 0
                                })}
                              >
                                <Check className="h-3 w-3 mr-1" /> Approve
                              </Button>
                              <Button
                                variant="danger"
                                className="text-xs py-1 px-2.5 h-7"
                                onClick={() => setWithdrawalActionModal({
                                  id,
                                  action: 'reject',
                                  remarks: '',
                                  coachName,
                                  amount: Number(w.amount) || 0
                                })}
                              >
                                <X className="h-3 w-3 mr-1" /> Reject
                              </Button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">Processed</span>
                          )}
                        </Td>
                      </Tr>
                    );
                  })
                )}
              </Tbody>
            </Table>
            <Pagination
              page={withdrawalPager.page}
              totalPages={withdrawalPager.totalPages}
              totalItems={withdrawalPager.totalItems}
              pageSize={withdrawalPager.pageSize}
              startIdx={withdrawalPager.startIdx}
              endIdx={withdrawalPager.endIdx}
              onPageChange={withdrawalPager.setPage}
              onPageSizeChange={withdrawalPager.setPageSize}
              noun="withdrawals"
            />
            </>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'refunds' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard
              label="Pending Session Refunds"
              value={String(refunds.filter(r => r.status === 'pending').length)}
              sub="Awaiting review"
              subColor="text-amber-600"
              icon={<RotateCcw className="h-4 w-4 text-amber-500" />}
              iconBg="bg-amber-500/10"
            />
            <StatCard
              label="Reconciled / Processed"
              value={String(refunds.filter(r => r.status === 'reconciled' || r.status === 'approved' || r.status === 'processed').length)}
              sub="Settled with payment gateway"
              subColor="text-emerald-600"
              icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />}
              iconBg="bg-emerald-500/10"
            />
            <StatCard
              label="Refund Amount Total"
              value={`₹${refunds.reduce((sum, r) => sum + (Number(r.amount) || 0), 0).toLocaleString()}`}
              sub="Source: SESSION bookings"
              subColor="text-slate-600"
              icon={<DollarSign className="h-4 w-4 text-[#F05A22]" />}
              iconBg="bg-[#F05A22]/10"
            />
          </div>

          <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="flex items-center gap-2 flex-wrap">
              {['all', 'pending', 'approved', 'reconciled', 'rejected'].map(st => (
                <button
                  key={st}
                  onClick={() => setRefundStatusFilter(st)}
                  className={clsx(
                    "px-3 py-1.5 rounded-xl text-xs font-medium capitalize transition-colors cursor-pointer",
                    refundStatusFilter === st
                      ? "bg-[#F05A22] text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 ml-auto flex-wrap">
              {(['SESSION', 'TOURNAMENT', ...(isSuperAdmin ? ['SUBSCRIPTION'] as const : [])] as const).map(src => (
                <button
                  key={src}
                  onClick={() => setRefundSourceType(src)}
                  className={clsx(
                    "px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer",
                    refundSourceType === src
                      ? "bg-slate-900 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {src === 'SESSION' ? 'Coaching' : src === 'TOURNAMENT' ? 'Tournaments' : 'Subscriptions'}
                </button>
              ))}
              <button
                onClick={() => setRefundReviewOnly(prev => !prev)}
                className={clsx(
                  "px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer",
                  refundReviewOnly ? "bg-amber-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                Review Required
              </button>
              {isSuperAdmin && (
                <>
                  <Button variant="outline" className="h-8 text-xs" onClick={async () => {
                    try {
                      const res: any = await getAdminRefundOperations({ page: 1, limit: 20 });
                      setV4DetailModal({ open: true, title: 'Refund Operations Queue', data: res?.data ?? res });
                    } catch (e: any) { alert(e?.message || 'Failed to load operations queue'); }
                  }}>Ops Queue</Button>
                  <Button variant="primary" className="h-8 text-xs" onClick={() => setCreateRefundModal({ open: true, sourceId: '', reason: '', saving: false })}>
                    Create Refund Case
                  </Button>
                </>
              )}
            </div>
          </div>

          <Card>
            {loadingRefunds ? (
              <TableSkeleton rows={6} cols={7} />
            ) : (
            <>
            <Table>
              <Thead>
                <tr>
                  <Th>Refund ID</Th>
                  <Th>User / Customer</Th>
                  <Th>Booking Ref</Th>
                  <Th>Amount</Th>
                  <Th>Reason</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </Thead>
              <Tbody>
                {refunds.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 text-xs">
                      <RotateCcw className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                      No refund cases found.
                    </td>
                  </tr>
                ) : (
                  refundPager.paginatedItems.map(r => {
                    const id = String(r.id || r._id || '');
                    const userName = r.userName || (r.userId && userMap[r.userId]) || 'Customer';
                    const isPending = r.status === 'pending';

                    return (
                      <Tr key={id}>
                        <Td>
                          <span className="font-mono text-xs font-semibold text-slate-900">
                            #{String(id).slice(-8)}
                          </span>
                        </Td>
                        <Td>
                          <p className="font-medium text-slate-900 text-xs">{r.userName || 'User'}</p>
                          <p className="text-[10px] text-slate-400">{r.userEmail || '—'}</p>
                        </Td>
                        <Td>
                          <span className="font-mono text-xs text-slate-600">
                            {r.bookingId ? `#${String(r.bookingId).slice(-8)}` : '—'}
                          </span>
                        </Td>
                        <Td>
                          <span className="font-bold text-slate-900 text-sm">
                            ₹{(Number(r.amount) || 0).toLocaleString()}
                          </span>
                        </Td>
                        <Td>
                          <span className="text-xs text-slate-600 line-clamp-1">
                            {r.reason || 'Customer request'}
                          </span>
                        </Td>
                        <Td>
                          <div className="flex flex-col gap-1">
                            <Badge className={clsx(
                              r.status === 'reconciled' || r.status === 'approved' || r.status === 'processed' || String(r.status).toUpperCase() === 'COMPLETED' ? 'badge-green' :
                              r.status === 'pending' || String(r.status).toUpperCase() === 'REQUESTED' ? 'badge-amber' :
                              r.status === 'rejected' || String(r.status).toUpperCase() === 'REJECTED' ? 'badge-red' : 'badge-gray'
                            )}>
                              {getRefundStatusLabel(r.status)}
                            </Badge>
                            {((r as any).reviewRequired || (r as any).walletStatus === 'MANUAL_REVIEW') && (
                              <Badge className="badge-red">Attention Required</Badge>
                            )}
                            {(r as any).providerStatus && (
                              <span className="text-[10px] text-slate-500">Gateway: {(r as any).providerStatus}</span>
                            )}
                          </div>
                        </Td>
                        <Td className="text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <Button
                              variant="outline"
                              className="text-xs py-1 px-2 h-7"
                              onClick={async () => {
                                setRefundCaseDetail({ open: true, loading: true, data: null });
                                try {
                                  const res: any = await getAdminRefundDetail(id);
                                  setRefundCaseDetail({ open: true, loading: false, data: res?.data ?? res });
                                } catch (e: any) {
                                  setRefundCaseDetail({ open: false, loading: false, data: null });
                                  alert(e?.message || 'Failed to load refund detail');
                                }
                              }}
                            >
                              Detail
                            </Button>
                            {isPending && (
                              <>
                                <Button
                                  variant="primary"
                                  className="text-xs py-1 px-2 h-7 bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white"
                                  onClick={() => setRefundActionModal({ id, action: 'approve' })}
                                >
                                  Approve
                                </Button>
                                <Button
                                  variant="danger"
                                  className="text-xs py-1 px-2 h-7"
                                  onClick={() => setRefundActionModal({ id, action: 'reject', reason: '' })}
                                >
                                  Reject
                                </Button>
                              </>
                            )}
                            <Button
                              variant="outline"
                              className="text-xs py-1 px-2 h-7"
                              onClick={() => setRefundActionModal({ id, action: 'reconcile', gatewayRef: r.gatewayReference || '' })}
                            >
                              Reconcile
                            </Button>
                          </div>
                        </Td>
                      </Tr>
                    );
                  })
                )}
              </Tbody>
            </Table>
            <Pagination
              page={refundPager.page}
              totalPages={refundPager.totalPages}
              totalItems={refundPager.totalItems}
              pageSize={refundPager.pageSize}
              startIdx={refundPager.startIdx}
              endIdx={refundPager.endIdx}
              onPageChange={refundPager.setPage}
              onPageSizeChange={refundPager.setPageSize}
              noun="refunds"
            />
            </>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'swaps_v4' && (
        <Card>
          <CardHeader>
            <CardTitle>Coach Swaps & Replacements ({v4Swaps.length})</CardTitle>
            <Button variant="outline" className="h-8 text-xs" onClick={() => loadV4Tab('swaps_v4')}>Refresh</Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {v4Loading ? (
              <TableSkeleton rows={5} cols={6} />
            ) : v4Swaps.length === 0 ? (
              <EmptyState icon={<UserCheck className="h-8 w-8 text-slate-300" />} title="No swap requests found" />
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>Swap ID</Th>
                    <Th>Session ID</Th>
                    <Th>Original Coach</Th>
                    <Th>Replacement</Th>
                    <Th>Status</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {v4Swaps.map((s: any, idx: number) => {
                    const id = String(s._id || s.id || idx);
                    return (
                      <Tr key={id}>
                        <Td className="font-mono text-xs text-slate-700">{id}</Td>
                        <Td className="font-mono text-xs text-slate-600">{s.sessionId || s.occurrenceId || '—'}</Td>
                        <Td className="text-xs text-slate-700">{s.originalCoach?.name || s.coachName || '—'}</Td>
                        <Td className="text-xs text-slate-700">{s.replacementCoach?.name || s.replacementCoachId || 'Unassigned'}</Td>
                        <Td><Badge className="badge-amber">{s.status || 'PENDING'}</Badge></Td>
                        <Td>
                          <div className="flex gap-1.5">
                            {(isSuperAdmin || hasPermission('v4_replacements_write')) && (
                              <Button variant="primary" className="h-7 text-[10px] px-2" onClick={() => handleOpenSwapCandidates(id)}>Assign</Button>
                            )}
                            {isSuperAdmin && (
                              <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                                try { await recheckAdminSwapV2(id); await loadV4Tab('swaps_v4'); }
                                catch (e: any) { alert(e?.message || 'Recheck failed'); }
                              }}>Recheck</Button>
                            )}
                            <Button variant="outline" className="h-7 text-[10px] px-2" onClick={() => handleViewSwapDecisions(id)}>Decisions</Button>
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
      )}

      {activeTab === 'disputes_v4' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Session Disputes ({v4Disputes.length})</CardTitle>
              <Button variant="outline" className="h-8 text-xs" onClick={() => loadV4Tab('disputes_v4')}>Refresh</Button>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              {v4Loading ? (
                <TableSkeleton rows={4} cols={5} />
              ) : v4Disputes.length === 0 ? (
                <EmptyState icon={<ShieldAlert className="h-8 w-8 text-slate-300" />} title="No disputes found" />
              ) : (
                <Table>
                  <Thead>
                    <Tr>
                      <Th>Dispute ID</Th>
                      <Th>Session ID</Th>
                      <Th>Reason</Th>
                      <Th>Status</Th>
                      <Th>Actions</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {v4Disputes.map((d: any, idx: number) => {
                      const id = String(d._id || d.id || idx);
                      const st = String(d.status || 'OPEN').toUpperCase();
                      return (
                        <Tr key={id}>
                          <Td className="font-mono text-xs text-slate-700">{id}</Td>
                          <Td className="font-mono text-xs text-slate-600">{d.sessionId || '—'}</Td>
                          <Td className="text-xs text-slate-600 max-w-[240px] truncate">{d.reason || '—'}</Td>
                          <Td><Badge className={st === 'RESOLVED' ? 'badge-green' : 'badge-amber'}>{st}</Badge></Td>
                          <Td>
                            {isSuperAdmin && st !== 'RESOLVED' && (
                              <div className="flex gap-1.5 flex-wrap">
                                <Button variant="primary" className="h-7 text-[10px] px-2" onClick={() => setV4ActionModal({ open: true, type: 'dispute', id, decision: 'EARNINGS_ALLOWED', reason: '', saving: false })}>Allow Earnings</Button>
                                <Button variant="outline" className="h-7 text-[10px] px-2" onClick={() => setV4ActionModal({ open: true, type: 'dispute', id, decision: 'REFUND_QUEUED', reason: '', saving: false })}>Queue Refund</Button>
                                <Button variant="danger" className="h-7 text-[10px] px-2" onClick={() => setV4ActionModal({ open: true, type: 'dispute', id, decision: 'COACH_ABSENCE_REFUND', reason: '', saving: false })}>Coach Absence Refund</Button>
                              </div>
                            )}
                          </Td>
                        </Tr>
                      );
                    })}
                  </Tbody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Checkout Reconciliation ({v4Recon.length})</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              {v4Loading ? (
                <TableSkeleton rows={4} cols={5} />
              ) : v4Recon.length === 0 ? (
                <EmptyState icon={<CreditCard className="h-8 w-8 text-slate-300" />} title="No reconciliation mismatches found" />
              ) : (
                <Table>
                  <Thead>
                    <Tr>
                      <Th>Record ID</Th>
                      <Th>Order / Payment ID</Th>
                      <Th>Amount</Th>
                      <Th>Status</Th>
                      <Th>Actions</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {v4Recon.map((r: any, idx: number) => {
                      const id = String(r._id || r.id || idx);
                      const amt = r.amountPaise ? `₹${(r.amountPaise / 100).toFixed(2)}` : r.amount ? `₹${r.amount}` : '—';
                      return (
                        <Tr key={id}>
                          <Td className="font-mono text-xs text-slate-700">{id}</Td>
                          <Td className="font-mono text-xs text-slate-600">{r.orderId || r.paymentId || '—'}</Td>
                          <Td className="text-xs font-semibold text-slate-900">{amt}</Td>
                          <Td><Badge className="badge-amber">{r.status || 'PENDING'}</Badge></Td>
                          <Td>
                            <Button variant="danger" className="h-7 text-[10px] px-2" onClick={() => setV4ActionModal({ open: true, type: 'recon_refund', id, decision: 'REFUND', reason: '', saving: false })}>Refund</Button>
                          </Td>
                        </Tr>
                      );
                    })}
                  </Tbody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'earnings' && (
        <Card>
          <CardHeader>
            <CardTitle>Earnings & Settlement Release ({v4Earnings.length})</CardTitle>
            <Button variant="outline" className="h-8 text-xs" onClick={() => loadV4Tab('earnings')}>Refresh</Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {v4Loading ? (
              <TableSkeleton rows={5} cols={6} />
            ) : v4Earnings.length === 0 ? (
              <EmptyState icon={<DollarSign className="h-8 w-8 text-slate-300" />} title="No earnings records found" />
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>Session / Earning ID</Th>
                    <Th>Coach</Th>
                    <Th>Net Amount</Th>
                    <Th>Status</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {v4Earnings.map((e: any, idx: number) => {
                    const id = String(e.sessionId || e._id || e.id || idx);
                    const amt = e.netPaise ? `₹${(e.netPaise / 100).toFixed(2)}` : e.amountPaise ? `₹${(e.amountPaise / 100).toFixed(2)}` : e.amount ? `₹${e.amount}` : '—';
                    const st = String(e.status || 'PENDING').toUpperCase();
                    return (
                      <Tr key={id}>
                        <Td className="font-mono text-xs text-slate-700">{id}</Td>
                        <Td className="text-xs text-slate-800">{e.coach?.name || e.coachName || coachMap[String(e.coachId || '')] || '—'}</Td>
                        <Td className="text-xs font-semibold text-emerald-700">{amt}</Td>
                        <Td><Badge className={st === 'RELEASED' || st === 'SETTLED' ? 'badge-green' : 'badge-amber'}>{st}</Badge></Td>
                        <Td>
                          <div className="flex gap-1.5">
                            {isSuperAdmin && (
                              <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                                try {
                                  const res: any = await getSessionSettlementV2(id);
                                  setV4DetailModal({ open: true, title: `Settlement Detail (${id})`, data: res?.data ?? res });
                                } catch (err: any) { alert(err?.message || 'Failed to load settlement'); }
                              }}>Detail</Button>
                            )}
                            {isSuperAdmin && st !== 'FUNDED' && st !== 'RELEASED' && st !== 'SETTLED' && (
                              <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                                try {
                                  await fundAdminEarningV2(id, { reason: 'Funded by super admin' });
                                  await loadV4Tab('earnings');
                                } catch (err: any) { alert(err?.message || 'Failed to fund earning'); }
                              }}>Fund</Button>
                            )}
                            {isSuperAdmin && st !== 'RELEASED' && st !== 'SETTLED' && (
                              <>
                                <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                                  try {
                                    await triggerSessionSettlementV2(id, { reason: 'Triggered by super admin' });
                                    await loadV4Tab('earnings');
                                  } catch (err: any) { alert(err?.message || 'Failed to trigger settlement'); }
                                }}>Trigger Settlement</Button>
                                <Button variant="primary" className="h-7 text-[10px] px-2" onClick={async () => {
                                  try {
                                    await releaseSessionSettlementV2(id, { reason: 'Released by admin' });
                                    await loadV4Tab('earnings');
                                  } catch (err: any) { alert(err?.message || 'Failed to release settlement'); }
                                }}>Release</Button>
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
      )}

      {activeTab === 'refunds_v4' && (
        <Card>
          <CardHeader>
            <CardTitle>Session Refunds ({v4Refunds.length})</CardTitle>
            <Button variant="outline" className="h-8 text-xs" onClick={() => loadV4Tab('refunds_v4')}>Refresh</Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {v4Loading ? (
              <TableSkeleton rows={5} cols={5} />
            ) : v4Refunds.length === 0 ? (
              <EmptyState icon={<RotateCcw className="h-8 w-8 text-slate-300" />} title="No refunds found" />
            ) : (
              <Table>
                <Thead>
                  <Tr>
                    <Th>Refund ID</Th>
                    <Th>Amount</Th>
                    <Th>Status</Th>
                    <Th>Provider Status</Th>
                    <Th>Review Required</Th>
                    <Th>Created</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {v4Refunds.map((r: any, idx: number) => {
                    const id = String(r._id || r.id || idx);
                    const amt = r.amountPaise ? `₹${(r.amountPaise / 100).toFixed(2)}` : r.amount ? `₹${r.amount}` : '—';
                    return (
                      <Tr key={id}>
                        <Td className="font-mono text-xs text-slate-700">{id}</Td>
                        <Td className="text-xs font-semibold text-slate-900">{amt}</Td>
                        <Td><Badge className="badge-blue">{r.status || 'REQUESTED'}</Badge></Td>
                        <Td className="text-xs text-slate-600">{r.providerStatus || '—'}</Td>
                        <Td><Badge className={r.reviewRequired ? 'badge-amber' : 'badge-gray'}>{r.reviewRequired ? 'Yes' : 'No'}</Badge></Td>
                        <Td className="text-xs text-slate-500">{r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'}</Td>
                        <Td>
                          <div className="flex gap-1.5">
                            <Button variant="outline" className="h-7 text-[10px] px-2" onClick={() => handleViewV4RefundDetail(id)}>Detail</Button>
                            <Button variant="primary" className="h-7 text-[10px] px-2" onClick={() => setV4ActionModal({ open: true, type: 'refund_v4', id, decision: 'RECONCILE', reason: '', saving: false })}>Reconcile</Button>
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
      )}

      <Modal open={v4DetailModal.open} onClose={() => setV4DetailModal({ open: false, title: '', data: null })} title={v4DetailModal.title}>
        <div className="space-y-4">
          <StructuredDataView data={v4DetailModal.data} />
          {isSuperAdmin && v4DetailModal.data?.invoiceId && (
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <Button variant="outline" className="h-8 text-xs" onClick={async () => {
                try {
                  const res: any = await getAdminInvoiceDetail(String(v4DetailModal.data.invoiceId));
                  setV4DetailModal({ open: true, title: `Original Invoice (${v4DetailModal.data.invoiceId})`, data: res?.data ?? res });
                } catch (e: any) { alert(e?.message || 'Failed to load original invoice'); }
              }}>View Original Invoice</Button>
              <Button variant="primary" className="h-8 text-xs" onClick={async () => {
                try {
                  const res: any = await downloadAdminInvoice(String(v4DetailModal.data.invoiceId));
                  const url = res?.data?.downloadUrl || res?.downloadUrl;
                  if (url) window.open(url, '_blank', 'noopener,noreferrer');
                  else alert('Invoice PDF is not ready yet.');
                } catch (e: any) { alert(e?.message || 'Failed to download invoice'); }
              }}>Download Invoice PDF</Button>
            </div>
          )}
        </div>
      </Modal>

      <Modal open={v4SwapModal.open} onClose={() => setV4SwapModal(prev => ({ ...prev, open: false }))} title="Assign Replacement Coach">
        <div className="flex flex-col gap-3">
          {v4SwapModal.candidates.length > 0 ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Eligible Candidate</label>
              <select
                className="w-full rounded-lg border border-slate-200 p-2 text-sm text-slate-800"
                value={v4SwapModal.coachId}
                onChange={e => setV4SwapModal(prev => ({ ...prev, coachId: e.target.value }))}
              >
                {v4SwapModal.candidates.map((c: any, i: number) => {
                  const cid = String(c._id || c.id || c.coachId || i);
                  return <option key={cid} value={cid}>{c.name || cid}</option>;
                })}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Replacement Coach ID</label>
              <input
                className="w-full rounded-lg border border-slate-200 p-2 text-sm text-slate-800"
                value={v4SwapModal.coachId}
                onChange={e => setV4SwapModal(prev => ({ ...prev, coachId: e.target.value }))}
                placeholder="Enter Coach ID"
              />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setV4SwapModal(prev => ({ ...prev, open: false }))} disabled={v4SwapModal.saving}>Cancel</Button>
            <Button variant="primary" onClick={handleAssignReplacement} disabled={v4SwapModal.saving}>
              {v4SwapModal.saving ? 'Assigning...' : 'Assign Coach'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={v4ActionModal.open}
        onClose={() => setV4ActionModal(prev => ({ ...prev, open: false }))}
        title={v4ActionModal.type === 'dispute' ? `Resolve Dispute (${v4ActionModal.decision})` : v4ActionModal.type === 'recon_refund' ? 'Refund Checkout Mismatch' : 'Reconcile Refund'}
      >
        <div className="flex flex-col gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reason *</label>
            <textarea
              className="w-full rounded-lg border border-slate-200 p-2.5 text-sm text-slate-800"
              rows={3}
              value={v4ActionModal.reason}
              onChange={e => setV4ActionModal(prev => ({ ...prev, reason: e.target.value }))}
              placeholder="Enter reason..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setV4ActionModal(prev => ({ ...prev, open: false }))} disabled={v4ActionModal.saving}>Cancel</Button>
            <Button variant="primary" onClick={handleV4ActionSubmit} disabled={v4ActionModal.saving}>
              {v4ActionModal.saving ? 'Submitting...' : 'Confirm'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={refundCaseDetail.open}
        onClose={() => setRefundCaseDetail({ open: false, loading: false, data: null })}
        title="Refund Case Detail"
        size="lg"
      >
        {refundCaseDetail.loading ? (
          <p className="text-xs text-slate-500 py-8 text-center">Loading refund detail...</p>
        ) : refundCaseDetail.data ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase text-slate-500">Status</p>
                <p className="font-bold text-slate-900 mt-0.5">{getRefundStatusLabel(refundCaseDetail.data.status)}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase text-slate-500">Provider Status</p>
                <p className="font-bold text-slate-900 mt-0.5">{refundCaseDetail.data.providerStatus || '—'}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase text-slate-500">Wallet Status</p>
                <p className="font-bold text-slate-900 mt-0.5">{refundCaseDetail.data.walletStatus || '—'}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase text-slate-500">Amount</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  ₹{refundCaseDetail.data.amountPaise ? (refundCaseDetail.data.amountPaise / 100).toFixed(2) : (refundCaseDetail.data.amount || 0)}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase text-slate-500">Provider Refund ID</p>
                <p className="font-mono text-slate-800 mt-0.5 truncate">{refundCaseDetail.data.providerRefundId || '—'}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase text-slate-500">Review Code</p>
                <p className="font-mono text-slate-800 mt-0.5">{refundCaseDetail.data.reviewCode || '—'}</p>
              </div>
            </div>

            {Array.isArray(refundCaseDetail.data.jobs) && refundCaseDetail.data.jobs.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-800">Notification / Webhook Jobs ({refundCaseDetail.data.jobs.length})</p>
                {refundCaseDetail.data.jobs.map((j: any, i: number) => {
                  const jid = String(j._id || j.id || i);
                  return (
                    <div key={jid} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                      <span className="truncate">{j.type || j.name || jid} · {j.status || 'PENDING'}</span>
                      {isSuperAdmin && (
                        <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                          if (!window.confirm('Retry this webhook/notification job?')) return;
                          try { await retryAdminRefundJob(jid); alert('Job retry queued.'); }
                          catch (e: any) { alert(e?.message || 'Retry failed'); }
                        }}>Retry Job</Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={createRefundModal.open}
        onClose={() => setCreateRefundModal({ open: false, sourceId: '', reason: '', saving: false })}
        title="Create Explicit Refund Case"
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Booking / Source ID *</label>
            <input
              className="w-full rounded-lg border border-slate-200 p-2 text-sm text-slate-800"
              value={createRefundModal.sourceId}
              onChange={e => setCreateRefundModal(prev => ({ ...prev, sourceId: e.target.value }))}
              placeholder="Enter Booking or Source ID"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reason *</label>
            <textarea
              className="w-full rounded-lg border border-slate-200 p-2 text-sm text-slate-800"
              rows={3}
              value={createRefundModal.reason}
              onChange={e => setCreateRefundModal(prev => ({ ...prev, reason: e.target.value }))}
              placeholder="Reason for creating refund review case"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateRefundModal({ open: false, sourceId: '', reason: '', saving: false })}>Cancel</Button>
            <Button variant="primary" disabled={createRefundModal.saving} onClick={async () => {
              if (!createRefundModal.sourceId.trim() || !createRefundModal.reason.trim()) {
                alert('Booking/Source ID and reason are required.');
                return;
              }
              try {
                setCreateRefundModal(prev => ({ ...prev, saving: true }));
                await createAdminRefund({ sourceType: refundSourceType, sourceId: createRefundModal.sourceId.trim(), reason: createRefundModal.reason.trim() });
                setCreateRefundModal({ open: false, sourceId: '', reason: '', saving: false });
                await loadRefunds();
              } catch (e: any) {
                alert(e?.message || 'Failed to create refund case');
                setCreateRefundModal(prev => ({ ...prev, saving: false }));
              }
            }}>{createRefundModal.saving ? 'Creating...' : 'Create Case'}</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={evidenceModalOpen}
        onClose={() => setEvidenceModalOpen(false)}
        title="Settlement Evidence Detail & Arbitration"
        size="lg"
      >
        {evidenceLoading ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-[#F05A22]" />
            Fetching settlement evidence records...
          </div>
        ) : !evidence ? (
          <div className="py-8 text-center text-slate-400 text-sm">
            No settlement evidence records available for this booking.
          </div>
        ) : (
          <div className="space-y-6">

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-3">
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Booking ID</span>
                  <p className="font-mono text-sm font-bold text-slate-900">#{evidence.bookingId || selectedDispute?.bookingId}</p>
                </div>
                {evidence.financialHold && (
                  <Badge className="bg-rose-500/10 text-rose-600 border border-rose-500/20">
                    <Lock className="h-3 w-3 mr-1" /> Financial Hold Active
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                  <p className="text-[11px] text-slate-500">Gross Paid</p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">₹{(evidence.grossPaid || 0).toLocaleString()}</p>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                  <p className="text-[11px] text-slate-500">Platform Commission</p>
                  <p className="text-base font-bold text-[#F05A22] mt-0.5">₹{(evidence.platformCommission || 0).toLocaleString()}</p>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                  <p className="text-[11px] text-slate-500">Coach Net Amount</p>
                  <p className="text-base font-bold text-emerald-600 mt-0.5">₹{(evidence.coachNetAmount || 0).toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#F05A22]" /> Attendance Timestamps & Verification
              </h4>
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 text-[11px] block">Check-in</span>
                  <span className="font-medium text-slate-800">
                    {evidence.attendanceTimestamps?.checkIn
                      ? new Date(evidence.attendanceTimestamps.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : 'Not recorded'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Check-out</span>
                  <span className="font-medium text-slate-800">
                    {evidence.attendanceTimestamps?.checkOut
                      ? new Date(evidence.attendanceTimestamps.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : 'Not recorded'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Duration</span>
                  <span className="font-medium text-slate-800">
                    {evidence.attendanceTimestamps?.durationMinutes ? `${evidence.attendanceTimestamps.durationMinutes} mins` : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">GPS / NFC Verified</span>
                  <span className={clsx("font-semibold", evidence.attendanceTimestamps?.verified ? "text-emerald-600" : "text-amber-600")}>
                    {evidence.attendanceTimestamps?.verified ? '✓ Verified' : '⚠ Unverified'}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" /> Customer Complaints & Claims
              </h4>
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2">
                {(!evidence.customerComplaints || evidence.customerComplaints.length === 0) ? (
                  <p className="text-xs text-slate-400 italic">No direct complaints registered by customer.</p>
                ) : (
                  evidence.customerComplaints.map((c, i) => (
                    <div key={i} className="text-xs border-l-2 border-amber-500 pl-3 py-1">
                      <p className="text-slate-800 leading-relaxed">{c.text}</p>
                      {c.submittedAt && (
                        <p className="text-[10px] text-slate-400 mt-1">Submitted: {new Date(c.submittedAt).toLocaleString()}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-blue-500" /> Coach Session Report
              </h4>
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2">
                {(!evidence.coachReports || evidence.coachReports.length === 0) ? (
                  <p className="text-xs text-slate-400 italic">No incident report filed by coach.</p>
                ) : (
                  evidence.coachReports.map((r, i) => (
                    <div key={i} className="text-xs border-l-2 border-blue-500 pl-3 py-1">
                      <p className="text-slate-800 leading-relaxed">{r.text}</p>
                      {r.submittedAt && (
                        <p className="text-[10px] text-slate-400 mt-1">Logged: {new Date(r.submittedAt).toLocaleString()}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-end gap-3">
              <Button
                variant="outline"
                className="w-full sm:w-auto text-xs"
                onClick={() => setEvidenceModalOpen(false)}
              >
                Close
              </Button>

              <Button
                variant="primary"
                className="w-full sm:w-auto text-xs bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white"
                onClick={() => setResolveActionModal({
                  bookingId: evidence.bookingId || selectedDispute?.bookingId || '',
                  action: 'RELEASE_TO_COACH',
                  reason: 'Evidence confirms coach attended and performed the scheduled session.',
                  policyReference: ''
                })}
              >
                <Check className="h-3.5 w-3.5 mr-1" />
                Release to Coach (₹{(evidence.coachNetAmount || 0).toLocaleString()})
              </Button>

              <Button
                variant="danger"
                className="w-full sm:w-auto text-xs bg-rose-600 hover:bg-rose-700 border-rose-600 text-white"
                onClick={() => setResolveActionModal({
                  bookingId: evidence.bookingId || selectedDispute?.bookingId || '',
                  action: 'REFUND_TO_CUSTOMER',
                  reason: 'Customer complaint verified via missing coach attendance timestamp.',
                  policyReference: 'SEC-4.2-NO-SHOW-POLICY'
                })}
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                Refund to Customer (₹{(evidence.grossPaid || 0).toLocaleString()})
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(resolveActionModal)}
        onClose={() => setResolveActionModal(null)}
        title={resolveActionModal?.action === 'RELEASE_TO_COACH' ? 'Arbitration: Release Payout to Coach' : 'Arbitration: Refund Customer'}
        size="md"
      >
        {resolveActionModal && (
          <div className="space-y-4">
            <div className={clsx(
              "p-3 rounded-xl border text-xs",
              resolveActionModal.action === 'RELEASE_TO_COACH'
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            )}>
              <p className="font-semibold mb-1">
                {resolveActionModal.action === 'RELEASE_TO_COACH'
                  ? 'Releasing payout to coach removes any financial holds and credits their wallet.'
                  : 'Refunding customer initiates a reverse charge on the gateway and debits the coach account.'}
              </p>
              <p>Booking ID: <span className="font-mono font-bold">#{resolveActionModal.bookingId}</span></p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Resolution Reason / Audit Note <span className="text-red-500">*</span>
              </label>
              <textarea
                value={resolveActionModal.reason}
                onChange={e => setResolveActionModal({ ...resolveActionModal, reason: e.target.value })}
                rows={3}
                className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#F05A22] text-slate-800"
                placeholder="Enter detailed reason for this arbitration ruling..."
                required
              />
            </div>

            {resolveActionModal.action === 'REFUND_TO_CUSTOMER' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Policy Reference / Terms Clause
                </label>
                <input
                  type="text"
                  value={resolveActionModal.policyReference}
                  onChange={e => setResolveActionModal({ ...resolveActionModal, policyReference: e.target.value })}
                  className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#F05A22] text-slate-800"
                  placeholder="e.g. SEC-4.2-NO-SHOW-POLICY"
                />
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
              <Button
                variant="outline"
                className="text-xs"
                onClick={() => setResolveActionModal(null)}
                disabled={resolving}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className={clsx(
                  "text-xs text-white",
                  resolveActionModal.action === 'RELEASE_TO_COACH'
                    ? "bg-emerald-600 hover:bg-emerald-700 border-emerald-600"
                    : "bg-rose-600 hover:bg-rose-700 border-rose-600"
                )}
                onClick={handleResolveDispute}
                disabled={resolving || !resolveActionModal.reason.trim()}
              >
                {resolving ? 'Executing resolution...' : 'Confirm Resolution'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(withdrawalActionModal)}
        onClose={() => setWithdrawalActionModal(null)}
        title={withdrawalActionModal?.action === 'approve' ? 'Approve Coach Payout' : 'Reject Coach Payout'}
        size="md"
      >
        {withdrawalActionModal && (
          <div className="space-y-4">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-1">
              <p>Coach: <span className="font-semibold text-slate-900">{withdrawalActionModal.coachName}</span></p>
              <p>Amount: <span className="font-bold text-slate-900">₹{(withdrawalActionModal.amount || 0).toLocaleString()}</span></p>
              <p className="text-[11px] text-slate-500">Action: <span className="font-semibold uppercase">{withdrawalActionModal.action}</span></p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Admin Remarks / Transaction Ref
              </label>
              <textarea
                value={withdrawalActionModal.remarks}
                onChange={e => setWithdrawalActionModal({ ...withdrawalActionModal, remarks: e.target.value })}
                rows={3}
                className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#F05A22] text-slate-800"
                placeholder="Enter remarks or bank transfer UTR number..."
              />
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
              <Button
                variant="outline"
                className="text-xs"
                onClick={() => setWithdrawalActionModal(null)}
                disabled={processingWithdrawal}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className={clsx(
                  "text-xs text-white",
                  withdrawalActionModal.action === 'approve'
                    ? "bg-emerald-600 hover:bg-emerald-700 border-emerald-600"
                    : "bg-rose-600 hover:bg-rose-700 border-rose-600"
                )}
                onClick={handleWithdrawalAction}
                disabled={processingWithdrawal}
              >
                {processingWithdrawal ? 'Processing...' : withdrawalActionModal.action === 'approve' ? 'Approve Payout' : 'Reject Payout'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(refundActionModal)}
        onClose={() => setRefundActionModal(null)}
        title={
          refundActionModal?.action === 'approve' ? 'Approve Refund' :
          refundActionModal?.action === 'reject' ? 'Reject Refund' : 'Reconcile Gateway Refund'
        }
        size="md"
      >
        {refundActionModal && (
          <div className="space-y-4">
            {refundActionModal.action === 'reconcile' ? (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Gateway Reference ID (Razorpay/Stripe) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={refundActionModal.gatewayRef || ''}
                    onChange={e => setRefundActionModal({ ...refundActionModal, gatewayRef: e.target.value })}
                    className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#F05A22] text-slate-800 font-mono"
                    placeholder="rfnd_1234567890..."
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Reconciliation Notes</label>
                  <textarea
                    value={refundActionModal.notes || ''}
                    onChange={e => setRefundActionModal({ ...refundActionModal, notes: e.target.value })}
                    rows={2}
                    className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#F05A22] text-slate-800"
                    placeholder="Optional settlement notes..."
                  />
                </div>
              </>
            ) : refundActionModal.action === 'reject' ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Rejection Reason</label>
                <textarea
                  value={refundActionModal.reason || ''}
                  onChange={e => setRefundActionModal({ ...refundActionModal, reason: e.target.value })}
                  rows={3}
                  className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#F05A22] text-slate-800"
                  placeholder="Reason for rejecting refund..."
                  required
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Approval Notes</label>
                <textarea
                  value={refundActionModal.notes || ''}
                  onChange={e => setRefundActionModal({ ...refundActionModal, notes: e.target.value })}
                  rows={2}
                  className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#F05A22] text-slate-800"
                  placeholder="Optional approval notes..."
                />
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
              <Button
                variant="outline"
                className="text-xs"
                onClick={() => setRefundActionModal(null)}
                disabled={processingRefund}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="text-xs text-white bg-[#F05A22] hover:bg-[#e04f18]"
                onClick={handleRefundAction}
                disabled={processingRefund || (refundActionModal.action === 'reconcile' && !refundActionModal.gatewayRef?.trim())}
              >
                {processingRefund ? 'Processing...' : 'Confirm'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {activeTab === 'direct_refunds' && isSuperAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Direct Refunds Queue ({v3Refunds.length})</CardTitle>
            <Button variant="outline" className="h-8 text-xs" onClick={async () => {
              setV3Loading(true);
              try { const res = await getRefundsV3(); setV3Refunds(extractDataList<any>(res)); } finally { setV3Loading(false); }
            }}>Refresh</Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {v3Loading ? <TableSkeleton rows={4} cols={5} /> : v3Refunds.length === 0 ? (
              <EmptyState icon={<RotateCcw className="h-8 w-8 text-slate-300" />} title="No direct refunds found" />
            ) : (
              <Table>
                <Thead><Tr><Th>Refund ID</Th><Th>Booking</Th><Th>Amount</Th><Th>Status</Th><Th className="text-right">Action</Th></Tr></Thead>
                <Tbody>
                  {v3Refunds.map((r: any, idx: number) => {
                    const rid = String(r._id || r.id || idx);
                    const amt = r.amountPaise ? Math.round(r.amountPaise / 100) : Number(r.amountInr || r.amount || 0);
                    return (
                      <Tr key={rid}>
                        <Td className="font-mono text-xs">#{rid.slice(-8)}</Td>
                        <Td className="font-mono text-xs">{String(r.bookingId || '—').slice(-8)}</Td>
                        <Td className="font-bold">₹{amt.toLocaleString()}</Td>
                        <Td><Badge className="badge-amber">{r.status || 'PENDING'}</Badge></Td>
                        <Td className="text-right pr-4">
                          <Button variant="outline" className="h-7 text-[11px]" onClick={() => setV3Modal({
                            kind: 'refund', id: rid, detail: r, action: 'APPROVE_REQUESTED', reason: '', amountPaise: '', paidAt: '', paymentReference: '', saving: false
                          })}>Reconcile</Button>
                        </Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'bank_review' && isSuperAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Coach Bank Account Verification ({v3Banks.length})</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg">
                {(['ALL', 'PENDING', 'VERIFIED', 'REJECTED'] as const).map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => { setBankStatusFilter(st); loadBankAccountsQueue(st); }}
                    className={clsx(
                      'px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer',
                      bankStatusFilter === st ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <Button variant="outline" className="h-8 text-xs" onClick={() => loadBankAccountsQueue()}>Refresh</Button>
            </div>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {v3Loading ? <TableSkeleton rows={4} cols={5} /> : v3Banks.length === 0 ? (
              <EmptyState icon={<Shield className="h-8 w-8 text-slate-300" />} title="No bank accounts in review queue" />
            ) : (
            <Table>
              <Thead><Tr><Th>Account Holder</Th><Th>Masked Account / IFSC</Th><Th>Status</Th><Th>Submitted</Th><Th className="text-right">Review</Th></Tr></Thead>
              <Tbody>
                {v3Banks.map((b: any, idx: number) => {
                  const bid = String(b._id || b.id || b.bankAccountId || idx);
                  const holder = b.accountHolder || b.accountHolderName || b.coachName || b.coach?.name || '—';
                  const last4 = b.lastFour || b.accountNumberLast4 || '';
                  const createdStr = b.createdAt ? new Date(b.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
                  return (
                    <Tr key={bid}>
                      <Td>
                        <p className="text-xs font-semibold text-slate-900">{holder}</p>
                        {b.coachName && b.coachName !== holder && <p className="text-[10px] text-slate-500">{b.coachName}</p>}
                      </Td>
                      <Td className="font-mono text-xs">{last4 ? `****${last4}` : (b.maskedAccountNumber || 'Masked')} · {b.ifsc || '—'}</Td>
                      <Td><Badge className={b.status === 'VERIFIED' ? 'badge-green' : b.status === 'REJECTED' ? 'badge-red' : 'badge-amber'}>{b.status || 'PENDING'}</Badge></Td>
                      <Td className="text-xs text-slate-500 whitespace-nowrap">{createdStr}</Td>
                      <Td className="text-right pr-4">
                        <Button variant="outline" className="h-7 text-[11px]" onClick={async () => {
                          setBankProofUrl('');
                          setBankProofError('');
                          try {
                            const detRes = await getBankAccountDetailV3(bid);
                            const det = detRes?.data || detRes;
                            setV3Modal({
                              kind: 'bank', id: bid, detail: det, action: 'VERIFIED', reason: '', amountPaise: '', paidAt: '', paymentReference: '', saving: false
                            });
                            const evRef = det?.evidenceReference || det?.proofKey || det?.documentKey || b?.evidenceReference || '';
                            if (evRef) {
                              setBankProofLoading(true);
                              try {
                                const mediaRes: any = await getMediaSignedUrl(String(evRef));
                                const signed = mediaRes?.url || mediaRes?.signedUrl || mediaRes?.data?.url || mediaRes?.data?.signedUrl || '';
                                if (signed) setBankProofUrl(signed);
                                else setBankProofError('Signed proof URL was not returned.');
                              } catch (mediaErr: any) {
                                setBankProofError(mediaErr?.message || 'Failed to load bank proof document.');
                              } finally {
                                setBankProofLoading(false);
                              }
                            }
                          } catch (e: any) { setV3Msg({ type: 'err', text: e?.message || 'Failed to load bank detail' }); }
                        }}>Inspect & Review</Button>
                      </Td>
                    </Tr>
                  );
                })}
              </Tbody>
            </Table>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'direct_withdrawals' && isSuperAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Direct Coaching Withdrawals ({v3Withdrawals.length})</CardTitle>
            <Button variant="outline" className="h-8 text-xs" onClick={async () => {
              setV3Loading(true);
              try { const res = await getWithdrawalsV3(); setV3Withdrawals(extractDataList<any>(res)); } finally { setV3Loading(false); }
            }}>Refresh</Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {v3Loading ? <TableSkeleton rows={4} cols={5} /> : v3Withdrawals.length === 0 ? (
              <EmptyState icon={<CreditCard className="h-8 w-8 text-slate-300" />} title="No direct withdrawals found" />
            ) : (
              <Table>
                <Thead><Tr><Th>Withdrawal ID</Th><Th>Coach</Th><Th>Amount</Th><Th>Status</Th><Th className="text-right">Decision</Th></Tr></Thead>
                <Tbody>
                  {v3Withdrawals.map((w: any, idx: number) => {
                    const wid = String(w._id || w.id || idx);
                    const amtPaise = Number(w.amountPaise || (w.amount ? w.amount * 100 : 0));
                    return (
                      <Tr key={wid}>
                        <Td className="font-mono text-xs">#{wid.slice(-8)}</Td>
                        <Td className="text-xs font-medium">{w.coachName || w.coach?.name || '—'}</Td>
                        <Td className="font-bold">₹{Math.round(amtPaise / 100).toLocaleString()}</Td>
                        <Td><Badge className={w.status === 'PAID' ? 'badge-green' : 'badge-amber'}>{w.status || 'PENDING'}</Badge></Td>
                        <Td className="text-right pr-4">
                          <Button variant="outline" className="h-7 text-[11px]" onClick={async () => {
                            try {
                              const det = await getWithdrawalDetailV3(wid);
                              setV3Modal({
                                kind: 'withdrawal', id: wid, detail: det?.data || det, action: 'APPROVE', reason: '', amountPaise: String(amtPaise || ''), paidAt: new Date().toISOString().slice(0, 16), paymentReference: '', saving: false
                              });
                            } catch (e: any) { setV3Msg({ type: 'err', text: e?.message || 'Failed to load withdrawal detail' }); }
                          }}>Decide</Button>
                        </Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'ops_reports' && isSuperAdmin && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Financial Policy & Readiness</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs">
                <p className="text-slate-500">Policy Status</p>
                <p className="font-bold text-slate-900 mt-0.5">{financialPolicy?.status || '—'}</p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs">
                <p className="text-slate-500">Statutory Invoices Enabled</p>
                <p className="font-bold text-slate-900 mt-0.5">{String(financialPolicy?.statutoryInvoicesEnabled ?? '—')}</p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs">
                <p className="text-slate-500">Live Activation Enabled</p>
                <p className="font-bold text-slate-900 mt-0.5">{String(financialPolicy?.liveActivationEnabled ?? '—')}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Operations Financial Report</CardTitle>
              <div className="flex items-center gap-2 flex-wrap">
                <input type="date" value={opsFrom} onChange={e => setOpsFrom(e.target.value)} className="h-8 rounded-lg border border-slate-200 px-2 text-xs" />
                <input type="date" value={opsTo} onChange={e => setOpsTo(e.target.value)} className="h-8 rounded-lg border border-slate-200 px-2 text-xs" />
                <input type="number" value={opsLimit} onChange={e => setOpsLimit(e.target.value)} className="h-8 w-16 rounded-lg border border-slate-200 px-2 text-xs" title="Limit" />
                <input type="number" value={opsOffset} onChange={e => setOpsOffset(e.target.value)} className="h-8 w-16 rounded-lg border border-slate-200 px-2 text-xs" title="Offset" />
                <Button variant="outline" className="h-8 text-xs" onClick={async () => {
                  setV3Loading(true);
                  try {
                    const opRes = await getOperationsReportV3({ from: opsFrom, to: opsTo, limit: opsLimit, offset: opsOffset });
                    setOpsReport(opRes?.data || opRes);
                  } catch (e: any) { setV3Msg({ type: 'err', text: e?.message || 'Failed to load report' }); }
                  finally { setV3Loading(false); }
                }}>Run Report</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {v3Loading ? <TableSkeleton rows={3} cols={4} /> : opsReport ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                    {[
                      { label: 'Collections', key: 'collectionsPaise', alt: 'collections' },
                      { label: 'Coaching Principal', key: 'coachingPrincipalPaise', alt: 'coachingPrincipal' },
                      { label: 'Commission', key: 'commissionPaise', alt: 'commission' },
                      { label: 'GST', key: 'gstPaise', alt: 'gst' },
                      { label: 'Gateway Fees', key: 'gatewayFeesPaise', alt: 'gatewayFees' },
                      { label: 'Refunds', key: 'refundsPaise', alt: 'refunds' },
                      { label: 'Payouts', key: 'payoutsPaise', alt: 'payouts' },
                    ].map(m => {
                      const summary = opsReport?.summary || opsReport?.totals || opsReport;
                      const paise = summary?.[m.key];
                      const val = typeof paise === 'number' ? Math.round(paise / 100) : Number(summary?.[m.alt] ?? 0);
                      return (
                        <div key={m.label} className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                          <p className="text-[10px] font-bold uppercase text-slate-500">{m.label}</p>
                          <p className="text-sm font-black text-slate-900 mt-1">₹{val.toLocaleString('en-IN')}</p>
                        </div>
                      );
                    })}
                  </div>
                  <StructuredDataView data={opsReport} />
                </>
              ) : (
                <p className="text-xs text-slate-500">Click Run Report to view separated collections, principal, commission, GST, gateway fees, refunds, and payouts.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Coach Financial Eligibility</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Coach ID *</label>
                <input value={eligCoachId} onChange={e => setEligCoachId(e.target.value)} placeholder="Coach ID" className="input-field text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Eligible</label>
                <select value={eligEnabled ? 'true' : 'false'} onChange={e => setEligEnabled(e.target.value === 'true')} className="input-field text-xs">
                  <option value="true">Eligible (Enabled)</option>
                  <option value="false">Ineligible (Disabled)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Reason *</label>
                <input value={eligReason} onChange={e => setEligReason(e.target.value)} placeholder="Reason..." className="input-field text-xs" />
              </div>
              <Button variant="primary" disabled={!eligCoachId.trim() || !eligReason.trim()} onClick={async () => {
                setV3Msg(null);
                try {
                  await updateCoachFinancialEligibilityV3(eligCoachId.trim(), { eligible: eligEnabled, reason: eligReason.trim() });
                  setV3Msg({ type: 'ok', text: `Updated financial eligibility for coach ${eligCoachId.trim()}.` });
                } catch (e: any) { setV3Msg({ type: 'err', text: e?.message || 'Failed to update financial eligibility' }); }
              }}>Update Eligibility</Button>
            </CardContent>
          </Card>
        </div>
      )}

      <Modal open={!!v3Modal} onClose={() => { setV3Modal(null); setBankProofUrl(''); setBankProofError(''); }} title={v3Modal?.kind === 'bank' ? 'Authorized Bank Account Review' : v3Modal?.kind === 'withdrawal' ? 'Withdrawal Decision' : 'Reconcile Direct Refund'} size="lg">
        {v3Modal && (
          <div className="space-y-4">
            <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 p-3 bg-slate-50">
              <StructuredDataView data={v3Modal.detail} />
            </div>

            {v3Modal.kind === 'bank' && (
              <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                <p className="text-xs font-bold text-slate-800">Bank Proof Document</p>
                {bankProofLoading ? (
                  <p className="text-xs text-slate-500">Loading signed proof document...</p>
                ) : bankProofError ? (
                  <p className="text-xs text-rose-600">{bankProofError}</p>
                ) : bankProofUrl ? (
                  <div className="space-y-2">
                    <img src={bankProofUrl} alt="Bank Proof" className="max-h-56 rounded-lg border border-slate-200 object-contain bg-slate-50" />
                    <div>
                      <a href={bankProofUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#F05A22] hover:underline">
                        Open Proof Document in New Tab ↗
                      </a>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No bank proof document reference attached.</p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {v3Modal.kind !== 'bank' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Action / Decision *</label>
                  <select className="input-field text-xs" value={v3Modal.action} onChange={e => setV3Modal(p => p ? { ...p, action: e.target.value } : null)}>
                    {v3Modal.kind === 'refund' && (
                      <>
                        <option value="APPROVE_REQUESTED">APPROVE_REQUESTED</option>
                        <option value="RECONCILE">RECONCILE</option>
                        <option value="RETRY_FAILED">RETRY_FAILED</option>
                      </>
                    )}
                    {v3Modal.kind === 'withdrawal' && (
                      <>
                        <option value="APPROVE">APPROVE</option>
                        <option value="PAID">PAID</option>
                      </>
                    )}
                  </select>
                </div>
              )}
              <div className={v3Modal.kind === 'bank' ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason *</label>
                <input className="input-field text-xs" value={v3Modal.reason} onChange={e => setV3Modal(p => p ? { ...p, reason: e.target.value } : null)} placeholder="Required reason..." />
              </div>
            </div>
            {v3Modal.kind === 'withdrawal' && v3Modal.action === 'PAID' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Amount (Paise) *</label>
                  <input type="number" className="input-field text-xs" value={v3Modal.amountPaise} onChange={e => setV3Modal(p => p ? { ...p, amountPaise: e.target.value } : null)} placeholder="100000" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Paid At (ISO-8601) *</label>
                  <input type="datetime-local" className="input-field text-xs" value={v3Modal.paidAt} onChange={e => setV3Modal(p => p ? { ...p, paidAt: e.target.value } : null)} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Payment Reference *</label>
                  <input className="input-field text-xs" value={v3Modal.paymentReference} onChange={e => setV3Modal(p => p ? { ...p, paymentReference: e.target.value } : null)} placeholder="UTR / Ref ID" />
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 flex-wrap">
              <Button variant="outline" onClick={() => { setV3Modal(null); setBankProofUrl(''); setBankProofError(''); }} disabled={v3Modal.saving}>Cancel</Button>
              {v3Modal.kind === 'bank' ? (
                <>
                  <Button
                    variant="danger"
                    disabled={v3Modal.saving || !v3Modal.reason.trim()}
                    onClick={async () => {
                      setV3Modal(p => p ? { ...p, saving: true } : null);
                      setV3Msg(null);
                      try {
                        await reviewBankAccountV3(v3Modal.id, { decision: 'REJECTED', reason: v3Modal.reason.trim() });
                        setV3Msg({ type: 'ok', text: 'Bank account marked REJECTED.' });
                        const listRes = await getBankAccountsV3();
                        setV3Banks(extractDataList<any>(listRes));
                        setV3Modal(null);
                        setBankProofUrl('');
                      } catch (e: any) {
                        if (e?.status === 409) {
                          const [detRes, listRes] = await Promise.all([
                            getBankAccountDetailV3(v3Modal.id).catch(() => null),
                            getBankAccountsV3().catch(() => null),
                          ]);
                          if (listRes) setV3Banks(extractDataList<any>(listRes));
                          if (detRes) setV3Modal(p => p ? { ...p, detail: detRes?.data || detRes, saving: false } : null);
                          else setV3Modal(p => p ? { ...p, saving: false } : null);
                          setV3Msg({ type: 'err', text: 'Bank submission state changed (409). Reloaded latest submission—please review before retrying.' });
                          return;
                        }
                        setV3Msg({ type: 'err', text: e?.message || 'Reject failed' });
                        setV3Modal(p => p ? { ...p, saving: false } : null);
                      }
                    }}
                  >
                    {v3Modal.saving ? 'Submitting...' : 'Reject'}
                  </Button>
                  <Button
                    variant="primary"
                    disabled={v3Modal.saving || !v3Modal.reason.trim()}
                    onClick={async () => {
                      setV3Modal(p => p ? { ...p, saving: true } : null);
                      setV3Msg(null);
                      try {
                        await reviewBankAccountV3(v3Modal.id, { decision: 'VERIFIED', reason: v3Modal.reason.trim() });
                        setV3Msg({ type: 'ok', text: 'Bank account marked VERIFIED.' });
                        const listRes = await getBankAccountsV3();
                        setV3Banks(extractDataList<any>(listRes));
                        setV3Modal(null);
                        setBankProofUrl('');
                      } catch (e: any) {
                        if (e?.status === 409) {
                          const [detRes, listRes] = await Promise.all([
                            getBankAccountDetailV3(v3Modal.id).catch(() => null),
                            getBankAccountsV3().catch(() => null),
                          ]);
                          if (listRes) setV3Banks(extractDataList<any>(listRes));
                          if (detRes) setV3Modal(p => p ? { ...p, detail: detRes?.data || detRes, saving: false } : null);
                          else setV3Modal(p => p ? { ...p, saving: false } : null);
                          setV3Msg({ type: 'err', text: 'Bank submission state changed (409). Reloaded latest submission—please review before retrying.' });
                          return;
                        }
                        setV3Msg({ type: 'err', text: e?.message || 'Verify failed' });
                        setV3Modal(p => p ? { ...p, saving: false } : null);
                      }
                    }}
                  >
                    {v3Modal.saving ? 'Submitting...' : 'Verify (Approve)'}
                  </Button>
                </>
              ) : (
                <Button
                  variant="primary"
                  disabled={v3Modal.saving || !v3Modal.reason.trim() || (v3Modal.kind === 'withdrawal' && v3Modal.action === 'PAID' && (!v3Modal.amountPaise || !v3Modal.paymentReference.trim()))}
                  onClick={async () => {
                    setV3Modal(p => p ? { ...p, saving: true } : null);
                    setV3Msg(null);
                    try {
                      if (v3Modal.kind === 'refund') {
                        const res: any = await reconcileRefundV3(v3Modal.id, { action: v3Modal.action as any, reason: v3Modal.reason.trim() });
                        const ongoing = res?.status === 202 || res?.ongoing || /ongoing|queued|processing/i.test(String(res?.message || ''));
                        setV3Msg({ type: 'ok', text: ongoing ? 'Refund reconciliation is ongoing (HTTP 202). Refresh shortly for final status.' : 'Refund reconciled.' });
                        const listRes = await getRefundsV3();
                        setV3Refunds(extractDataList<any>(listRes));
                      } else if (v3Modal.kind === 'withdrawal') {
                        await decideWithdrawalV3(v3Modal.id, v3Modal.action === 'PAID'
                          ? {
                              action: 'PAID',
                              reason: v3Modal.reason.trim(),
                              amountPaise: Number(v3Modal.amountPaise),
                              paidAt: new Date(v3Modal.paidAt).toISOString(),
                              paymentReference: v3Modal.paymentReference.trim(),
                            }
                          : { action: 'APPROVE', reason: v3Modal.reason.trim() }
                        );
                        setV3Msg({ type: 'ok', text: `Withdrawal ${v3Modal.action} recorded.` });
                        const listRes = await getWithdrawalsV3();
                        setV3Withdrawals(extractDataList<any>(listRes));
                      }
                      setV3Modal(null);
                    } catch (e: any) {
                      setV3Msg({ type: 'err', text: e?.message || 'Action failed' });
                      setV3Modal(p => p ? { ...p, saving: false } : null);
                    }
                  }}
                >
                  {v3Modal.saving ? 'Submitting...' : 'Submit'}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

