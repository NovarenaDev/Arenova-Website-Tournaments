import { useState, useEffect, useCallback } from 'react';
import { MapPin, Building2, Star, Plus, CheckCircle, Pencil, Trash2, Eye, CalendarDays, Settings2, UserCheck, Coins } from 'lucide-react';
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

function VenueFormModal({ v, open, onClose, onSave }: { v: Venue | null; open: boolean; onClose: () => void; onSave: (x: any) => Promise<Venue | null> }) {
  const { isSuperAdmin, can } = useAuth();
  const isEdit = !!v;
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [activeVenue, setActiveVenue] = useState<Venue | null>(v);
  const [customSport, setCustomSport] = useState('');
  const [wizardMsg, setWizardMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [wizardSaving, setWizardSaving] = useState(false);

  const [form, setForm] = useState({
    name: v?.name || '',
    city: v?.city || v?.location || '',
    address: v?.address || '',
    sports: v?.sports?.length ? v.sports : ['Badminton'],
    pricePerHour: String(v?.pricePerHour || ''),
    desc: v?.desc || v?.description || '',
    images: v?.images || []
  });

  const [vType, setVType] = useState(v?.type || 'COMMUNITIES');
  const [lat, setLat] = useState(String(v?.lat ?? '17.43'));
  const [lng, setLng] = useState(String(v?.lng ?? '78.45'));
  const [timeZone, setTimeZone] = useState(v?.timeZone || 'Asia/Kolkata');
  const [defaultPriceRupees, setDefaultPriceRupees] = useState(String(v?.coaching?.defaultPricePaise ? v.coaching.defaultPricePaise / 100 : (v?.pricePerHour || 500)));
  const [openTime, setOpenTime] = useState('06:00');
  const [closeTime, setCloseTime] = useState('22:00');
  const [enabled, setEnabled] = useState(v?.enabled ?? true);
  const [verified, setVerified] = useState(v?.verified ?? true);
  const [locating, setLocating] = useState(false);

  const [courts, setCourts] = useState<any[]>([]);
  const [courtsLoading, setCourtsLoading] = useState(false);
  const [courtSport, setCourtSport] = useState(v?.sports?.[0] || 'Badminton');
  const [courtName, setCourtName] = useState('');

  const [schedSport, setSchedSport] = useState(v?.sports?.[0] || 'Badminton');
  const [selectedCourtIds, setSelectedCourtIds] = useState<string[]>([]);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(() => new Date(Date.now() + 21 * 86400000).toISOString().split('T')[0]);
  const [daysOfWeek, setDaysOfWeek] = useState<string[]>(['MON']);
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('17:00');
  const [schedules, setSchedules] = useState<any[]>([]);
  const [sportConfigs, setSportConfigs] = useState<Record<string, { startTime: string; endTime: string; courtIds: string[]; coachId?: string }>>({});
  const [adminCoaches, setAdminCoaches] = useState<any[]>([]);
  const [wizOccurrences, setWizOccurrences] = useState<any[]>([]);
  const [wizOccLoading, setWizOccLoading] = useState(false);
  const [wizEligibleByOcc, setWizEligibleByOcc] = useState<Record<string, any[]>>({});
  const [wizSelectedCoachByOcc, setWizSelectedCoachByOcc] = useState<Record<string, string>>({});

  const venueId = String(activeVenue?._id || activeVenue?.id || '');

  const loadCourtsForWizard = useCallback(async (vid: string) => {
    if (!vid) return;
    setCourtsLoading(true);
    try {
      const res = await getVenueCourtsV2(vid, { limit: 100 });
      setCourts(extractDataList<any>(res));
    } catch {
      setCourts([]);
    } finally {
      setCourtsLoading(false);
    }
  }, []);

  const loadSchedulesForWizard = useCallback(async (vid: string) => {
    if (!vid) return;
    try {
      const res = await getVenueSchedulesV2(vid);
      setSchedules(extractDataList<any>(res));
    } catch {
      setSchedules([]);
    }
  }, []);

  const loadOccurrencesForWizard = useCallback(async (vid: string, fromStr?: string, toStr?: string) => {
    if (!vid) return;
    setWizOccLoading(true);
    try {
      const res = await getVenueOccurrencesV2(vid, {
        from: fromStr || startDate,
        to: toStr || endDate,
        checkConflicts: 'true',
      });
      setWizOccurrences(extractDataList<any>(res));
    } catch (err: any) {
      setWizOccurrences([]);
      setWizardMsg({ type: 'err', text: err?.message || 'Failed to load court occurrences' });
    } finally {
      setWizOccLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    getAdminCoaches({ limit: 100 }).then((res: any) => {
      const list = extractDataList<any>(res).filter((c: any) => !c.status || String(c.status).toLowerCase() === 'approved' || String(c.status).toLowerCase() === 'active');
      setAdminCoaches(list);
    }).catch(() => setAdminCoaches([]));
    setActiveVenue(v);
    setWizardMsg(null);
    setCustomSport('');
    const initialSports = v?.sports?.length ? v.sports : ['Badminton'];
    setForm({
      name: v?.name || '',
      city: v?.city || v?.location || '',
      address: v?.address || '',
      sports: initialSports,
      pricePerHour: String(v?.pricePerHour || ''),
      desc: v?.desc || v?.description || '',
      images: v?.images || []
    });
    setVType(v?.type || 'COMMUNITIES');
    setLat(String(v?.lat ?? '17.43'));
    setLng(String(v?.lng ?? '78.45'));
    setTimeZone(v?.timeZone || 'Asia/Kolkata');
    setDefaultPriceRupees(String(v?.coaching?.defaultPricePaise ? v.coaching.defaultPricePaise / 100 : (v?.pricePerHour || 500)));
    setEnabled(v?.enabled ?? true);
    setVerified(v?.verified ?? true);
    setCourtSport(initialSports[0] || 'Badminton');
    setSchedSport(initialSports[0] || 'Badminton');
    setCourtName('');
    setSelectedCourtIds([]);
    setCourts([]);
    setSchedules([]);
    const vid = String(v?._id || v?.id || '');
    if (vid) {
      getVenueV2(vid).then((res: any) => {
        const d = res?.data || res;
        if (!d || typeof d !== 'object') return;
        if (d.type) setVType(d.type);
        if (d.lat !== undefined) setLat(String(d.lat));
        if (d.lng !== undefined) setLng(String(d.lng));
        if (d.timeZone) setTimeZone(d.timeZone);
        if (d.coaching?.defaultPricePaise) setDefaultPriceRupees(String(Math.round(d.coaching.defaultPricePaise / 100)));
        if (Array.isArray(d.hours) && d.hours[0]) {
          if (d.hours[0].open) setOpenTime(d.hours[0].open);
          if (d.hours[0].close) setCloseTime(d.hours[0].close);
        }
        if (d.enabled !== undefined) setEnabled(Boolean(d.enabled));
        if (d.verified !== undefined) setVerified(Boolean(d.verified));
      }).catch(() => {});
      loadCourtsForWizard(vid);
      loadSchedulesForWizard(vid);
      loadOccurrencesForWizard(vid);
    }
  }, [v, open, loadCourtsForWizard, loadSchedulesForWizard, loadOccurrencesForWizard]);

  const [uploading, setUploading] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(f => ({ ...f, [k]: e.target.value }));
  const toggleSport = (sp: string) => {
    setForm(f => ({
      ...f,
      sports: f.sports.includes(sp) ? f.sports.filter(s => s !== sp) : [...f.sports, sp]
    }));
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
      if (res.success) {
        setForm(f => ({ ...f, images: [...f.images, res.url] }));
      }
    } catch (err: any) {
      alert(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index: number) => {
    setForm(f => ({ ...f, images: f.images.filter((_, i) => i !== index) }));
  };

  const handleStep1Continue = async () => {
    setWizardMsg(null);
    if (!form.name.trim()) {
      setWizardMsg({ type: 'err', text: 'Venue name is required.' });
      return;
    }
    if (form.sports.length === 0) {
      setWizardMsg({ type: 'err', text: 'Select or enter at least one sport.' });
      return;
    }
    setWizardSaving(true);
    try {
      const saved = await onSave({ ...form, status: v?.status || 'active', pricePerHour: Number(form.pricePerHour || 0) });
      if (saved) {
        setActiveVenue(saved);
        const vid = String(saved._id || saved.id || '');
        const fallbackPrice = form.pricePerHour && Number(form.pricePerHour) > 0 ? String(form.pricePerHour) : '500';
        setDefaultPriceRupees(prev => (Number(prev) > 0 ? prev : fallbackPrice));
        setCourtSport(form.sports[0] || 'Badminton');
        setSchedSport(form.sports[0] || 'Badminton');
        if (vid) {
          await loadCourtsForWizard(vid);
          await loadSchedulesForWizard(vid);
        }
        setStep(2);
      }
    } catch (err: any) {
      setWizardMsg({ type: 'err', text: err?.message || 'Failed to save venue' });
    } finally {
      setWizardSaving(false);
    }
  };

  const saveVenueConfigV2 = async (): Promise<boolean> => {
    if (!venueId) return false;
    if (!openTime || !closeTime || openTime >= closeTime) {
      setWizardMsg({ type: 'err', text: 'Close time must be after Open time.' });
      return false;
    }
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum) || latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180 || (latNum === 0 && lngNum === 0)) {
      setWizardMsg({ type: 'err', text: 'Please enter valid Latitude (-90 to 90) and Longitude (-180 to 180) coordinates.' });
      return false;
    }
    const pricePaise = Math.round(Number(defaultPriceRupees || 0) * 100);
    const basePayload: any = {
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
      await updateVenueV2(venueId, pricePaise >= 100 ? { ...basePayload, coaching: { defaultPricePaise: pricePaise } } : basePayload);
    } catch (firstErr: any) {
      if (firstErr?.status === 400 && pricePaise >= 100) {
        await updateVenueV2(venueId, basePayload);
      } else {
        throw firstErr;
      }
    }
    return true;
  };

  const handleStep2Continue = async () => {
    if (!venueId) return;
    setWizardMsg(null);
    const activeCourts = courts.filter(c => c.active !== false);
    if (activeCourts.length === 0) {
      setWizardMsg({ type: 'err', text: 'Please add at least one active court before continuing to schedules.' });
      return;
    }
    setWizardSaving(true);
    try {
      const ok = await saveVenueConfigV2();
      if (!ok) return;
      const nextConfigs: Record<string, { startTime: string; endTime: string; courtIds: string[] }> = {};
      for (const sp of form.sports) {
        const matchingIds = courts
          .filter(c => c.active !== false && (!c.sport || String(c.sport).toLowerCase() === sp.toLowerCase()))
          .slice(0, 32)
          .map(c => String(c._id || c.id));
        nextConfigs[sp] = sportConfigs[sp] || { startTime: '16:00', endTime: '17:00', courtIds: matchingIds };
      }
      setSportConfigs(nextConfigs);
      setStep(3);
      await loadOccurrencesForWizard(venueId);
    } catch (err: any) {
      setWizardMsg({ type: 'err', text: err?.message || 'Failed to save hours & configuration' });
    } finally {
      setWizardSaving(false);
    }
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setWizardMsg({ type: 'err', text: 'GPS location is not supported by this browser.' });
      return;
    }
    setWizardMsg(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setWizardMsg({ type: 'ok', text: 'Current GPS coordinates captured.' });
        setLocating(false);
      },
      err => {
        setWizardMsg({ type: 'err', text: err?.message || 'Unable to get current GPS location.' });
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleFindFromAddress = async () => {
    const query = [form.address, form.city, form.name].map(s => s.trim()).filter(Boolean).join(', ');
    if (!query) {
      setWizardMsg({ type: 'err', text: 'Enter an address or city in Step 1 first.' });
      return;
    }
    setWizardMsg(null);
    setLocating(true);
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`);
      const results = await resp.json();
      if (Array.isArray(results) && results[0]?.lat && results[0]?.lon) {
        setLat(Number(results[0].lat).toFixed(6));
        setLng(Number(results[0].lon).toFixed(6));
        setWizardMsg({ type: 'ok', text: `Location pinned from address: ${results[0].display_name}` });
      } else {
        setWizardMsg({ type: 'err', text: 'Could not find coordinates for that address. Try adding a city or use GPS.' });
      }
    } catch {
      setWizardMsg({ type: 'err', text: 'Address lookup failed. Enter coordinates manually or use GPS.' });
    } finally {
      setLocating(false);
    }
  };

  const handleMarkLegacyReviewed = async () => {
    if (!venueId) return;
    setWizardMsg(null);
    setWizardSaving(true);
    try {
      const res: any = await getVenueLegacyMappingsV2(venueId).catch(() => ({}));
      const current = res?.data ?? res ?? {};
      const venueNames = Array.isArray(current?.venueNames) ? current.venueNames : Array.isArray(current?.legacyNames) ? current.legacyNames : [];
      const venueIds = Array.isArray(current?.venueIds) ? current.venueIds : Array.isArray(current?.legacyVenueIds) ? current.legacyVenueIds : [];
      await updateVenueLegacyMappingsV2(venueId, { venueNames, venueIds });
      setWizardMsg({ type: 'ok', text: 'Legacy mappings confirmed. If the same time still shows a legacy conflict, pick a non-overlapping time slot or link legacy aliases in Venue Settings → Legacy Mappings.' });
    } catch (err: any) {
      setWizardMsg({ type: 'err', text: err?.message || 'Unable to confirm legacy mappings. Try a different time slot or open Venue Settings → Legacy Mappings.' });
    } finally {
      setWizardSaving(false);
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

  const handleWizLoadCoaches = async (occId: string) => {
    if (!venueId) return;
    try {
      const res = await getVenueEligibleCoachesV2(venueId, occId);
      const list = extractDataList<any>(res);
      setWizEligibleByOcc(prev => ({ ...prev, [occId]: list }));
      if (list[0]) {
        const cid = String(list[0]._id || list[0].id);
        setWizSelectedCoachByOcc(prev => ({ ...prev, [occId]: prev[occId] || cid }));
      }
      if (list.length === 0) {
        setWizardMsg({ type: 'err', text: 'No eligible coaches found within 5 km for that sport and time slot.' });
      }
    } catch (err: any) {
      setWizardMsg({ type: 'err', text: err?.message || 'Failed to load eligible coaches' });
    }
  };

  const handleWizAssignCoach = async (occ: any) => {
    const occId = String(occ._id || occ.id);
    const coachId = wizSelectedCoachByOcc[occId];
    if (!coachId) return;
    setWizardMsg(null);
    setWizardSaving(true);
    try {
      await assignOccurrenceCoachV2(occId, {
        coachId,
        expectedRevision: Number(occ.assignmentRevision ?? occ.revision ?? 0),
      });
      setWizardMsg({ type: 'ok', text: 'Coach assigned to court occurrence.' });
      await loadOccurrencesForWizard(venueId);
    } catch (err: any) {
      setWizardMsg({ type: 'err', text: err?.message || 'Coach assignment failed' });
    } finally {
      setWizardSaving(false);
    }
  };

  const handleWizAssignAllUnassigned = async (coachId: string) => {
    if (!coachId) return;
    const unassigned = wizOccurrences.filter(o => !(o.coach?.name || o.coachName || o.latestAssignment?.coachName));
    if (unassigned.length === 0) return;
    setWizardMsg(null);
    setWizardSaving(true);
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
      setWizardMsg({ type: 'ok', text: `Assigned coach to ${assignedCount} court occurrence${assignedCount === 1 ? '' : 's'}.` });
      await loadOccurrencesForWizard(venueId);
    } catch (err: any) {
      setWizardMsg({ type: 'err', text: err?.message || `Assigned ${assignedCount}, then failed.` });
      await loadOccurrencesForWizard(venueId);
    } finally {
      setWizardSaving(false);
    }
  };

  const sportOptions = Array.from(new Set([...form.sports, ...ALL_SPORTS]));

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? `Edit Venue — ${activeVenue?.name || form.name}` : 'Add Venue'} size="lg">
      <div className="space-y-4">
        <div className="flex gap-1.5 flex-wrap border-b border-slate-200 pb-3">
          <FilterPill label="1. Venue & Sports" active={step === 1} onClick={() => setStep(1)} />
          <FilterPill label="2. Hours & Courts" active={step === 2} onClick={() => { if (venueId) setStep(2); }} />
          <FilterPill label="3. Sport Times & Schedules" active={step === 3} onClick={() => { if (venueId) { setStep(3); loadOccurrencesForWizard(venueId); } }} />
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs text-slate-600">
          {step === 1 && 'Step 1 of 3: Enter your venue name, city, street address, and select all sports offered.'}
          {step === 2 && 'Step 2 of 3: Pin exact GPS coordinates for nearby 5 km discovery, set daily hours, and add courts for each sport.'}
          {step === 3 && 'Step 3 of 3: Choose a date range, time slot, days of week, and courts to generate your coaching schedule.'}
        </div>

        {wizardMsg && (
          <div className={wizardMsg.type === 'ok'
            ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800'
            : 'rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 space-y-2'}>
            <div>{wizardMsg.text}</div>
            {wizardMsg.type === 'err' && wizardMsg.text.toLowerCase().includes('legacy') && (isSuperAdmin || can('v4_venues_write')) && venueId && (
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-rose-200">
                <span className="text-[11px] text-rose-700">This venue needs legacy review confirmation before adding new schedules.</span>
                <Button variant="outline" className="h-7 text-[11px] px-2.5 bg-white" disabled={wizardSaving} onClick={handleMarkLegacyReviewed}>
                  Mark Venue Legacy Review Complete
                </Button>
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <Input label="Venue Name *" value={form.name} onChange={set('name')} placeholder="Sports Complex Name" />
            <div className="grid grid-cols-2 gap-3">
              <Input label="City" value={form.city} onChange={set('city')} placeholder="Hyderabad" />
              <Input label="Price per Hour (₹)" type="number" value={form.pricePerHour} onChange={set('pricePerHour')} placeholder="500" />
            </div>
            <Input label="Address" value={form.address} onChange={set('address')} placeholder="Street, area, landmark" />
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Sports (Select or Add Multiple)</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {sportOptions.map(sp => {
                  const active = form.sports.includes(sp);
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => toggleSport(sp)}
                      className={active
                        ? 'px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-50 text-[#c2410c] border border-[#fdba74] cursor-pointer'
                        : 'px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 cursor-pointer'}
                    >
                      {sp}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customSport}
                  onChange={e => setCustomSport(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomSport(); } }}
                  placeholder="Enter another sport (e.g. Squash)"
                  className="input-field h-8 text-xs flex-1"
                />
                <Button type="button" variant="outline" className="h-8 text-xs" onClick={addCustomSport}>Add Sport</Button>
              </div>
            </div>
            <Textarea label="Description" value={form.desc} onChange={set('desc')} rows={2} placeholder="About this venue..." />
            <div>
              <label className="block text-xs font-medium text-[#9ba3af] mb-1.5">Venue Images</label>
              <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading} className="input-field" />
              {uploading && <p className="text-xs text-[#9ba3af] mt-1">Uploading...</p>}
              {form.images.length > 0 && (
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {form.images.map((img, index) => (
                    <div key={index} className="relative group">
                      <img src={img} alt={`Venue ${index + 1}`} className="h-20 w-full object-cover rounded" />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              <Button variant="primary" disabled={wizardSaving} onClick={handleStep1Continue}>
                {wizardSaving ? 'Saving...' : 'Save & Continue →'}
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-800">Exact Location (for Nearby 5 km Search)</p>
                  <p className="text-[11px] text-slate-500">Accurate coordinates ensure players within 5 km find this venue.</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button variant="outline" className="h-7 text-[11px] px-2.5 bg-white" disabled={locating} onClick={handleUseCurrentGps}>
                    {locating ? 'Locating...' : 'Use My Current GPS'}
                  </Button>
                  <Button variant="outline" className="h-7 text-[11px] px-2.5 bg-white" disabled={locating} onClick={handleFindFromAddress}>
                    Find from City / Address
                  </Button>
                  {Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && (
                    <a
                      href={`https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center h-7 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-orange-700 hover:bg-orange-50"
                    >
                      View Pin on Map ↗
                    </a>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Venue Type</label>
                  <select value={vType} onChange={e => setVType(e.target.value)} className="input-field">
                    <option value="COMMUNITIES">COMMUNITIES</option>
                    <option value="OTHERS">OTHERS</option>
                  </select>
                </div>
                <Input label="Latitude" value={lat} onChange={e => setLat(e.target.value)} placeholder="e.g. 17.432600" />
                <Input label="Longitude" value={lng} onChange={e => setLng(e.target.value)} placeholder="e.g. 78.407100" />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
              <p className="text-xs font-bold text-slate-800">Operating Hours & Verification</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Input label="Open Time" type="time" value={openTime} onChange={e => setOpenTime(e.target.value)} />
                <Input label="Close Time" type="time" value={closeTime} onChange={e => setCloseTime(e.target.value)} />
                <Input label="Default Price (₹)" type="number" value={defaultPriceRupees} onChange={e => setDefaultPriceRupees(e.target.value)} />
                <Input label="Time Zone" value={timeZone} onChange={e => setTimeZone(e.target.value)} />
              </div>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} className="rounded" />
                  Venue Enabled
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={verified} onChange={e => setVerified(e.target.checked)} className="rounded" />
                  Venue Verified
                </label>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-3">
              <p className="text-xs font-bold text-slate-800">Add Courts for Each Sport</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Sport</label>
                  <select value={courtSport} onChange={e => setCourtSport(e.target.value)} className="input-field">
                    {form.sports.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <Input label="Court Name *" value={courtName} onChange={e => setCourtName(e.target.value)} placeholder="e.g. Court 1" />
                <Button
                  variant="primary"
                  disabled={wizardSaving || !courtName.trim()}
                  onClick={async () => {
                    if (!venueId) return;
                    setWizardMsg(null);
                    setWizardSaving(true);
                    try {
                      const ok = await saveVenueConfigV2();
                      if (!ok) { setWizardSaving(false); return; }
                      await createVenueCourtV2(venueId, { name: courtName.trim(), sport: courtSport, active: true });
                      setCourtName('');
                      setWizardMsg({ type: 'ok', text: `Court added for ${courtSport}.` });
                      await loadCourtsForWizard(venueId);
                    } catch (err: any) {
                      setWizardMsg({ type: 'err', text: err?.message || 'Failed to add court' });
                    } finally {
                      setWizardSaving(false);
                    }
                  }}
                >
                  Add Court
                </Button>
              </div>

              {courtsLoading ? (
                <p className="text-xs text-slate-500 py-3 text-center">Loading courts...</p>
              ) : courts.length === 0 ? (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">No courts added yet. Add at least one court for your sports before creating schedules.</p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {courts.map((c: any, idx: number) => {
                    const cid = String(c._id || c.id || idx);
                    const active = c.active !== false;
                    return (
                      <div key={cid} className="flex items-center justify-between gap-2 p-2 rounded-xl border border-slate-200 bg-white text-xs">
                        <div>
                          <span className="font-semibold text-slate-900">{c.name || cid}</span>
                          <span className="text-slate-500 ml-2">({c.sport || 'General'})</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge className={active ? 'badge-green' : 'badge-gray'}>{active ? 'Active' : 'Inactive'}</Badge>
                          {(isSuperAdmin || can('v4_venues_write') || can('sports_write')) && (
                            <>
                              <Button variant="outline" className="h-6 text-[10px] px-2" onClick={async () => {
                                await updateVenueCourtV2(venueId, cid, { active: !active });
                                await loadCourtsForWizard(venueId);
                              }}>{active ? 'Deactivate' : 'Activate'}</Button>
                              <Button variant="danger" className="h-6 text-[10px] px-2" onClick={async () => {
                                if (!window.confirm(`Delete court "${c.name || cid}"?`)) return;
                                setWizardMsg(null);
                                try {
                                  await deleteVenueCourtV2(venueId, cid);
                                  await loadCourtsForWizard(venueId);
                                } catch (e: any) {
                                  setWizardMsg({ type: 'err', text: e?.message || 'Failed to delete court' });
                                }
                              }}>Delete</Button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" onClick={() => setStep(1)}>← Back</Button>
              <Button variant="primary" disabled={wizardSaving} onClick={handleStep2Continue}>
                {wizardSaving ? 'Saving...' : 'Save & Continue to Schedules →'}
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-xs font-bold text-slate-800">Format & Date Range (Applies to All Sports)</p>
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
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-[#c2410c] hover:border-[#fdba74] cursor-pointer"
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

            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="text-xs font-bold text-slate-800">Days of Week</label>
                <div className="flex gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setDaysOfWeek(['MON', 'TUE', 'WED', 'THU', 'FRI'])}
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-[#c2410c] cursor-pointer"
                  >
                    Weekdays
                  </button>
                  <button
                    type="button"
                    onClick={() => setDaysOfWeek(['SAT', 'SUN'])}
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-[#c2410c] cursor-pointer"
                  >
                    Weekends
                  </button>
                  <button
                    type="button"
                    onClick={() => setDaysOfWeek([...DAYS_OF_WEEK])}
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-[#c2410c] cursor-pointer"
                  >
                    All Days
                  </button>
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
                        ? 'px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-50 text-[#c2410c] border border-[#fdba74] cursor-pointer'
                        : 'px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer'}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              {form.sports.map(sport => {
                const matching = courts.filter(c => c.active !== false && (!c.sport || String(c.sport).toLowerCase() === sport.toLowerCase()));
                const allIds = matching.slice(0, 32).map(c => String(c._id || c.id));
                const cfg = sportConfigs[sport] || { startTime: '16:00', endTime: '17:00', courtIds: allIds, coachId: '' };
                const updateCfg = (patch: Partial<{ startTime: string; endTime: string; courtIds: string[]; coachId?: string }>) => {
                  setSportConfigs(prev => ({
                    ...prev,
                    [sport]: { ...cfg, ...patch },
                  }));
                };
                const allSelected = allIds.length > 0 && allIds.every(id => cfg.courtIds.includes(id));
                const sportCoaches = adminCoaches.filter(ac => {
                  const spList = Array.isArray(ac.sports) ? ac.sports : (ac.sport ? [ac.sport] : []);
                  return spList.length === 0 || spList.some((s: string) => String(s).toLowerCase() === sport.toLowerCase());
                });
                const coachChoices = sportCoaches.length > 0 ? sportCoaches : adminCoaches;

                return (
                  <div key={sport} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Badge className="badge-blue">{sport}</Badge>
                        <span className="text-xs font-bold text-slate-800">{sport} Time Slot, Courts & Coach</span>
                      </div>
                      <Button
                        variant="outline"
                        className="h-7 text-[11px] px-2.5"
                        disabled={wizardSaving || daysOfWeek.length === 0 || cfg.courtIds.length === 0}
                        onClick={async () => {
                          if (!venueId) return;
                          setWizardMsg(null);
                          setWizardSaving(true);
                          try {
                            if (vType !== (activeVenue?.type || 'COMMUNITIES')) {
                              await saveVenueConfigV2();
                            }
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
                            const reusedNote = d.reused ? ', reused existing schedule' : '';
                            const coachRes = cfg.coachId ? await autoAssignPreferredCoaches(venueId, { [sport]: cfg.coachId }) : { assigned: 0, note: '' };
                            const coachTxt = coachRes.assigned > 0 ? ` · ${coachRes.assigned} coach assignment(s) saved` : (coachRes.note ? ` · Coach note: ${coachRes.note}` : '');
                            setWizardMsg({ type: 'ok', text: `Schedule saved for ${sport} (${d.generated ?? 0} occurrences${reusedNote})${coachTxt}.` });
                            await loadSchedulesForWizard(venueId);
                            await loadOccurrencesForWizard(venueId);
                          } catch (err: any) {
                            setWizardMsg({ type: 'err', text: `${sport}: ${err?.message || 'Failed to add schedule'}` });
                          } finally {
                            setWizardSaving(false);
                          }
                        }}
                      >
                        Save {sport}
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Session Time Slot</span>
                        <div className="flex gap-1.5 flex-wrap">
                          {[
                            { label: '6–7 AM', start: '06:00', end: '07:00' },
                            { label: '7–8 AM', start: '07:00', end: '08:00' },
                            { label: '8–9 AM', start: '08:00', end: '09:00' },
                            { label: '4–5 PM', start: '16:00', end: '17:00' },
                            { label: '5–6 PM', start: '17:00', end: '18:00' },
                            { label: '6–7 PM', start: '18:00', end: '19:00' },
                            { label: '7–8 PM', start: '19:00', end: '20:00' },
                            { label: '8–9 PM', start: '20:00', end: '21:00' },
                          ].map(p => (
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
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <Input label="Start Time" type="time" value={cfg.startTime} onChange={e => updateCfg({ startTime: e.target.value })} />
                        <Input label="End Time" type="time" value={cfg.endTime} onChange={e => updateCfg({ endTime: e.target.value })} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                          {sport} Courts ({cfg.courtIds.length} selected)
                        </span>
                        {allIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => updateCfg({ courtIds: allSelected ? [] : allIds })}
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-[#c2410c] cursor-pointer"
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
                          <span className="text-xs text-amber-700">No active {sport} courts yet. Go back to Step 2 to add courts for {sport}.</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                        Assign Coach for {sport} ({coachChoices.length} available)
                      </label>
                      <select
                        value={cfg.coachId || ''}
                        onChange={e => updateCfg({ coachId: e.target.value })}
                        className="input-field"
                      >
                        <option value="">Select coach later (or auto-assign on save)</option>
                        {coachChoices.map((ac: any) => {
                          const cid = String(ac._id || ac.id);
                          return (
                            <option key={cid} value={cid}>
                              {ac.name || ac.fullName || ac.email || cid}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>

            {schedules.length > 0 && (
              <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1 border-t border-slate-200 pt-2">
                <p className="text-xs font-bold text-slate-700">Configured Schedules ({schedules.length})</p>
                {schedules.map((s: any, idx: number) => (
                  <div key={String(s._id || s.id || idx)} className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                    <span>{s.sport} · {(s.daysOfWeek || []).join(', ')} ({s.startTime}–{s.endTime})</span>
                    <Badge className={String(s.status || 'ACTIVE') === 'CANCELLED' ? 'badge-red' : 'badge-green'}>{s.status || 'ACTIVE'}</Badge>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <p className="text-xs font-bold text-slate-800">Court Occurrences & Eligible Coaches ({wizOccurrences.length})</p>
                  <p className="text-[11px] text-slate-500">Assign an eligible coach to each court occurrence so slots are bookable in the app.</p>
                </div>
                <Button variant="outline" className="h-7 text-[11px] px-2.5 bg-white" disabled={wizOccLoading} onClick={() => loadOccurrencesForWizard(venueId)}>
                  {wizOccLoading ? 'Loading...' : 'Refresh Occurrences'}
                </Button>
              </div>
              {wizOccurrences.length === 0 ? (
                <p className="text-[11px] text-slate-500">Add a schedule above to generate court occurrences for coach assignment.</p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {wizOccurrences.map((occ: any) => {
                    const occId = String(occ._id || occ.id);
                    const eligible = wizEligibleByOcc[occId] || [];
                    const assignedName = occ.coach?.name || occ.coachName || occ.latestAssignment?.coachName || '';
                    const selectedCid = wizSelectedCoachByOcc[occId] || '';
                    return (
                      <div key={occId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge className="badge-blue">{occ.sport || schedSport}</Badge>
                          <Badge className="badge-gray">{occ.courtName || occ.court?.name || occ.courtId || 'Court'}</Badge>
                          <span className="font-semibold text-slate-800">{occ.date || (occ.startAt ? new Date(occ.startAt).toLocaleDateString() : '—')}</span>
                          <span className="text-slate-500">{occ.startTime || ''}–{occ.endTime || ''}</span>
                          <Badge className={assignedName ? 'badge-green' : 'badge-amber'}>
                            {assignedName ? `Coach: ${assignedName}` : 'Unassigned'}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {eligible.length === 0 ? (
                            <Button variant="outline" className="h-7 text-[10px] px-2" onClick={() => handleWizLoadCoaches(occId)}>
                              Find Coaches
                            </Button>
                          ) : (
                            <>
                              <select
                                value={selectedCid}
                                onChange={e => setWizSelectedCoachByOcc(prev => ({ ...prev, [occId]: e.target.value }))}
                                className="h-7 rounded-lg border border-slate-200 bg-white px-2 text-[11px]"
                              >
                                {eligible.map((ec: any) => (
                                  <option key={ec._id || ec.id} value={ec._id || ec.id}>
                                    {ec.name || ec.email || ec._id}
                                  </option>
                                ))}
                              </select>
                              <Button variant="primary" className="h-7 text-[10px] px-2" disabled={wizardSaving} onClick={() => handleWizAssignCoach(occ)}>
                                Assign
                              </Button>
                              {wizOccurrences.some(o => !(o.coach?.name || o.coachName || o.latestAssignment?.coachName)) && (
                                <Button variant="outline" className="h-7 text-[10px] px-2" disabled={wizardSaving} onClick={() => handleWizAssignAllUnassigned(selectedCid)}>
                                  Assign All Unassigned
                                </Button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" onClick={() => setStep(2)}>← Back</Button>
              <div className="flex gap-2">
                <Button
                  variant="primary"
                  disabled={wizardSaving || daysOfWeek.length === 0}
                  onClick={async () => {
                    if (!venueId) return;
                    setWizardMsg(null);
                    const sportsToSave = form.sports.filter(sp => {
                      const matchingIds = courts
                        .filter(c => c.active !== false && (!c.sport || String(c.sport).toLowerCase() === sp.toLowerCase()))
                        .slice(0, 32)
                        .map(c => String(c._id || c.id));
                      const cfg = sportConfigs[sp] || { startTime: '16:00', endTime: '17:00', courtIds: matchingIds };
                      return cfg.courtIds.length > 0;
                    });
                    if (sportsToSave.length === 0) {
                      setWizardMsg({ type: 'err', text: 'Select at least one active court for at least one sport.' });
                      return;
                    }
                    setWizardSaving(true);
                    try {
                      if (vType !== (activeVenue?.type || 'COMMUNITIES')) {
                        await saveVenueConfigV2();
                      }
                      let totalGen = 0;
                      const savedNames: string[] = [];
                      const coachMap: Record<string, string> = {};
                      for (const sp of sportsToSave) {
                        const matchingIds = courts
                          .filter(c => c.active !== false && (!c.sport || String(c.sport).toLowerCase() === sp.toLowerCase()))
                          .slice(0, 32)
                          .map(c => String(c._id || c.id));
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
                      const coachTxt = coachRes.assigned > 0 ? ` · ${coachRes.assigned} coach assignment(s) saved` : (coachRes.note ? ` · Coach note: ${coachRes.note}` : '');
                      setWizardMsg({ type: 'ok', text: `Saved schedules for ${savedNames.join(', ')} (${totalGen} occurrences generated)${coachTxt}.` });
                      await loadSchedulesForWizard(venueId);
                      await loadOccurrencesForWizard(venueId);
                    } catch (err: any) {
                      setWizardMsg({ type: 'err', text: err?.message || 'Failed to save schedules' });
                    } finally {
                      setWizardSaving(false);
                    }
                  }}
                >
                  {wizardSaving ? 'Saving...' : 'Save All Sports Schedules'}
                </Button>
                <Button variant="outline" onClick={onClose}>Done</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function VenueV2Modal({
  venue,
  open,
  onClose,
  onUpdated,
}: {
  venue: Venue | null;
  open: boolean;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const { isSuperAdmin, can } = useAuth();
  const [tab, setTab] = useState<'verify' | 'courts' | 'schedule' | 'occurrences' | 'legacy'>('verify');
  const [legacyNamesInput, setLegacyNamesInput] = useState('');
  const [legacyIdsInput, setLegacyIdsInput] = useState('');
  const [legacyRawObj, setLegacyRawObj] = useState<Record<string, any>>({});
  const [courts, setCourts] = useState<any[]>([]);
  const [courtsLoading, setCourtsLoading] = useState(false);
  const [courtForm, setCourtForm] = useState({ name: '', sport: venue?.sports?.[0] || 'Badminton' });
  const [courtDetail, setCourtDetail] = useState<{ court: any; blockers?: any; conflictError?: string } | null>(null);
  const [selectedCourtIds, setSelectedCourtIds] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const [vType, setVType] = useState(venue?.type || 'COMMUNITIES');
  const [lat, setLat] = useState(String(venue?.lat ?? '17.43'));
  const [lng, setLng] = useState(String(venue?.lng ?? '78.45'));
  const [locating, setLocating] = useState(false);
  const [timeZone, setTimeZone] = useState(venue?.timeZone || 'Asia/Kolkata');
  const [defaultPriceRupees, setDefaultPriceRupees] = useState(
    String(venue?.coaching?.defaultPricePaise ? venue.coaching.defaultPricePaise / 100 : (venue?.pricePerHour || 500))
  );
  const [openTime, setOpenTime] = useState('06:00');
  const [closeTime, setCloseTime] = useState('22:00');
  const [enabled, setEnabled] = useState(venue?.enabled ?? true);
  const [verified, setVerified] = useState(venue?.verified ?? true);

  const [schedSport, setSchedSport] = useState(venue?.sports?.[0] || 'Badminton');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(() => new Date(Date.now() + 21 * 86400000).toISOString().split('T')[0]);
  const [daysOfWeek, setDaysOfWeek] = useState<string[]>(['MON']);
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('17:00');

  const [occFrom, setOccFrom] = useState(() => new Date().toISOString().split('T')[0]);
  const [occTo, setOccTo] = useState(() => new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
  const [occurrences, setOccurrences] = useState<any[]>([]);
  const [occLoading, setOccLoading] = useState(false);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [schedLoading, setSchedLoading] = useState(false);
  const [eligibleByOcc, setEligibleByOcc] = useState<Record<string, any[]>>({});
  const [selectedCoachByOcc, setSelectedCoachByOcc] = useState<Record<string, string>>({});
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});

  const venueId = venue?._id || venue?.id || '';

  useEffect(() => {
    if (!venue || !open) return;
    setMsg(null);
    setVType(venue.type || 'COMMUNITIES');
    setLat(String(venue.lat ?? '17.43'));
    setLng(String(venue.lng ?? '78.45'));
    setTimeZone(venue.timeZone || 'Asia/Kolkata');
    setDefaultPriceRupees(String(venue.coaching?.defaultPricePaise ? venue.coaching.defaultPricePaise / 100 : (venue.pricePerHour || 500)));
    setEnabled(venue.enabled ?? true);
    setVerified(venue.verified ?? true);
    setSchedSport(venue.sports?.[0] || 'Badminton');
    const vid = venue._id || venue.id;
    if (vid) {
      getVenueV2(vid).then((res: any) => {
        const d = res?.data || res;
        if (!d || typeof d !== 'object') return;
        if (d.type) setVType(d.type);
        if (d.lat !== undefined) setLat(String(d.lat));
        if (d.lng !== undefined) setLng(String(d.lng));
        if (d.timeZone) setTimeZone(d.timeZone);
        if (d.coaching?.defaultPricePaise) setDefaultPriceRupees(String(Math.round(d.coaching.defaultPricePaise / 100)));
        if (Array.isArray(d.hours) && d.hours[0]) {
          if (d.hours[0].open) setOpenTime(d.hours[0].open);
          if (d.hours[0].close) setCloseTime(d.hours[0].close);
        }
        if (d.enabled !== undefined) setEnabled(Boolean(d.enabled));
        if (d.verified !== undefined) setVerified(Boolean(d.verified));
      }).catch(() => {});
    }
  }, [venue, open]);

  const loadSchedules = useCallback(async () => {
    if (!venueId) return;
    setSchedLoading(true);
    try {
      const res = await getVenueSchedulesV2(venueId);
      setSchedules(extractDataList<any>(res));
    } catch {
      setSchedules([]);
    } finally {
      setSchedLoading(false);
    }
  }, [venueId]);

  const loadCourts = useCallback(async () => {
    if (!venueId) return;
    setCourtsLoading(true);
    try {
      const res = await getVenueCourtsV2(venueId, { limit: 100 });
      setCourts(extractDataList<any>(res));
    } catch {
      setCourts([]);
    } finally {
      setCourtsLoading(false);
    }
  }, [venueId]);

  const loadOccurrences = useCallback(async () => {
    if (!venueId) return;
    setOccLoading(true);
    try {
      const res = await getVenueOccurrencesV2(venueId, { from: occFrom, to: occTo, checkConflicts: 'true' });
      setOccurrences(extractDataList<any>(res));
    } catch (err: any) {
      setMsg({ type: 'err', text: err?.message || 'Failed to load occurrences' });
    } finally {
      setOccLoading(false);
    }
  }, [venueId, occFrom, occTo]);

  useEffect(() => {
    if (open && tab === 'occurrences') loadOccurrences();
    if (open && tab === 'schedule') {
      loadSchedules();
      loadCourts();
    }
    if (open && tab === 'courts') loadCourts();
    if (open && tab === 'legacy' && venueId) {
      getVenueLegacyMappingsV2(venueId)
        .then((res: any) => {
          const d = res?.data ?? res ?? {};
          setLegacyRawObj(d);
          const names = Array.isArray(d?.venueNames) ? d.venueNames : Array.isArray(d?.legacyNames) ? d.legacyNames : [];
          const ids = Array.isArray(d?.venueIds) ? d.venueIds : Array.isArray(d?.legacyVenueIds) ? d.legacyVenueIds : [];
          setLegacyNamesInput(names.join(', '));
          setLegacyIdsInput(ids.join(', '));
        })
        .catch(() => {});
    }
  }, [open, tab, venueId, loadOccurrences, loadSchedules, loadCourts]);

  if (!venue) return null;

  const handleVerifyGps = () => {
    if (!navigator.geolocation) {
      setMsg({ type: 'err', text: 'GPS location is not supported by this browser.' });
      return;
    }
    setMsg(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setMsg({ type: 'ok', text: 'Current GPS coordinates captured.' });
        setLocating(false);
      },
      err => {
        setMsg({ type: 'err', text: err?.message || 'Unable to get current GPS location.' });
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleVerifyGeocode = async () => {
    const query = [venue?.address, venue?.city || venue?.location, venue?.name].map(s => String(s || '').trim()).filter(Boolean).join(', ');
    if (!query) {
      setMsg({ type: 'err', text: 'Venue has no city or address to look up.' });
      return;
    }
    setMsg(null);
    setLocating(true);
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`);
      const results = await resp.json();
      if (Array.isArray(results) && results[0]?.lat && results[0]?.lon) {
        setLat(Number(results[0].lat).toFixed(6));
        setLng(Number(results[0].lon).toFixed(6));
        setMsg({ type: 'ok', text: `Pinned from address: ${results[0].display_name}` });
      } else {
        setMsg({ type: 'err', text: 'Could not find coordinates for that address. Try GPS or manual entry.' });
      }
    } catch {
      setMsg({ type: 'err', text: 'Address lookup failed. Enter coordinates manually or use GPS.' });
    } finally {
      setLocating(false);
    }
  };

  const handleVerifySubmit = async () => {
    setMsg(null);
    setSaving(true);
    try {
      await updateVenueV2(venueId, {
        type: vType,
        lat: Number(lat),
        lng: Number(lng),
        timeZone,
        hours: DAYS_OF_WEEK.map(day => ({ day, open: openTime, close: closeTime })),
        closures: [],
        enabled,
        verified,
        coaching: { defaultPricePaise: Math.round(Number(defaultPriceRupees || 0) * 100) },
      });
      setMsg({ type: 'ok', text: 'Venue verification & configuration saved.' });
      onUpdated();
    } catch (err: any) {
      setMsg({ type: 'err', text: err?.message || 'Venue update failed' });
    } finally {
      setSaving(false);
    }
  };

  const handleScheduleCreate = async () => {
    setMsg(null);
    if (selectedCourtIds.length === 0 || selectedCourtIds.length > 32) {
      setMsg({ type: 'err', text: 'Select between 1 and 32 active same-sport courts for this schedule.' });
      return;
    }
    setSaving(true);
    try {
      const res: any = await createVenueScheduleV2(venueId, {
        sport: schedSport,
        courtIds: selectedCourtIds,
        startDate,
        endDate,
        daysOfWeek,
        startTime,
        endTime,
      });
      const d = res?.data ?? res ?? {};
      const genText = d.generated !== undefined ? ` Generated ${d.generated} occurrences` : '';
      const reusedText = d.reused ? ' (reused existing schedule)' : '';
      setMsg({ type: 'ok', text: `Recurring schedule created.${genText}${reusedText}` });
      setTab('occurrences');
      loadOccurrences();
    } catch (err: any) {
      setMsg({ type: 'err', text: err?.message || 'Failed to create schedule' });
    } finally {
      setSaving(false);
    }
  };

  const handleLoadEligibleCoaches = async (occId: string) => {
    try {
      const res = await getVenueEligibleCoachesV2(venueId, occId);
      const list = extractDataList<any>(res);
      setEligibleByOcc(prev => ({ ...prev, [occId]: list }));
      if (list[0]) {
        const cid = String(list[0]._id || list[0].id);
        setSelectedCoachByOcc(prev => ({ ...prev, [occId]: prev[occId] || cid }));
      }
    } catch (err: any) {
      setMsg({ type: 'err', text: err?.message || 'Failed to load eligible coaches' });
    }
  };

  const handleAssignCoach = async (occ: any) => {
    const occId = String(occ._id || occ.id);
    const coachId = selectedCoachByOcc[occId];
    if (!coachId) return;
    setMsg(null);
    try {
      await assignOccurrenceCoachV2(occId, {
        coachId,
        expectedRevision: Number(occ.assignmentRevision ?? occ.revision ?? 0),
      });
      setMsg({ type: 'ok', text: 'Coach assigned to occurrence.' });
      loadOccurrences();
    } catch (err: any) {
      setMsg({ type: 'err', text: err?.message || 'Coach assignment failed' });
    }
  };

  const handleUpdateSchedulePrice = async (occ: any) => {
    const schedId = String(occ.scheduleId?._id || occ.scheduleId || '');
    const occId = String(occ._id || occ.id);
    if (!schedId) {
      setMsg({ type: 'err', text: 'Schedule ID missing on occurrence.' });
      return;
    }
    const rupees = Number(priceInputs[occId] || 0);
    if (!rupees || rupees <= 0) return;
    setMsg(null);
    try {
      await updateSchedulePricingV2(venueId, schedId, {
        pricePaise: Math.round(rupees * 100),
        currency: 'INR',
        expectedRevision: Number(occ.scheduleRevision ?? occ.revision ?? 1),
      });
      setMsg({ type: 'ok', text: 'Schedule pricing updated.' });
      loadOccurrences();
    } catch (err: any) {
      setMsg({ type: 'err', text: err?.message || 'Pricing update failed' });
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Venue Operations — ${venue.name}`} size="xl">
      <div className="space-y-4">
        <div className="flex gap-1.5 flex-wrap border-b border-slate-200 pb-3">
          <FilterPill label="Verify & Config" active={tab === 'verify'} onClick={() => setTab('verify')} />
          <FilterPill label="Courts" active={tab === 'courts'} onClick={() => setTab('courts')} />
          <FilterPill label="Recurring Schedule" active={tab === 'schedule'} onClick={() => setTab('schedule')} />
          <FilterPill label="Occurrences & Coaches" active={tab === 'occurrences'} onClick={() => setTab('occurrences')} />
          {isSuperAdmin && (
            <FilterPill label="Legacy Mappings" active={tab === 'legacy'} onClick={() => setTab('legacy')} />
          )}
        </div>

        {msg && (
          <div className={msg.type === 'ok'
            ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800'
            : 'rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700'}>
            {msg.text}
          </div>
        )}

        {tab === 'courts' && (
          <div className="space-y-4">
            {(isSuperAdmin || can('v4_venues_write') || can('sports_write')) && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end bg-slate-50 border border-slate-200 rounded-xl p-3">
                <Input
                  label="Court Name *"
                  value={courtForm.name}
                  onChange={e => setCourtForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Court 1"
                />
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Sport</label>
                  <select
                    value={courtForm.sport}
                    onChange={e => setCourtForm(prev => ({ ...prev, sport: e.target.value }))}
                    className="input-field"
                  >
                    {ALL_SPORTS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <Button
                  variant="primary"
                  disabled={saving || !courtForm.name.trim()}
                  onClick={async () => {
                    setMsg(null);
                    setSaving(true);
                    try {
                      await createVenueCourtV2(venueId, { name: courtForm.name.trim(), sport: courtForm.sport, active: true });
                      setCourtForm(prev => ({ ...prev, name: '' }));
                      setMsg({ type: 'ok', text: 'Court added.' });
                      await loadCourts();
                    } catch (err: any) {
                      setMsg({ type: 'err', text: err?.message || 'Failed to add court' });
                    } finally {
                      setSaving(false);
                    }
                  }}
                >
                  Add Court
                </Button>
              </div>
            )}

            {courtsLoading ? (
              <p className="text-xs text-slate-500 py-6 text-center">Loading courts...</p>
            ) : courts.length === 0 ? (
              <EmptyState icon={<Building2 className="h-8 w-8 text-slate-300" />} title="No courts configured for this venue" />
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {courts.map((c: any, idx: number) => {
                  const cid = String(c._id || c.id || idx);
                  const active = c.active !== false;
                  return (
                    <div key={cid} className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-white text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{c.name || cid}</p>
                        <p className="text-[11px] text-slate-500">{c.sport || 'General'}</p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <Badge className={active ? 'badge-green' : 'badge-gray'}>{active ? 'Active' : 'Inactive'}</Badge>
                        <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                          try {
                            const res: any = await getVenueCourtDetailV2(venueId, cid);
                            const d = res?.data ?? res;
                            setCourtDetail({ court: d?.court || c, blockers: d?.blockers });
                          } catch (e: any) { setMsg({ type: 'err', text: e?.message || 'Failed to load court detail' }); }
                        }}>Blockers</Button>
                        {(isSuperAdmin || can('v4_venues_write') || can('sports_write')) && (
                          <>
                            <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                              try {
                                await updateVenueCourtV2(venueId, cid, { active: !active });
                                await loadCourts();
                              } catch (e: any) { setMsg({ type: 'err', text: e?.message || 'Failed to update court' }); }
                            }}>{active ? 'Deactivate' : 'Activate'}</Button>
                            <Button variant="danger" className="h-7 text-[10px] px-2" onClick={async () => {
                              if (!window.confirm(`Permanently delete court "${c.name || cid}"?`)) return;
                              try {
                                await deleteVenueCourtV2(venueId, cid);
                                setCourtDetail(null);
                                await loadCourts();
                              } catch (e: any) {
                                if (e?.status === 409) {
                                  const res: any = await getVenueCourtDetailV2(venueId, cid).catch(() => null);
                                  const d = res?.data ?? res;
                                  setCourtDetail({ court: d?.court || c, blockers: d?.blockers, conflictError: e?.message });
                                }
                                setMsg({ type: 'err', text: e?.message || 'Failed to delete court' });
                              }
                            }}>Delete</Button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {courtDetail && (
              <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/70 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-slate-900">Court Detail: {courtDetail.court?.name}</strong>
                  <button type="button" className="text-slate-500 hover:text-slate-800 cursor-pointer" onClick={() => setCourtDetail(null)}>Close</button>
                </div>
                {courtDetail.conflictError && <p className="text-rose-700 font-medium">{courtDetail.conflictError}</p>}
                {courtDetail.blockers && (
                  <p className="text-slate-700">
                    Upcoming blockers: <strong>{Number(courtDetail.blockers.upcoming ?? 0)}</strong> · Historical blockers: <strong>{Number(courtDetail.blockers.deletion ?? 0)}</strong>
                  </p>
                )}
                {courtDetail.conflictError && courtDetail.court?.active !== false && (
                  <Button variant="outline" className="h-7 text-[11px]" onClick={async () => {
                    const cid = String(courtDetail.court._id || courtDetail.court.id);
                    await updateVenueCourtV2(venueId, cid, { active: false });
                    setCourtDetail(null);
                    await loadCourts();
                  }}>Deactivate Court Instead</Button>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'legacy' && isSuperAdmin && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
              Link any older venue names or IDs that belong to <strong>{venue.name}</strong> so schedules do not conflict with historical bookings.
            </p>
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
            <div className="flex justify-end">
              <Button variant="primary" disabled={saving} onClick={async () => {
                setMsg(null);
                setSaving(true);
                try {
                  const venueNames = legacyNamesInput.split(',').map(s => s.trim()).filter(Boolean);
                  const venueIds = legacyIdsInput.split(',').map(s => s.trim()).filter(Boolean);
                  await updateVenueLegacyMappingsV2(venueId, {
                    ...legacyRawObj,
                    venueNames,
                    venueIds,
                  });
                  setMsg({ type: 'ok', text: 'Legacy venue mappings saved.' });
                } catch (err: any) {
                  setMsg({ type: 'err', text: err?.message || 'Legacy mappings update failed' });
                } finally {
                  setSaving(false);
                }
              }}>Save Legacy Mappings</Button>
            </div>
          </div>
        )}

        {tab === 'verify' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-800">Exact Location (for Nearby 5 km Search)</p>
                  <p className="text-[11px] text-slate-500">Accurate coordinates ensure players within 5 km find this venue.</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button variant="outline" className="h-7 text-[11px] px-2.5 bg-white" disabled={locating} onClick={handleVerifyGps}>
                    {locating ? 'Locating...' : 'Use My Current GPS'}
                  </Button>
                  <Button variant="outline" className="h-7 text-[11px] px-2.5 bg-white" disabled={locating} onClick={handleVerifyGeocode}>
                    Find from City / Address
                  </Button>
                  {Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && (
                    <a
                      href={`https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center h-7 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-orange-700 hover:bg-orange-50"
                    >
                      View Pin on Map ↗
                    </a>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Venue Type</label>
                  <select value={vType} onChange={e => setVType(e.target.value)} className="input-field">
                    <option value="COMMUNITIES">COMMUNITIES (Group)</option>
                    <option value="OTHERS">OTHERS (1-on-1)</option>
                  </select>
                </div>
                <Input label="Latitude" type="number" step="any" value={lat} onChange={e => setLat(e.target.value)} />
                <Input label="Longitude" type="number" step="any" value={lng} onChange={e => setLng(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <Input label="Time Zone" value={timeZone} onChange={e => setTimeZone(e.target.value)} />
              <Input label="Default Price (₹)" type="number" value={defaultPriceRupees} onChange={e => setDefaultPriceRupees(e.target.value)} />
              <Input label="Open Time" type="time" value={openTime} onChange={e => setOpenTime(e.target.value)} />
              <Input label="Close Time" type="time" value={closeTime} onChange={e => setCloseTime(e.target.value)} />
            </div>
            <div className="flex items-center gap-5 pt-1 text-xs font-semibold text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} className="rounded" />
                Enabled
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={verified} onChange={e => setVerified(e.target.checked)} className="rounded" />
                Verified
              </label>
            </div>
            <div className="flex justify-end pt-2">
              <Button variant="primary" disabled={saving} onClick={handleVerifySubmit}>
                {saving ? 'Saving...' : 'Save Verification'}
              </Button>
            </div>
          </div>
        )}

        {tab === 'schedule' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Sport</label>
                <select value={schedSport} onChange={e => setSchedSport(e.target.value)} className="input-field">
                  {ALL_SPORTS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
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
            <div className="space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Session Time Slot</span>
                <div className="flex gap-1 flex-wrap">
                  {[
                    { label: '6–7 AM', start: '06:00', end: '07:00' },
                    { label: '7–8 AM', start: '07:00', end: '08:00' },
                    { label: '4–5 PM', start: '16:00', end: '17:00' },
                    { label: '5–6 PM', start: '17:00', end: '18:00' },
                    { label: '6–7 PM', start: '18:00', end: '19:00' },
                    { label: '7–8 PM', start: '19:00', end: '20:00' },
                  ].map(p => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => { setStartTime(p.start); setEndTime(p.end); }}
                      className={startTime === p.start && endTime === p.end
                        ? 'px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-50 text-[#c2410c] border border-[#fdba74] cursor-pointer'
                        : 'px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 cursor-pointer'}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Start Time" type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
                <Input label="End Time" type="time" value={endTime} onChange={e => setEndTime(e.target.value)} />
              </div>
              <p className="text-[11px] text-slate-500">
                Tip: Each schedule represents a coaching session slot (for example, 1 hour). You can add multiple schedules for different times and sports.
              </p>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Days of Week</label>
              <div className="flex flex-wrap gap-1.5">
                {DAYS_OF_WEEK.map(d => {
                  const active = daysOfWeek.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDaysOfWeek(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d])}
                      className={active
                        ? 'px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-50 text-[#c2410c] border border-[#fdba74] cursor-pointer'
                        : 'px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer'}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Select Active {schedSport} Courts ({selectedCourtIds.length} selected) *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {courts.filter(c => c.active !== false && (!c.sport || String(c.sport).toLowerCase() === schedSport.toLowerCase())).map(c => {
                  const cid = String(c._id || c.id);
                  const checked = selectedCourtIds.includes(cid);
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setSelectedCourtIds(prev => checked ? prev.filter(x => x !== cid) : (prev.length < 32 ? [...prev, cid] : prev))}
                      className={checked
                        ? 'px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-50 text-[#c2410c] border border-[#fdba74] cursor-pointer'
                        : 'px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer'}
                    >
                      {c.name || cid}
                    </button>
                  );
                })}
                {courts.filter(c => c.active !== false && (!c.sport || String(c.sport).toLowerCase() === schedSport.toLowerCase())).length === 0 && (
                  <span className="text-xs text-amber-700">No active {schedSport} courts found. Add a court in the Courts tab first.</span>
                )}
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button variant="primary" disabled={saving || daysOfWeek.length === 0 || selectedCourtIds.length === 0} onClick={async () => { await handleScheduleCreate(); await loadSchedules(); }}>
                {saving ? 'Creating...' : 'Create Recurring Schedule'}
              </Button>
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-700">Existing Schedules ({schedules.length})</p>
                <Button variant="outline" className="h-7 text-[11px]" onClick={loadSchedules}>Refresh</Button>
              </div>
              {schedLoading ? (
                <p className="text-xs text-slate-500 py-3 text-center">Loading schedules...</p>
              ) : schedules.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">No recurring schedules configured yet.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {schedules.map((s: any, idx: number) => {
                    const sid = String(s._id || s.id || idx);
                    const isActive = s.active !== false && String(s.status || 'ACTIVE').toUpperCase() !== 'PAUSED' && String(s.status || '').toUpperCase() !== 'CANCELLED';
                    return (
                      <div key={sid} className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">{s.sport || 'Sport'} · {(s.daysOfWeek || []).join(', ')} ({s.startTime || ''}–{s.endTime || ''})</p>
                          <p className="text-[11px] text-slate-500">{s.startDate?.slice(0, 10) || ''} → {s.endDate?.slice(0, 10) || ''}</p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <Badge className={isActive ? 'badge-green' : 'badge-amber'}>{s.status || (isActive ? 'ACTIVE' : 'PAUSED')}</Badge>
                          <Button variant="outline" className="h-7 text-[10px] px-2" onClick={async () => {
                            try {
                              await updateVenueScheduleV2(venueId, sid, {
                                active: !isActive,
                                status: isActive ? 'PAUSED' : 'ACTIVE',
                                expectedRevision: Number(s.revision ?? s.expectedRevision ?? 1)
                              });
                              await loadSchedules();
                            } catch (e: any) {
                              if (e?.status === 409) await loadSchedules();
                              setMsg({ type: 'err', text: e?.message || 'Failed to update schedule' });
                            }
                          }}>{isActive ? 'Pause' : 'Resume'}</Button>
                          {String(s.status || '').toUpperCase() !== 'CANCELLED' && (
                            <Button variant="danger" className="h-7 text-[10px] px-2" onClick={async () => {
                              if (!window.confirm('Cancel this recurring schedule?')) return;
                              try {
                                await updateVenueScheduleV2(venueId, sid, {
                                  status: 'CANCELLED',
                                  expectedRevision: Number(s.revision ?? s.expectedRevision ?? 1)
                                });
                                await loadSchedules();
                              } catch (e: any) {
                                if (e?.status === 409) await loadSchedules();
                                setMsg({ type: 'err', text: e?.message || 'Failed to cancel schedule' });
                              }
                            }}>Cancel</Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'occurrences' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-end gap-2.5">
              <Input label="From" type="date" value={occFrom} onChange={e => setOccFrom(e.target.value)} />
              <Input label="To" type="date" value={occTo} onChange={e => setOccTo(e.target.value)} />
              <Button variant="outline" onClick={loadOccurrences} className="h-10">Refresh Calendar</Button>
            </div>

            {occLoading ? (
              <TableSkeleton rows={4} cols={5} />
            ) : occurrences.length === 0 ? (
              <EmptyState icon={<CalendarDays className="h-8 w-8 text-slate-300" />} title="No occurrences in this date range" />
            ) : (
              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {occurrences.map((occ: any) => {
                  const occId = String(occ._id || occ.id);
                  const eligible = eligibleByOcc[occId] || [];
                  const assignedName = occ.coach?.name || occ.coachName || '';
                  return (
                    <div key={occId} className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className="badge-blue">{occ.sport || schedSport}</Badge>
                          {(occ.courtName || occ.court?.name || occ.courtId) && (
                            <Badge className="badge-gray">{occ.courtName || occ.court?.name || occ.courtId}</Badge>
                          )}
                          <strong className="text-slate-900">{occ.date || (occ.startAt ? new Date(occ.startAt).toLocaleDateString() : '—')}</strong>
                          <span className="text-slate-500">{occ.startTime || ''} {occ.endTime ? `– ${occ.endTime}` : ''}</span>
                          <span className="text-emerald-700 font-bold">
                            ₹{occ.pricePaise ? Math.round(occ.pricePaise / 100) : (occ.priceInr ?? '—')}
                          </span>
                          {occ.latestAssignment?.status && (
                            <span className="text-[11px] text-slate-500">({occ.latestAssignment.status})</span>
                          )}
                          {(occ.sessionId || occ.coachingSessionId) && isSuperAdmin && (
                            <Button variant="danger" className="h-6 text-[10px] px-2" onClick={async () => {
                              try {
                                await deleteCoachingSessionV2(String(occ.sessionId || occ.coachingSessionId));
                                await loadOccurrences();
                              } catch (e: any) {
                                setMsg({ type: 'err', text: e?.message || 'Failed to delete session' });
                              }
                            }}>Remove Session</Button>
                          )}
                        </div>
                        <Badge className={assignedName ? 'badge-green' : 'badge-amber'}>
                          {assignedName ? `Coach: ${assignedName}` : 'Unassigned'}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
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

                        <div className="flex items-center gap-1.5 ml-auto flex-wrap">
                          {eligible.length === 0 ? (
                            <Button variant="outline" className="h-8 text-[11px] px-2.5" onClick={() => handleLoadEligibleCoaches(occId)}>
                              <UserCheck className="h-3 w-3" /> Find Coaches
                            </Button>
                          ) : (
                            <>
                              <select
                                value={selectedCoachByOcc[occId] || ''}
                                onChange={e => setSelectedCoachByOcc(prev => ({ ...prev, [occId]: e.target.value }))}
                                className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                              >
                                {eligible.map((ec: any) => (
                                  <option key={ec._id || ec.id} value={ec._id || ec.id}>
                                    {ec.name || ec.email || ec._id}
                                  </option>
                                ))}
                              </select>
                              <Button variant="primary" className="h-8 text-[11px] px-2.5" onClick={() => handleAssignCoach(occ)}>
                                Assign
                              </Button>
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
        )}
      </div>
    </Modal>
  );
}

export default function VenuesPage() {
  const { can } = useAuth();
  const [venues, setVenues]       = useState<Venue[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [filter, setFilter]       = useState('All');
  const [viewV, setViewV]         = useState<Venue | null>(null);
  const [editV, setEditV]         = useState<Venue | null>(null);
  const [v2Venue, setV2Venue]     = useState<Venue | null>(null);
  const [formOpen, setFormOpen]   = useState(false);
  const [deleteV, setDeleteV]     = useState<Venue | null>(null);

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
      if (detail && detail.name) {
        setViewV(detail);
      }
    } catch {

    }
  };

  useEffect(() => { load(); }, [load]);

  const filtered = venues.filter(v => {
    const ms = search === '' || `${v.name} ${v.city || v.location}`.toLowerCase().includes(search.toLowerCase());
    const mf = filter === 'All' || v.status.toLowerCase() === filter.toLowerCase();
    return ms && mf;
  });

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems, startIdx, endIdx } = usePagination(filtered, 10);

  const handleSave = async (form: any): Promise<Venue | null> => {
    try {
      if (editV) {
        const id = editV._id || editV.id;
        await updateVenue(id, form);
        const updated = { ...editV, ...form, id, _id: id };
        setVenues(prev => prev.map(v => (v._id || v.id) === id ? updated : v));
        return updated;
      } else {
        const res = await createVenue(form);
        const createdRaw = res?.data || res;
        const created = { ...createdRaw, id: createdRaw?._id || createdRaw?.id };
        setVenues(prev => [...prev, created]);
        setEditV(created);
        return created;
      }
    } catch (err: any) {
      alert(err.message || 'Save failed');
      return null;
    }
  };

  const handleDelete = async () => {
    if (!deleteV) return;
    const vid = String(deleteV._id || deleteV.id);
    try {
      await deleteVenue(vid);
      setVenues(prev => prev.filter(v => (v._id || v.id) !== vid));
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('court')) {
        try {
          const res = await getVenueCourtsV2(vid, { limit: 100 });
          const courtsList = extractDataList<any>(res);
          for (const c of courtsList) {
            const cid = String(c._id || c.id || '');
            if (cid) await deleteVenueCourtV2(vid, cid);
          }
          await deleteVenue(vid);
          setVenues(prev => prev.filter(v => (v._id || v.id) !== vid));
          setDeleteV(null);
          return;
        } catch (cleanupErr: any) {
          alert(cleanupErr?.message || 'Could not remove all courts before deleting venue. Check Venue Settings → Courts for protected courts.');
          setDeleteV(null);
          return;
        }
      }
      alert(msg || 'Delete failed');
    }
    setDeleteV(null);
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-5 p-3 sm:p-5 min-w-0 max-w-full">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Venues"  value={String(venues.length)}                                       icon={<Building2 className="h-4 w-4 text-blue-600" />}     iconBg="bg-blue-100/80"    tone="blue"    onClick={() => setFilter('All')} active={filter === 'All'} />
        <StatCard label="Active"        value={String(venues.filter(v => v.status === 'active').length)}    icon={<CheckCircle className="h-4 w-4 text-emerald-600" />}  iconBg="bg-emerald-100/80" tone="emerald" onClick={() => setFilter('Active')} active={filter === 'Active'} />
        <StatCard label="Pending"       value={String(venues.filter(v => v.status === 'pending').length)}   icon={<MapPin className="h-4 w-4 text-amber-600" />}         iconBg="bg-amber-100/80"   tone="amber"   onClick={() => setFilter('Pending')} active={filter === 'Pending'} />
        <StatCard label="Avg Rating"    value={venues.length ? (venues.reduce((s, v) => s + v.rating, 0) / venues.length).toFixed(1) + ' ★' : '—'} icon={<Star className="h-4 w-4 text-purple-600" />} iconBg="bg-purple-100/80" tone="purple" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Venues ({filtered.length})</CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <SearchBar value={search} onChange={setSearch} placeholder="Search venues..." />
            <div className="flex gap-1 flex-wrap">{FILTERS.map(f => <FilterPill key={f} label={f} active={filter === f} onClick={() => setFilter(f)} />)}</div>
            {can('sports_write') && <Button variant="primary" className="h-8 gap-1.5" onClick={() => { setEditV(null); setFormOpen(true); }}><Plus className="h-3.5 w-3.5" />Add Venue</Button>}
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
                            <button onClick={() => setV2Venue(v)} title="Occurrences & Coach Assignment" className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-[#F05A22] hover:bg-orange-50 cursor-pointer"><Settings2 className="h-3.5 w-3.5" /></button>
                            <button onClick={() => { setEditV(v); setFormOpen(true); }} title="Edit" className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                            <button onClick={() => setDeleteV(v)} className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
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

      <VenueFormModal v={editV} open={formOpen} onClose={() => { setFormOpen(false); setEditV(null); }} onSave={handleSave} />
      <VenueV2Modal venue={v2Venue} open={!!v2Venue} onClose={() => setV2Venue(null)} onUpdated={load} />
      <ConfirmDialog open={!!deleteV} onClose={() => setDeleteV(null)} title="Delete Venue"
        message={`Delete "${deleteV?.name}"? This cannot be undone.`} confirmLabel="Delete" danger={true} onConfirm={handleDelete} />
    </div>
  );
}

