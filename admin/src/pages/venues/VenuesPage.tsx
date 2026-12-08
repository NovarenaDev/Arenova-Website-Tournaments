import { useState, useEffect, useCallback } from 'react';
import { MapPin, Building2, Star, Plus, CheckCircle, Pencil, Trash2, Eye, CalendarDays, Settings2, UserCheck, Coins, ArrowLeft, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Badge, Button, SearchBar, FilterPill, StatCard, Table, Thead, Tbody, Th, Td, Tr, EmptyState, Modal, ConfirmDialog, Input, Textarea, DetailRow, Pagination, usePagination, TableSkeleton } from '../../components/ui';
import {
  getAdminVenues, getVenues, getVenue, createVenue, updateVenue, deleteVenue, uploadImage, extractDataList,
  getVenueV2, updateVenueV2, getVenueSchedulesV2, createVenueScheduleV2, updateVenueScheduleV2,
  getVenueOccurrencesV2, updateSchedulePricingV2, getVenueEligibleCoachesV2, assignOccurrenceCoachV2,
  getVenueLegacyMappingsV2, updateVenueLegacyMappingsV2, deleteCoachingSessionV2,
  getVenueCourtsV2, getVenueCourtDetailV2, createVenueCourtV2, updateVenueCourtV2, deleteVenueCourtV2,
  getAdminCoaches
} from '../../api';
import { useAuth } from '../../contexts/AuthContext';

const STATUS_MAP: Record<string, string> = { active: 'badge-green', pending: 'badge-amber', inactive: 'badge-gray', rejected: 'badge-red' };
type Venue = { id: string; _id?: string; name: string; location?: string; city?: string; address?: string; sports: string[]; rating: number; courts?: number; pricePerHour?: number; pricePerHr?: string; status: string; verified?: boolean; desc?: string; description?: string; added?: string; images?: string[]; lat?: number; lng?: number; timeZone?: string; type?: string; enabled?: boolean; coaching?: { defaultPricePaise?: number }; };
const FILTERS = ['All', 'Active', 'Pending', 'Inactive'];
const ALL_SPORTS = ['Cricket', 'Football', 'Tennis', 'Badminton', 'Swimming', 'Basketball'];
const DAYS_OF_WEEK = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const TIME_SLOTS = [
  { label: '6–7 AM', start: '06:00', end: '07:00' },
  { label: '7–8 AM', start: '07:00', end: '08:00' },
  { label: '8–9 AM', start: '08:00', end: '09:00' },
  { label: '4–5 PM', start: '16:00', end: '17:00' },
  { label: '5–6 PM', start: '17:00', end: '18:00' },
  { label: '6–7 PM', start: '18:00', end: '19:00' },
  { label: '7–8 PM', start: '19:00', end: '20:00' },
  { label: '8–9 PM', start: '20:00', end: '21:00' },
];

