import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Timer, Play, Square, Loader2, AlertCircle } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ThemedSelect } from '../common/ThemedSelect';
import { showNextStep, showToast } from '../common/Toast';

/**
 * Drying oven, firing furnace and castable mixer timers (DC instrument list items 3, 4 and 6).
 * The person enters the load time and duration; the LIMS shows the finish time, counts down,
 * and alerts on this page, in the bell and on the phone when the time is reached.
 */

interface EquipmentTimer {
  id: string;
  instrument: string;
  instrument_tag: string;
  instrument_name: string;
  purpose: 'DRYING' | 'FIRING' | 'MIXING' | 'OTHER';
  purpose_label: string;
  sample: string | null;
  sample_code: string | null;
  label: string;
  set_temperature_c: number | null;
  duration_minutes: number;
  started_at: string;
  ends_at: string;
  status: 'RUNNING' | 'FINISHED' | 'STOPPED';
  started_by_name: string;
  stopped_at: string | null;
  stopped_by_name: string | null;
  notes: string;
}

const START_ROLES = ['SUPER_ADMIN', 'SAMPLE_CLERK', 'LAB_TECHNICIAN', 'LAB_MANAGER', 'FACILITY_MANAGER'];
const PRESET_HOURS: Record<string, number[]> = {
  DRYING: [3, 5, 10, 24],
  FIRING: [3, 5, 10, 24, 50],
  MIXING: [],
  OTHER: [1, 3, 5, 24],
};
const SHOWN_KEY = 'lims_timer_alerts_shown';

const purposeFor = (name: string): EquipmentTimer['purpose'] => {
  const n = name.toLowerCase();
  if (n.includes('oven') || n.includes('dryer') || n.includes('drying')) return 'DRYING';
  if (n.includes('mixer')) return 'MIXING';
  if (n.includes('furnace')) return 'FIRING';
  return 'OTHER';
};

const pad = (n: number) => String(n).padStart(2, '0');
const toLocalInput = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const formatLeft = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h} h ${pad(m)} min` : `${m} min ${pad(s % 60)} s`;
};
const formatDuration = (min: number) =>
  min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`;

const shownIds = (): Set<string> => {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(SHOWN_KEY) || '[]'));
  } catch {
    return new Set();
  }
};

