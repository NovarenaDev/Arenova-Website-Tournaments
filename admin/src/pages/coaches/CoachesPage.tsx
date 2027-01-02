import React, { useState, useEffect, useCallback } from 'react';
import {
  Star, CheckCircle, XCircle, Clock, ChevronDown, ChevronUp,
  Ban, Trash2, Phone, Mail, Award, RotateCw, Edit2, Coins, RotateCcw,
  ChevronRight, Upload, FileText, ExternalLink, Lock, MapPin
} from 'lucide-react';
import {
  Card, CardHeader, CardTitle, CardContent, Badge, Avatar, Button,
  SearchBar, FilterPill, StatCard, Table, Thead, Tbody, Th, Td, Tr,
  EmptyState, ConfirmDialog, Modal, Input, Pagination, usePagination, TableSkeleton, StructuredDataView
} from '../../components/ui';
import {
  getAdminCoaches, getAdminCoach, approveKyc, updateCoachPricing,
  rejectKyc, banCoach, deleteAdminCoach, uploadImage, updateAdminCoach,
  getMediaSignedUrl, withAdminDocToken, extractDataList,
  getAdminBaseChanges, reviewAdminBaseChange,
  getCoachEmploymentV2, updateCoachEmploymentV2, getCoachAvailabilityV2,
  getAdminLeavesV2, getAdminLeaveAffectedWorkV2, reviewAdminLeaveV2,
  getAdminPayrollsV2, createAdminPayrollV2, calculateAdminPayrollV2,
  approveAdminPayrollV2, recordAdminPayrollPaymentV2, closeAdminPayrollV2,
  getAdminCancellationsV2, reviewAdminCancellationV2, adjustAdminCancellationV2,
  getAdminPayrollAdjustmentsV2, reviewAdminPayrollAdjustmentV2,
  getAdminCoachingSessionsV2, cancelAdminSessionV2, getAdminSwapsV2,
  getAdminHolidaysV2, createAdminHolidayV2, deleteAdminHolidayV2, disableAdminHolidayV2,
  getAdminWorkPoliciesV2, updateAdminWorkPoliciesV2,
  updateCoachFinancialEligibilityV3, getSports,
  getBankAccountsV3, getBankAccountDetailV3, reviewBankAccountV3,
  getAdminOvertimeV2, createAdminOvertimeV2, reviewAdminOvertimeV2
} from '../../api';
import { useAuth } from '../../contexts/AuthContext';
import type { Coach } from '../../types';

if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem('arenova_coach_overrides');
  } catch {

  }
}

const KYC_MAP: Record<string, string> = {
  approved: 'badge-green',
  pending: 'badge-amber',
  rejected: 'badge-red',
  under_review: 'badge-blue'
};

const FILTERS = ['All', 'Pending Review', 'Active', 'Banned', 'Rejected'];

function fmt(n?: number) {
  if (n === undefined || n === null) return '₹0';
  return '₹' + n.toLocaleString('en-IN');
}

const resolveCoachKyc = (c: any): string => {
  const candidates = [
    c?.kycStatus,
    typeof c?.kyc === 'object' ? c?.kyc?.status : c?.kyc,
    c?.profile?.kycStatus,
    typeof c?.profile?.kyc === 'object' ? c?.profile?.kyc?.status : c?.profile?.kyc,
  ];
  const found = candidates.find(v => typeof v === 'string' && v.trim() !== '');
  return String(found || 'pending').toLowerCase().trim();
};

const getInitials = (name?: string) => {
  if (!name) return 'U';
  return name.trim().split(/\s+/).map(n => n[0] || '').join('').slice(0, 2).toUpperCase() || 'U';
};

const getCoachPhone = (c: any): string => {
  const raw =
    c?.phone ||
    c?.phoneNumber ||
    c?.mobile ||
    c?.mobileNumber ||
    c?.contact ||
    c?.contactNumber ||
    c?.phone_number ||
    c?.contact_number ||
    c?.user?.phone ||
    c?.user?.phoneNumber ||
    c?.user?.mobile ||
    c?.userId?.phone ||
    c?.profile?.phone ||
    c?.profile?.phoneNumber ||
    c?.profile?.mobile ||
    c?.onboarding?.phone ||
    c?.address?.phone ||
    c?.professionalDetails?.phone ||
    c?.whatsapp ||
    '';
  return raw !== undefined && raw !== null ? String(raw).trim() : '';
};

const getCoachEmail = (c: any): string => {
  if (!c) return '';
  const candidates = [
    c?.email,
    c?.emailId,
    c?.email_id,
    c?.mailId,
    c?.mail_id,
    c?.mail,
    c?.coachEmail,
    c?.contactEmail,
    c?.loginEmail,
    c?.emailAddress,
    c?.registeredEmail,
    c?.personalEmail,
    c?.officialEmail,
    c?.workEmail,
    c?.user?.email,
    c?.user?.emailId,
    c?.user?.email_id,
    c?.user?.mailId,
    c?.user?.mail,
    c?.user?.emailAddress,
    c?.userId?.email,
    c?.userId?.emailId,
    c?.userId?.mailId,
    c?.profile?.email,
    c?.profile?.emailId,
    c?.profile?.mailId,
    c?.profile?.mail,
    c?.profile?.user?.email,
    c?.profile?.user?.emailId,
    c?.profile?.userId?.email,
    c?.profile?.userId?.emailId,
    c?.profile?.contactEmail,
    c?.onboarding?.email,
    c?.onboarding?.emailId,
    c?.onboarding?.mailId,
    c?.onboarding?.mail,
    c?.onboarding?.coachEmail,
    c?.onboarding?.contactEmail,
    c?.onboarding?.user?.email,
    c?.onboarding?.user?.emailId,
    c?.onboarding?.personalDetails?.email,
    c?.onboarding?.personalDetails?.emailId,
    c?.onboarding?.coachDetails?.email,
    c?.onboarding?.coachDetails?.emailId,
    c?.onboardingData?.email,
    c?.onboardingData?.emailId,
    c?.onboardingData?.mailId,
    c?.onboardingData?.mail,
    c?.onboardingData?.coachEmail,
    c?.onboardingData?.contactEmail,
    c?.onboardingDetails?.email,
    c?.onboardingDetails?.emailId,
    c?.onboardingDetails?.mailId,
    c?.onboardingDetails?.mail,
    c?.onboardData?.email,
    c?.onboardData?.emailId,
    c?.onboardData?.mailId,
    c?.kyc?.email,
    c?.kyc?.emailId,
    c?.kyc?.mailId,
    c?.kyc?.mail,
    c?.kycDetails?.email,
    c?.kycDetails?.emailId,
    c?.kycDetails?.mailId,
    c?.kycData?.email,
    c?.kycData?.emailId,
    c?.personalDetails?.email,
    c?.personalDetails?.emailId,
    c?.personalDetails?.mailId,
    c?.personalInfo?.email,
    c?.personalInfo?.emailId,
    c?.personalInfo?.mailId,
    c?.coachDetails?.email,
    c?.coachDetails?.emailId,
    c?.coachDetails?.mailId,
    c?.application?.email,
    c?.application?.emailId,
    c?.application?.mailId,
    c?.applicationDetails?.email,
    c?.applicationDetails?.emailId,
    c?.contactDetails?.email,
    c?.contactDetails?.emailId,
    c?.contactInfo?.email,
    c?.contactInfo?.emailId,
    c?.contact?.email,
    c?.contact?.emailId,
    c?.account?.email,
    c?.account?.emailId,
    c?.auth?.email,
    c?.auth?.emailId,
    c?.details?.email,
    c?.details?.emailId,
    c?.details?.mailId,
    c?.documents?.email,
    c?.documents?.emailId,
    c?.bankDetails?.email,
    c?.bankDetails?.emailId,
    c?.professionalDetails?.email,
    c?.professionalDetails?.emailId,
  ];

  for (const val of candidates) {
    if (val && typeof val === 'string' && val.trim().length > 4 && val.includes('@')) {
      const clean = val.trim().toLowerCase();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {

        if (!clean.endsWith('@example.com') && !clean.endsWith('@test.com') && !clean.includes('example.com') && !clean.includes('noreply')) {
          return clean;
        }
      }
    }
  }

  return '';
};

const getCoachIndPrice = (c: any): number => {

  const candidates = [
    c?.individualPrice,
    c?.pricing?.individualPrice,
    c?.profile?.individualPrice,
    c?.pricing?.individual,
    c?.sessionFee,
    c?.individualFee,
    c?.price,
    c?.fee,
    c?.requestedIndividualPrice,
    c?.profile?.requestedIndividualPrice,
    c?.pricing?.requestedIndividualPrice,
    c?.requestedIndividualFee,
  ];

  for (const val of candidates) {
    if (val !== undefined && val !== null && val !== '') {
      const num = Number(val);
      if (!isNaN(num) && num > 0) return num;
    }
  }
  for (const val of candidates) {
    if (val !== undefined && val !== null && val !== '') {
      const num = Number(val);
      if (!isNaN(num)) return num;
    }
  }
  return 0;
};

const getCoachGrpPrice = (c: any): number => {

  const candidates = [
    c?.groupPricePerPerson,
    c?.pricing?.groupPricePerPerson,
    c?.profile?.groupPricePerPerson,
    c?.pricing?.group,
    c?.groupPrice,
    c?.groupFee,
    c?.requestedGroupPricePerPerson,
    c?.profile?.requestedGroupPricePerPerson,
    c?.pricing?.requestedGroupPricePerPerson,
    c?.requestedGroupPrice,
    c?.requestedGroupFee,
  ];

  for (const val of candidates) {
    if (val !== undefined && val !== null && val !== '') {
      const num = Number(val);
      if (!isNaN(num) && num > 0) return num;
    }
  }
  for (const val of candidates) {
    if (val !== undefined && val !== null && val !== '') {
      const num = Number(val);
      if (!isNaN(num)) return num;
    }
  }
  return 0;
};

const getCoachRequestedIndPrice = (c: any): number => {
  const candidates = [
    c?.requestedIndividualPrice,
    c?.profile?.requestedIndividualPrice,
    c?.pricing?.requestedIndividualPrice,
    c?.requestedIndividualFee,
    c?.onboarding?.requestedIndividualPrice,
  ];
  for (const val of candidates) {
    if (val !== undefined && val !== null && val !== '') {
      const num = Number(val);
      if (!isNaN(num) && num > 0) return num;
    }
  }
  return 0;
};

const getCoachRequestedGrpPrice = (c: any): number => {
  const candidates = [
    c?.requestedGroupPricePerPerson,
    c?.profile?.requestedGroupPricePerPerson,
    c?.pricing?.requestedGroupPricePerPerson,
    c?.requestedGroupPrice,
    c?.requestedGroupFee,
    c?.onboarding?.requestedGroupPricePerPerson,
  ];
  for (const val of candidates) {
    if (val !== undefined && val !== null && val !== '') {
      const num = Number(val);
      if (!isNaN(num) && num > 0) return num;
    }
  }
  return 0;
};

const getCoachKycDocuments = (c: any): Array<{ label: string; url: string; publicId?: string; isImage: boolean }> => {
  if (!c) return [];
  const results: Array<{ label: string; url: string; publicId?: string; isImage: boolean }> = [];
  const seenKeys = new Set<string>();

  const checkIsImage = (url: string, label: string) => {
    if (/\.(jpe?g|png|gif|webp|bmp|svg)(\?.*)?$/i.test(url)) return true;
    if (/avatar|photo|selfie|image|pic/i.test(label) && !/\.pdf(\?.*)?$/i.test(url)) return true;
    return false;
  };

  const addItem = (label: string, val: any) => {
    if (!val) return;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed || seenKeys.has(trimmed)) return;

      if (trimmed.includes('@') && !trimmed.includes('/')) return;
      if (/^[\d\s+\-()]+$/.test(trimmed)) return;
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/') || trimmed.includes('/')) {
        seenKeys.add(trimmed);
        const isRawKey = !trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('/') && !trimmed.startsWith('data:') && !trimmed.startsWith('blob:');
        results.push({ label, url: trimmed, ...(isRawKey ? { publicId: trimmed } : {}), isImage: checkIsImage(trimmed, label) });
      }
      return;
    }
    if (Array.isArray(val)) {
      val.forEach((item, idx) => addItem(`${label} #${idx + 1}`, item));
      return;
    }
    if (typeof val === 'object') {
      const publicId = val.publicId || val.s3Key || val.key;
      const urlCandidate = val.url || val.fileUrl || val.documentUrl || val.docUrl || val.uri || val.path || publicId;
      if ((typeof urlCandidate === 'string' && urlCandidate.trim()) || (typeof publicId === 'string' && publicId.trim())) {
        const niceLabel = val.label || val.name || val.title || val.documentType || val.type || label;
        const cleanUrl = typeof urlCandidate === 'string' ? urlCandidate.trim() : String(publicId).trim();
        const cleanPid = typeof publicId === 'string' && publicId.trim() ? publicId.trim() : undefined;
        const dedupeKey = cleanPid || cleanUrl;
        if (!seenKeys.has(dedupeKey)) {
          seenKeys.add(dedupeKey);
          results.push({ label: niceLabel, url: cleanUrl, publicId: cleanPid, isImage: checkIsImage(cleanUrl, niceLabel) });
        }
      } else {
        Object.entries(val).forEach(([k, v]) => {
          if (['email', 'emailId', 'mailId', 'phone', 'phoneNumber', 'status', 'kycStatus', 'note', 'reason'].includes(k)) return;
          const formattedKey = k.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, s => s.toUpperCase());
          addItem(formattedKey, v);
        });
      }
    }
  };

  addItem('KYC Documents', c.documents);
  addItem('KYC Files', c.kycDocuments || c.kycFiles);
  addItem('Certificates', c.certificates || c.certification || c.certifications);
  addItem('ID Proof', c.idProof || c.aadhaar || c.aadhar || c.pan || c.governmentId || c.nationalId);
  addItem('KYC Details', c.kycDetails || c.kycData || (typeof c.kyc === 'object' ? c.kyc : null));
  addItem('Profile Documents', c.profile?.documents || c.profile?.kycDocuments || c.profile?.certificates);
  addItem('Profile Photo / Avatar', c.avatar || c.profileImage || c.photo);

  return results;
};

