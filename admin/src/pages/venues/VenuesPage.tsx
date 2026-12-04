import { useState, useEffect, useCallback } from 'react';
import { MapPin, Building2, Star, Plus, CheckCircle, Pencil, Trash2, Eye, CalendarDays, Settings2, UserCheck, Coins } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Badge, Button, SearchBar, FilterPill, StatCard, Table, Thead, Tbody, Th, Td, Tr, EmptyState, Modal, ConfirmDialog, Input, Textarea, DetailRow, Pagination, usePagination, TableSkeleton } from '../../components/ui';
import {
  getAdminVenues, getVenues, getVenue, createVenue, updateVenue, deleteVenue, uploadImage, extractDataList,
  getVenueV2, updateVenueV2, getVenueSchedulesV2, createVenueScheduleV2, updateVenueScheduleV2,
  getVenueOccurrencesV2, updateSchedulePricingV2, getVenueEligibleCoachesV2, assignOccurrenceCoachV2,
  getVenueLegacyMappingsV2, updateVenueLegacyMappingsV2, deleteCoachingSessionV2
} from '../../api';
import { useAuth } from '../../contexts/AuthContext';

const STATUS_MAP: Record<string, string> = { active: 'badge-green', pending: 'badge-amber', inactive: 'badge-gray', rejected: 'badge-red' };
type Venue = { id: string; _id?: string; name: string; location?: string; city?: string; address?: string; sports: string[]; rating: number; courts?: number; pricePerHour?: number; pricePerHr?: string; status: string; verified?: boolean; desc?: string; description?: string; added?: string; images?: string[]; lat?: number; lng?: number; timeZone?: string; type?: string; enabled?: boolean; coaching?: { defaultPricePaise?: number }; };
const FILTERS = ['All', 'Active', 'Pending', 'Inactive'];
const ALL_SPORTS = ['Cricket', 'Football', 'Tennis', 'Badminton', 'Swimming', 'Basketball'];
const DAYS_OF_WEEK = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

