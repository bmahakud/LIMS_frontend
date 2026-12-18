import React, { useEffect, useState } from 'react';
import { X, Loader2, ClipboardList } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { ThemedSelect } from '../common/ThemedSelect';
import { showToast } from '../common/Toast';

/** Maintenance history of one instrument (ISO/IEC 17025 equipment record). Entries are added, never changed. */
interface Props {
  instrument: { id: number | string; asset_tag: string; name: string };
  canAdd: boolean;
  onClose: () => void;
}

const TYPES = [
  { value: 'PREVENTIVE', label: 'Preventive maintenance' },
  { value: 'BREAKDOWN', label: 'Breakdown' },
  { value: 'REPAIR', label: 'Repair' },
  { value: 'SERVICE', label: 'Service visit' },
  { value: 'OTHER', label: 'Other' },
];
const today = () => new Date().toISOString().slice(0, 10);

export const MaintenanceLogModal: React.FC<Props> = ({ instrument, canAdd, onClose }) => {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [type, setType] = useState('PREVENTIVE');
  const [performedOn, setPerformedOn] = useState(today());
  const [description, setDescription] = useState('');
  const [performedBy, setPerformedBy] = useState('');
  const [downtime, setDowntime] = useState('');
  const [nextDue, setNextDue] = useState('');

  const load = async () => {
    try {
      const d = await apiClient.request<any>(`/api/v1/laboratory/maintenance/?instrument=${instrument.id}&limit=200`);
      setRecords(Array.isArray(d) ? d : d?.results || []);
    } catch {
      setError('Could not load the maintenance history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instrument.id]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body: Record<string, unknown> = {
        instrument: instrument.id, maintenance_type: type, performed_on: performedOn,
        description: description.trim(), performed_by: performedBy.trim(),
      };
      if (downtime.trim()) body.downtime_hours = downtime.trim();
      if (nextDue) body.next_due = nextDue;
      await apiClient.request('/api/v1/laboratory/maintenance/', { method: 'POST', body: JSON.stringify(body) });
      showToast(`Maintenance recorded for ${instrument.asset_tag}.`);
      setDescription('');
      setPerformedBy('');
      setDowntime('');
      setNextDue('');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the record.');
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#D75D36]/20 focus:border-[#D75D36]';
  const nextPlanned = records.find((r) => r.next_due)?.next_due;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="mlog-title">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#D75D36]">Maintenance Log</p>
            <h2 id="mlog-title" className="text-lg font-bold text-slate-900 mt-0.5">{instrument.name}</h2>
            <p className="text-xs text-slate-500 font-mono">
              {instrument.asset_tag}{nextPlanned ? ` • next planned maintenance ${nextPlanned}` : ''}
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs" role="alert">{error}</div>}

        {canAdd && (
          <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Type</label>
              <ThemedSelect value={type} onChange={setType} options={TYPES} fieldClassName="h-11" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Done on</label>
              <input type="date" value={performedOn} max={today()} onChange={(e) => setPerformedOn(e.target.value)} required className={field} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">What was done</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} required rows={2} maxLength={2000}
                placeholder="e.g. Heating elements checked, thermocouple replaced" className={field} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Done by (optional)</label>
              <input value={performedBy} onChange={(e) => setPerformedBy(e.target.value)} maxLength={150} placeholder="Engineer or company" className={field} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Downtime (h)</label>
                <input inputMode="decimal" value={downtime} onChange={(e) => setDowntime(e.target.value)} placeholder="0" className={field} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Next due</label>
                <input type="date" value={nextDue} min={performedOn} onChange={(e) => setNextDue(e.target.value)} className={field} />
              </div>
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button type="submit" disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#D75D36] hover:bg-[#c04e2a] text-white disabled:opacity-50">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Add to Log
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-[#D75D36]" /></div>
        ) : records.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            <ClipboardList className="w-6 h-6 mx-auto mb-2 text-slate-300" />
            No maintenance recorded yet.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {records.map((r) => (
              <li key={r.id} className="p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">{r.type_label}</span>
                  <span className="text-xs text-slate-500 font-mono">{r.performed_on}</span>
                </div>
                <p className="text-sm text-slate-700 mt-1 whitespace-pre-line">{r.description}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {[r.performed_by && `By ${r.performed_by}`, r.downtime_hours && `${r.downtime_hours} h downtime`,
                    r.next_due && `next due ${r.next_due}`, `recorded by ${r.recorded_by_name}`].filter(Boolean).join(' · ')}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