function VenueStudioScreen({
  venue,
  onBack,
  onSavedVenue,
}: {
  venue: Venue | null;
  onBack: () => void;
  onSavedVenue: (saved: Venue) => void;
}) {
  const { isSuperAdmin, can } = useAuth();
  const [activeVenue, setActiveVenue] = useState<Venue | null>(venue);
  const venueId = String(activeVenue?._id || activeVenue?.id || '');
  const isEdit = Boolean(venueId);

  const [studioMsg, setStudioMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingVenue, setSavingVenue] = useState(false);
  const [savingAction, setSavingAction] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const [form, setForm] = useState({
    name: venue?.name || '',
    city: venue?.city || venue?.location || '',
    address: venue?.address || '',
    sports: venue?.sports?.length ? venue.sports : ['Badminton'],
    pricePerHour: String(venue?.pricePerHour || venue?.coaching?.defaultPricePaise ? (venue?.coaching?.defaultPricePaise ? Math.round(venue.coaching.defaultPricePaise / 100) : venue?.pricePerHour) : '500'),
    desc: venue?.desc || venue?.description || '',
    images: venue?.images || [] as string[],
  });
  const [customSport, setCustomSport] = useState('');
  const [uploading, setUploading] = useState(false);

  const [vType, setVType] = useState(venue?.type || 'COMMUNITIES');
  const [lat, setLat] = useState(String(venue?.lat ?? '17.43'));
  const [lng, setLng] = useState(String(venue?.lng ?? '78.45'));
  const [timeZone, setTimeZone] = useState(venue?.timeZone || 'Asia/Kolkata');
  const [openTime, setOpenTime] = useState('06:00');
  const [closeTime, setCloseTime] = useState('22:00');
  const [enabled, setEnabled] = useState(venue?.enabled ?? true);
  const [verified, setVerified] = useState(venue?.verified ?? true);
  const [locating, setLocating] = useState(false);

  const [courts, setCourts] = useState<any[]>([]);
  const [courtsLoading, setCourtsLoading] = useState(false);
  const [courtSport, setCourtSport] = useState(venue?.sports?.[0] || 'Badminton');
  const [courtName, setCourtName] = useState('');
  const [courtNameTouched, setCourtNameTouched] = useState(false);
  const [confirmDeleteCourtId, setConfirmDeleteCourtId] = useState<string | null>(null);
  const [courtDetail, setCourtDetail] = useState<{ court: any; blockers?: any; conflictError?: string } | null>(null);

  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(() => new Date(Date.now() + 21 * 86400000).toISOString().split('T')[0]);
  const [daysOfWeek, setDaysOfWeek] = useState<string[]>(['MON', 'WED', 'FRI']);
  const [sportConfigs, setSportConfigs] = useState<Record<string, { startTime: string; endTime: string; courtIds: string[]; coachId?: string }>>({});
  const [schedules, setSchedules] = useState<any[]>([]);
  const [confirmCancelSchedId, setConfirmCancelSchedId] = useState<string | null>(null);

  const [adminCoaches, setAdminCoaches] = useState<any[]>([]);
  const [occurrences, setOccurrences] = useState<any[]>([]);
  const [occLoading, setOccLoading] = useState(false);
  const [eligibleByOcc, setEligibleByOcc] = useState<Record<string, any[]>>({});
  const [selectedCoachByOcc, setSelectedCoachByOcc] = useState<Record<string, string>>({});
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});

  const [legacyOpen, setLegacyOpen] = useState(false);
  const [legacyNamesInput, setLegacyNamesInput] = useState('');
  const [legacyIdsInput, setLegacyIdsInput] = useState('');
  const [legacyRawObj, setLegacyRawObj] = useState<Record<string, any>>({});

  const loadCourts = useCallback(async (vid: string) => {
    if (!vid) return;
    setCourtsLoading(true);
    try {
      const res = await getVenueCourtsV2(vid);
      const list = extractDataList<any>(res);
      setCourts(list);
    } catch {
      setCourts([]);
    } finally {
      setCourtsLoading(false);
    }
  }, []);

  const loadSchedules = useCallback(async (vid: string) => {
    if (!vid) return;
    try {
      const res = await getVenueSchedulesV2(vid);
      setSchedules(extractDataList<any>(res));
    } catch {
      setSchedules([]);
    }
  }, []);

  const loadOccurrences = useCallback(async (vid: string, fromStr?: string, toStr?: string) => {
    if (!vid) return;
    setOccLoading(true);
    try {
      const res = await getVenueOccurrencesV2(vid, {
        from: fromStr || startDate,
        to: toStr || endDate,
        checkConflicts: 'true',
      });
      setOccurrences(extractDataList<any>(res));
    } catch (err: any) {
      setOccurrences([]);
      setStudioMsg({ type: 'err', text: err?.message || 'Failed to load court occurrences' });
    } finally {
      setOccLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    getAdminCoaches({ limit: 100 }).then((res: any) => {
      const list = extractDataList<any>(res).filter((c: any) => !c.status || String(c.status).toLowerCase() === 'approved' || String(c.status).toLowerCase() === 'active');
      setAdminCoaches(list);
    }).catch(() => setAdminCoaches([]));
  }, []);

  useEffect(() => {
    setActiveVenue(venue);
    const initialSports = venue?.sports?.length ? venue.sports : ['Badminton'];
    setForm({
      name: venue?.name || '',
      city: venue?.city || venue?.location || '',
      address: venue?.address || '',
      sports: initialSports,
      pricePerHour: String(venue?.coaching?.defaultPricePaise ? Math.round(venue.coaching.defaultPricePaise / 100) : (venue?.pricePerHour || 500)),
      desc: venue?.desc || venue?.description || '',
      images: venue?.images || [],
    });
    setVType(venue?.type || 'COMMUNITIES');
    setLat(String(venue?.lat ?? '17.43'));
    setLng(String(venue?.lng ?? '78.45'));
    setTimeZone(venue?.timeZone || 'Asia/Kolkata');
    setEnabled(venue?.enabled ?? true);
    setVerified(venue?.verified ?? true);
    setCourtSport(initialSports[0] || 'Badminton');
    setTouched({});
    setSubmitAttempted(false);
    setStudioMsg(null);

    const vid = String(venue?._id || venue?.id || '');
    if (vid) {
      getVenueV2(vid).then((res: any) => {
        const d = res?.data || res;
        if (!d || typeof d !== 'object') return;
        if (d.type) setVType(d.type);
        if (d.lat !== undefined) setLat(String(d.lat));
        if (d.lng !== undefined) setLng(String(d.lng));
        if (d.timeZone) setTimeZone(d.timeZone);
        if (d.coaching?.defaultPricePaise) {
          setForm(prev => ({ ...prev, pricePerHour: String(Math.round(d.coaching.defaultPricePaise / 100)) }));
        }
        if (Array.isArray(d.hours) && d.hours[0]) {
          if (d.hours[0].open) setOpenTime(d.hours[0].open);
          if (d.hours[0].close) setCloseTime(d.hours[0].close);
        }
        if (d.enabled !== undefined) setEnabled(Boolean(d.enabled));
        if (d.verified !== undefined) setVerified(Boolean(d.verified));
      }).catch(() => {});
      loadCourts(vid);
      loadSchedules(vid);
      loadOccurrences(vid);
      if (isSuperAdmin) {
        getVenueLegacyMappingsV2(vid).then((res: any) => {
          const d = res?.data ?? res ?? {};
          setLegacyRawObj(d);
          const names = Array.isArray(d?.venueNames) ? d.venueNames : Array.isArray(d?.legacyNames) ? d.legacyNames : [];
          const ids = Array.isArray(d?.venueIds) ? d.venueIds : Array.isArray(d?.legacyVenueIds) ? d.legacyVenueIds : [];
          setLegacyNamesInput(names.join(', '));
          setLegacyIdsInput(ids.join(', '));
        }).catch(() => {});
      }
    }
  }, [venue, isSuperAdmin, loadCourts, loadSchedules, loadOccurrences]);

  const latNum = Number(lat);
  const lngNum = Number(lng);
  const priceNum = Number(form.pricePerHour);

  const fieldErrors = {
    name: !form.name.trim() ? 'Venue name is required.' : '',
    city: !form.city.trim() ? 'City is required.' : '',
    address: !form.address.trim() ? 'Street address is required for player navigation.' : '',
    sports: form.sports.length === 0 ? 'Select at least one sport.' : '',
    pricePerHour: !Number.isFinite(priceNum) || priceNum < 1 ? 'Enter a valid hourly price (minimum ₹1).' : '',
    lat: !lat.trim() || !Number.isFinite(latNum) || latNum < -90 || latNum > 90 || (latNum === 0 && lngNum === 0)
      ? 'Enter a valid Latitude (-90 to 90).' : '',
    lng: !lng.trim() || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180 || (latNum === 0 && lngNum === 0)
      ? 'Enter a valid Longitude (-180 to 180).' : '',
    hours: !openTime || !closeTime || openTime >= closeTime ? 'Close time must be after Open time.' : '',
  };

  const missingSummary: string[] = [];
  if (fieldErrors.name) missingSummary.push('Venue Name');
  if (fieldErrors.city) missingSummary.push('City');
  if (fieldErrors.address) missingSummary.push('Street Address');
  if (fieldErrors.sports) missingSummary.push('Sports');
  if (fieldErrors.pricePerHour) missingSummary.push('Price/Hour');
  if (fieldErrors.lat || fieldErrors.lng) missingSummary.push('GPS Coordinates');
  if (fieldErrors.hours) missingSummary.push('Operating Hours');

  const isFormValid = missingSummary.length === 0;
  const showErr = (k: keyof typeof fieldErrors) => (submitAttempted || touched[k]) ? fieldErrors[k] : '';
  const markTouched = (k: string) => setTouched(prev => ({ ...prev, [k]: true }));

  const activeCourts = courts.filter(c => c.active !== false);
  const sportOptions = Array.from(new Set([...form.sports, ...ALL_SPORTS]));

  const toggleSport = (sp: string) => {
    markTouched('sports');
    setForm(f => {
      const next = f.sports.includes(sp) ? f.sports.filter(s => s !== sp) : [...f.sports, sp];
      if (next.length > 0 && !next.includes(courtSport)) setCourtSport(next[0]);
      return { ...f, sports: next };
    });
  };

  const addCustomSport = () => {
    const clean = customSport.trim();
    if (!clean) return;
    if (!form.sports.some(s => s.toLowerCase() === clean.toLowerCase())) {
      setForm(f => ({ ...f, sports: [...f.sports, clean] }));
    }
    setCustomSport('');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const res = await uploadImage(file);
      if (res.success) setForm(f => ({ ...f, images: [...f.images, res.url] }));
    } catch (err: any) {
      setStudioMsg({ type: 'err', text: err?.message || 'Image upload failed' });
    } finally {
      setUploading(false);
    }
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setStudioMsg({ type: 'err', text: 'GPS location is not supported by this browser.' });
      return;
    }
    setStudioMsg(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setStudioMsg({ type: 'ok', text: 'Current GPS coordinates captured.' });
        setLocating(false);
      },
      err => {
        setStudioMsg({ type: 'err', text: err?.message || 'Unable to get current GPS location.' });
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleFindFromAddress = async () => {
    const query = [form.address, form.city, form.name].map(s => s.trim()).filter(Boolean).join(', ');
    if (!query) {
      setStudioMsg({ type: 'err', text: 'Enter City and Street Address first to look up coordinates.' });
      return;
    }
    setStudioMsg(null);
    setLocating(true);
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`);
      const results = await resp.json();
      if (Array.isArray(results) && results[0]?.lat && results[0]?.lon) {
        setLat(Number(results[0].lat).toFixed(6));
        setLng(Number(results[0].lon).toFixed(6));
        setStudioMsg({ type: 'ok', text: `Location pinned: ${results[0].display_name}` });
      } else {
        setStudioMsg({ type: 'err', text: 'Could not find coordinates for that address. Try adding a landmark or use GPS.' });
      }
    } catch {
      setStudioMsg({ type: 'err', text: 'Address lookup failed. Enter coordinates manually or use GPS.' });
    } finally {
      setLocating(false);
    }
  };

  const saveVenueAndConfig = async (): Promise<string | null> => {
    setSubmitAttempted(true);
    setStudioMsg(null);
    if (!isFormValid) {
      setStudioMsg({ type: 'err', text: `Please complete all mandatory fields: ${missingSummary.join(', ')}.` });
      return null;
    }
    setSavingVenue(true);
    try {
      const payload = {
        ...form,
        status: activeVenue?.status || 'active',
        pricePerHour: Number(form.pricePerHour || 0),
        lat: latNum,
        lng: lngNum,
      };
      let vid = venueId;
      let savedObj: Venue | null = activeVenue;
      if (vid) {
        await updateVenue(vid, payload);
        savedObj = { ...activeVenue!, ...payload, id: vid, _id: vid };
      } else {
        const res = await createVenue(payload);
        const raw = res?.data || res;
        vid = String(raw?._id || raw?.id || '');
        savedObj = { ...raw, id: vid, _id: vid };
      }

      const pricePaise = Math.round(priceNum * 100);
      const baseV2 = {
        type: vType,
        lat: latNum,
        lng: lngNum,
        timeZone: timeZone.trim() || 'Asia/Kolkata',
        hours: DAYS_OF_WEEK.map(day => ({ day, open: openTime, close: closeTime })),
        closures: [],
        enabled,
        verified,
      };
      try {
        await updateVenueV2(vid, pricePaise >= 100 ? { ...baseV2, coaching: { defaultPricePaise: pricePaise } } : baseV2);
      } catch (v2Err: any) {
        if (v2Err?.status === 400 && pricePaise >= 100) {
          await updateVenueV2(vid, baseV2);
        } else {
          throw v2Err;
        }
      }

      if (savedObj) {
        setActiveVenue(savedObj);
        onSavedVenue(savedObj);
      }
      setStudioMsg({ type: 'ok', text: isEdit ? 'Venue details, GPS location, and hours saved.' : 'Venue created! Now add at least one active court below.' });
      await loadCourts(vid);
      await loadSchedules(vid);
      await loadOccurrences(vid);
      return vid;
    } catch (err: any) {
      setStudioMsg({ type: 'err', text: err?.message || 'Failed to save venue' });
      return null;
    } finally {
      setSavingVenue(false);
    }
  };

  const handleAddCourt = async () => {
    setCourtNameTouched(true);
    if (!venueId) return;
    if (!courtName.trim()) return;
    setStudioMsg(null);
    setSavingAction(true);
    try {
      await createVenueCourtV2(venueId, { name: courtName.trim(), sport: courtSport, active: true });
      setCourtName('');
      setCourtNameTouched(false);
      setStudioMsg({ type: 'ok', text: `Court added for ${courtSport}.` });
      await loadCourts(venueId);
    } catch (err: any) {
      setStudioMsg({ type: 'err', text: err?.message || 'Failed to add court' });
    } finally {
      setSavingAction(false);
    }
  };

  const handleDeleteCourtConfirmed = async (c: any) => {
    const cid = String(c._id || c.id);
    setStudioMsg(null);
    setSavingAction(true);
    try {
      await deleteVenueCourtV2(venueId, cid);
      setConfirmDeleteCourtId(null);
      setCourtDetail(null);
      setStudioMsg({ type: 'ok', text: `Court "${c.name || cid}" deleted.` });
      await loadCourts(venueId);
    } catch (err: any) {
      setConfirmDeleteCourtId(null);
      if (err?.status === 409) {
        const res: any = await getVenueCourtDetailV2(venueId, cid).catch(() => null);
        const d = res?.data ?? res;
        setCourtDetail({ court: d?.court || c, blockers: d?.blockers, conflictError: err?.message });
      }
      setStudioMsg({ type: 'err', text: err?.message || 'Failed to delete court' });
    } finally {
      setSavingAction(false);
    }
  };

  const applyDatePreset = (days: number) => {
    const start = new Date();
    const end = new Date(Date.now() + days * 86400000);
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  };

  const autoAssignPreferredCoaches = async (vid: string, sportCoachMap: Record<string, string>): Promise<{ assigned: number; note: string }> => {
    const entries = Object.entries(sportCoachMap).filter(([, cid]) => Boolean(cid));
    if (entries.length === 0) return { assigned: 0, note: '' };
    let assigned = 0;
    let firstErr = '';
    try {
      const res = await getVenueOccurrencesV2(vid, { from: startDate, to: endDate, checkConflicts: 'true' });
      const occs = extractDataList<any>(res);
      for (const occ of occs) {
        const occSport = String(occ.sport || '').toLowerCase();
        const match = entries.find(([sp]) => sp.toLowerCase() === occSport);
        if (!match) continue;
        const alreadyAssigned = Boolean(occ.coach?.name || occ.coachName || occ.latestAssignment?.coachName);
        if (alreadyAssigned) continue;
        const occId = String(occ._id || occ.id);
        try {
          await assignOccurrenceCoachV2(occId, {
            coachId: match[1],
            expectedRevision: Number(occ.assignmentRevision ?? occ.revision ?? 0),
          });
          assigned += 1;
        } catch (err: any) {
          if (!firstErr) firstErr = err?.message || 'Coach not eligible for one or more slots';
        }
      }
    } catch {}
    return { assigned, note: firstErr };
  };

  const handleLoadEligibleCoaches = async (occId: string) => {
    if (!venueId) return;
    try {
      const res = await getVenueEligibleCoachesV2(venueId, occId);
      const list = extractDataList<any>(res);
      setEligibleByOcc(prev => ({ ...prev, [occId]: list }));
      if (list[0]) {
        const cid = String(list[0]._id || list[0].id);
        setSelectedCoachByOcc(prev => ({ ...prev, [occId]: prev[occId] || cid }));
      }
      if (list.length === 0) {
        setStudioMsg({ type: 'err', text: 'No eligible coaches found within 5 km for that sport and time slot.' });
      }
    } catch (err: any) {
      setStudioMsg({ type: 'err', text: err?.message || 'Failed to load eligible coaches' });
    }
  };

  const handleAssignCoach = async (occ: any) => {
    const occId = String(occ._id || occ.id);
    const coachId = selectedCoachByOcc[occId];
    if (!coachId) return;
    setStudioMsg(null);
    setSavingAction(true);
    try {
      await assignOccurrenceCoachV2(occId, {
        coachId,
        expectedRevision: Number(occ.assignmentRevision ?? occ.revision ?? 0),
      });
      setStudioMsg({ type: 'ok', text: 'Coach assigned to court occurrence.' });
      await loadOccurrences(venueId);
    } catch (err: any) {
      setStudioMsg({ type: 'err', text: err?.message || 'Coach assignment failed' });
    } finally {
      setSavingAction(false);
    }
  };

  const handleAssignAllUnassigned = async (coachId: string) => {
    if (!coachId) return;
    const unassigned = occurrences.filter(o => !(o.coach?.name || o.coachName || o.latestAssignment?.coachName));
    if (unassigned.length === 0) return;
    setStudioMsg(null);
    setSavingAction(true);
    let assignedCount = 0;
    try {
      for (const occ of unassigned) {
        const occId = String(occ._id || occ.id);
        await assignOccurrenceCoachV2(occId, {
          coachId,
          expectedRevision: Number(occ.assignmentRevision ?? occ.revision ?? 0),
        });
        assignedCount += 1;
      }
      setStudioMsg({ type: 'ok', text: `Assigned coach to ${assignedCount} court occurrence${assignedCount === 1 ? '' : 's'}.` });
      await loadOccurrences(venueId);
    } catch (err: any) {
      setStudioMsg({ type: 'err', text: err?.message || `Assigned ${assignedCount}, then failed.` });
      await loadOccurrences(venueId);
    } finally {
      setSavingAction(false);
    }
  };

  const handleUpdateSchedulePrice = async (occ: any) => {
    const schedId = String(occ.scheduleId?._id || occ.scheduleId || '');
    const occId = String(occ._id || occ.id);
    if (!schedId) {
      setStudioMsg({ type: 'err', text: 'Schedule ID missing on occurrence.' });
      return;
    }
    const rupees = Number(priceInputs[occId] || 0);
    if (!rupees || rupees < 1) {
      setStudioMsg({ type: 'err', text: 'Enter a price of at least ₹1.' });
      return;
    }
    setStudioMsg(null);
    try {
      await updateSchedulePricingV2(venueId, schedId, {
        pricePaise: Math.round(rupees * 100),
        currency: 'INR',
        expectedRevision: Number(occ.scheduleRevision ?? occ.revision ?? 1),
      });
      setStudioMsg({ type: 'ok', text: `Schedule price updated to ₹${rupees}.` });
      await loadOccurrences(venueId);
    } catch (err: any) {
      setStudioMsg({ type: 'err', text: err?.message || 'Failed to update schedule price' });
    }
  };

  const handleConfirmLegacyMappings = async () => {
    if (!venueId) return;
    setStudioMsg(null);
    setSavingAction(true);
    try {
      const venueNames = legacyNamesInput.split(',').map(s => s.trim()).filter(Boolean);
      const venueIds = legacyIdsInput.split(',').map(s => s.trim()).filter(Boolean);
      await updateVenueLegacyMappingsV2(venueId, { venueNames, venueIds });
      setStudioMsg({ type: 'ok', text: 'Legacy venue aliases saved. If the same time still shows a legacy conflict, choose a non-overlapping time slot.' });
    } catch (err: any) {
      setStudioMsg({ type: 'err', text: err?.message || 'Failed to save legacy aliases' });
    } finally {
      setSavingAction(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 p-3 sm:p-5 max-w-6xl mx-auto w-full">
      <div className="sticky top-0 z-10 -mx-3 sm:-mx-5 px-3 sm:px-5 py-3 bg-white/95 backdrop-blur border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="outline" className="h-9 gap-1.5" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" /> Back to Venues
          </Button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {isEdit ? `Manage Venue — ${activeVenue?.name || form.name}` : 'Add New Venue'}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
              <span className={isFormValid ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                1. Details & Location {isFormValid ? '✓' : '(Required)'}
              </span>
              <span>→</span>
              <span className={activeCourts.length > 0 ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                2. Courts ({activeCourts.length}) {activeCourts.length > 0 ? '✓' : ''}
              </span>
              <span>→</span>
              <span className={schedules.length > 0 ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                3. Schedules & Coaches ({schedules.length}) {schedules.length > 0 ? '✓' : ''}
              </span>
            </div>
          </div>
        </div>
        <Button variant="primary" disabled={savingVenue || !isFormValid} onClick={saveVenueAndConfig}>
          {savingVenue ? 'Saving...' : (isEdit ? 'Save Venue & Location' : 'Create Venue')}
        </Button>
      </div>

      {studioMsg && (
        <div className={studioMsg.type === 'ok'
          ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800'
          : 'rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 space-y-2'}>
          <div>{studioMsg.text}</div>
          {studioMsg.type === 'err' && studioMsg.text.toLowerCase().includes('legacy') && isSuperAdmin && venueId && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-rose-200">
              <span className="text-[11px] text-rose-700">
                Try a non-overlapping time slot, or review & save legacy venue aliases in Section 4 below.
              </span>
              <Button variant="outline" className="h-7 text-[11px] px-2.5 bg-white" onClick={() => setLegacyOpen(true)}>
                Open Legacy Aliases
              </Button>
            </div>
          )}
        </div>
      )}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>1. Venue Details, Sports & Exact Location</CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">All fields marked with * are mandatory before creating or saving the venue.</p>
          </div>
          {!isFormValid && (
            <Badge className="badge-amber">Missing: {missingSummary.join(', ')}</Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div>
                <Input
                  label="Venue Name *"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  onBlur={() => markTouched('name')}
                  placeholder="e.g. Ace Sports Arena"
                  className={showErr('name') ? 'border-rose-400 bg-rose-50/30' : ''}
                />
                {showErr('name') && <p className="text-[11px] font-medium text-rose-600 mt-1">{showErr('name')}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Input
                    label="City *"
                    value={form.city}
                    onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                    onBlur={() => markTouched('city')}
                    placeholder="e.g. Hyderabad"
                    className={showErr('city') ? 'border-rose-400 bg-rose-50/30' : ''}
                  />
                  {showErr('city') && <p className="text-[11px] font-medium text-rose-600 mt-1">{showErr('city')}</p>}
                </div>
                <div>
                  <Input
                    label="Default Price / Hour (₹) *"
                    type="number"
                    min={1}
                    value={form.pricePerHour}
                    onChange={e => setForm(f => ({ ...f, pricePerHour: e.target.value }))}
                    onBlur={() => markTouched('pricePerHour')}
                    placeholder="e.g. 500"
                    className={showErr('pricePerHour') ? 'border-rose-400 bg-rose-50/30' : ''}
                  />
                  {showErr('pricePerHour') && <p className="text-[11px] font-medium text-rose-600 mt-1">{showErr('pricePerHour')}</p>}
                </div>
              </div>

              <div>
                <Input
                  label="Street Address *"
                  value={form.address}
                  onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                  onBlur={() => markTouched('address')}
                  placeholder="Plot 12, Jubilee Hills, Road No. 36"
                  className={showErr('address') ? 'border-rose-400 bg-rose-50/30' : ''}
                />
                {showErr('address') && <p className="text-[11px] font-medium text-rose-600 mt-1">{showErr('address')}</p>}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Sports Offered *</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {sportOptions.map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSport(s)}
                      className={form.sports.includes(s)
                        ? 'px-3 py-1 rounded-full text-xs font-semibold bg-orange-50 text-[#c2410c] border border-[#fdba74] cursor-pointer'
                        : 'px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer'}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={customSport}
                    onChange={e => setCustomSport(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomSport(); } }}
                    placeholder="Add another sport (e.g. Squash)"
                    className="input-field flex-1 text-xs"
                  />
                  <Button variant="outline" onClick={addCustomSport}>Add Sport</Button>
                </div>
                {showErr('sports') && <p className="text-[11px] font-medium text-rose-600 mt-1">{showErr('sports')}</p>}
              </div>

              <Textarea
                label="Description (Optional)"
                value={form.desc}
                onChange={e => setForm(f => ({ ...f, desc: e.target.value }))}
                rows={2}
                placeholder="Facilities, parking, lighting, surface details..."
              />

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Venue Photos (Optional)</label>
                <div className="flex flex-wrap gap-2 items-center">
                  {form.images.map((url, idx) => (
                    <div key={idx} className="relative group h-14 w-14 rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
                      <img src={url} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setForm(f => ({ ...f, images: f.images.filter((_, i) => i !== idx) }))}
                        className="absolute inset-0 bg-black/50 text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <label className="h-14 w-14 rounded-lg border-2 border-dashed border-slate-200 hover:border-[#F05A22] hover:bg-orange-50/40 flex flex-col items-center justify-center cursor-pointer text-slate-400 hover:text-[#F05A22]">
                    {uploading ? <span className="text-[10px] font-bold">...</span> : <><Plus className="h-4 w-4" /><span className="text-[10px]">Upload</span></>}
                    <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={handleImageUpload} />
                  </label>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-800">Exact GPS Location (for Nearby 5 km Search) *</p>
                    <p className="text-[11px] text-slate-500">Pin exact coordinates so players within 5 km discover this venue.</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button variant="outline" className="h-7 text-[11px] px-2.5 bg-white" disabled={locating} onClick={handleUseCurrentGps}>
                      {locating ? 'Locating...' : 'Use My Current GPS'}
                    </Button>
                    <Button variant="outline" className="h-7 text-[11px] px-2.5 bg-white" disabled={locating} onClick={handleFindFromAddress}>
                      Find from Address
                    </Button>
                    {Number.isFinite(latNum) && Number.isFinite(lngNum) && (
                      <a
                        href={`https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center h-7 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-orange-700 hover:bg-orange-50"
                      >
                        View Pin ↗
                      </a>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Input
                      label="Latitude *"
                      value={lat}
                      onChange={e => setLat(e.target.value)}
                      onBlur={() => markTouched('lat')}
                      placeholder="17.432600"
                      className={showErr('lat') ? 'border-rose-400 bg-rose-50/30' : ''}
                    />
                    {showErr('lat') && <p className="text-[11px] font-medium text-rose-600 mt-1">{showErr('lat')}</p>}
                  </div>
                  <div>
                    <Input
                      label="Longitude *"
                      value={lng}
                      onChange={e => setLng(e.target.value)}
                      onBlur={() => markTouched('lng')}
                      placeholder="78.407100"
                      className={showErr('lng') ? 'border-rose-400 bg-rose-50/30' : ''}
                    />
                    {showErr('lng') && <p className="text-[11px] font-medium text-rose-600 mt-1">{showErr('lng')}</p>}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <p className="text-xs font-bold text-slate-800">Operating Hours, Format & Verification *</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Coaching Format *</label>
                    <select value={vType} onChange={e => setVType(e.target.value)} className="input-field">
                      <option value="COMMUNITIES">COMMUNITIES (Group)</option>
                      <option value="OTHERS">OTHERS (1-on-1)</option>
                    </select>
                  </div>
                  <Input label="Time Zone *" value={timeZone} onChange={e => setTimeZone(e.target.value)} />
                  <Input
                    label="Open Time *"
                    type="time"
                    value={openTime}
                    onChange={e => setOpenTime(e.target.value)}
                    onBlur={() => markTouched('hours')}
                    className={showErr('hours') ? 'border-rose-400 bg-rose-50/30' : ''}
                  />
                  <Input
                    label="Close Time *"
                    type="time"
                    value={closeTime}
                    onChange={e => setCloseTime(e.target.value)}
                    onBlur={() => markTouched('hours')}
                    className={showErr('hours') ? 'border-rose-400 bg-rose-50/30' : ''}
                  />
                </div>
                {showErr('hours') && <p className="text-[11px] font-medium text-rose-600">{showErr('hours')}</p>}
                <div className="flex items-center gap-6 pt-1">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} className="rounded" />
                    Coaching Enabled
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={verified} onChange={e => setVerified(e.target.checked)} className="rounded" />
                    Venue Verified
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                {!isFormValid && (
                  <span className="text-[11px] text-amber-700">Complete all * fields to enable save</span>
                )}
                <Button variant="primary" disabled={savingVenue || !isFormValid} onClick={saveVenueAndConfig}>
                  {savingVenue ? 'Saving...' : (isEdit ? 'Save Venue & Location' : 'Create Venue')}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className={!venueId ? 'opacity-60' : ''}>
        <CardHeader>
          <div>
            <CardTitle>2. Courts Management ({courts.length})</CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              {venueId ? 'Add at least one active court for each sport before creating schedules.' : 'Create the venue in Section 1 first to add courts.'}
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Sport *</label>
              <select
                value={courtSport}
                onChange={e => setCourtSport(e.target.value)}
                disabled={!venueId}
                className="input-field"
              >
                {form.sports.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <Input
                label="Court Name *"
                value={courtName}
                onChange={e => setCourtName(e.target.value)}
                onBlur={() => setCourtNameTouched(true)}
                disabled={!venueId}
                placeholder="e.g. Court 1"
                className={courtNameTouched && !courtName.trim() ? 'border-rose-400 bg-rose-50/30' : ''}
              />
              {courtNameTouched && !courtName.trim() && (
                <p className="text-[11px] font-medium text-rose-600 mt-1">Court name is required.</p>
              )}
            </div>
            <div className="sm:pt-5">
              <Button variant="primary" className="w-full" disabled={!venueId || savingAction || !courtName.trim()} onClick={handleAddCourt}>
                {savingAction ? 'Adding...' : 'Add Court'}
              </Button>
            </div>
          </div>

          {courtsLoading ? (
            <p className="text-xs text-slate-500 py-4 text-center">Loading courts...</p>
          ) : !venueId ? (
            <p className="text-xs text-slate-500 py-2">Save Section 1 to unlock court setup.</p>
          ) : courts.length === 0 ? (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
              No courts added yet. Add at least one active court above to unlock scheduling.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {courts.map((c: any, idx: number) => {
                const cid = String(c._id || c.id || idx);
                const active = c.active !== false;
                const confirming = confirmDeleteCourtId === cid;
                return (
                  <div key={cid} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-white text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{c.name || cid}</p>
                      <p className="text-[11px] text-slate-500">{c.sport || 'General'}</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge className={active ? 'badge-green' : 'badge-gray'}>{active ? 'Active' : 'Inactive'}</Badge>
                      <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                        try {
                          const res: any = await getVenueCourtDetailV2(venueId, cid);
                          const d = res?.data ?? res;
                          setCourtDetail({ court: d?.court || c, blockers: d?.blockers });
                        } catch (e: any) { setStudioMsg({ type: 'err', text: e?.message || 'Failed to load court blockers' }); }
                      }}>Blockers</Button>
                      {(isSuperAdmin || can('v4_venues_write') || can('sports_write')) && (
                        <>
                          <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                            try {
                              await updateVenueCourtV2(venueId, cid, { active: !active });
                              await loadCourts(venueId);
                            } catch (e: any) { setStudioMsg({ type: 'err', text: e?.message || 'Failed to update court' }); }
                          }}>{active ? 'Deactivate' : 'Activate'}</Button>
                          {!confirming ? (
                            <Button variant="danger" className="h-7 text-[10px] px-2" onClick={() => setConfirmDeleteCourtId(cid)}>
                              Delete
                            </Button>
                          ) : (
                            <div className="flex items-center gap-1">
                              <Button variant="danger" className="h-7 text-[10px] px-2" disabled={savingAction} onClick={() => handleDeleteCourtConfirmed(c)}>
                                Confirm
                              </Button>
                              <Button variant="outline" className="h-7 text-[10px] px-2" onClick={() => setConfirmDeleteCourtId(null)}>
                                Cancel
                              </Button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {courtDetail && (
            <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/70 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-slate-900">Court Blockers: {courtDetail.court?.name}</strong>
                <button type="button" className="text-slate-500 hover:text-slate-800 cursor-pointer" onClick={() => setCourtDetail(null)}>Close</button>
              </div>
              {courtDetail.conflictError && <p className="text-rose-700 font-medium">{courtDetail.conflictError}</p>}
              {courtDetail.blockers && (
                <p className="text-slate-700">
                  Upcoming bookings/schedules: <strong>{Number(courtDetail.blockers.upcoming ?? 0)}</strong> · Historical records: <strong>{Number(courtDetail.blockers.deletion ?? 0)}</strong>
                </p>
              )}
              {courtDetail.conflictError && courtDetail.court?.active !== false && (
                <Button variant="outline" className="h-7 text-[11px] bg-white" onClick={async () => {
                  const cid = String(courtDetail.court._id || courtDetail.court.id);
                  await updateVenueCourtV2(venueId, cid, { active: false });
                  setCourtDetail(null);
                  setStudioMsg({ type: 'ok', text: `Court "${courtDetail.court?.name}" deactivated.` });
                  await loadCourts(venueId);
                }}>Deactivate Court Instead</Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className={!venueId || activeCourts.length === 0 ? 'opacity-60' : ''}>
        <CardHeader>
          <div>
            <CardTitle>3. Multi-Sport Schedules, Occurrences & Coach Assignment</CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeCourts.length > 0
                ? 'Configure date range, days, time slots, courts, and preferred coaches for each sport.'
                : 'Add at least one active court in Section 2 to create schedules and assign coaches.'}
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-xs font-bold text-slate-800">Date Range & Format</p>
                <div className="flex gap-1.5 flex-wrap">
                  {[
                    { label: 'Next 7 Days', days: 7 },
                    { label: 'Next 14 Days', days: 14 },
                    { label: 'Next 30 Days', days: 30 },
                  ].map(preset => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyDatePreset(preset.days)}
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-[#c2410c] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Format</label>
                  <select value={vType} onChange={e => setVType(e.target.value)} className="input-field">
                    <option value="COMMUNITIES">COMMUNITIES (Group)</option>
                    <option value="OTHERS">OTHERS (1-on-1)</option>
                  </select>
                </div>
                <Input label="Start Date" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                <Input label="End Date" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-bold text-slate-800">Days of Week *</span>
                <div className="flex gap-1.5 flex-wrap">
                  <button type="button" onClick={() => setDaysOfWeek(['MON', 'TUE', 'WED', 'THU', 'FRI'])} className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-[#c2410c] cursor-pointer">Weekdays</button>
                  <button type="button" onClick={() => setDaysOfWeek(['SAT', 'SUN'])} className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-[#c2410c] cursor-pointer">Weekends</button>
                  <button type="button" onClick={() => setDaysOfWeek([...DAYS_OF_WEEK])} className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-[#c2410c] cursor-pointer">All Days</button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DAYS_OF_WEEK.map(d => {
                  const active = daysOfWeek.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDaysOfWeek(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d])}
                      className={active
                        ? 'px-3 py-1 rounded-full text-xs font-semibold bg-orange-50 text-[#c2410c] border border-[#fdba74] cursor-pointer'
                        : 'px-3 py-1 rounded-full text-xs font-medium bg-white text-slate-600 border border-slate-200 cursor-pointer'}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
              {daysOfWeek.length === 0 && <p className="text-[11px] text-rose-600 font-medium">Select at least one day of the week.</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {form.sports.map(sport => {
              const matching = activeCourts.filter(c => !c.sport || String(c.sport).toLowerCase() === sport.toLowerCase());
              const allIds = matching.slice(0, 32).map(c => String(c._id || c.id));
              const cfg = sportConfigs[sport] || { startTime: '16:00', endTime: '17:00', courtIds: allIds, coachId: '' };
              const updateCfg = (patch: Partial<{ startTime: string; endTime: string; courtIds: string[]; coachId?: string }>) => {
                setSportConfigs(prev => ({ ...prev, [sport]: { ...cfg, ...patch } }));
              };
              const allSelected = allIds.length > 0 && allIds.every(id => cfg.courtIds.includes(id));
              const sportCoaches = adminCoaches.filter(ac => {
                const spList = Array.isArray(ac.sports) ? ac.sports : (ac.sport ? [ac.sport] : []);
                return spList.length === 0 || spList.some((s: string) => String(s).toLowerCase() === sport.toLowerCase());
              });
              const coachChoices = sportCoaches.length > 0 ? sportCoaches : adminCoaches;

              return (
                <div key={sport} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Badge className="badge-blue">{sport}</Badge>
                      <span className="text-xs font-bold text-slate-800">{sport} Schedule</span>
                    </div>
                    <Button
                      variant="outline"
                      className="h-7 text-[11px] px-2.5"
                      disabled={!venueId || savingAction || daysOfWeek.length === 0 || cfg.courtIds.length === 0}
                      onClick={async () => {
                        if (!venueId) return;
                        setStudioMsg(null);
                        setSavingAction(true);
                        try {
                          const res: any = await createVenueScheduleV2(venueId, {
                            sport,
                            courtIds: cfg.courtIds,
                            startDate,
                            endDate,
                            daysOfWeek,
                            startTime: cfg.startTime,
                            endTime: cfg.endTime,
                          });
                          const d = res?.data ?? res ?? {};
                          const coachRes = cfg.coachId ? await autoAssignPreferredCoaches(venueId, { [sport]: cfg.coachId }) : { assigned: 0, note: '' };
                          const coachTxt = coachRes.assigned > 0 ? ` · ${coachRes.assigned} coach assignment(s) saved` : (coachRes.note ? ` · ${coachRes.note}` : '');
                          setStudioMsg({ type: 'ok', text: `Schedule saved for ${sport} (${d.generated ?? 0} occurrences${d.reused ? ', reused' : ''})${coachTxt}.` });
                          await loadSchedules(venueId);
                          await loadOccurrences(venueId);
                        } catch (err: any) {
                          setStudioMsg({ type: 'err', text: `${sport}: ${err?.message || 'Failed to save schedule'}` });
                        } finally {
                          setSavingAction(false);
                        }
                      }}
                    >
                      Save {sport}
                    </Button>
                  </div>

                  <div className="flex gap-1.5 flex-wrap">
                    {TIME_SLOTS.map(p => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => updateCfg({ startTime: p.start, endTime: p.end })}
                        className={cfg.startTime === p.start && cfg.endTime === p.end
                          ? 'px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-50 text-[#c2410c] border border-[#fdba74] cursor-pointer'
                          : 'px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 cursor-pointer'}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Start Time" type="time" value={cfg.startTime} onChange={e => updateCfg({ startTime: e.target.value })} />
                    <Input label="End Time" type="time" value={cfg.endTime} onChange={e => updateCfg({ endTime: e.target.value })} />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        {sport} Courts ({cfg.courtIds.length} selected) *
                      </span>
                      {allIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => updateCfg({ courtIds: allSelected ? [] : allIds })}
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-[#c2410c] cursor-pointer"
                        >
                          {allSelected ? 'Clear All' : 'Select All'}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {matching.map(c => {
                        const cid = String(c._id || c.id);
                        const checked = cfg.courtIds.includes(cid);
                        return (
                          <button
                            key={cid}
                            type="button"
                            onClick={() => updateCfg({
                              courtIds: checked ? cfg.courtIds.filter(x => x !== cid) : (cfg.courtIds.length < 32 ? [...cfg.courtIds, cid] : cfg.courtIds)
                            })}
                            className={checked
                              ? 'px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-50 text-[#c2410c] border border-[#fdba74] cursor-pointer'
                              : 'px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer'}
                          >
                            {c.name || cid}
                          </button>
                        );
                      })}
                      {matching.length === 0 && (
                        <span className="text-xs text-amber-700">No active {sport} courts yet. Add courts in Section 2 above.</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Assign Coach for {sport} ({coachChoices.length} available)
                    </label>
                    <select value={cfg.coachId || ''} onChange={e => updateCfg({ coachId: e.target.value })} className="input-field">
                      <option value="">Select coach (auto-assigns on save)</option>
                      {coachChoices.map((ac: any) => {
                        const cid = String(ac._id || ac.id);
                        return <option key={cid} value={cid}>{ac.name || ac.fullName || ac.email || cid}</option>;
                      })}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <Button
              variant="primary"
              disabled={!venueId || savingAction || daysOfWeek.length === 0 || activeCourts.length === 0}
              onClick={async () => {
                if (!venueId) return;
                setStudioMsg(null);
                const sportsToSave = form.sports.filter(sp => {
                  const matchingIds = activeCourts.filter(c => !c.sport || String(c.sport).toLowerCase() === sp.toLowerCase()).slice(0, 32).map(c => String(c._id || c.id));
                  const cfg = sportConfigs[sp] || { startTime: '16:00', endTime: '17:00', courtIds: matchingIds, coachId: '' };
                  return cfg.courtIds.length > 0;
                });
                if (sportsToSave.length === 0) {
                  setStudioMsg({ type: 'err', text: 'Select at least one active court for at least one sport.' });
                  return;
                }
                setSavingAction(true);
                try {
                  let totalGen = 0;
                  const savedNames: string[] = [];
                  const coachMap: Record<string, string> = {};
                  for (const sp of sportsToSave) {
                    const matchingIds = activeCourts.filter(c => !c.sport || String(c.sport).toLowerCase() === sp.toLowerCase()).slice(0, 32).map(c => String(c._id || c.id));
                    const cfg = sportConfigs[sp] || { startTime: '16:00', endTime: '17:00', courtIds: matchingIds, coachId: '' };
                    const res: any = await createVenueScheduleV2(venueId, {
                      sport: sp,
                      courtIds: cfg.courtIds,
                      startDate,
                      endDate,
                      daysOfWeek,
                      startTime: cfg.startTime,
                      endTime: cfg.endTime,
                    });
                    const d = res?.data ?? res ?? {};
                    totalGen += Number(d.generated ?? 0);
                    savedNames.push(sp);
                    if (cfg.coachId) coachMap[sp] = cfg.coachId;
                  }
                  const coachRes = await autoAssignPreferredCoaches(venueId, coachMap);
                  const coachTxt = coachRes.assigned > 0 ? ` · ${coachRes.assigned} coach assignment(s) saved` : (coachRes.note ? ` · ${coachRes.note}` : '');
                  setStudioMsg({ type: 'ok', text: `Saved schedules for ${savedNames.join(', ')} (${totalGen} occurrences generated)${coachTxt}.` });
                  await loadSchedules(venueId);
                  await loadOccurrences(venueId);
                } catch (err: any) {
                  setStudioMsg({ type: 'err', text: err?.message || 'Failed to save schedules' });
                } finally {
                  setSavingAction(false);
                }
              }}
            >
              {savingAction ? 'Saving...' : 'Save All Sports Schedules'}
            </Button>
          </div>

          {schedules.length > 0 && (
            <div className="border-t border-slate-200 pt-4 space-y-2">
              <p className="text-xs font-bold text-slate-800">Configured Schedules ({schedules.length})</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {schedules.map((s: any, idx: number) => {
                  const sid = String(s._id || s.id || idx);
                  const isActive = s.active !== false && String(s.status || 'ACTIVE').toUpperCase() !== 'PAUSED' && String(s.status || '').toUpperCase() !== 'CANCELLED';
                  const confirmingCancel = confirmCancelSchedId === sid;
                  return (
                    <div key={sid} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{s.sport || 'Sport'} · {(s.daysOfWeek || []).join(', ')} ({s.startTime}–{s.endTime})</p>
                        <p className="text-[11px] text-slate-500">{s.startDate?.slice(0, 10) || ''} → {s.endDate?.slice(0, 10) || ''}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge className={String(s.status || '').toUpperCase() === 'CANCELLED' ? 'badge-red' : isActive ? 'badge-green' : 'badge-amber'}>
                          {s.status || (isActive ? 'ACTIVE' : 'PAUSED')}
                        </Badge>
                        {String(s.status || '').toUpperCase() !== 'CANCELLED' && (
                          <>
                            <Button variant="outline" className="h-7 text-[10px] px-2 bg-white" onClick={async () => {
                              try {
                                await updateVenueScheduleV2(venueId, sid, {
                                  active: !isActive,
                                  status: isActive ? 'PAUSED' : 'ACTIVE',
                                  expectedRevision: Number(s.revision ?? s.expectedRevision ?? 1),
                                });
                                await loadSchedules(venueId);
                              } catch (e: any) {
                                if (e?.status === 409) await loadSchedules(venueId);
                                setStudioMsg({ type: 'err', text: e?.message || 'Failed to update schedule' });
                              }
                            }}>{isActive ? 'Pause' : 'Resume'}</Button>
                            {!confirmingCancel ? (
                              <Button variant="danger" className="h-7 text-[10px] px-2" onClick={() => setConfirmCancelSchedId(sid)}>Cancel</Button>
                            ) : (
                              <div className="flex items-center gap-1">
                                <Button variant="danger" className="h-7 text-[10px] px-2" onClick={async () => {
                                  try {
                                    await updateVenueScheduleV2(venueId, sid, { status: 'CANCELLED', expectedRevision: Number(s.revision ?? s.expectedRevision ?? 1) });
                                    setConfirmCancelSchedId(null);
                                    await loadSchedules(venueId);
                                  } catch (e: any) {
                                    setConfirmCancelSchedId(null);
                                    setStudioMsg({ type: 'err', text: e?.message || 'Failed to cancel schedule' });
                                  }
                                }}>Confirm</Button>
                                <Button variant="outline" className="h-7 text-[10px] px-2 bg-white" onClick={() => setConfirmCancelSchedId(null)}>Keep</Button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-800">Court Occurrences & Coach Assignment ({occurrences.length})</p>
                <p className="text-[11px] text-slate-500">Load eligible coaches within 5 km and assign them to make slots bookable in the app.</p>
              </div>
              {venueId && (
                <Button variant="outline" className="h-8 text-xs" disabled={occLoading} onClick={() => loadOccurrences(venueId)}>
                  <CalendarDays className="h-3.5 w-3.5" /> {occLoading ? 'Loading...' : 'Refresh Occurrences'}
                </Button>
              )}
            </div>

            {occLoading ? (
              <TableSkeleton rows={3} cols={4} />
            ) : occurrences.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3">
                No occurrences found in this date range yet. Save a schedule above to generate court occurrences.
              </p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {occurrences.map((occ: any) => {
                  const occId = String(occ._id || occ.id);
                  const eligible = eligibleByOcc[occId] || [];
                  const assignedName = occ.coach?.name || occ.coachName || occ.latestAssignment?.coachName || '';
                  const selectedCid = selectedCoachByOcc[occId] || '';
                  return (
                    <div key={occId} className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge className="badge-blue">{occ.sport || 'Sport'}</Badge>
                          <Badge className="badge-gray">{occ.courtName || occ.court?.name || occ.courtId || 'Court'}</Badge>
                          <strong className="text-slate-900">{occ.date || (occ.startAt ? new Date(occ.startAt).toLocaleDateString() : '—')}</strong>
                          <span className="text-slate-500">{occ.startTime || ''} {occ.endTime ? `– ${occ.endTime}` : ''}</span>
                          <span className="text-emerald-700 font-bold">₹{occ.pricePaise ? Math.round(occ.pricePaise / 100) : (occ.priceInr ?? '—')}</span>
                        </div>
                        <Badge className={assignedName ? 'badge-green' : 'badge-amber'}>
                          {assignedName ? `Coach: ${assignedName}` : 'Unassigned'}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-100">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            placeholder="Price ₹"
                            value={priceInputs[occId] ?? ''}
                            onChange={e => setPriceInputs(prev => ({ ...prev, [occId]: e.target.value }))}
                            className="h-8 w-24 rounded-lg border border-slate-200 px-2 text-xs"
                          />
                          <Button variant="outline" className="h-8 text-[11px] px-2.5" onClick={() => handleUpdateSchedulePrice(occ)}>
                            <Coins className="h-3 w-3" /> Set Price
                          </Button>
                        </div>
                        {(occ.sessionId || occ.coachingSessionId) && isSuperAdmin && (
                          <Button variant="danger" className="h-8 text-[11px] px-2.5" onClick={async () => {
                            try {
                              await deleteCoachingSessionV2(String(occ.sessionId || occ.coachingSessionId));
                              await loadOccurrences(venueId);
                            } catch (e: any) {
                              setStudioMsg({ type: 'err', text: e?.message || 'Failed to remove session' });
                            }
                          }}>Remove Session</Button>
                        )}
                        <div className="flex items-center gap-1.5 ml-auto flex-wrap">
                          {eligible.length === 0 ? (
                            <Button variant="outline" className="h-8 text-[11px] px-2.5" onClick={() => handleLoadEligibleCoaches(occId)}>
                              <UserCheck className="h-3 w-3" /> Find Coaches
                            </Button>
                          ) : (
                            <>
                              <select
                                value={selectedCid}
                                onChange={e => setSelectedCoachByOcc(prev => ({ ...prev, [occId]: e.target.value }))}
                                className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                              >
                                {eligible.map((ec: any) => (
                                  <option key={ec._id || ec.id} value={ec._id || ec.id}>{ec.name || ec.email || ec._id}</option>
                                ))}
                              </select>
                              <Button variant="primary" className="h-8 text-[11px] px-2.5" disabled={savingAction} onClick={() => handleAssignCoach(occ)}>
                                Assign
                              </Button>
                              {occurrences.some(o => !(o.coach?.name || o.coachName || o.latestAssignment?.coachName)) && (
                                <Button variant="outline" className="h-8 text-[11px] px-2.5" disabled={savingAction} onClick={() => handleAssignAllUnassigned(selectedCid)}>
                                  Assign All Unassigned
                                </Button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {isSuperAdmin && venueId && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>4. Legacy Venue Aliases (Optional)</CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">Only needed if this venue previously operated under an older name in historical bookings.</p>
            </div>
            <Button variant="outline" className="h-8 px-2.5" onClick={() => setLegacyOpen(o => !o)}>
              {legacyOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </CardHeader>
          {legacyOpen && (
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Legacy Venue Names / Aliases (comma-separated)"
                  value={legacyNamesInput}
                  onChange={e => setLegacyNamesInput(e.target.value)}
                  placeholder="e.g. Old Arena Name, City Indoor Court"
                />
                <Input
                  label="Legacy Venue IDs (comma-separated, optional)"
                  value={legacyIdsInput}
                  onChange={e => setLegacyIdsInput(e.target.value)}
                  placeholder="Optional legacy IDs"
                />
              </div>
              {Object.keys(legacyRawObj).length > 0 && (
                <p className="text-[11px] text-slate-500">Existing aliases loaded for this venue.</p>
              )}
              <div className="flex justify-end">
                <Button variant="primary" disabled={savingAction} onClick={handleConfirmLegacyMappings}>
                  Save Legacy Aliases
                </Button>
              </div>
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
}

export default function VenuesPage() {
  const { can } = useAuth();
  const [venues, setVenues]       = useState<Venue[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [filter, setFilter]       = useState('All');
  const [viewV, setViewV]         = useState<Venue | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioVenue, setStudioVenue] = useState<Venue | null>(null);
  const [deleteV, setDeleteV]     = useState<Venue | null>(null);
  const [pageAlert, setPageAlert] = useState<{ type: 'ok' | 'err'; text: string; blockedVenue?: Venue } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await getAdminVenues().catch(() => getVenues());
      const data = extractDataList<Venue>(res);
      const seen = new Set<string>();
      const unique: Venue[] = [];
      for (const v of data) {
        const id = v.id || v._id;
        if (id && !seen.has(String(id))) {
          seen.add(String(id));
          unique.push(v);
        } else if (!id) {
          unique.push(v);
        }
      }
      setVenues(unique);
    } catch (e: any) {
      console.warn('Failed to load venues:', e?.message || e);
      setVenues([]);
    } finally { setLoading(false); }
  }, []);

  const openViewVenue = async (v: Venue) => {
    setViewV(v);
    try {
      const res = await getVenue(v._id || v.id);
      const detail = res.data || res;
      if (detail && detail.name) setViewV(detail);
    } catch {}
  };

  useEffect(() => { load(); }, [load]);

  const filtered = venues.filter(v => {
    const ms = search === '' || `${v.name} ${v.city || v.location}`.toLowerCase().includes(search.toLowerCase());
    const mf = filter === 'All' || v.status.toLowerCase() === filter.toLowerCase();
    return ms && mf;
  });

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems, startIdx, endIdx } = usePagination(filtered, 10);

  const handleSavedVenue = (saved: Venue) => {
    const id = String(saved._id || saved.id);
    setVenues(prev => {
      const exists = prev.some(v => String(v._id || v.id) === id);
      return exists ? prev.map(v => String(v._id || v.id) === id ? saved : v) : [saved, ...prev];
    });
  };

  const handleDelete = async () => {
    if (!deleteV) return;
    const target = deleteV;
    const vid = String(target._id || target.id);
    setPageAlert(null);
    try {
      await deleteVenue(vid);
      setVenues(prev => prev.filter(v => String(v._id || v.id) !== vid));
      setPageAlert({ type: 'ok', text: `Venue "${target.name}" deleted.` });
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('court')) {
        try {
          const res = await getVenueCourtsV2(vid);
          const courtsList = extractDataList<any>(res);
          for (const c of courtsList) {
            const cid = String(c._id || c.id || '');
            if (cid) await deleteVenueCourtV2(vid, cid);
          }
          await deleteVenue(vid);
          setVenues(prev => prev.filter(v => String(v._id || v.id) !== vid));
          setPageAlert({ type: 'ok', text: `Removed unused courts and deleted venue "${target.name}".` });
          setDeleteV(null);
          return;
        } catch (cleanupErr: any) {
          setPageAlert({
            type: 'err',
            text: cleanupErr?.message || `Could not delete "${target.name}" because one or more courts have active schedules or bookings.`,
            blockedVenue: target,
          });
          setDeleteV(null);
          return;
        }
      }
      setPageAlert({ type: 'err', text: msg || 'Delete failed', blockedVenue: target });
    }
    setDeleteV(null);
  };

  const handleDeactivateBlockedVenue = async (target: Venue) => {
    const vid = String(target._id || target.id);
    try {
      await updateVenue(vid, { status: 'inactive' });
      await updateVenueV2(vid, {
        type: target.type || 'COMMUNITIES',
        lat: Number(target.lat ?? 17.43),
        lng: Number(target.lng ?? 78.45),
        timeZone: target.timeZone || 'Asia/Kolkata',
        hours: DAYS_OF_WEEK.map(day => ({ day, open: '06:00', close: '22:00' })),
        closures: [],
        enabled: false,
        verified: Boolean(target.verified ?? true),
      }).catch(() => {});
      setPageAlert({ type: 'ok', text: `Venue "${target.name}" marked inactive.` });
      await load();
    } catch (err: any) {
      setPageAlert({ type: 'err', text: err?.message || 'Failed to deactivate venue' });
    }
  };

  if (studioOpen) {
    return (
      <VenueStudioScreen
        venue={studioVenue}
        onBack={() => { setStudioOpen(false); setStudioVenue(null); load(); }}
        onSavedVenue={handleSavedVenue}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5 p-3 sm:p-5 min-w-0 max-w-full">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Venues"  value={String(venues.length)}                                       icon={<Building2 className="h-4 w-4 text-blue-600" />}     iconBg="bg-blue-100/80"    tone="blue"    onClick={() => setFilter('All')} active={filter === 'All'} />
        <StatCard label="Active"        value={String(venues.filter(v => v.status === 'active').length)}    icon={<CheckCircle className="h-4 w-4 text-emerald-600" />}  iconBg="bg-emerald-100/80" tone="emerald" onClick={() => setFilter('Active')} active={filter === 'Active'} />
        <StatCard label="Pending"       value={String(venues.filter(v => v.status === 'pending').length)}   icon={<MapPin className="h-4 w-4 text-amber-600" />}         iconBg="bg-amber-100/80"   tone="amber"   onClick={() => setFilter('Pending')} active={filter === 'Pending'} />
        <StatCard label="Avg Rating"    value={venues.length ? (venues.reduce((s, v) => s + v.rating, 0) / venues.length).toFixed(1) + ' ★' : '—'} icon={<Star className="h-4 w-4 text-purple-600" />} iconBg="bg-purple-100/80" tone="purple" />
      </div>

      {pageAlert && (
        <div className={pageAlert.type === 'ok'
          ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 flex items-center justify-between gap-3 flex-wrap'
          : 'rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 flex items-center justify-between gap-3 flex-wrap'}>
          <div className="flex items-center gap-2">
            {pageAlert.type === 'err' && <AlertTriangle className="h-4 w-4 flex-shrink-0" />}
            <span>{pageAlert.text}</span>
          </div>
          <div className="flex items-center gap-2">
            {pageAlert.blockedVenue && (
              <>
                <Button variant="outline" className="h-7 text-[11px] bg-white" onClick={() => { setStudioVenue(pageAlert.blockedVenue!); setStudioOpen(true); setPageAlert(null); }}>
                  Manage Courts
                </Button>
                <Button variant="outline" className="h-7 text-[11px] bg-white" onClick={() => handleDeactivateBlockedVenue(pageAlert.blockedVenue!)}>
                  Deactivate Venue Instead
                </Button>
              </>
            )}
            <button type="button" className="text-[11px] underline cursor-pointer" onClick={() => setPageAlert(null)}>Dismiss</button>
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Venues ({filtered.length})</CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <SearchBar value={search} onChange={setSearch} placeholder="Search venues..." />
            <div className="flex gap-1 flex-wrap">{FILTERS.map(f => <FilterPill key={f} label={f} active={filter === f} onClick={() => setFilter(f)} />)}</div>
            {can('sports_write') && (
              <Button variant="primary" className="h-8 gap-1.5" onClick={() => { setStudioVenue(null); setStudioOpen(true); }}>
                <Plus className="h-3.5 w-3.5" />Add Venue
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {loading ? <TableSkeleton rows={6} cols={7} />
            : filtered.length === 0 ? <EmptyState icon={<MapPin className="h-8 w-8" />} title="No venues found" />
            : (
              <>
              <Table>
                <Thead><Tr><Th>Venue</Th><Th>City</Th><Th>Sports</Th><Th>Rating</Th><Th>Price/Hr</Th><Th>Status</Th><Th>Verified</Th>{can('sports_write') && <Th>Actions</Th>}</Tr></Thead>
                <Tbody>
                  {paginatedItems.map(v => (
                    <Tr key={v._id || v.id}>
                      <Td><span className="text-sm font-medium text-slate-900 truncate max-w-[160px] block" title={v.name}>{v.name}</span></Td>
                      <Td><span className="text-xs text-slate-500 truncate max-w-[120px] block" title={v.city || v.location}>{v.city || v.location}</span></Td>
                      <Td><div className="flex gap-1 flex-wrap">{(v.sports || []).slice(0, 2).map(s => <Badge key={s} className="badge-blue">{s}</Badge>)}{v.sports?.length > 2 && <Badge className="badge-gray">+{v.sports.length - 2}</Badge>}</div></Td>
                      <Td><div className="flex items-center gap-1"><Star className="h-3 w-3 fill-amber-400 text-amber-400" /><span className="text-sm text-slate-900">{v.rating}</span></div></Td>
                      <Td><span className="text-sm text-[#F05A22] font-medium whitespace-nowrap">{v.pricePerHour ? `₹${v.pricePerHour}` : v.pricePerHr || '—'}</span></Td>
                      <Td><Badge className={STATUS_MAP[v.status] || 'badge-gray'}>{v.status}</Badge></Td>
                      <Td>{v.verified ? <CheckCircle className="h-4 w-4 text-emerald-500" /> : <span className="text-xs text-slate-400">—</span>}</Td>
                      {can('sports_write') && (
                        <Td>
                          <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <button onClick={() => openViewVenue(v)} title="View Details" className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"><Eye className="h-3.5 w-3.5" /></button>
                            <button onClick={() => { setStudioVenue(v); setStudioOpen(true); }} title="Manage Courts, Schedules & Coaches" className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-[#F05A22] hover:bg-orange-50 cursor-pointer"><Settings2 className="h-3.5 w-3.5" /></button>
                            <button onClick={() => { setStudioVenue(v); setStudioOpen(true); }} title="Edit" className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                            <button onClick={() => setDeleteV(v)} title="Delete" className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                          </div>
                        </Td>
                      )}
                    </Tr>
                  ))}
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
                noun="venues"
              />
              </>
            )}
        </CardContent>
      </Card>

      {viewV && (
        <Modal open={!!viewV} onClose={() => setViewV(null)} title="Venue Details" size="md">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-12 w-12 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0"><Building2 className="h-6 w-6 text-blue-600" /></div>
              <div><h2 className="text-lg font-bold text-slate-900">{viewV.name}</h2><p className="text-sm text-slate-500 mt-0.5">{viewV.desc || viewV.description}</p></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <DetailRow label="City"       value={viewV.city || viewV.location || '—'} />
              <DetailRow label="Status"     value={<Badge className={STATUS_MAP[viewV.status]}>{viewV.status}</Badge>} />
              <DetailRow label="Rating"     value={<span className="flex items-center gap-1"><Star className="h-3 w-3 fill-amber-400 text-amber-400" /><span className="font-semibold">{viewV.rating}</span></span>} />
              <DetailRow label="Price/Hour" value={<span className="text-[#F05A22] font-semibold">{viewV.pricePerHour ? `₹${viewV.pricePerHour}` : viewV.pricePerHr || '—'}</span>} />
            </div>
            <DetailRow label="Sports" value={<div className="flex flex-wrap gap-1.5 mt-0.5">{(viewV.sports || []).map(s => <Badge key={s} className="badge-blue">{s}</Badge>)}</div>} />
          </div>
        </Modal>
      )}

      <ConfirmDialog open={!!deleteV} onClose={() => setDeleteV(null)} title="Delete Venue"
        message={`Delete "${deleteV?.name}"? Any unused courts at this venue will be removed automatically.`} confirmLabel="Delete" danger={true} onConfirm={handleDelete} />
    </div>
  );
}