const extractMediaKey = (doc: { url: string; publicId?: string }): string | null => {
  if (doc.publicId) return doc.publicId;
  const u = doc.url || '';
  if (!u) return null;
  if (!u.startsWith('http://') && !u.startsWith('https://') && !u.startsWith('/') && !u.startsWith('data:') && !u.startsWith('blob:')) {
    return u;
  }
  try {
    const parsed = new URL(u, 'https://api.getarenova.com');
    const qKey = parsed.searchParams.get('key');
    if (qKey) return qKey;
    if (parsed.pathname.includes('/api/media/') && !parsed.pathname.endsWith('/signed-url')) {
      return decodeURIComponent(parsed.pathname.replace(/^.*\/api\/media\//, ''));
    }
  } catch {}
  return null;
};

const openKycDocument = async (docOrUrl: { url: string; publicId?: string } | string) => {
  const doc = typeof docOrUrl === 'string' ? { url: docOrUrl } : docOrUrl;
  if (!doc?.url && !doc?.publicId) return;

  const mediaKey = extractMediaKey(doc);
  if (mediaKey) {
    try {
      const res = await getMediaSignedUrl(mediaKey);
      const signedUrl = res?.url || res?.data?.url || res?.signedUrl;
      if (signedUrl) {
        window.open(signedUrl, '_blank', 'noopener,noreferrer');
      } else {
        alert('Could not resolve a viewable URL for this file.');
      }
    } catch (err: any) {
      alert(err?.message || 'Failed to open protected document.');
    }
    return;
  }

  window.open(withAdminDocToken(doc.url), '_blank', 'noopener,noreferrer');
};

function KycThumb({ url, publicId, label, isImage, variant = 'small' }: { url: string; publicId?: string; label: string; isImage: boolean; variant?: 'small' | 'card' }) {
  const [resolvedUrl, setResolvedUrl] = useState<string>('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    if ((!url && !publicId) || !isImage) {
      setResolvedUrl('');
      return;
    }

    const mediaKey = extractMediaKey({ url, publicId });
    if (mediaKey) {
      getMediaSignedUrl(mediaKey)
        .then(res => {
          if (!active) return;
          const signed = res?.url || res?.data?.url || res?.signedUrl;
          setResolvedUrl(signed || '');
        })
        .catch(() => {
          if (active) setFailed(true);
        });
    } else {
      setResolvedUrl(withAdminDocToken(url));
    }
    return () => { active = false; };
  }, [url, publicId, isImage]);

  if (variant === 'card') {
    if (!isImage || failed || !resolvedUrl) {
      return (
        <div className="aspect-video w-full rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center text-slate-400">
          <FileText className="h-8 w-8 text-[#F05A22] mb-1" />
          <span className="text-[11px] font-medium text-slate-500">Document File</span>
        </div>
      );
    }
    return (
      <div className="aspect-video w-full rounded-xl overflow-hidden bg-white border border-slate-200">
        <img
          src={resolvedUrl}
          alt={label}
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (!isImage || failed || !resolvedUrl) {
    return (
      <div className="h-8 w-8 rounded bg-orange-50 text-[#F05A22] flex items-center justify-center flex-shrink-0">
        <FileText className="h-4 w-4" />
      </div>
    );
  }
  return (
    <img
      src={resolvedUrl}
      alt={label}
      onError={() => setFailed(true)}
      className="h-8 w-8 rounded object-cover border border-slate-200 flex-shrink-0"
    />
  );
}

export default function CoachesPage() {
  const { can, isSuperAdmin } = useAuth();
  const [coaches, setCoaches]         = useState<Coach[]>([]);
  const [applications, setApps]       = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState('');
  const [filter, setFilter]           = useState('All');
  const [todayOnly, setTodayOnly]     = useState(false);
  const [expanded, setExpanded]       = useState<string | null>(null);

  const [approveModal, setApproveModal] = useState<{
    id: string;
    name: string;
    kyc: string;
    phone: string;
    email: string;
    individualPrice: string;
    groupPricePerPerson: string;
    requestedIndividualPrice: number;
    requestedGroupPricePerPerson: number;
    financialEligibilityStatus?: string;
    financialOnboarding?: any;
    financialConsentId?: string;
    documents: Array<{ label: string; url: string; publicId?: string; isImage: boolean }>;
  } | null>(null);
  const [actionCoachDetail, setActionCoachDetail] = useState<any>(null);
  const [actionCoachEmployment, setActionCoachEmployment] = useState<any[]>([]);
  const [coachModalTab, setCoachModalTab] = useState<'overview' | 'financial' | 'bank'>('overview');
  const [coachBankList, setCoachBankList] = useState<any[]>([]);
  const [coachBankLoading, setCoachBankLoading] = useState(false);
  const [coachBankSelected, setCoachBankSelected] = useState<any>(null);
  const [coachBankProofUrl, setCoachBankProofUrl] = useState('');
  const [coachBankProofErr, setCoachBankProofErr] = useState('');
  const [coachBankReason, setCoachBankReason] = useState('');
  const [coachBankMsg, setCoachBankMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [coachBankBusy, setCoachBankBusy] = useState(false);
  const [inlineFinForm, setInlineFinForm] = useState<{
    status: 'ELIGIBLE_LIVE' | 'BLOCKED';
    reference: string;
    stateCode: string;
    supplierName: string;
    supplierAddress: string;
    supplierGstin: string;
    saving: boolean;
    msg: { type: 'ok' | 'err'; text: string } | null;
  }>({
    status: 'ELIGIBLE_LIVE',
    reference: '',
    stateCode: '36',
    supplierName: '',
    supplierAddress: '',
    supplierGstin: '',
    saving: false,
    msg: null,
  });
  const [activeSportsList, setActiveSportsList] = useState<string[]>([]);
  const [sportsModal, setSportsModal] = useState<{
    coachId: string;
    coachName: string;
    selectedSports: string[];
    individualPrice: string;
    groupPricePerPerson: string;
    saving: boolean;
    error: string;
  } | null>(null);
  const [empSavedMsg, setEmpSavedMsg] = useState('');
  const [finEligModal, setFinEligModal] = useState<{
    coachId: string;
    coachName: string;
    status: 'ELIGIBLE_LIVE' | 'BLOCKED';
    reference: string;
    stateCode: string;
    supplierName: string;
    supplierAddress: string;
    supplierGstin: string;
    saving: boolean;
    error: string;
  } | null>(null);
  const [approveErrors, setApproveErrors] = useState<{ individualPrice?: string; groupPricePerPerson?: string; submit?: string }>({});
  const [approving, setApproving] = useState(false);
  const [baseChangeInfo, setBaseChangeInfo] = useState<{
    id: string;
    status: string;
    lat?: number;
    lng?: number;
    prevLat?: number;
    prevLng?: number;
    reason?: string;
  } | null>(null);
  const [baseLoading, setBaseLoading] = useState(false);
  const [baseReason, setBaseReason] = useState('Registered coaching pin verified');
  const [baseBusy, setBaseBusy] = useState(false);

  const [pricingModal, setPricingModal] = useState<{
    id: string;
    name: string;
    individualPrice: string;
    groupPricePerPerson: string;
    requestedIndividualPrice: number;
    requestedGroupPricePerPerson: number;
  } | null>(null);
  const [pricingErrors, setPricingErrors] = useState<{ individualPrice?: string; groupPricePerPerson?: string }>({});
  const [savingPricing, setSavingPricing] = useState(false);

  const [docsModal, setDocsModal] = useState<{ id?: string; name: string; documents: Array<{ label: string; url: string; publicId?: string; isImage: boolean }> } | null>(null);

  const [rejectModal, setRejectModal] = useState<{ id: string; name: string; reason: string } | null>(null);
  const [banModal, setBanModal]       = useState<{ id: string; name: string; reason: string } | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ id: string; name: string; coach?: any } | null>(null);
  const [deleteChecks, setDeleteChecks] = useState<{ loading: boolean; sessions: any[]; leaves: any[]; swaps: any[]; employment: any[]; payrolls: any[]; error: string; deleting: boolean }>({
    loading: false, sessions: [], leaves: [], swaps: [], employment: [], payrolls: [], error: '', deleting: false
  });

  const [avatarUpload, setAvatarUpload] = useState<{ coachId: string; coachName: string } | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');

  const [actionCoach, setActionCoach] = useState<any | null>(null);
  const parseEmploymentList = useCallback((res: any): any[] => {
    const raw = res?.data ?? res;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.records)) return raw.records;
    if (Array.isArray(raw?.items)) return raw.items;
    if (Array.isArray(raw?.months)) return raw.months;
    if (Array.isArray(raw?.employment)) return raw.employment;
    if (Array.isArray(raw?.history)) return raw.history;
    if (raw && typeof raw === 'object' && (raw.type || raw.month)) return [raw];
    return extractDataList<any>(res);
  }, []);

  const loadCoachBankAccounts = useCallback(async (coachObj: any, detailObj?: any) => {
    if (!isSuperAdmin || !coachObj) return;
    setCoachBankLoading(true);
    setCoachBankMsg(null);
    setCoachBankSelected(null);
    setCoachBankProofUrl('');
    setCoachBankProofErr('');
    try {
      const cid = String(coachObj.id || coachObj._id || '');
      const uid = String(
        (typeof coachObj.userId === 'object' ? coachObj.userId?._id : coachObj.userId) ||
        (typeof detailObj?.userId === 'object' ? detailObj?.userId?._id : detailObj?.userId) ||
        ''
      );
      const res = await getBankAccountsV3();
      const all = extractDataList<any>(res);
      const matched = all.filter((b: any) => {
        const bc = String(typeof b.coachId === 'object' ? (b.coachId?._id || b.coachId?.id) : (b.coachId || ''));
        const bu = String(typeof b.userId === 'object' ? (b.userId?._id || b.userId?.id) : (b.userId || ''));
        return (cid && bc === cid) || (uid && bu === uid) || (uid && bc === uid);
      });
      setCoachBankList(matched);
    } catch {
      setCoachBankList([]);
    } finally {
      setCoachBankLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    const cid = actionCoach ? String(actionCoach.id || (actionCoach as any)._id || '') : '';
    if (!cid) {
      setActionCoachDetail(null);
      setActionCoachEmployment([]);
      setCoachBankList([]);
      setCoachModalTab('overview');
      return;
    }
    setCoachModalTab('overview');
    setCoachBankMsg(null);
    setCoachBankSelected(null);
    setCoachBankProofUrl('');
    setCoachBankReason('');
    getAdminCoach(cid).then((res: any) => {
      const det = res?.data || res?.coach || res;
      if (det && typeof det === 'object') {
        setActionCoachDetail(det);
        const fo = det.financialOnboarding || {};
        setInlineFinForm({
          status: det.financialEligibilityStatus === 'BLOCKED' ? 'BLOCKED' : 'ELIGIBLE_LIVE',
          reference: '',
          stateCode: fo.stateCode || '36',
          supplierName: fo.supplierName || actionCoach.name || '',
          supplierAddress: fo.supplierAddress || '',
          supplierGstin: fo.supplierGstin || '',
          saving: false,
          msg: null,
        });
        loadCoachBankAccounts(actionCoach, det);
      }
    }).catch(() => {});
    getCoachEmploymentV2(cid).then((res: any) => {
      setActionCoachEmployment(parseEmploymentList(res));
    }).catch(() => setActionCoachEmployment([]));
  }, [actionCoach, parseEmploymentList, loadCoachBankAccounts]);
  const [workforceModal, setWorkforceModal] = useState<{ open: boolean; tab: 'leave' | 'payroll' | 'cancellations' | 'holidays' | 'policies' | 'overtime'; loading: boolean }>({ open: false, tab: 'leave', loading: false });
  const [v2Leaves, setV2Leaves] = useState<any[]>([]);
  const [v2Payrolls, setV2Payrolls] = useState<any[]>([]);
  const [v2Cancellations, setV2Cancellations] = useState<any[]>([]);
  const [v2Adjustments, setV2Adjustments] = useState<any[]>([]);
  const [v2Holidays, setV2Holidays] = useState<any[]>([]);
  const [v2HolidayForm, setV2HolidayForm] = useState({ date: new Date().toISOString().slice(0, 10), name: '', reason: '' });
  const [v2Policies, setV2Policies] = useState<Record<string, any> | null>(null);
  const [v2PolicyDraft, setV2PolicyDraft] = useState('');
  const [v2Overtime, setV2Overtime] = useState<any[]>([]);
  const [v2OvertimeForm, setV2OvertimeForm] = useState({ coachId: '', hours: '2', reason: 'Extra coaching session' });
  const [v2PayrollForm, setV2PayrollForm] = useState({ coachId: '', month: new Date().toISOString().slice(0, 7), reason: 'Monthly payroll run' });
  const [v2DetailText, setV2DetailText] = useState<{ title: string; data: any } | null>(null);
  const [empModal, setEmpModal] = useState<{ open: boolean; coach?: any; coachId: string; coachName: string; data: any; availability?: any; month: string; type: 'TEMPORARY' | 'PERMANENT'; salaryRupees: string; loading: boolean; saving: boolean }>({
    open: false, coach: null, coachId: '', coachName: '', data: null, availability: null, month: new Date().toISOString().slice(0, 7), type: 'TEMPORARY', salaryRupees: '', loading: false, saving: false
  });
  const [leavePaidCategory, setLeavePaidCategory] = useState<'' | 'ADDITIONAL' | 'STATUTORY'>('');
  const [leaveStatutoryRef, setLeaveStatutoryRef] = useState('');

  const loadWorkforceTab = async (tab: 'leave' | 'payroll' | 'cancellations' | 'holidays' | 'policies' | 'overtime') => {
    setWorkforceModal({ open: true, tab, loading: true });
    try {
      if (tab === 'leave') {
        const res = await getAdminLeavesV2({ limit: 100 });
        setV2Leaves(extractDataList(res));
      } else if (tab === 'payroll') {
        const res = await getAdminPayrollsV2({ limit: 100 });
        setV2Payrolls(extractDataList(res));
      } else if (tab === 'holidays') {
        const res = await getAdminHolidaysV2({ limit: 100 });
        setV2Holidays(extractDataList(res));
      } else if (tab === 'policies') {
        const res: any = await getAdminWorkPoliciesV2();
        const data = res?.data ?? res ?? {};
        setV2Policies(data);
        setV2PolicyDraft(JSON.stringify(data, null, 2));
      } else if (tab === 'overtime') {
        const res = await getAdminOvertimeV2({ limit: 100 });
        setV2Overtime(extractDataList(res));
      } else {
        const [cRes, aRes] = await Promise.allSettled([
          getAdminCancellationsV2({ limit: 100 }),
          getAdminPayrollAdjustmentsV2({ limit: 100 })
        ]);
        setV2Cancellations(cRes.status === 'fulfilled' ? extractDataList(cRes.value) : []);
        setV2Adjustments(aRes.status === 'fulfilled' ? extractDataList(aRes.value) : []);
      }
    } catch {
      if (tab === 'leave') setV2Leaves([]);
      else if (tab === 'payroll') setV2Payrolls([]);
      else if (tab === 'holidays') setV2Holidays([]);
      else if (tab === 'policies') { setV2Policies(null); setV2PolicyDraft('{}'); }
      else if (tab === 'overtime') setV2Overtime([]);
      else { setV2Cancellations([]); setV2Adjustments([]); }
    } finally {
      setWorkforceModal(prev => ({ ...prev, loading: false }));
    }
  };

  const openEmploymentModal = async (coach: any) => {
    const coachId = coach.id || coach._id;
    setEmpModal({
      open: true,
      coach,
      coachId,
      coachName: coach.name || 'Coach',
      data: null,
      month: new Date().toISOString().slice(0, 7),
      type: 'TEMPORARY',
      salaryRupees: '',
      loading: true,
      saving: false
    });
    setEmpSavedMsg('');
    try {
      const [res, availRes]: any = await Promise.all([
        getCoachEmploymentV2(coachId),
        getCoachAvailabilityV2(coachId).catch(() => null),
      ]);
      const list = parseEmploymentList(res);
      const latest = list[0];
      setEmpModal(prev => ({
        ...prev,
        data: list,
        availability: availRes?.data ?? availRes ?? null,
        type: (latest?.type === 'PERMANENT' ? 'PERMANENT' : 'TEMPORARY'),
        salaryRupees: latest?.salaryPaise ? String(Math.round(latest.salaryPaise / 100)) : '',
        loading: false
      }));
    } catch {
      setEmpModal(prev => ({ ...prev, data: [], availability: null, loading: false }));
    }
  };

  const handleSaveEmployment = async () => {
    try {
      setEmpSavedMsg('');
      setEmpModal(prev => ({ ...prev, saving: true }));
      const salaryNum = Number(empModal.salaryRupees);
      const savedType = isSuperAdmin ? empModal.type : 'TEMPORARY';
      await updateCoachEmploymentV2(empModal.coachId, empModal.month, {
        type: savedType,
        ...(savedType === 'PERMANENT' && !Number.isNaN(salaryNum) && salaryNum > 0 ? { salaryPaise: Math.round(salaryNum * 100) } : {})
      });
      const freshRes = await getCoachEmploymentV2(empModal.coachId).catch(() => null);
      const freshList = freshRes ? parseEmploymentList(freshRes) : [];
      const fallbackRecord = {
        month: empModal.month,
        type: savedType,
        ...(savedType === 'PERMANENT' && !Number.isNaN(salaryNum) && salaryNum > 0 ? { salaryPaise: Math.round(salaryNum * 100) } : {}),
      };
      const nextList = freshList.length > 0 ? freshList : [
        fallbackRecord,
        ...(Array.isArray(empModal.data) ? empModal.data.filter((d: any) => String(d.month || '') !== empModal.month) : []),
      ];
      setActionCoachEmployment(nextList);
      setEmpModal(prev => ({ ...prev, data: nextList, saving: false }));
      setEmpSavedMsg(`Saved ${empModal.month} as ${savedType}.`);
    } catch (err: any) {
      alert(err?.message || 'Failed to update employment');
      setEmpModal(prev => ({ ...prev, saving: false }));
    }
  };

  const findCoachBaseChange = async (coachId: string, coachUserId?: string) => {
    const res = await getAdminBaseChanges({ limit: 100 });
    const list = extractDataList<any>(res);
    const matches = list.filter((item: any) => {
      const cId = typeof item.coachId === 'object' ? (item.coachId?._id || item.coachId?.id) : (item.coachId || (typeof item.coach === 'object' ? (item.coach?._id || item.coach?.id) : item.coach));
      const uId = typeof item.userId === 'object' ? (item.userId?._id || item.userId?.id) : (item.userId || (typeof item.user === 'object' ? (item.user?._id || item.user?.id) : item.user));
      return (cId && String(cId) === String(coachId)) || (coachUserId && uId && String(uId) === String(coachUserId));
    });
    if (matches.length === 0) return null;
    const pendingMatch = matches.find((m: any) => String(m.status || '').toLowerCase() === 'pending');
    const chosen = pendingMatch || matches[0];
    return {
      id: String(chosen._id || chosen.id),
      status: String(chosen.status || 'pending').toLowerCase(),
      lat: chosen.lat ?? chosen.latitude ?? chosen.requestedBase?.lat ?? chosen.location?.lat,
      lng: chosen.lng ?? chosen.longitude ?? chosen.requestedBase?.lng ?? chosen.location?.lng,
      prevLat: chosen.previousBase?.lat ?? chosen.currentBase?.lat,
      prevLng: chosen.previousBase?.lng ?? chosen.currentBase?.lng,
      reason: chosen.reason || '',
    };
  };

  const openApproveModal = async (coach: any) => {
    const coachId = coach.id || coach._id;
    const rawUid = typeof coach.userId === 'object' ? (coach.userId?._id || coach.userId?.id) : (coach.userId || (typeof coach.user === 'object' ? (coach.user?._id || coach.user?.id) : coach.user));
    const coachUserId = rawUid ? String(rawUid) : undefined;
    const indPrice = getCoachIndPrice(coach);
    const grpPrice = getCoachGrpPrice(coach);
    const reqInd = getCoachRequestedIndPrice(coach) || indPrice;
    const reqGrp = getCoachRequestedGrpPrice(coach) || grpPrice;
    const coachPhone = getCoachPhone(coach);
    const coachEmail = getCoachEmail(coach);
    const initialDocs = getCoachKycDocuments(coach);

    const coachKyc = resolveCoachKyc(coach);

    setApproveErrors({});
    setBaseChangeInfo(null);
    setBaseReason('Registered coaching pin verified');
    setBaseLoading(true);
    setApproveModal({
      id: coachId,
      name: coach.name || 'Coach',
      kyc: coachKyc,
      phone: coachPhone,
      email: coachEmail,
      individualPrice: indPrice ? String(indPrice) : (reqInd ? String(reqInd) : ''),
      groupPricePerPerson: grpPrice ? String(grpPrice) : (reqGrp ? String(reqGrp) : ''),
      requestedIndividualPrice: reqInd,
      requestedGroupPricePerPerson: reqGrp,
      financialEligibilityStatus: (coach as any).financialEligibilityStatus || '',
      financialOnboarding: (coach as any).financialOnboarding || null,
      financialConsentId: (coach as any).financialOnboarding?.consentId || '',
      documents: initialDocs,
    });

    try {
      const [detailRes, baseMatch] = await Promise.all([
        getAdminCoach(coachId).catch(() => null),
        findCoachBaseChange(coachId, coachUserId).catch(() => null),
      ]);
      const detail = detailRes?.data || detailRes?.coach || detailRes;
      const src = detail || coach;
      const regBase = src?.registeredBase || src?.baseLocation || src?.base || src?.location || {};
      const coords = Array.isArray(regBase?.coordinates) ? regBase.coordinates : (Array.isArray(src?.location?.coordinates) ? src.location.coordinates : null);
      const regLat = regBase?.lat ?? regBase?.latitude ?? src?.baseLat ?? src?.lat ?? (coords ? coords[1] : undefined);
      const regLng = regBase?.lng ?? regBase?.longitude ?? src?.baseLng ?? src?.lng ?? (coords ? coords[0] : undefined);

      if (baseMatch) {
        setBaseChangeInfo({
          ...baseMatch,
          lat: baseMatch.lat ?? regLat,
          lng: baseMatch.lng ?? regLng,
        });
      } else if (regLat !== undefined && regLng !== undefined) {
        setBaseChangeInfo({
          id: '',
          status: 'approved',
          lat: regLat,
          lng: regLng,
          reason: '',
        });
      } else {
        setBaseChangeInfo(null);
      }

      if (detail) {
        const freshEmail = getCoachEmail(detail) || coachEmail;
        const freshPhone = getCoachPhone(detail) || coachPhone;
        const freshKyc = resolveCoachKyc(detail) || coachKyc;
        const freshInd = getCoachIndPrice(detail) || indPrice;
        const freshGrp = getCoachGrpPrice(detail) || grpPrice;
        const freshReqInd = getCoachRequestedIndPrice(detail) || freshInd;
        const freshReqGrp = getCoachRequestedGrpPrice(detail) || freshGrp;
        const freshDocs = getCoachKycDocuments(detail);

        if (freshEmail) {
          setCoaches(prev => prev.map(c => (c.id === coachId || (c as any)._id === coachId) ? { ...c, email: freshEmail } : c));
          setApps(prev => prev.map(a => (a.id === coachId || a._id === coachId) ? { ...a, email: freshEmail } : a));
        }

        setApproveModal(prev => {
          if (!prev || prev.id !== coachId) return prev;
          return {
            ...prev,
            kyc: freshKyc || prev.kyc,
            email: freshEmail || prev.email,
            phone: freshPhone || prev.phone,
            requestedIndividualPrice: freshReqInd,
            requestedGroupPricePerPerson: freshReqGrp,
            financialEligibilityStatus: detail.financialEligibilityStatus ?? prev.financialEligibilityStatus,
            financialOnboarding: detail.financialOnboarding ?? prev.financialOnboarding,
            financialConsentId: detail.financialOnboarding?.consentId ?? prev.financialConsentId,
            individualPrice: prev.individualPrice || (freshInd ? String(freshInd) : (freshReqInd ? String(freshReqInd) : '')),
            groupPricePerPerson: prev.groupPricePerPerson || (freshGrp ? String(freshGrp) : (freshReqGrp ? String(freshReqGrp) : '')),
            documents: freshDocs.length > 0 ? freshDocs : prev.documents,
          };
        });
      }
    } catch {

    } finally {
      setBaseLoading(false);
    }
  };

  const reopenManageCoach = (coachId?: string) => {
    if (!coachId) return;
    const target = coaches.find(c => (c.id || (c as any)._id) === coachId);
    if (target) setActionCoach(target);
  };

  const openDocsModal = async (coach: any) => {
    const coachId = coach.id || coach._id;
    const initialDocs = getCoachKycDocuments(coach);
    setDocsModal({ id: coachId, name: coach.name || 'Coach', documents: initialDocs });
    try {
      const res = await getAdminCoach(coachId);
      const detail = res?.data || res?.coach || res;
      if (detail) {
        const freshDocs = getCoachKycDocuments(detail);
        if (freshDocs.length > 0) {
          setDocsModal({ id: coachId, name: coach.name || detail.name || 'Coach', documents: freshDocs });
        }
      }
    } catch {

    }
  };

  const openPricingModal = (coach: any) => {
    const indPrice = getCoachIndPrice(coach);
    const grpPrice = getCoachGrpPrice(coach);
    const reqInd = getCoachRequestedIndPrice(coach) || indPrice;
    const reqGrp = getCoachRequestedGrpPrice(coach) || grpPrice;

    setPricingErrors({});
    setPricingModal({
      id: coach.id || coach._id,
      name: coach.name || 'Coach',
      individualPrice: indPrice ? String(indPrice) : '',
      groupPricePerPerson: grpPrice ? String(grpPrice) : '',
      requestedIndividualPrice: reqInd,
      requestedGroupPricePerPerson: reqGrp,
    });
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {

      const res = await getAdminCoaches({ limit: 200 });
      const rawList = extractDataList(res);

      const seen = new Set<string>();
      const uniqueList: any[] = [];
      for (const c of rawList) {
        const id = c?.id || c?._id;
        if (id && !seen.has(String(id))) {
          seen.add(String(id));
          uniqueList.push(c);
        } else if (!id) {
          uniqueList.push(c);
        }
      }

      const finalCoachData = uniqueList.map((c: any) => {
        const id = c.id || c._id;
        const kyc = resolveCoachKyc(c);
        const phone = getCoachPhone(c);
        const email = getCoachEmail(c);

        const indPrice = getCoachIndPrice(c);
        const grpPrice = getCoachGrpPrice(c);
        const reqInd = getCoachRequestedIndPrice(c) || indPrice;
        const reqGrp = getCoachRequestedGrpPrice(c) || grpPrice;

        return {
          ...c,
          id,
          _id: id,
          phone,
          phoneNumber: phone,
          email,
          requestedIndividualPrice: reqInd,
          requestedGroupPricePerPerson: reqGrp,
          individualPrice: indPrice,
          groupPricePerPerson: grpPrice,
          pricing: {
            ...(c.pricing || {}),
            individualPrice: indPrice,
            groupPricePerPerson: grpPrice,
            individual: indPrice,
            group: grpPrice,
          },
          profile: {
            ...(c.profile || {}),
            individualPrice: indPrice,
            groupPricePerPerson: grpPrice,
          },
          kyc,
          kycStatus: kyc,
          isActive: kyc === 'approved' ? (c.isActive !== false) : (c.isActive ?? false)
        };
      });

      const KYC_PRIORITY: Record<string, number> = {
        approved: 4,
        rejected: 3,
        under_review: 2,
        pending: 1,
      };
      const dedupedByUser: any[] = [];
      const userIndexMap = new Map<string, number>();
      for (const item of finalCoachData) {
        const rawUserId =
          typeof item.userId === 'object' ? (item.userId?._id || item.userId?.id) :
          (item.userId || (typeof item.user === 'object' ? (item.user?._id || item.user?.id) : item.user));
        const userKey = rawUserId ? String(rawUserId) : '';
        if (!userKey) {
          dedupedByUser.push(item);
          continue;
        }
        const existingIdx = userIndexMap.get(userKey);
        if (existingIdx === undefined) {
          userIndexMap.set(userKey, dedupedByUser.length);
          dedupedByUser.push(item);
        } else {
          const existing = dedupedByUser[existingIdx];
          const existingScore = KYC_PRIORITY[existing.kyc] || 0;
          const nextScore = KYC_PRIORITY[item.kyc] || 0;
          if (nextScore > existingScore) {
            dedupedByUser[existingIdx] = item;
          }
        }
      }

      setCoaches(dedupedByUser);

      const apps = dedupedByUser.filter((c: any) => c.kyc === 'under_review' || c.kyc === 'pending');
      setApps(apps);
    } catch (err: any) {
      console.warn('Failed to load coaches:', err?.message || err);

    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = coaches.filter(c => {
    const phone = c.phone || c.phoneNumber || '';
    const email = c.email || '';
    const matchSearch = search === '' ||
      `${c.name || ''} ${email} ${phone} ${(c.sports || []).join(' ')}`.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'All' ? true :
      (filter === 'Pending Review' && (c.kyc === 'under_review' || c.kyc === 'pending')) ||
      (filter === 'Active' && c.kyc === 'approved' && (c.isActive ?? true)) ||
      (filter === 'Banned' && (c.kyc === 'approved' || !c.kyc) && c.isActive === false) ||
      (filter === 'Rejected' && c.kyc === 'rejected');

    let matchToday = true;
    if (todayOnly) {
      const created = (c as any).createdAt || c.joined;
      if (!created) matchToday = false;
      else {
        const d = new Date(created);
        const now = new Date();
        matchToday = !isNaN(d.getTime()) &&
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth() &&
          d.getDate() === now.getDate();
      }
    }

    return matchSearch && matchFilter && matchToday;
  });

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems, startIdx, endIdx } = usePagination(filtered, 10);

  const exportCoachesCsv = useCallback(() => {
    if (filtered.length === 0) {
      alert('No coach records match the current filters to export.');
      return;
    }
    const headers = ['ID', 'Name', 'Email', 'Phone', 'Sports', 'KYC Status', 'Active', 'Individual Price (INR)', 'Group Price (INR)', 'Joined'];
    const escapeCsv = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filtered.map(c => [
      c.id || (c as any)._id,
      c.name,
      getCoachEmail(c),
      getCoachPhone(c),
      (c.sports || []).join('; '),
      c.kyc,
      c.isActive ? 'Yes' : 'No',
      getCoachIndPrice(c),
      getCoachGrpPrice(c),
      c.joined
    ].map(escapeCsv).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arenova-coaches-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filtered]);

  useEffect(() => {
    const onExport = () => exportCoachesCsv();
    const onToday = (e: any) => setTodayOnly(Boolean(e?.detail?.active));
    window.addEventListener('arenova:export', onExport);
    window.addEventListener('arenova:today-filter', onToday);
    return () => {
      window.removeEventListener('arenova:export', onExport);
      window.removeEventListener('arenova:today-filter', onToday);
    };
  }, [exportCoachesCsv]);

  const validateRate = (raw: string, label: string): { valid: boolean; value: number; error?: string } => {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
      return { valid: false, value: 0, error: `${label} is required.` };
    }
    if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
      return { valid: false, value: 0, error: `${label} must be a valid positive number (no letters or negative signs).` };
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num <= 0) {
      return { valid: false, value: 0, error: `${label} must be greater than ₹0.` };
    }
    return { valid: true, value: num };
  };

  const handleBaseReview = async (decision: 'APPROVE' | 'REJECT') => {
    if (!baseChangeInfo?.id) return;
    if (!baseReason.trim()) {
      setApproveErrors({ submit: 'Please enter a non-empty reason for base pin review.' });
      return;
    }
    const reasonText = baseReason.trim();
    setApproveErrors({});
    try {
      setBaseBusy(true);
      await reviewAdminBaseChange(baseChangeInfo.id, decision, reasonText);
      setBaseChangeInfo(prev => prev ? { ...prev, status: decision === 'APPROVE' ? 'approved' : 'rejected', reason: reasonText } : null);
    } catch (err: any) {
      setApproveErrors({ submit: err?.message || `Failed to ${decision.toLowerCase()} base location.` });
    } finally {
      setBaseBusy(false);
    }
  };

  const handleApproveConfirm = async () => {
    if (!approveModal) return;
    const { id } = approveModal;
    const indPrice = Number(approveModal.requestedIndividualPrice || 0);
    const grpPrice = Number(approveModal.requestedGroupPricePerPerson || 0);

    setApproveErrors({});

    const markCoachApprovedInState = () => {
      setCoaches(prev => prev.map(c => (c.id === id || (c as any)._id === id) ? {
        ...c,
        kyc: 'approved',
        kycStatus: 'approved',
        isActive: true,
        individualPrice: indPrice,
        groupPricePerPerson: grpPrice,
        pricing: {
          ...(c.pricing || {}),
          individualPrice: indPrice,
          groupPricePerPerson: grpPrice,
          individual: indPrice,
          group: grpPrice,
        },
        profile: {
          ...(c.profile || {}),
          individualPrice: indPrice,
          groupPricePerPerson: grpPrice,
        }
      } : c));
      setApps(prev => prev.filter(a => (a.id || a._id) !== id));
      setApproveModal(null);
    };

    try {
      setApproving(true);
      if (baseChangeInfo && baseChangeInfo.status === 'pending') {
        await reviewAdminBaseChange(baseChangeInfo.id, 'APPROVE', baseReason.trim() || 'Location verified');
        setBaseChangeInfo(prev => prev ? { ...prev, status: 'approved' } : null);
      }
      let approveRes: any = null;
      if (approveModal.kyc !== 'approved') {
        try {
          approveRes = await approveKyc(id, indPrice, grpPrice, approveModal.financialConsentId);
        } catch (err: any) {
          const errCode = String(err?.code || '').toUpperCase();
          const errMsg = String(err?.message || '');
          if (errCode === 'COACH_AGREEMENT_CHANGED' || /COACH_AGREEMENT_CHANGED/i.test(errMsg)) {
            throw new Error('COACH_AGREEMENT_CHANGED: The coach must accept the updated terms in the Coach app first before KYC can be approved.');
          }
          if (errCode === 'COACH_FINANCIAL_CONSENT_CHANGED' || /COACH_FINANCIAL_CONSENT_CHANGED|consent.*changed/i.test(errMsg)) {
            const detailRes = await getAdminCoach(id).catch(() => null);
            const detail = detailRes?.data || detailRes?.coach || detailRes;
            if (detail) {
              setApproveModal(prev => prev ? {
                ...prev,
                financialEligibilityStatus: detail.financialEligibilityStatus ?? prev.financialEligibilityStatus,
                financialOnboarding: detail.financialOnboarding ?? prev.financialOnboarding,
                financialConsentId: detail.financialOnboarding?.consentId ?? prev.financialConsentId,
              } : null);
            }
            throw new Error('COACH_FINANCIAL_CONSENT_CHANGED: Reloaded the latest coach submission—please review and retry.');
          }
          if (err?.status === 503) {
            throw new Error('Private file verification returned HTTP 503. Please keep this review open and retry in a moment.');
          }
          if (err?.status === 409) {
            if (/base/i.test(errMsg)) {
              const targetCoach = coaches.find(c => (c.id || (c as any)._id) === id);
              const rawUid = targetCoach ? (typeof (targetCoach as any).userId === 'object' ? (targetCoach as any).userId?._id : (targetCoach as any).userId) : undefined;
              const freshBase = await findCoachBaseChange(id, rawUid ? String(rawUid) : undefined).catch(() => null);
              if (freshBase && freshBase.status === 'pending') {
                await reviewAdminBaseChange(freshBase.id, 'APPROVE', baseReason.trim() || 'Registered coaching pin verified');
                setBaseChangeInfo({ ...freshBase, status: 'approved' });
                approveRes = await approveKyc(id, indPrice, grpPrice, approveModal.financialConsentId);
              } else {
                throw new Error('Approve the registered coach base first: no pending base location request was found for this coach.');
              }
            } else {
              const detailRes = await getAdminCoach(id).catch(() => null);
              const detail = detailRes?.data || detailRes?.coach || detailRes;
              const serverKyc = detail ? resolveCoachKyc(detail) : '';
              if (serverKyc === 'approved' || /already|approved/i.test(errMsg)) {
                markCoachApprovedInState();
                await load();
                return;
              }
              throw err;
            }
          } else {
            throw err;
          }
        }
      }

      const returnedElig = approveRes?.data?.financialEligibilityStatus || approveRes?.financialEligibilityStatus || '';
      if (returnedElig === 'PENDING_REVIEW') {
        setApproveErrors({ submit: 'KYC approved, but financialEligibilityStatus is PENDING_REVIEW. Check that financialConsentId and versioned financialDetails were submitted.' });
        await load();
        return;
      }
      if (returnedElig === 'BLOCKED') {
        setApproveErrors({ submit: 'KYC approved, but financialEligibilityStatus is BLOCKED. Use Manage Coach → Financial Eligibility for exceptional review.' });
        await load();
        return;
      }

      await getAdminCoach(id).catch(() => null);
      markCoachApprovedInState();
      await load();
    } catch (err: any) {
      setApproveErrors({ submit: err?.message || 'Approval failed (HTTP 409)' });
    } finally {
      setApproving(false);
    }
  };

  const handlePricingSave = async () => {
    if (!pricingModal) return;
    const { id, individualPrice, groupPricePerPerson } = pricingModal;

    const indCheck = validateRate(individualPrice, 'Individual session rate');
    const grpCheck = validateRate(groupPricePerPerson, 'Group session rate');

    if (!indCheck.valid || !grpCheck.valid) {
      setPricingErrors({
        individualPrice: indCheck.error,
        groupPricePerPerson: grpCheck.error,
      });
      return;
    }

    setPricingErrors({});
    const indPrice = indCheck.value;
    const grpPrice = grpCheck.value;

    try {
      setSavingPricing(true);
      await updateCoachPricing(id, indPrice, grpPrice);

      setCoaches(prev => prev.map(c => (c.id === id || (c as any)._id === id) ? {
        ...c,
        individualPrice: indPrice,
        groupPricePerPerson: grpPrice,
        pricing: {
          ...(c.pricing || {}),
          individualPrice: indPrice,
          groupPricePerPerson: grpPrice,
          individual: indPrice,
          group: grpPrice,
        },
        profile: {
          ...(c.profile || {}),
          individualPrice: indPrice,
          groupPricePerPerson: grpPrice,
        }
      } : c));
      setApps(prev => prev.map(a => (a.id === id || (a as any)._id === id) ? {
        ...a,
        individualPrice: indPrice,
        groupPricePerPerson: grpPrice,
        pricing: {
          ...(a.pricing || {}),
          individualPrice: indPrice,
          groupPricePerPerson: grpPrice,
          individual: indPrice,
          group: grpPrice,
        },
        profile: {
          ...(a.profile || {}),
          individualPrice: indPrice,
          groupPricePerPerson: grpPrice,
        }
      } : a));
      setPricingModal(null);
      load();
    } catch (err: any) {
      alert(err.message || 'Failed to update pricing');
    } finally {
      setSavingPricing(false);
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectModal) return;
    const { id, reason } = rejectModal;
    if (!reason.trim()) {
      alert('Please enter a rejection reason.');
      return;
    }
    try {
      await rejectKyc(id, reason);
      setCoaches(prev => prev.map(c => (c.id === id || (c as any)._id === id) ? { ...c, kyc: 'rejected', kycStatus: 'rejected', isActive: false } : c));
      setApps(prev => prev.filter(a => (a.id || a._id) !== id));
      setRejectModal(null);
      load();
    } catch (err: any) {
      alert(err.message || 'Rejection failed');
    }
  };

  const handleBanConfirm = async () => {
    if (!banModal) return;
    const { id, reason } = banModal;
    if (!reason.trim()) {
      alert('Please enter a ban reason.');
      return;
    }
    try {
      await banCoach(id, reason);
      setCoaches(prev => prev.map(c => (c.id === id || (c as any)._id === id) ? { ...c, isActive: false } : c));
      setApps(prev => prev.filter(a => (a.id || a._id) !== id));
      setBanModal(null);
      load();
    } catch (err: any) {
      alert(err.message || 'Ban failed');
    }
  };

  const handleActivateConfirm = async (id: string) => {
    try {
      await updateAdminCoach(id, { isActive: true });
      setCoaches(prev => prev.map(c => c.id === id ? { ...c, isActive: true } : c));
    } catch (err: any) {
      alert(err.message || 'Activation failed');
    }
  };

  const openDeleteModal = async (id: string, name: string, coach?: any) => {
    setDeleteModal({ id, name, coach });
    setDeleteChecks({ loading: true, sessions: [], leaves: [], swaps: [], employment: [], payrolls: [], error: '', deleting: false });
    try {
      const [sRes, lRes, swRes, eRes, pRes] = await Promise.allSettled([
        getAdminCoachingSessionsV2({ limit: 200 }),
        getAdminLeavesV2({ limit: 200 }),
        getAdminSwapsV2({ limit: 200 }),
        getCoachEmploymentV2(id),
        getAdminPayrollsV2({ limit: 200 })
      ]);
      const matchCoach = (obj: any) => {
        const cid = typeof obj?.coachId === 'object' ? (obj.coachId?._id || obj.coachId?.id) : (obj?.coachId || obj?.coach?._id || obj?.coach?.id || obj?.originalCoachId);
        return cid && String(cid) === String(id);
      };
      const sessions = (sRes.status === 'fulfilled' ? extractDataList(sRes.value) : []).filter((s: any) => matchCoach(s) && !['cancelled', 'completed'].includes(String(s.status || '').toLowerCase()));
      const leaves = (lRes.status === 'fulfilled' ? extractDataList(lRes.value) : []).filter((l: any) => matchCoach(l) && String(l.status || '').toUpperCase() === 'PENDING');
      const swaps = (swRes.status === 'fulfilled' ? extractDataList(swRes.value) : []).filter((sw: any) => matchCoach(sw) && String(sw.status || '').toUpperCase() === 'PENDING');
      const rawEmp = eRes.status === 'fulfilled' ? ((eRes.value as any)?.data ?? eRes.value) : [];
      const employment = Array.isArray(rawEmp) ? rawEmp : Array.isArray(rawEmp?.records) ? rawEmp.records : (rawEmp && typeof rawEmp === 'object' && (rawEmp.type || rawEmp.month) ? [rawEmp] : []);
      const payrolls = (pRes.status === 'fulfilled' ? extractDataList(pRes.value) : []).filter(matchCoach);
      setDeleteChecks({ loading: false, sessions, leaves, swaps, employment, payrolls, error: '', deleting: false });
    } catch {
      setDeleteChecks(prev => ({ ...prev, loading: false }));
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal) return;
    const { id } = deleteModal;
    try {
      setDeleteChecks(prev => ({ ...prev, deleting: true, error: '' }));
      await deleteAdminCoach(id);
      setCoaches(prev => prev.filter(c => c.id !== id));
      setApps(prev => prev.filter(a => (a.id || a._id) !== id));
      setDeleteModal(null);
    } catch (err: any) {
      const cleanMsg = String(err?.message || 'Delete failed').replace(/\b[vV][24]\s+/g, '');
      setDeleteChecks(prev => ({ ...prev, deleting: false, error: cleanMsg }));
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !avatarUpload) return;

    setAvatarError('');
    if (!file.type.startsWith('image/')) {
      setAvatarError('Invalid file format. Please select a JPG, PNG, GIF, or WebP image.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError(`File size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds the 5 MB limit.`);
      e.target.value = '';
      return;
    }

    try {
      setUploadingAvatar(true);
      const res = await uploadImage(file);
      const uploadedUrl = res?.url || res?.data?.url || res?.imageUrl || '';
      if (uploadedUrl) {
        await updateAdminCoach(avatarUpload.coachId, { avatar: uploadedUrl }).catch(() => {});
        setCoaches(prev => prev.map(c =>
          (c.id || (c as any)._id) === avatarUpload.coachId ? { ...c, avatar: uploadedUrl } : c
        ));
        setAvatarUpload(null);
      } else {
        setAvatarError(res?.message || 'Upload succeeded but no URL was returned.');
      }
    } catch (err: any) {
      setAvatarError(err.message || 'Avatar upload failed');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const stats = {
    total:         coaches.length,
    totalApproved: coaches.filter(c => c.kyc === 'approved').length,
    active:        coaches.filter(c => c.kyc === 'approved' && c.isActive).length,
    banned:        coaches.filter(c => c.kyc === 'approved' && !c.isActive).length,
    pending:       coaches.filter(c => c.kyc === 'under_review' || c.kyc === 'pending').length,
    rejected:      coaches.filter(c => c.kyc === 'rejected').length,
  };

  const buildCoachTrend = (pred: (c: any) => boolean): number[] => {
    const now = new Date();
    const counts = [0, 0, 0, 0, 0, 0];
    coaches.forEach((c: any) => {
      if (!pred(c)) return;
      const raw = c.createdAt || c.joinedAt || c.updatedAt;
      if (!raw) return;
      const d = new Date(raw);
      if (isNaN(d.getTime())) return;
      const diff = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
      if (diff >= 0 && diff < 6) {
        counts[5 - diff] += 1;
      }
    });
    return counts;
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-6 p-3 sm:p-5 lg:p-6 min-w-0 max-w-full">

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="cursor-pointer transition-transform hover:scale-[1.01]" onClick={() => setFilter('All')}>
          <StatCard label="Total Coaches"   value={String(stats.total)}    icon={<Award className="h-4 w-4 text-blue-600"/>}         iconBg="bg-blue-100/80"    tone="blue"    sparklineData={buildCoachTrend(() => true)} />
        </div>
        <div className="cursor-pointer transition-transform hover:scale-[1.01]" onClick={() => setFilter('Active')}>
          <StatCard label="Active Coaches"  value={String(stats.active)}   icon={<CheckCircle className="h-4 w-4 text-emerald-600"/>} iconBg="bg-emerald-100/80" tone="emerald" sparklineData={buildCoachTrend(c => c.status === 'active' || c.kycStatus === 'approved')} />
        </div>
        <div className="cursor-pointer transition-transform hover:scale-[1.01]" onClick={() => setFilter('Pending Review')}>
          <StatCard label="Pending KYC"     value={String(stats.pending)}  icon={<Clock className="h-4 w-4 text-amber-600"/>}         iconBg="bg-amber-100/80"   tone="amber"   sparklineData={buildCoachTrend(c => c.kycStatus === 'pending' || c.kycStatus === 'under_review')} />
        </div>
        <div className="cursor-pointer transition-transform hover:scale-[1.01]" onClick={() => setFilter('Banned')}>
          <StatCard label="Banned/Inactive" value={String(stats.banned)}   icon={<Ban className="h-4 w-4 text-rose-600"/>}            iconBg="bg-rose-100/80"    tone="rose"    sparklineData={buildCoachTrend(c => c.status === 'banned' || c.isActive === false)} />
        </div>
        <div className="cursor-pointer transition-transform hover:scale-[1.01]" onClick={() => setFilter('Rejected')}>
          <StatCard label="Rejected KYC"    value={String(stats.rejected)} icon={<XCircle className="h-4 w-4 text-purple-600"/>}      iconBg="bg-purple-100/80"  tone="purple"  sparklineData={buildCoachTrend(c => c.kycStatus === 'rejected')} />
        </div>
      </div>

      {applications.length > 0 && (
        <Card className="border border-gray-200 bg-white shadow-sm rounded-2xl overflow-hidden">
          <CardHeader className="bg-slate-50/80 border-b border-gray-200/80 py-4 px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-2.5 w-2.5 relative flex-shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F05A22] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#F05A22]"></span>
                </span>
                <div className="min-w-0">
                  <CardTitle className="text-sm font-bold text-gray-900 truncate">
                    Pending KYC Applications ({applications.length})
                  </CardTitle>
                  <p className="text-xs text-gray-500 mt-0.5 truncate">
                    Coaches awaiting profile and session pricing review
                  </p>
                </div>
              </div>
              <Button variant="ghost" className="h-8 text-xs px-3 text-gray-600 hover:text-gray-900 border border-gray-200 hover:bg-white flex-shrink-0" onClick={() => load()}>
                <RotateCw className="h-3.5 w-3.5 mr-1.5" /> Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-3 sm:p-5 space-y-4">
            {applications.map((app: any) => {
              const phone = app.phone || app.phoneNumber || '';
              const email = app.email || '';
              const reqInd = app.requestedIndividualPrice ?? app.individualPrice ?? 0;
              const reqGrp = app.requestedGroupPricePerPerson ?? app.groupPricePerPerson ?? 0;

              return (
                <div key={app._id || app.id} className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-xs hover:border-gray-300 hover:shadow-sm transition-all min-w-0">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 min-w-0">

                    <div className="flex items-start gap-4 min-w-0 sm:min-w-[260px] flex-1">
                      <Avatar initials={getInitials(app.name)} size={48} />
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-gray-900 text-base">{app.name || 'Unknown Coach'}</h3>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
                            Awaiting KYC Verification
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-gray-600 flex-wrap">

                          <span className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-md text-slate-700">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            {email ? (
                              <span className="font-medium text-slate-900">{email}</span>
                            ) : (
                              <span className="text-amber-600 font-medium">No email</span>
                            )}
                          </span>

                          <span className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-md text-slate-700">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            <span className="font-medium text-slate-900">{phone || 'No phone'}</span>
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                          {(app.sports || []).map((s: string) => (
                            <span key={s} className="bg-slate-100 text-slate-700 text-[11px] font-medium px-2 py-0.5 rounded-md border border-slate-200/70">
                              {s}
                            </span>
                          ))}
                          {app.experience ? (
                            <span className="text-[11px] text-gray-500 font-medium ml-1">
                              • {app.experience} yrs exp
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 min-w-0 sm:min-w-[260px] flex-1">
                      <div className="flex items-center justify-between gap-2 mb-2 pb-1 border-b border-slate-200/60">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 truncate">
                          <Coins className="h-3.5 w-3.5 text-[#F05A22] flex-shrink-0" /> Coach Requested Rates
                        </span>
                        <span className="text-[10px] font-semibold text-[#F05A22] bg-white px-2 py-0.5 rounded border border-[#FFD2B8] flex-shrink-0">
                          Pending Approval
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-white border border-slate-200/80 rounded-lg p-2.5 text-center shadow-xs min-w-0">
                          <p className="text-[10px] font-medium text-slate-500 uppercase truncate">1-on-1 Individual</p>
                          <p className="text-base font-black text-gray-900 mt-0.5 truncate">
                            {fmt(reqInd)}
                            <span className="text-[10px] text-slate-400 font-normal"> / session</span>
                          </p>
                        </div>
                        <div className="bg-white border border-slate-200/80 rounded-lg p-2.5 text-center shadow-xs min-w-0">
                          <p className="text-[10px] font-medium text-slate-500 uppercase truncate">Group Session</p>
                          <p className="text-base font-black text-gray-900 mt-0.5 truncate">
                            {fmt(reqGrp)}
                            <span className="text-[10px] text-slate-400 font-normal"> / person</span>
                          </p>
                        </div>
                      </div>
                    </div>

                    {can('coaches_write') && (
                      <div className="flex items-center justify-center shrink-0">
                        <Button
                          variant="outline"
                          className="h-8 text-xs px-3.5 font-semibold text-slate-700 hover:text-slate-900 border-slate-300 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer shadow-xs"
                          onClick={() => setActionCoach(app)}
                        >
                          Actions <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="py-4">
          <CardTitle className="text-base font-bold text-slate-900">All Coaches ({filtered.length})</CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" className="h-8 text-xs" onClick={() => loadWorkforceTab('leave')}>
              Workforce & Payroll
            </Button>
            <SearchBar value={search} onChange={setSearch} placeholder="Search by name, email, phone, sport..." />
            <div className="flex gap-1.5 flex-wrap">
              {FILTERS.map(f => {
                const dotMap: Record<string, string> = {
                  Active: 'bg-emerald-500',
                  'Pending Review': 'bg-amber-500',
                  Banned: 'bg-rose-500',
                  Rejected: 'bg-purple-500',
                };
                const countMap: Record<string, number> = {
                  All: stats.total,
                  Active: stats.active,
                  'Pending Review': stats.pending,
                  Banned: stats.banned,
                  Rejected: stats.rejected,
                };
                return (
                  <FilterPill key={f} label={f} active={filter === f} onClick={() => setFilter(f)} dotColor={dotMap[f]} count={countMap[f]} />
                );
              })}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={6} cols={8} />
          ) : filtered.length === 0 ? (
            <div className="py-12">
              <EmptyState icon={<Award className="h-8 w-8 text-gray-400" />} title="No coaches found" />
            </div>
          ) : (
            <>
            <Table>
              <Thead>
                <Tr>
                  <Th></Th>
                  <Th>Coach</Th>
                  <Th>Sports</Th>
                  <Th>KYC</Th>
                  <Th>Pricing (Ind / Grp)</Th>
                  <Th>Rating</Th>
                  <Th>Sessions</Th>
                  <Th>Net Earnings</Th>
                  <Th>Status</Th>
                  {can('coaches_write') && <Th>Actions</Th>}
                </Tr>
              </Thead>
              <Tbody>
                {paginatedItems.map(c => {
                  const isExp = expanded === c.id;
                  const indPrice = c.individualPrice ?? c.requestedIndividualPrice ?? 0;
                  const grpPrice = c.groupPricePerPerson ?? c.requestedGroupPricePerPerson ?? 0;

                  return (
                    <React.Fragment key={c.id}>
                      <Tr className="hover:bg-gray-50/70 transition-colors">
                        <Td>
                          <button onClick={() => setExpanded(isExp ? null : c.id)} className="text-gray-400 hover:text-gray-700">
                            {isExp ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </button>
                        </Td>
                        <Td>
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar initials={getInitials(c.name)} src={withAdminDocToken((c as any).avatar || (c as any).profileImage || (c as any).photo)} size={36} className="flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-gray-900 truncate max-w-[160px] sm:max-w-[200px]" title={c.name || 'Unknown Coach'}>{c.name || 'Unknown Coach'}</p>
                              <div className="flex flex-col gap-0.5 mt-0.5 min-w-0">

                                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                  <Mail className="h-3 w-3 text-gray-400 shrink-0" />
                                  {c.email ? (
                                    <span className="truncate max-w-[190px]" title={c.email}>{c.email}</span>
                                  ) : (
                                    <span className="text-gray-400 italic text-[11px]">No email</span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                  <Phone className="h-3 w-3 text-gray-400 shrink-0" />
                                  <span>{c.phone || 'No phone'}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </Td>
                        <Td>
                          <div className="flex gap-1 flex-wrap">
                            {(c.sports || []).slice(0, 2).map(s => (
                              <span key={s} className="bg-gray-100 text-gray-700 text-[10px] font-medium px-2 py-0.5 rounded border border-gray-200">
                                {s}
                              </span>
                            ))}
                          </div>
                        </Td>
                        <Td><Badge className={KYC_MAP[c.kyc] || 'badge-gray'}>{c.kyc?.replace('_', ' ') || 'pending'}</Badge></Td>

                        <Td>
                          <div className="flex flex-col gap-0.5 text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="text-gray-400 text-[10px] font-semibold uppercase">Ind:</span>
                              <span className="text-gray-900 font-bold">{fmt(indPrice)}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-gray-400 text-[10px] font-semibold uppercase">Grp:</span>
                              <span className="text-gray-900 font-bold">{fmt(grpPrice)}<span className="text-[10px] text-gray-400 font-normal">/p</span></span>
                            </div>
                            {(c.kyc === 'under_review' || c.kyc === 'pending') && (
                              <span className="text-[9px] text-amber-700 font-semibold bg-amber-50 px-1 py-0.5 rounded border border-amber-200 self-start">
                                Proposed
                              </span>
                            )}
                          </div>
                        </Td>
                        <Td>
                          <div className="flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                            <span className="text-sm font-medium text-gray-900">{c.rating || 0}</span>
                          </div>
                        </Td>
                        <Td><span className="text-sm text-gray-800">{c.sessions || 0}</span></Td>
                        <Td><span className="text-sm text-emerald-600 font-semibold">{fmt(c.netEarnings)}</span></Td>
                        <Td>
                          <Badge className={c.isActive ? 'badge-green' : 'badge-red'}>
                            {c.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </Td>
                        {can('coaches_write') && (
                          <Td className="text-right">
                            <Button
                              variant="outline"
                              className="h-7 text-xs px-2.5 font-semibold text-slate-700 hover:text-slate-900 border-slate-300 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer shadow-xs"
                              onClick={() => setActionCoach(c)}
                            >
                              Actions <ChevronDown className="h-3 w-3 text-slate-400" />
                            </Button>
                          </Td>
                        )}
                      </Tr>
                      {isExp && (
                        <Tr key={c.id + '-exp'}>
                          <Td colSpan={can('coaches_write') ? 10 : 9} className="bg-gray-50/80 p-4">
                            <div className="bg-white rounded-lg border border-gray-200 p-4 grid grid-cols-2 lg:grid-cols-4 gap-4 shadow-xs">
                              <div>
                                <p className="text-[10px] font-semibold text-gray-400 uppercase flex items-center gap-1">
                                  Email <Lock className="h-2.5 w-2.5 text-gray-400" />
                                </p>
                                <p className="text-xs font-semibold text-gray-900 mt-0.5">{c.email || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-[10px] font-semibold text-gray-400 uppercase flex items-center gap-1">
                                  Phone <Lock className="h-2.5 w-2.5 text-gray-400" />
                                </p>
                                <p className="text-xs font-semibold text-gray-900 mt-0.5">{c.phone || 'N/A'}</p>
                              </div>
                              <div><p className="text-[10px] font-semibold text-gray-400 uppercase">Joined</p><p className="text-xs text-gray-800 mt-0.5">{c.joined || 'N/A'}</p></div>
                              <div><p className="text-[10px] font-semibold text-gray-400 uppercase">No Shows</p><p className="text-xs text-gray-800 mt-0.5">{c.noShows || 0}</p></div>
                              <div>
                                <p className="text-[10px] font-semibold text-gray-400 uppercase">Individual Session Price</p>
                                <p className="text-xs font-bold text-gray-900 mt-0.5">{fmt(indPrice)}</p>
                              </div>
                              <div>
                                <p className="text-[10px] font-semibold text-gray-400 uppercase">Group Price / Person</p>
                                <p className="text-xs font-bold text-gray-900 mt-0.5">{fmt(grpPrice)}</p>
                              </div>
                              <div>
                                <p className="text-[10px] font-semibold text-gray-400 uppercase">Net Earnings</p>
                                <p className="text-xs font-bold text-emerald-600 mt-0.5">{fmt(c.netEarnings)}</p>
                              </div>
                              <div>
                                <p className="text-[10px] font-semibold text-gray-400 uppercase">Pending Payout</p>
                                <p className="text-xs font-bold text-amber-600 mt-0.5">{fmt(c.pendingPayout)}</p>
                              </div>

                              {(() => {
                                const docs = getCoachKycDocuments(c);
                                return (
                                  <div className="col-span-2 lg:col-span-4 pt-2 border-t border-gray-100">
                                    <div className="flex items-center justify-between mb-1.5">
                                      <p className="text-[10px] font-semibold text-gray-500 uppercase flex items-center gap-1">
                                        <FileText className="h-3 w-3 text-[#F05A22]" /> Uploaded KYC Documents & Files ({docs.length})
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => openDocsModal(c)}
                                        className="text-[11px] font-semibold text-[#F05A22] hover:underline cursor-pointer"
                                      >
                                        Open Document Viewer
                                      </button>
                                    </div>
                                    {docs.length === 0 ? (
                                      <p className="text-xs text-gray-400 italic">No KYC files found in list payload — click "Open Document Viewer" to fetch full profile files.</p>
                                    ) : (
                                      <div className="flex flex-wrap gap-2">
                                        {docs.map((d, idx) => (
                                          <button
                                            key={idx}
                                            type="button"
                                            onClick={() => openKycDocument(d.url)}
                                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-medium text-gray-800 cursor-pointer"
                                          >
                                            <FileText className="h-3 w-3 text-[#F05A22]" />
                                            <span>{d.label}</span>
                                            <ExternalLink className="h-3 w-3 text-gray-400" />
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                              {can('coaches_write') && (
                                <div className="col-span-2 lg:col-span-4 pt-2 flex items-center justify-between border-t border-gray-100">
                                  <Button
                                    variant="outline"
                                    className="h-7 text-xs text-gray-700 hover:text-gray-900"
                                    onClick={() => openPricingModal(c)}
                                  >
                                    <Edit2 className="h-3 w-3 mr-1 text-[#F05A22]" /> Edit Pricing
                                  </Button>
                                </div>
                              )}
                              {c.bio && (
                                <div className="col-span-2 lg:col-span-4">
                                  <p className="text-[10px] font-semibold text-gray-400 uppercase">Bio</p>
                                  <p className="text-xs text-gray-700 mt-0.5 leading-relaxed">{c.bio}</p>
                                </div>
                              )}
                            </div>
                          </Td>
                        </Tr>
                      )}
                    </React.Fragment>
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
              noun="coaches"
            />
            </>
          )}
        </CardContent>
      </Card>

      <Modal
        open={!!avatarUpload}
        onClose={() => { setAvatarUpload(null); setAvatarError(''); }}
        title={`Update Avatar - ${avatarUpload?.coachName}`}
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="coach-avatar-file" className="block text-xs font-medium text-gray-700 mb-1.5">
              Coach Avatar <span className="text-gray-400 font-normal">(JPG, PNG, WebP · Max 5 MB)</span>
            </label>
            <input
              id="coach-avatar-file"
              name="coachAvatar"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleAvatarUpload}
              disabled={uploadingAvatar}
              className="input-field"
            />
            {uploadingAvatar && <p className="text-xs text-gray-500 mt-1">Uploading...</p>}
            {avatarError && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-2.5 mt-2 leading-relaxed">
                {avatarError}
              </p>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                const id = avatarUpload?.coachId;
                setAvatarUpload(null);
                setAvatarError('');
                reopenManageCoach(id);
              }}
            >
              ← Back
            </Button>
            <Button variant="outline" onClick={() => { setAvatarUpload(null); setAvatarError(''); }}>Cancel</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!approveModal}
        onClose={() => setApproveModal(null)}
        title={`Verify Coach KYC - ${approveModal?.name}`}
        size="md"
      >
        <div className="space-y-4">

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-gray-900 text-sm">{approveModal?.name}</span>
              {(() => {
                const kyc = approveModal?.kyc || 'pending';
                if (kyc === 'approved') {
                  return (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      Approved
                    </span>
                  );
                }
                if (kyc === 'rejected') {
                  return (
                    <span className="text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                      Rejected
                    </span>
                  );
                }
                if (kyc === 'under_review') {
                  return (
                    <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                      Under Review
                    </span>
                  );
                }
                return (
                  <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                    Pending KYC
                  </span>
                );
              })()}
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-600 flex-wrap">
              <span className="flex items-center gap-1"><Mail className="h-3 w-3 text-gray-400" /> {approveModal?.email || 'No email on record'}</span>
              <span>·</span>
              <span className="flex items-center gap-1"><Phone className="h-3 w-3 text-gray-400" /> {approveModal?.phone || 'No phone on record'}</span>
            </div>
            {(approveModal?.financialEligibilityStatus || approveModal?.financialOnboarding) && (
              <div className="mt-2 pt-2 border-t border-gray-200 space-y-1 text-[11px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-gray-700">Financial Status:</span>
                  <Badge className={approveModal.financialEligibilityStatus === 'ELIGIBLE_LIVE' ? 'badge-green' : approveModal.financialEligibilityStatus === 'BLOCKED' ? 'badge-red' : 'badge-amber'}>
                    {approveModal.financialEligibilityStatus || 'PENDING'}
                  </Badge>
                  {approveModal.financialConsentId && (
                    <span className="font-mono text-gray-600">Consent: {approveModal.financialConsentId}</span>
                  )}
                  {approveModal.financialOnboarding?.agreementVersion && (
                    <span className="text-gray-600">Agreement: v{approveModal.financialOnboarding.agreementVersion}</span>
                  )}
                </div>
                {(approveModal.financialOnboarding?.supplierName || approveModal.financialOnboarding?.stateCode || approveModal.financialOnboarding?.supplierGstin) && (
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-gray-600">
                    {approveModal.financialOnboarding?.supplierName && <span>Supplier: <strong className="text-gray-800">{approveModal.financialOnboarding.supplierName}</strong></span>}
                    {approveModal.financialOnboarding?.supplierAddress && <span>Address: <strong className="text-gray-800">{approveModal.financialOnboarding.supplierAddress}</strong></span>}
                    {approveModal.financialOnboarding?.stateCode && <span>State: <strong className="text-gray-800">{approveModal.financialOnboarding.stateCode}</strong></span>}
                    {approveModal.financialOnboarding?.gstRegistration && <span>GST Reg: <strong className="text-gray-800">{String(approveModal.financialOnboarding.gstRegistration)}</strong></span>}
                    {approveModal.financialOnboarding?.supplierGstin && <span>GSTIN: <strong className="font-mono text-gray-800">{approveModal.financialOnboarding.supplierGstin}</strong></span>}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                <Coins className="h-4 w-4 text-[#F05A22]" /> Coach's Proposed Session Rates
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-white border border-slate-200 rounded-lg p-3 text-center shadow-xs">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Proposed 1-on-1 Individual</p>
                <p className="text-lg font-black text-gray-900 mt-0.5">{fmt(approveModal?.requestedIndividualPrice)}</p>
                <p className="text-[10px] text-slate-400">per session</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3 text-center shadow-xs">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Proposed Group (per person)</p>
                <p className="text-lg font-black text-gray-900 mt-0.5">{fmt(approveModal?.requestedGroupPricePerPerson)}</p>
                <p className="text-[10px] text-slate-400">per person / session</p>
              </div>
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed pt-0.5">
              Pricing can be adjusted anytime from Actions → Update Session Pricing.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Lock className="h-3 w-3 text-slate-400" /> Contact Details (Coach-Managed · Read-Only)
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-700">
              <div><span className="text-slate-400">Email:</span> <strong className="text-slate-900">{approveModal?.email || 'Not provided'}</strong></div>
              <div><span className="text-slate-400">Phone:</span> <strong className="text-slate-900">{approveModal?.phone || 'Not provided'}</strong></div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <p className="text-[11px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-[#F05A22]" />
              Uploaded KYC Files & Certificates ({approveModal?.documents?.length || 0})
            </p>
            {!approveModal?.documents || approveModal.documents.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No KYC files found on this coach's profile.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {approveModal.documents.map((doc, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => openKycDocument(doc)}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <KycThumb url={doc.url} publicId={doc.publicId} label={doc.label} isImage={doc.isImage} variant="small" />
                      <span className="text-xs font-semibold text-slate-800 truncate">{doc.label}</span>
                    </div>
                    <span className="text-[11px] font-bold text-[#F05A22] flex items-center gap-1 flex-shrink-0">
                      View <ExternalLink className="h-3 w-3" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#F05A22]" /> Registered Base Location
              </span>
              {baseLoading ? (
                <span className="text-[10px] text-slate-500">Checking...</span>
              ) : baseChangeInfo ? (
                <Badge className={baseChangeInfo.status === 'approved' ? 'badge-green' : baseChangeInfo.status === 'rejected' ? 'badge-red' : 'badge-amber'}>
                  {baseChangeInfo.status}
                </Badge>
              ) : (
                <span className="text-[10px] text-slate-500">No pending base request</span>
              )}
            </div>
            {baseChangeInfo && (
              <div className="space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                  <span className="text-slate-600">
                    {baseChangeInfo.status === 'approved' ? 'Approved Base:' : 'Requested Base:'}{' '}
                    <strong className="text-slate-900 font-mono">
                      {baseChangeInfo.lat !== undefined && baseChangeInfo.lng !== undefined
                        ? `${Number(baseChangeInfo.lat).toFixed(4)}, ${Number(baseChangeInfo.lng).toFixed(4)}`
                        : 'Submitted'}
                    </strong>
                  </span>
                  {baseChangeInfo.prevLat !== undefined && baseChangeInfo.prevLng !== undefined && (
                    <span className="text-[11px] text-slate-500 font-mono">
                      Current: {Number(baseChangeInfo.prevLat).toFixed(4)}, {Number(baseChangeInfo.prevLng).toFixed(4)}
                    </span>
                  )}
                </div>
                {baseChangeInfo.status === 'pending' && (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={baseReason}
                      onChange={e => setBaseReason(e.target.value)}
                      placeholder="Review reason (e.g. Location verified)"
                      className="input-field h-8 text-xs py-1 flex-1"
                    />
                    <div className="flex gap-1.5">
                      <Button
                        variant="primary"
                        disabled={baseBusy}
                        onClick={() => handleBaseReview('APPROVE')}
                        className="h-8 px-2.5 text-[11px]"
                      >
                        Approve Base
                      </Button>
                      <Button
                        variant="danger"
                        disabled={baseBusy}
                        onClick={() => handleBaseReview('REJECT')}
                        className="h-8 px-2.5 text-[11px]"
                      >
                        Reject Base
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {approveErrors.submit && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {approveErrors.submit}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-gray-100">
            <Button
              variant="outline"
              onClick={() => {
                const id = approveModal?.id;
                setApproveModal(null);
                reopenManageCoach(id);
              }}
            >
              ← Back
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => setApproveModal(null)}>Cancel</Button>
              {approveModal?.kyc === 'approved' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  <CheckCircle className="h-3.5 w-3.5" /> KYC Approved
                </span>
              ) : (
                <Button
                  variant="primary"
                  disabled={approving}
                  className="font-bold px-4 text-xs h-9 shadow-xs"
                  onClick={handleApproveConfirm}
                >
                  <CheckCircle className="h-3.5 w-3.5 mr-1.5" />
                  {approving ? 'Verifying...' : 'Approve & Verify KYC'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!pricingModal}
        onClose={() => { setPricingModal(null); setPricingErrors({}); }}
        title={`Edit Pricing - ${pricingModal?.name}`}
        size="md"
      >
        <div className="space-y-4">
          <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5 space-y-2">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Coins className="h-3.5 w-3.5 text-[#F05A22]" /> Coach's Proposed Session Rates
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-white border border-slate-200 rounded-lg p-2.5 text-center shadow-xs">
                <p className="text-[10px] font-semibold text-slate-500 uppercase">1-on-1 Individual</p>
                <p className="text-base font-black text-gray-900 mt-0.5">{fmt(pricingModal?.requestedIndividualPrice)}</p>
                <p className="text-[10px] text-slate-400">per session</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-2.5 text-center shadow-xs">
                <p className="text-[10px] font-semibold text-slate-500 uppercase">Group (per person)</p>
                <p className="text-base font-black text-gray-900 mt-0.5">{fmt(pricingModal?.requestedGroupPricePerPerson)}</p>
                <p className="text-[10px] text-slate-400">per person / session</p>
              </div>
            </div>
          </div>

          <div>
            <Input
              label="Individual Session Price (₹) *"
              type="number"
              min={1}
              placeholder="e.g. 500"
              value={pricingModal?.individualPrice || ''}
              onChange={e => {
                setPricingErrors(prev => ({ ...prev, individualPrice: undefined }));
                setPricingModal(prev => prev ? { ...prev, individualPrice: e.target.value } : null);
              }}
            />
            {pricingErrors.individualPrice && (
              <p className="text-[11px] text-rose-600 font-medium mt-1">{pricingErrors.individualPrice}</p>
            )}
          </div>
          <div>
            <Input
              label="Group Session Price per Person (₹) *"
              type="number"
              min={1}
              placeholder="e.g. 200"
              value={pricingModal?.groupPricePerPerson || ''}
              onChange={e => {
                setPricingErrors(prev => ({ ...prev, groupPricePerPerson: undefined }));
                setPricingModal(prev => prev ? { ...prev, groupPricePerPerson: e.target.value } : null);
              }}
            />
            {pricingErrors.groupPricePerPerson && (
              <p className="text-[11px] text-rose-600 font-medium mt-1">{pricingErrors.groupPricePerPerson}</p>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              className="text-xs text-[#F05A22] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
              onClick={() => {
                if (!pricingModal) return;
                setPricingErrors({});
                setPricingModal(prev => prev ? {
                  ...prev,
                  individualPrice: String(prev.requestedIndividualPrice || ''),
                  groupPricePerPerson: String(prev.requestedGroupPricePerPerson || '')
                } : null);
              }}
            >
              <RotateCcw className="h-3 w-3" /> Use Proposed Rates
            </button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  const id = pricingModal?.id;
                  setPricingModal(null);
                  setPricingErrors({});
                  reopenManageCoach(id);
                }}
              >
                ← Back
              </Button>
              <Button variant="outline" onClick={() => { setPricingModal(null); setPricingErrors({}); }}>Cancel</Button>
              <Button variant="primary" disabled={savingPricing} onClick={handlePricingSave}>
                {savingPricing ? 'Saving...' : 'Save Pricing'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!docsModal}
        onClose={() => setDocsModal(null)}
        title={`Uploaded KYC Files - ${docsModal?.name}`}
        size="md"
      >
        <div className="space-y-3">
          {!docsModal?.documents || docsModal.documents.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
              <FileText className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-600">No KYC documents or uploaded files found for this coach.</p>
              <p className="text-[11px] text-slate-400 mt-1">If the coach uploaded files from the mobile app, verify the backend coach detail endpoint returns their document URLs/keys.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {docsModal.documents.map((doc, idx) => (
                <div key={idx} className="border border-slate-200 rounded-2xl p-3 bg-slate-50/70 flex flex-col gap-2">
                  <KycThumb url={doc.url} publicId={doc.publicId} label={doc.label} isImage={doc.isImage} variant="card" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 truncate">{doc.label}</span>
                    <Button
                      variant="outline"
                      className="h-7 text-[11px] px-2.5 flex-shrink-0"
                      onClick={() => openKycDocument(doc)}
                    >
                      Open <ExternalLink className="h-3 w-3 ml-1" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between pt-2">
            <Button
              variant="outline"
              onClick={() => {
                const id = docsModal?.id;
                setDocsModal(null);
                reopenManageCoach(id);
              }}
            >
              ← Back
            </Button>
            <Button variant="outline" onClick={() => setDocsModal(null)}>Close</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!rejectModal}
        onClose={() => setRejectModal(null)}
        title={`Reject KYC - ${rejectModal?.name}`}
        size="sm"
      >
        <div className="space-y-4">
          <Input
            label="Reason for Rejection"
            placeholder="E.g., Invalid credentials, blurry documents..."
            value={rejectModal?.reason || ''}
            onChange={e => setRejectModal(prev => prev ? { ...prev, reason: e.target.value } : null)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setRejectModal(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleRejectConfirm}>Reject KYC</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!banModal}
        onClose={() => setBanModal(null)}
        title={`Ban Coach - ${banModal?.name}`}
        size="sm"
      >
        <div className="space-y-4">
          <Input
            label="Reason for Banning"
            placeholder="E.g., Violation of terms, misconduct..."
            value={banModal?.reason || ''}
            onChange={e => setBanModal(prev => prev ? { ...prev, reason: e.target.value } : null)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setBanModal(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleBanConfirm}>Ban Coach</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(actionCoach)}
        onClose={() => { setActionCoach(null); setActionCoachDetail(null); }}
        title="Manage Coach"
        size="lg"
      >
        {actionCoach && (
          <div className="space-y-4">

            <div className="flex items-center gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
              <Avatar initials={actionCoach.name ? actionCoach.name.slice(0, 2) : 'CO'} src={withAdminDocToken((actionCoach as any).avatar || (actionCoach as any).profileImage || (actionCoach as any).photo)} size={44} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-slate-900 text-sm truncate">
                    {actionCoach.name || 'Coach'}
                  </h3>
                  <Badge className={
                    actionCoach.kyc === 'approved' ? 'badge-green' :
                    actionCoach.kyc === 'rejected' ? 'badge-red' : 'badge-amber'
                  }>
                    KYC: {actionCoach.kyc || 'Pending'}
                  </Badge>
                  <Badge className={(actionCoachDetail || actionCoach as any).financialEligibilityStatus === 'ELIGIBLE_LIVE' ? 'badge-green' : (actionCoachDetail || actionCoach as any).financialEligibilityStatus === 'BLOCKED' ? 'badge-red' : 'badge-amber'}>
                    {(actionCoachDetail || actionCoach as any).financialEligibilityStatus || 'FINANCIAL: PENDING'}
                  </Badge>
                  {isSuperAdmin && (
                    <Badge className={coachBankList[0]?.status === 'VERIFIED' ? 'badge-green' : coachBankList[0]?.status === 'REJECTED' ? 'badge-red' : 'badge-amber'}>
                      Bank: {coachBankList[0]?.status || 'Not Submitted'}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {getCoachEmail(actionCoach) || 'No email'} · {getCoachPhone(actionCoach) || 'No phone'}
                </p>
              </div>
            </div>

            {isSuperAdmin && (
              <div className="flex gap-1.5 flex-wrap border-b border-slate-200 pb-2.5">
                <FilterPill label="Overview & Actions" active={coachModalTab === 'overview'} onClick={() => setCoachModalTab('overview')} />
                <FilterPill label="Financial Eligibility" active={coachModalTab === 'financial'} onClick={() => setCoachModalTab('financial')} />
                <FilterPill label={`Bank Account (${coachBankList.length})`} active={coachModalTab === 'bank'} onClick={() => setCoachModalTab('bank')} />
              </div>
            )}

            {coachModalTab === 'financial' && isSuperAdmin && (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                {inlineFinForm.msg && (
                  <div className={inlineFinForm.msg.type === 'ok'
                    ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800'
                    : 'rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700'}>
                    {inlineFinForm.msg.text}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Status *</label>
                    <select
                      className="input-field text-xs"
                      value={inlineFinForm.status}
                      onChange={e => setInlineFinForm(p => ({ ...p, status: e.target.value as 'ELIGIBLE_LIVE' | 'BLOCKED' }))}
                    >
                      <option value="ELIGIBLE_LIVE">ELIGIBLE_LIVE</option>
                      <option value="BLOCKED">BLOCKED</option>
                    </select>
                  </div>
                  <Input
                    label="Reference / Ticket *"
                    value={inlineFinForm.reference}
                    onChange={e => setInlineFinForm(p => ({ ...p, reference: e.target.value }))}
                    placeholder="e.g. FIN-2026-001"
                  />
                </div>
                {inlineFinForm.status === 'ELIGIBLE_LIVE' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="State Code (2-digit) *" value={inlineFinForm.stateCode} onChange={e => setInlineFinForm(p => ({ ...p, stateCode: e.target.value }))} placeholder="36" maxLength={2} />
                    <Input label="Supplier Name *" value={inlineFinForm.supplierName} onChange={e => setInlineFinForm(p => ({ ...p, supplierName: e.target.value }))} placeholder="Coach legal name" />
                    <div className="sm:col-span-2">
                      <Input label="Supplier Address *" value={inlineFinForm.supplierAddress} onChange={e => setInlineFinForm(p => ({ ...p, supplierAddress: e.target.value }))} placeholder="Full supplier address" />
                    </div>
                    <div className="sm:col-span-2">
                      <Input label="Verified Supplier GSTIN (Optional)" value={inlineFinForm.supplierGstin} onChange={e => setInlineFinForm(p => ({ ...p, supplierGstin: e.target.value }))} placeholder="15-char GSTIN if applicable" />
                    </div>
                  </div>
                )}
                <div className="flex justify-end">
                  <Button
                    variant="primary"
                    disabled={
                      inlineFinForm.saving ||
                      !inlineFinForm.reference.trim() ||
                      (inlineFinForm.status === 'ELIGIBLE_LIVE' && (!inlineFinForm.stateCode.trim() || !inlineFinForm.supplierName.trim() || !inlineFinForm.supplierAddress.trim()))
                    }
                    onClick={async () => {
                      const cid = String(actionCoach.id || (actionCoach as any)._id);
                      setInlineFinForm(p => ({ ...p, saving: true, msg: null }));
                      try {
                        const payload: Record<string, any> = inlineFinForm.status === 'ELIGIBLE_LIVE'
                          ? {
                              status: 'ELIGIBLE_LIVE',
                              reference: inlineFinForm.reference.trim(),
                              stateCode: inlineFinForm.stateCode.trim(),
                              supplierName: inlineFinForm.supplierName.trim(),
                              supplierAddress: inlineFinForm.supplierAddress.trim(),
                              ...(inlineFinForm.supplierGstin.trim() ? { supplierGstin: inlineFinForm.supplierGstin.trim() } : {}),
                            }
                          : { status: 'BLOCKED', reference: inlineFinForm.reference.trim() };
                        await updateCoachFinancialEligibilityV3(cid, payload);
                        const freshRes = await getAdminCoach(cid).catch(() => null);
                        const fresh = freshRes?.data || freshRes?.coach || freshRes;
                        if (fresh) {
                          setActionCoachDetail(fresh);
                          setCoaches(prev => prev.map(c => (c.id === cid || (c as any)._id === cid) ? { ...c, ...fresh, id: c.id } : c));
                        }
                        setInlineFinForm(p => ({ ...p, saving: false, msg: { type: 'ok', text: `Financial eligibility updated to ${fresh?.financialEligibilityStatus || inlineFinForm.status}.` } }));
                      } catch (e: any) {
                        setInlineFinForm(p => ({ ...p, saving: false, msg: { type: 'err', text: e?.message || 'Failed to update financial eligibility' } }));
                      }
                    }}
                  >
                    {inlineFinForm.saving ? 'Saving...' : 'Save Financial Eligibility'}
                  </Button>
                </div>
              </div>
            )}

            {coachModalTab === 'bank' && isSuperAdmin && (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-800">Coach Bank Account Verification</p>
                  <Button variant="outline" className="h-7 text-[11px]" onClick={() => loadCoachBankAccounts(actionCoach, actionCoachDetail)}>Refresh</Button>
                </div>
                {coachBankMsg && (
                  <div className={coachBankMsg.type === 'ok'
                    ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800'
                    : 'rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700'}>
                    {coachBankMsg.text}
                  </div>
                )}
                {coachBankLoading ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Loading bank submissions...</p>
                ) : coachBankList.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    No bank account submitted by this coach yet. Once the coach submits their bank details and proof document in the Coach App, it will appear right here for verification.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {coachBankList.map((b: any, idx: number) => {
                      const bid = String(b._id || b.id || b.bankAccountId || idx);
                      const last4 = b.lastFour || b.accountNumberLast4 || '';
                      return (
                        <div key={bid} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <p className="font-semibold text-slate-900">{b.accountHolder || b.accountHolderName || actionCoach.name}</p>
                            <p className="font-mono text-[11px] text-slate-600">{last4 ? `****${last4}` : 'Masked'} · {b.ifsc || '—'}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={b.status === 'VERIFIED' ? 'badge-green' : b.status === 'REJECTED' ? 'badge-red' : 'badge-amber'}>{b.status || 'PENDING'}</Badge>
                            <Button variant="outline" className="h-7 text-[11px] bg-white" onClick={async () => {
                              setCoachBankMsg(null);
                              setCoachBankProofUrl('');
                              setCoachBankProofErr('');
                              try {
                                const detRes = await getBankAccountDetailV3(bid);
                                const det = detRes?.data || detRes;
                                setCoachBankSelected({ id: bid, detail: det });
                                const evRef = det?.evidenceReference || det?.proofKey || det?.documentKey || b?.evidenceReference || '';
                                if (evRef) {
                                  try {
                                    const mRes: any = await getMediaSignedUrl(String(evRef));
                                    const u = mRes?.url || mRes?.signedUrl || mRes?.data?.url || mRes?.data?.signedUrl || '';
                                    if (u) setCoachBankProofUrl(u);
                                    else setCoachBankProofErr('Signed proof URL not returned.');
                                  } catch (mErr: any) {
                                    setCoachBankProofErr(mErr?.message || 'Failed to load bank proof.');
                                  }
                                }
                              } catch (e: any) { setCoachBankMsg({ type: 'err', text: e?.message || 'Failed to load bank detail' }); }
                            }}>Inspect & Review</Button>
                          </div>
                        </div>
                      );
                    })}

                    {coachBankSelected && (
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                        <div className="max-h-44 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                          <StructuredDataView data={coachBankSelected.detail} />
                        </div>
                        {coachBankProofErr && <p className="text-xs text-rose-600">{coachBankProofErr}</p>}
                        {coachBankProofUrl && (
                          <div className="space-y-1.5">
                            <img src={coachBankProofUrl} alt="Bank Proof" className="max-h-48 rounded-lg border border-slate-200 object-contain bg-slate-50" />
                            <a href={coachBankProofUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#F05A22] hover:underline inline-block">
                              Open Proof Document ↗
                            </a>
                          </div>
                        )}
                        <Input label="Review Reason *" value={coachBankReason} onChange={e => setCoachBankReason(e.target.value)} placeholder="e.g. Ownership and details verified" />
                        <div className="flex justify-end gap-2">
                          <Button variant="danger" disabled={coachBankBusy || !coachBankReason.trim()} onClick={async () => {
                            setCoachBankBusy(true);
                            setCoachBankMsg(null);
                            try {
                              await reviewBankAccountV3(coachBankSelected.id, { decision: 'REJECTED', reason: coachBankReason.trim() });
                              setCoachBankMsg({ type: 'ok', text: 'Bank account rejected.' });
                              setCoachBankSelected(null);
                              setCoachBankProofUrl('');
                              await loadCoachBankAccounts(actionCoach, actionCoachDetail);
                            } catch (e: any) {
                              if (e?.status === 409) {
                                await loadCoachBankAccounts(actionCoach, actionCoachDetail);
                                setCoachBankMsg({ type: 'err', text: 'Bank status changed (409). Reloaded latest submission.' });
                              } else {
                                setCoachBankMsg({ type: 'err', text: e?.message || 'Reject failed' });
                              }
                            } finally { setCoachBankBusy(false); }
                          }}>Reject</Button>
                          <Button variant="primary" disabled={coachBankBusy || !coachBankReason.trim()} onClick={async () => {
                            setCoachBankBusy(true);
                            setCoachBankMsg(null);
                            try {
                              await reviewBankAccountV3(coachBankSelected.id, { decision: 'VERIFIED', reason: coachBankReason.trim() });
                              setCoachBankMsg({ type: 'ok', text: 'Bank account verified.' });
                              setCoachBankSelected(null);
                              setCoachBankProofUrl('');
                              await loadCoachBankAccounts(actionCoach, actionCoachDetail);
                            } catch (e: any) {
                              if (e?.status === 409) {
                                await loadCoachBankAccounts(actionCoach, actionCoachDetail);
                                setCoachBankMsg({ type: 'err', text: 'Bank status changed (409). Reloaded latest submission.' });
                              } else {
                                setCoachBankMsg({ type: 'err', text: e?.message || 'Verify failed' });
                              }
                            } finally { setCoachBankBusy(false); }
                          }}>Verify (Approve)</Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {coachModalTab === 'overview' && (
            <>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs space-y-2">
              <div className="flex items-center gap-4 flex-wrap text-slate-700">
                <span>Ind: <strong className="text-slate-900">{fmt(getCoachIndPrice(actionCoachDetail || actionCoach))}</strong></span>
                <span>Grp: <strong className="text-slate-900">{fmt(getCoachGrpPrice(actionCoachDetail || actionCoach))}</strong></span>
                <span>Emp: <strong className="text-slate-900">{actionCoachEmployment[0]?.type || (actionCoachDetail as any)?.employmentType || 'TEMPORARY'}</strong></span>
                <span>Account: <strong className={actionCoach.isActive ? 'text-emerald-700' : 'text-rose-700'}>{actionCoach.isActive ? 'Active' : 'Banned/Inactive'}</strong></span>
              </div>
              {(() => {
                const src = actionCoachDetail || actionCoach;
                const spList = Array.isArray(src?.profile?.sports) ? src.profile.sports : (Array.isArray(src?.sports) ? src.sports : []);
                const rb = src?.registeredBase || src?.approvedBase || src?.registeredBaseLocation || src?.baseLocation || src?.base || {};
                const coords = Array.isArray(rb?.coordinates) ? rb.coordinates : (Array.isArray(src?.location?.coordinates) ? src.location.coordinates : null);
                const bLat = rb?.lat ?? rb?.latitude ?? src?.baseLat ?? (coords ? coords[1] : undefined);
                const bLng = rb?.lng ?? rb?.longitude ?? src?.baseLng ?? (coords ? coords[0] : undefined);
                const hasBase = bLat !== undefined && bLng !== undefined && (Number(bLat) !== 0 || Number(bLng) !== 0);
                const fo = src?.financialOnboarding || {};
                return (
                  <div className="space-y-1.5 text-[11px] text-slate-600">
                    {spList.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {spList.map((sp: string) => <Badge key={sp} className="badge-blue">{sp}</Badge>)}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      <span>
                        Registered Base:{' '}
                        {hasBase ? <strong className="text-emerald-700">Approved ({Number(bLat).toFixed(4)}, {Number(bLng).toFixed(4)})</strong> : <strong className="text-amber-700">Not approved / missing</strong>}
                      </span>
                      {fo.consentId && <span>Consent: <strong className="font-mono text-slate-800">{fo.consentId}</strong></span>}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="space-y-2">
              {isSuperAdmin && (
                <button
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-left cursor-pointer"
                  onClick={async () => {
                    const cid = String(actionCoach.id || (actionCoach as any)._id);
                    const src = actionCoachDetail || actionCoach;
                    const curSports = Array.isArray(src?.profile?.sports) ? src.profile.sports : (Array.isArray(src?.sports) ? src.sports : []);
                    if (activeSportsList.length === 0) {
                      const spRes = await getSports().catch(() => null);
                      const names = extractDataList<any>(spRes).map((s: any) => typeof s === 'string' ? s : (s?.name || s?.title || '')).filter(Boolean);
                      setActiveSportsList(names.length > 0 ? names : ['Badminton', 'Tennis', 'Cricket', 'Football', 'Swimming', 'Basketball']);
                    }
                    setSportsModal({
                      coachId: cid,
                      coachName: actionCoach.name || 'Coach',
                      selectedSports: curSports,
                      individualPrice: String(getCoachIndPrice(src) || ''),
                      groupPricePerPerson: String(getCoachGrpPrice(src) || ''),
                      saving: false,
                      error: '',
                    });
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-blue-50 text-blue-600"><Award className="h-4 w-4" /></div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Edit Sports & Pricing</p>
                      <p className="text-[11px] text-slate-500">Update active sports and session pricing</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              )}
              {isSuperAdmin && (
                <button
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-left cursor-pointer"
                  onClick={async () => {
                    const cid = String(actionCoach.id || (actionCoach as any)._id);
                    const detRes = await getAdminCoach(cid).catch(() => null);
                    const det = detRes?.data || detRes?.coach || detRes || actionCoachDetail || actionCoach;
                    const fo = det?.financialOnboarding || {};
                    setFinEligModal({
                      coachId: cid,
                      coachName: actionCoach.name || 'Coach',
                      status: det?.financialEligibilityStatus === 'BLOCKED' ? 'BLOCKED' : 'ELIGIBLE_LIVE',
                      reference: '',
                      stateCode: fo.stateCode || '36',
                      supplierName: fo.supplierName || actionCoach.name || '',
                      supplierAddress: fo.supplierAddress || '',
                      supplierGstin: fo.supplierGstin || '',
                      saving: false,
                      error: '',
                    });
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-orange-50 text-[#F05A22]"><Coins className="h-4 w-4" /></div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Set Live Financial Eligibility</p>
                      <p className="text-[11px] text-slate-500">Activate ELIGIBLE_LIVE or BLOCKED with supplier & state details</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              )}
              <button
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-left cursor-pointer"
                onClick={() => {
                  const target = actionCoach;
                  setActionCoach(null);
                  openApproveModal(target);
                }}
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600"><CheckCircle className="h-4 w-4" /></div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      {actionCoach.kyc === 'approved'
                        ? 'KYC Approved · Review Credentials & Rates'
                        : 'Verify KYC & Set Approved Rates'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {actionCoach.kyc === 'approved'
                        ? 'Inspect KYC documents and adjust approved session rates'
                        : 'Approve coach credentials and decide session pricing'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>

              <button
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-left cursor-pointer"
                onClick={() => {
                  const target = actionCoach;
                  setActionCoach(null);
                  openPricingModal(target);
                }}
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-amber-50 text-amber-600"><Coins className="h-4 w-4" /></div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Update Session Pricing</p>
                    <p className="text-[11px] text-slate-500">Change 1-on-1 individual and group session rates</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>

              <button
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-left cursor-pointer"
                onClick={() => {
                  const target = actionCoach;
                  setActionCoach(null);
                  openDocsModal(target);
                }}
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-blue-50 text-blue-600"><FileText className="h-4 w-4" /></div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">View Uploaded KYC Files</p>
                    <p className="text-[11px] text-slate-500">Inspect ID proof, certificates, and uploaded documents</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>

              <button
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-left cursor-pointer"
                onClick={() => {
                  const target = actionCoach;
                  setActionCoach(null);
                  setAvatarUpload({ coachId: target.id || target._id, coachName: target.name || 'Coach' });
                }}
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-teal-50 text-teal-600"><Upload className="h-4 w-4" /></div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Upload Profile Avatar</p>
                    <p className="text-[11px] text-slate-500">Update coach profile picture</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>

              <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                {actionCoach.isActive ? (
                  <button
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
                    onClick={() => {
                      const id = actionCoach.id || actionCoach._id;
                      const name = actionCoach.name || 'Coach';
                      setActionCoach(null);
                      setBanModal({ id, name, reason: '' });
                    }}
                  >
                    Ban / Suspend Coach
                  </button>
                ) : (
                  <button
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
                    onClick={() => {
                      const id = actionCoach.id || actionCoach._id;
                      setActionCoach(null);
                      handleActivateConfirm(id);
                    }}
                  >
                    Activate Coach
                  </button>
                )}

                {(actionCoach.kyc === 'under_review' || actionCoach.kyc === 'pending') && (
                  <button
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
                    onClick={() => {
                      const id = actionCoach.id || actionCoach._id;
                      const name = actionCoach.name || 'Coach';
                      setActionCoach(null);
                      setRejectModal({ id, name, reason: '' });
                    }}
                  >
                    Reject Application
                  </button>
                )}
              </div>

              <button
                className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
                onClick={() => {
                  const target = actionCoach;
                  setActionCoach(null);
                  openEmploymentModal(target);
                }}
              >
                Manage Employment Type
              </button>

              <div className="pt-2 border-t border-slate-100">
                <button
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-rose-200 bg-rose-50/50 hover:bg-rose-50 transition-colors text-left cursor-pointer"
                  onClick={() => {
                    const id = actionCoach.id || actionCoach._id;
                    const name = actionCoach.name || 'Coach';
                    const target = actionCoach;
                    setActionCoach(null);
                    openDeleteModal(id, name, target);
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-rose-100 text-rose-600"><Trash2 className="h-4 w-4" /></div>
                    <div>
                      <p className="text-xs font-bold text-rose-700">Delete Coach Record</p>
                      <p className="text-[11px] text-rose-500">Permanently remove coach from system</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-rose-400" />
                </button>
              </div>
            </div>
            </>
            )}
          </div>
        )}
      </Modal>

      <Modal open={!!deleteModal} onClose={() => setDeleteModal(null)} title={`Delete Coach — ${deleteModal?.name || ''}`} size="lg">
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Review and clear any active commitments below before deleting. Accounts with saved employment or financial history are retained by the server (use Suspend/Ban instead).
          </p>

          {deleteChecks.loading ? (
            <p className="text-xs text-slate-500 py-6 text-center">Checking coach commitments and history...</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-auto">
              <div className="rounded-xl border border-slate-200 p-3 bg-slate-50 space-y-2">
                <p className="text-xs font-bold text-slate-800">Active Coaching Sessions ({deleteChecks.sessions.length})</p>
                {deleteChecks.sessions.length === 0 ? (
                  <p className="text-[11px] text-slate-500">No active sessions assigned.</p>
                ) : deleteChecks.sessions.map((s: any, idx: number) => {
                  const sid = String(s._id || s.id || idx);
                  return (
                    <div key={sid} className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
                      <span className="truncate">{s.sport || 'Session'} · {s.date || (s.startAt ? new Date(s.startAt).toLocaleDateString('en-IN') : sid)}</span>
                      <Button variant="danger" className="h-6 text-[10px] px-2" onClick={async () => {
                        try {
                          const key = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `del-${Date.now()}`;
                          await cancelAdminSessionV2(sid, 'Cancelled prior to coach removal', key, typeof s.revision === 'number' ? s.revision : undefined);
                          if (deleteModal) openDeleteModal(deleteModal.id, deleteModal.name);
                        } catch (e: any) { alert(e?.message || 'Failed to cancel session'); }
                      }}>Cancel Session</Button>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-slate-200 p-3 bg-slate-50 space-y-2">
                <p className="text-xs font-bold text-slate-800">Pending Leave Requests ({deleteChecks.leaves.length})</p>
                {deleteChecks.leaves.length === 0 ? (
                  <p className="text-[11px] text-slate-500">No pending leave requests.</p>
                ) : deleteChecks.leaves.map((l: any, idx: number) => {
                  const lid = String(l._id || l.id || idx);
                  return (
                    <div key={lid} className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
                      <span className="truncate">{l.startDate || ''} → {l.endDate || ''}</span>
                      <div className="flex gap-1">
                        <Button variant="primary" className="h-6 text-[10px] px-2" onClick={async () => {
                          try { await reviewAdminLeaveV2(lid, 'APPROVE', 'Resolved before coach deletion'); if (deleteModal) openDeleteModal(deleteModal.id, deleteModal.name); }
                          catch (e: any) { alert(e?.message || 'Failed'); }
                        }}>Approve</Button>
                        <Button variant="danger" className="h-6 text-[10px] px-2" onClick={async () => {
                          try { await reviewAdminLeaveV2(lid, 'REJECT', 'Resolved before coach deletion'); if (deleteModal) openDeleteModal(deleteModal.id, deleteModal.name); }
                          catch (e: any) { alert(e?.message || 'Failed'); }
                        }}>Reject</Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl border border-slate-200 p-2.5 bg-slate-50">
                  <p className="text-[10px] uppercase text-slate-500">Pending Swaps</p>
                  <p className="font-bold text-slate-900 mt-0.5">{deleteChecks.swaps.length}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-2.5 bg-slate-50">
                  <p className="text-[10px] uppercase text-slate-500">Employment Records</p>
                  <p className="font-bold text-slate-900 mt-0.5">{deleteChecks.employment.length}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-2.5 bg-slate-50">
                  <p className="text-[10px] uppercase text-slate-500">Payroll Runs</p>
                  <p className="font-bold text-slate-900 mt-0.5">{deleteChecks.payrolls.length}</p>
                </div>
              </div>
            </div>
          )}

          {deleteChecks.error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 space-y-2">
              <p className="font-semibold">{deleteChecks.error}</p>
              <Button variant="outline" className="h-7 text-[11px]" onClick={() => {
                if (!deleteModal) return;
                const { id, name } = deleteModal;
                setDeleteModal(null);
                setBanModal({ id, name, reason: '' });
              }}>Suspend / Ban Coach Instead</Button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              onClick={() => {
                const backCoach = deleteModal?.coach;
                setDeleteModal(null);
                if (backCoach) setActionCoach(backCoach);
              }}
              disabled={deleteChecks.deleting}
            >
              ← Back
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setDeleteModal(null)} disabled={deleteChecks.deleting}>Cancel</Button>
              <Button variant="danger" onClick={handleDeleteConfirm} disabled={deleteChecks.deleting || deleteChecks.loading}>
                {deleteChecks.deleting ? 'Deleting...' : 'Delete Coach'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={empModal.open} onClose={() => setEmpModal(prev => ({ ...prev, open: false }))} title={`Employment Type — ${empModal.coachName}`}>
        {empModal.loading ? (
          <p className="text-xs text-slate-500 py-6 text-center">Loading employment history...</p>
        ) : (
          <div className="flex flex-col gap-3">
            {empSavedMsg && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                {empSavedMsg}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Month (YYYY-MM)</label>
                <Input value={empModal.month} onChange={e => setEmpModal(prev => ({ ...prev, month: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800"
                  value={isSuperAdmin ? empModal.type : 'TEMPORARY'}
                  onChange={e => setEmpModal(prev => ({ ...prev, type: e.target.value as 'TEMPORARY' | 'PERMANENT' }))}
                  disabled={!isSuperAdmin}
                >
                  <option value="TEMPORARY">TEMPORARY</option>
                  {isSuperAdmin && <option value="PERMANENT">PERMANENT</option>}
                </select>
              </div>
            </div>
            {isSuperAdmin && empModal.type === 'PERMANENT' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Salary (₹)</label>
                <Input type="number" value={empModal.salaryRupees} onChange={e => setEmpModal(prev => ({ ...prev, salaryRupees: e.target.value }))} placeholder="e.g. 25000" />
              </div>
            )}
            {!isSuperAdmin && Array.isArray(empModal.data) && empModal.data.some((item: any) => String(item.month || '') === empModal.month && String(item.type || '').toUpperCase() === 'PERMANENT') && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                This month is already marked Permanent. Only a Super Admin can edit Permanent months or salary.
              </p>
            )}
            {Array.isArray(empModal.data) && empModal.data.length > 0 ? (
              <div className="space-y-1.5 max-h-40 overflow-auto">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Employment History</p>
                {empModal.data.map((item: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                    <span className="font-medium text-slate-700">{item.month || 'Current'}</span>
                    <div className="flex items-center gap-2">
                      <Badge className={item.type === 'PERMANENT' ? 'badge-green' : 'badge-blue'}>{item.type || 'TEMPORARY'}</Badge>
                      {item.salaryPaise ? <span className="font-semibold text-slate-800">₹{Math.round(item.salaryPaise / 100).toLocaleString()}</span> : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No prior employment records yet.</p>
            )}
            <div className="flex items-center justify-between gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  const backCoach = empModal.coach;
                  setEmpModal(prev => ({ ...prev, open: false }));
                  if (backCoach) setActionCoach(backCoach);
                }}
                disabled={empModal.saving}
              >
                ← Back
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setEmpModal(prev => ({ ...prev, open: false }))} disabled={empModal.saving}>Cancel</Button>
                <Button
                  variant="primary"
                  onClick={handleSaveEmployment}
                  disabled={empModal.saving || (!isSuperAdmin && Array.isArray(empModal.data) && empModal.data.some((item: any) => String(item.month || '') === empModal.month && String(item.type || '').toUpperCase() === 'PERMANENT'))}
                >
                  {empModal.saving ? 'Saving...' : 'Save Employment'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!finEligModal} onClose={() => setFinEligModal(null)} title={`Financial Eligibility — ${finEligModal?.coachName || ''}`} size="md">
        {finEligModal && (
          <div className="space-y-3">
            {finEligModal.error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{finEligModal.error}</div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Status *</label>
                <select
                  className="input-field text-xs"
                  value={finEligModal.status}
                  onChange={e => setFinEligModal(p => p ? { ...p, status: e.target.value as 'ELIGIBLE_LIVE' | 'BLOCKED' } : null)}
                >
                  <option value="ELIGIBLE_LIVE">ELIGIBLE_LIVE</option>
                  <option value="BLOCKED">BLOCKED</option>
                </select>
              </div>
              <Input
                label="Reference / Ticket *"
                value={finEligModal.reference}
                onChange={e => setFinEligModal(p => p ? { ...p, reference: e.target.value } : null)}
                placeholder="e.g. FIN-2026-001"
              />
            </div>

            {finEligModal.status === 'ELIGIBLE_LIVE' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="State Code (2-digit) *"
                  value={finEligModal.stateCode}
                  onChange={e => setFinEligModal(p => p ? { ...p, stateCode: e.target.value } : null)}
                  placeholder="e.g. 36"
                  maxLength={2}
                />
                <Input
                  label="Supplier Name *"
                  value={finEligModal.supplierName}
                  onChange={e => setFinEligModal(p => p ? { ...p, supplierName: e.target.value } : null)}
                  placeholder="Coach / Supplier legal name"
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Supplier Address *"
                    value={finEligModal.supplierAddress}
                    onChange={e => setFinEligModal(p => p ? { ...p, supplierAddress: e.target.value } : null)}
                    placeholder="Full registered supplier address"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label="Verified Supplier GSTIN (Optional)"
                    value={finEligModal.supplierGstin}
                    onChange={e => setFinEligModal(p => p ? { ...p, supplierGstin: e.target.value } : null)}
                    placeholder="15-character GSTIN if applicable"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <Button variant="outline" onClick={() => setFinEligModal(null)} disabled={finEligModal.saving}>Cancel</Button>
              <Button
                variant="primary"
                disabled={
                  finEligModal.saving ||
                  !finEligModal.reference.trim() ||
                  (finEligModal.status === 'ELIGIBLE_LIVE' && (!finEligModal.stateCode.trim() || !finEligModal.supplierName.trim() || !finEligModal.supplierAddress.trim()))
                }
                onClick={async () => {
                  setFinEligModal(p => p ? { ...p, saving: true, error: '' } : null);
                  try {
                    const payload: Record<string, any> = finEligModal.status === 'ELIGIBLE_LIVE'
                      ? {
                          status: 'ELIGIBLE_LIVE',
                          reference: finEligModal.reference.trim(),
                          stateCode: finEligModal.stateCode.trim(),
                          supplierName: finEligModal.supplierName.trim(),
                          supplierAddress: finEligModal.supplierAddress.trim(),
                          ...(finEligModal.supplierGstin.trim() ? { supplierGstin: finEligModal.supplierGstin.trim() } : {}),
                        }
                      : {
                          status: 'BLOCKED',
                          reference: finEligModal.reference.trim(),
                        };
                    await updateCoachFinancialEligibilityV3(finEligModal.coachId, payload);
                    const freshRes = await getAdminCoach(finEligModal.coachId).catch(() => null);
                    const fresh = freshRes?.data || freshRes?.coach || freshRes;
                    if (fresh) {
                      setActionCoachDetail(fresh);
                      setCoaches(prev => prev.map(c => (c.id === finEligModal.coachId || (c as any)._id === finEligModal.coachId) ? { ...c, ...fresh, id: c.id } : c));
                    }
                    setFinEligModal(null);
                  } catch (e: any) {
                    setFinEligModal(p => p ? { ...p, saving: false, error: e?.message || 'Failed to update financial eligibility' } : null);
                  }
                }}
              >
                {finEligModal.saving ? 'Saving...' : 'Update Eligibility'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
      <Modal open={!!sportsModal} onClose={() => setSportsModal(null)} title={`Edit Sports & Pricing — ${sportsModal?.coachName || ''}`} size="md">
        {sportsModal && (
          <div className="space-y-4">
            {sportsModal.error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{sportsModal.error}</div>
            )}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Active Sports</label>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set([...activeSportsList, ...sportsModal.selectedSports])).map(sp => {
                  const active = sportsModal.selectedSports.includes(sp);
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSportsModal(p => p ? {
                        ...p,
                        selectedSports: active ? p.selectedSports.filter(x => x !== sp) : [...p.selectedSports, sp],
                      } : null)}
                      className={active
                        ? 'px-3 py-1 rounded-full text-xs font-semibold bg-orange-50 text-[#c2410c] border border-[#fdba74] cursor-pointer'
                        : 'px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer'}
                    >
                      {sp}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Individual Price (₹)"
                type="number"
                value={sportsModal.individualPrice}
                onChange={e => setSportsModal(p => p ? { ...p, individualPrice: e.target.value } : null)}
              />
              <Input
                label="Group Price / Person (₹)"
                type="number"
                value={sportsModal.groupPricePerPerson}
                onChange={e => setSportsModal(p => p ? { ...p, groupPricePerPerson: e.target.value } : null)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <Button variant="outline" onClick={() => setSportsModal(null)} disabled={sportsModal.saving}>Cancel</Button>
              <Button
                variant="primary"
                disabled={sportsModal.saving || sportsModal.selectedSports.length === 0}
                onClick={async () => {
                  setSportsModal(p => p ? { ...p, saving: true, error: '' } : null);
                  try {
                    const ind = Number(sportsModal.individualPrice);
                    const grp = Number(sportsModal.groupPricePerPerson);
                    await updateAdminCoach(sportsModal.coachId, {
                      sports: sportsModal.selectedSports,
                      ...(Number.isFinite(ind) && ind > 0 ? { individualPrice: ind } : {}),
                      ...(Number.isFinite(grp) && grp > 0 ? { groupPricePerPerson: grp } : {}),
                    });
                    const freshRes = await getAdminCoach(sportsModal.coachId).catch(() => null);
                    const fresh = freshRes?.data || freshRes?.coach || freshRes;
                    if (fresh) {
                      setActionCoachDetail(fresh);
                      setCoaches(prev => prev.map(c => (c.id === sportsModal.coachId || (c as any)._id === sportsModal.coachId) ? { ...c, ...fresh, id: c.id } : c));
                    }
                    setSportsModal(null);
                  } catch (e: any) {
                    setSportsModal(p => p ? { ...p, saving: false, error: e?.message || 'Failed to update coach sports/pricing' } : null);
                  }
                }}
              >
                {sportsModal.saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
      <Modal open={workforceModal.open} onClose={() => setWorkforceModal(prev => ({ ...prev, open: false }))} title="Workforce, Leave & Payroll" size="lg">
        <div className="flex flex-col gap-4">
          <div className="flex gap-2 flex-wrap">
            <FilterPill label="Leave Requests" active={workforceModal.tab === 'leave'} onClick={() => loadWorkforceTab('leave')} />
            <FilterPill label="Payroll Runs" active={workforceModal.tab === 'payroll'} onClick={() => loadWorkforceTab('payroll')} />
            <FilterPill label="Cancellations & Adjustments" active={workforceModal.tab === 'cancellations'} onClick={() => loadWorkforceTab('cancellations')} />
            {isSuperAdmin && (
              <>
                <FilterPill label="Holidays" active={workforceModal.tab === 'holidays'} onClick={() => loadWorkforceTab('holidays')} />
                <FilterPill label="Work Policies" active={workforceModal.tab === 'policies'} onClick={() => loadWorkforceTab('policies')} />
                <FilterPill label="Overtime" active={workforceModal.tab === 'overtime'} onClick={() => loadWorkforceTab('overtime')} />
              </>
            )}
          </div>

          {workforceModal.loading ? (
            <p className="text-xs text-slate-500 py-8 text-center">Loading records...</p>
          ) : workforceModal.tab === 'leave' ? (
            v2Leaves.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No leave requests found.</p>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <select className="input-field h-8 text-xs py-1" value={leavePaidCategory} onChange={e => setLeavePaidCategory(e.target.value as any)}>
                    <option value="">Paid Category (Optional)</option>
                    <option value="ADDITIONAL">ADDITIONAL</option>
                    <option value="STATUTORY">STATUTORY</option>
                  </select>
                  {leavePaidCategory === 'STATUTORY' && (
                    <Input placeholder="Statutory Reference *" value={leaveStatutoryRef} onChange={e => setLeaveStatutoryRef(e.target.value)} />
                  )}
                </div>
                <div className="space-y-2 max-h-80 overflow-auto">
                {v2Leaves.map((l: any, i: number) => {
                  const id = String(l._id || l.id || i);
                  const st = String(l.status || 'PENDING').toUpperCase();
                  return (
                    <div key={id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{l.coach?.name || l.coachName || l.coachId || id}</p>
                        <p className="text-[11px] text-slate-600">{l.startDate || ''} → {l.endDate || ''} · {st}</p>
                      </div>
                      <div className="flex gap-1.5 flex-shrink-0">
                        <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                          try {
                            const r: any = await getAdminLeaveAffectedWorkV2(id);
                            setV2DetailText({ title: `Affected Work (${id})`, data: r?.data ?? r });
                          } catch (e: any) { alert(e?.message || 'Failed'); }
                        }}>Affected</Button>
                        {st === 'PENDING' && (isSuperAdmin || can('v4_leave_review')) && (
                          <>
                            <Button variant="primary" className="h-7 text-[10px] px-2" onClick={async () => {
                              if (leavePaidCategory === 'STATUTORY' && !leaveStatutoryRef.trim()) {
                                alert('Statutory reference is required when Paid Category is STATUTORY.');
                                return;
                              }
                              try {
                                await reviewAdminLeaveV2(id, 'APPROVE', 'Approved by admin', {
                                  ...(leavePaidCategory ? { paidCategory: leavePaidCategory } : {}),
                                  ...(leavePaidCategory === 'STATUTORY' ? { statutoryReference: leaveStatutoryRef.trim() } : {})
                                });
                                await loadWorkforceTab('leave');
                              } catch (e: any) { alert(e?.message || 'Failed'); }
                            }}>Approve</Button>
                            <Button variant="danger" className="h-7 text-[10px] px-2" onClick={async () => {
                              try { await reviewAdminLeaveV2(id, 'REJECT', 'Rejected by admin'); await loadWorkforceTab('leave'); }
                              catch (e: any) { alert(e?.message || 'Failed'); }
                            }}>Reject</Button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>
            )
          ) : workforceModal.tab === 'payroll' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <Input placeholder="Coach ID" value={v2PayrollForm.coachId} onChange={e => setV2PayrollForm(prev => ({ ...prev, coachId: e.target.value }))} />
                <Input placeholder="YYYY-MM" value={v2PayrollForm.month} onChange={e => setV2PayrollForm(prev => ({ ...prev, month: e.target.value }))} />
                <Button variant="primary" className="h-9 text-xs" onClick={async () => {
                  if (!v2PayrollForm.coachId.trim()) { alert('Enter Coach ID'); return; }
                  try { await createAdminPayrollV2(v2PayrollForm); await loadWorkforceTab('payroll'); }
                  catch (e: any) { alert(e?.message || 'Failed to create payroll'); }
                }}>Create Payroll</Button>
              </div>
              <div className="space-y-2 max-h-80 overflow-auto">
                {v2Payrolls.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No payroll runs found.</p>
                ) : v2Payrolls.map((p: any, i: number) => {
                  const id = String(p._id || p.id || i);
                  const pStatus = String(p.status || 'DRAFT').toUpperCase();
                  const isClosed = pStatus === 'CLOSED';
                  return (
                    <div key={id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{p.coach?.name || p.coachId || id} · {p.month || ''}</p>
                        <p className="text-[11px] text-slate-600">{pStatus} · ₹{(((p.netSalaryPaise ?? p.netPayPaise ?? p.amountPaise) || 0) / 100).toFixed(2)}</p>
                      </div>
                      {!isClosed && (
                        <div className="flex gap-1 flex-wrap flex-shrink-0">
                          {(isSuperAdmin || can('v4_payroll_prepare')) && (
                            <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                              try { await calculateAdminPayrollV2(id, 'Recalculated by admin'); await loadWorkforceTab('payroll'); }
                              catch (e: any) { alert(e?.message || 'Failed'); }
                            }}>Calculate</Button>
                          )}
                          {isSuperAdmin && pStatus !== 'APPROVED' && (
                            <Button variant="primary" className="h-7 text-[10px] px-2" onClick={async () => {
                              try { await approveAdminPayrollV2(id, typeof p.revision === 'number' ? p.revision : 1, 'Approved by admin'); await loadWorkforceTab('payroll'); }
                              catch (e: any) { alert(e?.message || 'Failed'); }
                            }}>Approve</Button>
                          )}
                          {(isSuperAdmin || can('v4_payroll_payment_record')) && pStatus === 'APPROVED' && (
                            <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                              try {
                                await recordAdminPayrollPaymentV2(id, {
                                  paymentReference: `PAY-${Date.now()}`,
                                  amountPaise: p.netSalaryPaise ?? p.netPayPaise ?? p.amountPaise ?? 0,
                                  paidAt: new Date().toISOString(),
                                  reason: 'Recorded by admin'
                                });
                                await loadWorkforceTab('payroll');
                              } catch (e: any) { alert(e?.message || 'Failed'); }
                            }}>Pay</Button>
                          )}
                          {isSuperAdmin && (
                <button
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-left cursor-pointer"
                  onClick={async () => {
                    const cid = String(actionCoach.id || (actionCoach as any)._id);
                    const src = actionCoachDetail || actionCoach;
                    const curSports = Array.isArray(src?.profile?.sports) ? src.profile.sports : (Array.isArray(src?.sports) ? src.sports : []);
                    if (activeSportsList.length === 0) {
                      const spRes = await getSports().catch(() => null);
                      const names = extractDataList<any>(spRes).map((s: any) => typeof s === 'string' ? s : (s?.name || s?.title || '')).filter(Boolean);
                      setActiveSportsList(names.length > 0 ? names : ['Badminton', 'Tennis', 'Cricket', 'Football', 'Swimming', 'Basketball']);
                    }
                    setSportsModal({
                      coachId: cid,
                      coachName: actionCoach.name || 'Coach',
                      selectedSports: curSports,
                      individualPrice: String(getCoachIndPrice(src) || ''),
                      groupPricePerPerson: String(getCoachGrpPrice(src) || ''),
                      saving: false,
                      error: '',
                    });
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-blue-50 text-blue-600"><Award className="h-4 w-4" /></div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Edit Sports & Pricing</p>
                      <p className="text-[11px] text-slate-500">Update active sports and session pricing</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              )}
              {isSuperAdmin && (
                            <Button variant="danger" className="h-7 text-[10px] px-2" onClick={async () => {
                              try { await closeAdminPayrollV2(id, 'Closed by admin'); await loadWorkforceTab('payroll'); }
                              catch (e: any) { alert(e?.message || 'Failed'); }
                            }}>Close</Button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-auto">
              <p className="text-xs font-bold text-slate-700">Coach Cancellations ({v2Cancellations.length})</p>
              {v2Cancellations.map((c: any, i: number) => {
                const id = String(c._id || c.id || i);
                return (
                  <div key={id} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{c.coach?.name || c.coachId || id}</p>
                      <p className="text-[11px] text-slate-600 truncate">{c.reason || c.status || 'PENDING'}</p>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      {isSuperAdmin && (
                <button
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-left cursor-pointer"
                  onClick={async () => {
                    const cid = String(actionCoach.id || (actionCoach as any)._id);
                    const src = actionCoachDetail || actionCoach;
                    const curSports = Array.isArray(src?.profile?.sports) ? src.profile.sports : (Array.isArray(src?.sports) ? src.sports : []);
                    if (activeSportsList.length === 0) {
                      const spRes = await getSports().catch(() => null);
                      const names = extractDataList<any>(spRes).map((s: any) => typeof s === 'string' ? s : (s?.name || s?.title || '')).filter(Boolean);
                      setActiveSportsList(names.length > 0 ? names : ['Badminton', 'Tennis', 'Cricket', 'Football', 'Swimming', 'Basketball']);
                    }
                    setSportsModal({
                      coachId: cid,
                      coachName: actionCoach.name || 'Coach',
                      selectedSports: curSports,
                      individualPrice: String(getCoachIndPrice(src) || ''),
                      groupPricePerPerson: String(getCoachGrpPrice(src) || ''),
                      saving: false,
                      error: '',
                    });
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-blue-50 text-blue-600"><Award className="h-4 w-4" /></div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Edit Sports & Pricing</p>
                      <p className="text-[11px] text-slate-500">Update active sports and session pricing</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              )}
              {isSuperAdmin && (
                        <>
                          <Button variant="primary" className="h-7 text-[10px] px-2" onClick={async () => {
                            try { await reviewAdminCancellationV2(id, { decision: 'JUSTIFIED', reason: 'Justified by admin' }); await loadWorkforceTab('cancellations'); }
                            catch (e: any) { alert(e?.message || 'Failed'); }
                          }}>Justified</Button>
                          <Button variant="danger" className="h-7 text-[10px] px-2" onClick={async () => {
                            try { await reviewAdminCancellationV2(id, { decision: 'UNJUSTIFIED', reason: 'Unjustified by admin' }); await loadWorkforceTab('cancellations'); }
                            catch (e: any) { alert(e?.message || 'Failed'); }
                          }}>Unjustified</Button>
                        </>
                      )}
                      {(isSuperAdmin || can('v4_payroll_prepare')) && (
                        <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                          try { await adjustAdminCancellationV2(id, { reason: 'Penalty adjusted by admin' }); await loadWorkforceTab('cancellations'); }
                          catch (e: any) { alert(e?.message || 'Failed'); }
                        }}>Adjust</Button>
                      )}
                    </div>
                  </div>
                );
              })}
              <p className="text-xs font-bold text-slate-700 pt-2">Payroll Adjustments ({v2Adjustments.length})</p>
              {v2Adjustments.map((a: any, i: number) => {
                const id = String(a._id || a.id || i);
                return (
                  <div key={id} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{a.coach?.name || a.coachId || id}</p>
                      <p className="text-[11px] text-slate-600 truncate">{a.reason || a.status || 'PENDING'}</p>
                    </div>
                    <Button variant="primary" className="h-7 text-[10px] px-2" onClick={async () => {
                      try { await reviewAdminPayrollAdjustmentV2(id, { decision: 'APPROVE', reason: 'Reviewed by admin' }); await loadWorkforceTab('cancellations'); }
                      catch (e: any) { alert(e?.message || 'Failed'); }
                    }}>Approve</Button>
                  </div>
                );
              })}
            </div>
          )}

          {workforceModal.tab === 'holidays' && !workforceModal.loading && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <Input type="date" value={v2HolidayForm.date} onChange={e => setV2HolidayForm(prev => ({ ...prev, date: e.target.value }))} />
                <Input placeholder="Holiday name" value={v2HolidayForm.name} onChange={e => setV2HolidayForm(prev => ({ ...prev, name: e.target.value }))} />
                <Button variant="primary" className="h-9 text-xs" onClick={async () => {
                  if (!v2HolidayForm.name.trim()) { alert('Enter holiday name'); return; }
                  try {
                    await createAdminHolidayV2({ date: v2HolidayForm.date, name: v2HolidayForm.name.trim(), reason: v2HolidayForm.reason.trim() || undefined });
                    setV2HolidayForm(prev => ({ ...prev, name: '', reason: '' }));
                    await loadWorkforceTab('holidays');
                  } catch (e: any) { alert(e?.message || 'Failed to add holiday'); }
                }}>Add Holiday</Button>
              </div>
              <div className="space-y-2 max-h-72 overflow-auto">
                {v2Holidays.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No holidays configured.</p>
                ) : v2Holidays.map((h: any, i: number) => {
                  const id = String(h._id || h.id || i);
                  return (
                    <div key={id} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">{h.name || 'Holiday'}</p>
                        <p className="text-[11px] text-slate-500">{h.date ? String(h.date).slice(0, 10) : ''}</p>
                      </div>
                      <div className="flex gap-1.5 flex-shrink-0">
                        <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                          try { await disableAdminHolidayV2(id, 'Disabled by admin'); await loadWorkforceTab('holidays'); }
                          catch (e: any) { alert(e?.message || 'Failed'); }
                        }}>Disable</Button>
                        <Button variant="danger" className="h-7 text-[10px] px-2" onClick={async () => {
                          try { await deleteAdminHolidayV2(id); await loadWorkforceTab('holidays'); }
                          catch (e: any) { alert(e?.message || 'Failed'); }
                        }}>Remove</Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {workforceModal.tab === 'policies' && !workforceModal.loading && (
            <div className="space-y-3">
              {v2Policies && (
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(v2Policies).filter(([k, v]) => k !== 'phone' && k !== 'phoneNumber' && (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.trim() !== ''))).map(([k, v]) => (
                    <div key={k} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                      <p className="text-[10px] uppercase text-slate-500 truncate">{k.replace(/([A-Z])/g, ' $1').trim()}</p>
                      <p className="text-xs font-bold text-slate-900 mt-0.5">{String(v)}</p>
                    </div>
                  ))}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Update Policy Configuration</label>
                <textarea
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-xs font-mono text-slate-800"
                  rows={5}
                  value={v2PolicyDraft}
                  onChange={e => setV2PolicyDraft(e.target.value)}
                />
              </div>
              <div className="flex justify-end">
                <Button variant="primary" className="h-8 text-xs" onClick={async () => {
                  try {
                    const parsed = JSON.parse(v2PolicyDraft || '{}');
                    await updateAdminWorkPoliciesV2(parsed);
                    await loadWorkforceTab('policies');
                  } catch (e: any) { alert(e?.message || 'Invalid JSON or update failed'); }
                }}>Save Work Policies</Button>
              </div>
            </div>
          )}

          {workforceModal.tab === 'overtime' && !workforceModal.loading && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <Input placeholder="Coach ID" value={v2OvertimeForm.coachId} onChange={e => setV2OvertimeForm(prev => ({ ...prev, coachId: e.target.value }))} />
                <Input type="number" placeholder="Hours" value={v2OvertimeForm.hours} onChange={e => setV2OvertimeForm(prev => ({ ...prev, hours: e.target.value }))} />
                <Button variant="primary" className="h-9 text-xs" onClick={async () => {
                  if (!v2OvertimeForm.coachId.trim()) { alert('Enter Coach ID'); return; }
                  try {
                    await createAdminOvertimeV2({ coachId: v2OvertimeForm.coachId.trim(), hours: Number(v2OvertimeForm.hours || 1), reason: v2OvertimeForm.reason });
                    setV2OvertimeForm(prev => ({ ...prev, coachId: '' }));
                    await loadWorkforceTab('overtime');
                  } catch (e: any) { alert(e?.message || 'Failed to record overtime'); }
                }}>Add Overtime</Button>
              </div>
              <div className="space-y-2 max-h-72 overflow-auto">
                {v2Overtime.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No overtime records found.</p>
                ) : v2Overtime.map((o: any, i: number) => {
                const id = String(o._id || o.id || i);
                const st = String(o.status || 'PENDING').toUpperCase();
                return (
                  <div key={id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{o.coach?.name || o.coachName || o.coachId || id}</p>
                      <p className="text-[11px] text-slate-600">{o.hours ?? o.minutes ?? ''} · {st}</p>
                    </div>
                    {st === 'PENDING' && (
                      <div className="flex gap-1.5 flex-shrink-0">
                        <Button variant="primary" className="h-7 text-[10px] px-2" onClick={async () => {
                          try { await reviewAdminOvertimeV2(id, { decision: 'APPROVE', reason: 'Approved by admin' }); await loadWorkforceTab('overtime'); }
                          catch (e: any) { alert(e?.message || 'Failed'); }
                        }}>Approve</Button>
                        <Button variant="danger" className="h-7 text-[10px] px-2" onClick={async () => {
                          try { await reviewAdminOvertimeV2(id, { decision: 'REJECT', reason: 'Rejected by admin' }); await loadWorkforceTab('overtime'); }
                          catch (e: any) { alert(e?.message || 'Failed'); }
                        }}>Reject</Button>
                      </div>
                    )}
                  </div>
                );
              })}
              </div>
            </div>
          )}

          {v2DetailText && (
            <div className="border-t border-slate-200 pt-3">
              <div className="flex justify-between items-center mb-1">
                <p className="text-xs font-bold text-slate-700">{v2DetailText.title}</p>
                <button className="text-xs text-slate-500 hover:text-slate-800" onClick={() => setV2DetailText(null)}>Close</button>
              </div>
              <StructuredDataView data={v2DetailText.data} />
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