function VenueFormModal({ v, open, onClose, onSave }: { v: Venue | null; open: boolean; onClose: () => void; onSave: (x: any) => void }) {
  const isEdit = !!v;
  const [form, setForm] = useState({
    name: v?.name || '',
    city: v?.city || v?.location || '',
    address: v?.address || '',
    sports: v?.sports?.length ? v.sports : ['Badminton'],
    pricePerHour: String(v?.pricePerHour || ''),
    desc: v?.desc || v?.description || '',
    images: v?.images || []
  });
  useEffect(() => {
    setForm({
      name: v?.name || '',
      city: v?.city || v?.location || '',
      address: v?.address || '',
      sports: v?.sports?.length ? v.sports : ['Badminton'],
      pricePerHour: String(v?.pricePerHour || ''),
      desc: v?.desc || v?.description || '',
      images: v?.images || []
    });
  }, [v, open]);
  const [uploading, setUploading] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(f => ({ ...f, [k]: e.target.value }));
  const toggleSport = (sp: string) => {
    setForm(f => ({
      ...f,
      sports: f.sports.includes(sp) ? f.sports.filter(s => s !== sp) : [...f.sports, sp]
    }));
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
  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Venue' : 'Add Venue'} size="md">
      <div className="space-y-4">
        <Input label="Venue Name" value={form.name} onChange={set('name')} placeholder="Sports Complex Name" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="City" value={form.city} onChange={set('city')} placeholder="Hyderabad" />
          <Input label="Price per Hour (₹)" type="number" value={form.pricePerHour} onChange={set('pricePerHour')} placeholder="500" />
        </div>
        <Input label="Address" value={form.address} onChange={set('address')} placeholder="Street, area, landmark" />
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Sports</label>
          <div className="flex flex-wrap gap-1.5">
            {ALL_SPORTS.map(sp => {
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
        </div>
        <Textarea label="Description" value={form.desc} onChange={set('desc')} rows={3} placeholder="About this venue..." />
        <div>
          <label className="block text-xs font-medium text-[#9ba3af] mb-1.5">Venue Images</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            disabled={uploading}
            className="input-field"
          />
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
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => onSave({ ...form, pricePerHour: Number(form.pricePerHour) })}>Save</Button>
        </div>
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
  const { isSuperAdmin } = useAuth();
  const [tab, setTab] = useState<'verify' | 'schedule' | 'occurrences' | 'legacy'>('verify');
  const [legacyMappingsJson, setLegacyMappingsJson] = useState('{}');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const [vType, setVType] = useState(venue?.type || 'COMMUNITIES');
  const [lat, setLat] = useState(String(venue?.lat ?? '17.43'));
  const [lng, setLng] = useState(String(venue?.lng ?? '78.45'));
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
    if (open && tab === 'schedule') loadSchedules();
    if (open && tab === 'legacy' && venueId) {
      getVenueLegacyMappingsV2(venueId)
        .then((res: any) => setLegacyMappingsJson(JSON.stringify(res?.data ?? res ?? {}, null, 2)))
        .catch(() => {});
    }
  }, [open, tab, venueId, loadOccurrences, loadSchedules]);

  if (!venue) return null;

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
    setSaving(true);
    try {
      await createVenueScheduleV2(venueId, {
        sport: schedSport,
        startDate,
        endDate,
        daysOfWeek,
        startTime,
        endTime,
      });
      setMsg({ type: 'ok', text: 'Recurring schedule created.' });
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
        expectedRevision: Number(occ.revision ?? 0),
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

        {tab === 'legacy' && isSuperAdmin && (
          <div className="space-y-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Legacy Venue Mappings (JSON)</label>
            <textarea
              className="w-full rounded-xl border border-slate-200 p-3 text-xs font-mono text-slate-800"
              rows={5}
              value={legacyMappingsJson}
              onChange={e => setLegacyMappingsJson(e.target.value)}
            />
            <div className="flex justify-end">
              <Button variant="primary" disabled={saving} onClick={async () => {
                setMsg(null);
                setSaving(true);
                try {
                  const parsed = JSON.parse(legacyMappingsJson || '{}');
                  await updateVenueLegacyMappingsV2(venueId, parsed);
                  setMsg({ type: 'ok', text: 'Legacy mappings updated.' });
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Venue Type</label>
                <select value={vType} onChange={e => setVType(e.target.value)} className="input-field">
                  <option value="COMMUNITIES">COMMUNITIES</option>
                  <option value="PARTNER">PARTNER</option>
                  <option value="PUBLIC">PUBLIC</option>
                </select>
              </div>
              <Input label="Latitude" type="number" step="any" value={lat} onChange={e => setLat(e.target.value)} />
              <Input label="Longitude" type="number" step="any" value={lng} onChange={e => setLng(e.target.value)} />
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Sport</label>
                <select value={schedSport} onChange={e => setSchedSport(e.target.value)} className="input-field">
                  {ALL_SPORTS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <Input label="Start Date" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
              <Input label="End Date" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Start Time" type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
              <Input label="End Time" type="time" value={endTime} onChange={e => setEndTime(e.target.value)} />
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
            <div className="flex justify-end pt-2">
              <Button variant="primary" disabled={saving || daysOfWeek.length === 0} onClick={async () => { await handleScheduleCreate(); await loadSchedules(); }}>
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
                          <strong className="text-slate-900">{occ.date || (occ.startAt ? new Date(occ.startAt).toLocaleDateString() : '—')}</strong>
                          <span className="text-slate-500">{occ.startTime || ''} {occ.endTime ? `– ${occ.endTime}` : ''}</span>
                          <span className="text-emerald-700 font-bold">
                            ₹{occ.pricePaise ? Math.round(occ.pricePaise / 100) : (occ.priceInr ?? '—')}
                          </span>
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

  const handleSave = async (form: any) => {
    try {
      if (editV) {
        const id = editV._id || editV.id;
        await updateVenue(id, form);
        setVenues(prev => prev.map(v => (v._id || v.id) === id ? { ...v, ...form } : v));
      } else {
        const res = await createVenue(form);
        setVenues(prev => [...prev, { ...res.data, id: res.data._id || res.data.id }]);
      }
    } catch (err: any) { alert(err.message || 'Save failed'); }
    setFormOpen(false); setEditV(null);
  };

  const handleDelete = async () => {
    if (!deleteV) return;
    try {
      await deleteVenue(deleteV._id || deleteV.id);
      setVenues(prev => prev.filter(v => (v._id || v.id) !== (deleteV._id || deleteV.id)));
    } catch (err: any) { alert(err.message || 'Delete failed'); }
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
                          <div className="flex gap-1.5 whitespace-nowrap">
                            <button onClick={() => openViewVenue(v)} title="View Details" className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"><Eye className="h-3.5 w-3.5" /></button>
                            <button onClick={() => setV2Venue(v)} title="Verification & Schedules" className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-[#F05A22] hover:bg-orange-50 cursor-pointer"><Settings2 className="h-3.5 w-3.5" /></button>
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