export const EquipmentTimersPanel: React.FC = () => {
  const { activeMembership } = useAuth();
  const canStart = START_ROLES.includes(activeMembership?.role?.role_type || '');

  const [timers, setTimers] = useState<EquipmentTimer[]>([]);
  const [instruments, setInstruments] = useState<any[]>([]);
  const [samples, setSamples] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');

  const [instrumentId, setInstrumentId] = useState('');
  const [purpose, setPurpose] = useState<EquipmentTimer['purpose']>('DRYING');
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [loadedAt, setLoadedAt] = useState(() => toLocalInput(new Date()));
  const [temperature, setTemperature] = useState('');
  const [sampleId, setSampleId] = useState('');
  const [label, setLabel] = useState('');
  const [starting, setStarting] = useState(false);

  const [stoppingId, setStoppingId] = useState('');
  const [stopReason, setStopReason] = useState('');
  const [stopBusy, setStopBusy] = useState(false);
  const alerted = useRef<Set<string>>(shownIds());

  const loadTimers = async () => {
    try {
      const data = await apiClient.request<any>('/api/v1/laboratory/timers/?active=1&limit=100');
      setTimers(Array.isArray(data) ? data : data?.results || []);
    } catch {
      /* keep the last list; the next poll tries again */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimers();
    const poll = setInterval(loadTimers, 20000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, []);

  useEffect(() => {
    if (!canStart) return;
    apiClient
      .request<any>('/api/v1/laboratory/instruments/?limit=200&ordering=machine_sl_no')
      .then((d) => setInstruments((Array.isArray(d) ? d : d?.results || []).filter((i: any) => i.is_operational)))
      .catch(() => setInstruments([]));
    apiClient
      .request<any>('/api/v1/samples/samples/?limit=200')
      .then((d) =>
        setSamples(
          (Array.isArray(d) ? d : d?.results || []).filter(
            (s: any) => !['REPORT_ISSUED', 'STORED', 'DISPOSED', 'REJECTED'].includes(s.status),
          ),
        ),
      )
      .catch(() => setSamples([]));
  }, [canStart]);

  // Pop-up once per timer when its time is reached while this page is open.
  useEffect(() => {
    for (const t of timers) {
      if (t.status === 'STOPPED' || alerted.current.has(t.id)) continue;
      if (new Date(t.ends_at).getTime() <= now) {
        alerted.current.add(t.id);
        sessionStorage.setItem(SHOWN_KEY, JSON.stringify([...alerted.current].slice(-200)));
        const what = t.purpose_label.split(' (')[0];
        showNextStep({
          title: `${what} time reached`,
          message: `${t.instrument_tag} ${t.instrument_name}\n${t.sample_code || t.label || ''}`.trim(),
          next: 'Take the material out, then click "Unloaded" in Equipment Timers.',
          nextLabel: 'OK',
          tone: 'warning',
        });
      }
    }
  }, [now, timers]);

  // Machines with a timed step first (oven, furnace, mixer), then the rest.
  const instrumentOptions = useMemo(() => {
    const timed = (i: any) => purposeFor(i.name) !== 'OTHER';
    return [...instruments]
      .sort((a, b) => Number(timed(b)) - Number(timed(a)))
      .map((i) => ({ value: String(i.id), label: `${i.asset_tag} · ${i.name}`, group: timed(i) ? 'Timed machines' : 'Other machines' }));
  }, [instruments]);

  const chooseInstrument = (id: string) => {
    setInstrumentId(id);
    const inst = instruments.find((i) => String(i.id) === id);
    if (inst) setPurpose(purposeFor(inst.name));
  };

  const totalMinutes = (Number(hours) || 0) * 60 + (Number(minutes) || 0);
  const finishPreview =
    totalMinutes > 0 && loadedAt ? new Date(new Date(loadedAt).getTime() + totalMinutes * 60000) : null;

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!instrumentId) return setError('Choose the machine.');
    if (totalMinutes < 1) return setError('Enter how long it should run.');
    setStarting(true);
    try {
      const body: Record<string, unknown> = {
        instrument: instrumentId,
        purpose,
        duration_minutes: totalMinutes,
        started_at: new Date(loadedAt).toISOString(),
        label: label.trim(),
      };
      if (temperature.trim()) body.set_temperature_c = Number(temperature);
      if (sampleId) body.sample = sampleId;
      const t = await apiClient.request<EquipmentTimer>('/api/v1/laboratory/timers/', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      showToast(`Timer started: ${t.instrument_tag} finishes at ${formatWhen(t.ends_at)}. You will be alerted.`);
      setHours('');
      setMinutes('');
      setLabel('');
      setSampleId('');
      setTemperature('');
      setLoadedAt(toLocalInput(new Date()));
      await loadTimers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not start the timer.');
    } finally {
      setStarting(false);
    }
  };

  const handleStop = async (t: EquipmentTimer) => {
    const early = new Date(t.ends_at).getTime() > Date.now();
    if (early && !stopReason.trim()) {
      setError('The time is not over yet: give a reason for taking it out early.');
      return;
    }
    setStopBusy(true);
    setError('');
    try {
      await apiClient.request(`/api/v1/laboratory/timers/${t.id}/stop/`, {
        method: 'POST',
        body: JSON.stringify({ notes: stopReason.trim() }),
      });
      showToast(`${t.instrument_tag}: marked as unloaded.`);
      setStoppingId('');
      setStopReason('');
      await loadTimers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the timer.');
    } finally {
      setStopBusy(false);
    }
  };

  const inputClass =
    'w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#D75D36] focus:ring-2 focus:ring-[#D75D36]/20';
  const smallInput =
    'h-10 px-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 text-center focus:outline-none focus:border-[#D75D36] focus:ring-2 focus:ring-[#D75D36]/20';
  const open = timers.filter((t) => t.status !== 'STOPPED');
  const recent = timers.filter((t) => t.status === 'STOPPED');

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4" aria-labelledby="timers-title">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="timers-title" className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Timer className="w-5 h-5 text-[#D75D36]" />
            Equipment Timers
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Drying oven, firing furnace and castable mixer. Enter the load time and duration; you are alerted here, in the
            bell and on the phone when the time is reached.
          </p>
        </div>
      </div>
      <div className="accent-rule" />

      {error && (
        <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs flex items-center gap-2" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {canStart && (
        <form onSubmit={handleStart} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 items-end">
          <div className="xl:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Machine</label>
            <ThemedSelect
              value={instrumentId}
              onChange={chooseInstrument}
              options={instrumentOptions}
              placeholder="-- Choose oven, furnace or mixer --"
              emptyText="No operational machines"
              fieldClassName="h-10"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Step</label>
            <ThemedSelect
              value={purpose}
              onChange={(v) => setPurpose(v as EquipmentTimer['purpose'])}
              options={[
                { value: 'DRYING', label: 'Drying' },
                { value: 'FIRING', label: 'Firing' },
                { value: 'MIXING', label: 'Mixing' },
                { value: 'OTHER', label: 'Other' },
              ]}
              fieldClassName="h-10"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Loaded at</label>
            <input type="datetime-local" value={loadedAt} max={toLocalInput(new Date())}
              onChange={(e) => setLoadedAt(e.target.value)} className={inputClass} required />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Duration</label>
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_HOURS[purpose].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => { setHours(String(h)); setMinutes(''); }}
                  className={`h-10 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                    totalMinutes === h * 60 ? 'bg-[#D75D36] text-white border-[#D75D36]' : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {h} h
                </button>
              ))}
              <div className="flex items-center gap-1.5">
                <input aria-label="Hours" inputMode="numeric" value={hours} onChange={(e) => setHours(e.target.value.replace(/\D/g, ''))}
                  placeholder="0" className={`${smallInput} w-16 font-mono`} />
                <span className="text-xs text-slate-500">h</span>
                <input aria-label="Minutes" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ''))}
                  placeholder="0" className={`${smallInput} w-16 font-mono`} />
                <span className="text-xs text-slate-500">min</span>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Set temperature (°C, optional)</label>
            <input inputMode="numeric" value={temperature} onChange={(e) => setTemperature(e.target.value.replace(/\D/g, ''))}
              placeholder={purpose === 'DRYING' ? 'e.g. 110' : purpose === 'FIRING' ? 'e.g. 1500' : ''} className={`${inputClass} font-mono`} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Sample (optional)</label>
            <ThemedSelect
              value={sampleId}
              onChange={setSampleId}
              options={[{ value: '', label: 'No sample' }, ...samples.map((s) => ({ value: String(s.id), label: s.sample_code }))]}
              fieldClassName="h-10"
            />
          </div>
          <div className="md:col-span-2 xl:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">What is inside (optional)</label>
            <input value={label} maxLength={200} onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Tray 3: SP01–SP06" className={inputClass} />
          </div>
          <button
            type="submit"
            disabled={starting}
            className="h-10 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-3.5 h-3.5 text-[#D75D36] fill-current" />}
            Start Timer
          </button>
          {finishPreview && (
            <p className="md:col-span-2 xl:col-span-4 text-xs text-slate-600">
              Finishes at <span className="font-semibold text-slate-900">{finishPreview.toLocaleString([], { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
            </p>
          )}
        </form>
      )}

      {loading ? (
        <div className="py-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-[#D75D36]" /></div>
      ) : open.length === 0 && recent.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-500">No timers running.</p>
      ) : (
        <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
          {[...open, ...recent].map((t) => {
            const start = new Date(t.started_at).getTime();
            const end = new Date(t.ends_at).getTime();
            const reached = t.status !== 'STOPPED' && end <= now;
            const pct = t.status === 'STOPPED' ? 100 : Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
            return (
              <li key={t.id} className="p-3.5 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {t.instrument_tag} · {t.purpose_label.split(' (')[0]}
                      {t.set_temperature_c ? <span className="font-normal text-slate-500"> at {t.set_temperature_c}°C</span> : null}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {[t.sample_code, t.label].filter(Boolean).join(' · ') || t.instrument_name} · started by {t.started_by_name}
                    </p>
                  </div>
                  <div className="text-right">
                    {t.status === 'STOPPED' ? (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-slate-100 text-slate-600 border-slate-300">
                        Unloaded {t.stopped_at ? formatWhen(t.stopped_at) : ''}
                      </span>
                    ) : reached ? (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-amber-50 text-amber-800 border-amber-200">
                        Time reached · take it out
                      </span>
                    ) : (
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums" aria-live="off">
                        {formatLeft(end - now)} left
                      </span>
                    )}
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {formatDuration(t.duration_minutes)} · ends {formatWhen(t.ends_at)}
                    </p>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                  <div className={`h-full rounded-full ${reached ? 'bg-amber-500' : t.status === 'STOPPED' ? 'bg-slate-300' : 'bg-[#D75D36]'}`} style={{ width: `${pct}%` }} />
                </div>
                {t.status === 'STOPPED' && t.notes && <p className="text-xs text-slate-500">Note: {t.notes}</p>}
                {t.status !== 'STOPPED' && canStart && (
                  stoppingId === t.id ? (
                    <div className="flex flex-col sm:flex-row gap-2">
                      {!reached && (
                        <input autoFocus value={stopReason} onChange={(e) => setStopReason(e.target.value)} maxLength={500}
                          placeholder="Reason for taking it out early" className={`${inputClass} flex-1`} />
                      )}
                      <button type="button" disabled={stopBusy} onClick={() => handleStop(t)}
                        className="h-10 px-4 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-semibold disabled:opacity-50">
                        Confirm unloaded
                      </button>
                      <button type="button" onClick={() => { setStoppingId(''); setStopReason(''); setError(''); }}
                        className="h-10 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100">
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => { setStoppingId(t.id); setStopReason(''); setError(''); }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800">
                      <Square className="w-3 h-3" />
                      Unloaded
                    </button>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
