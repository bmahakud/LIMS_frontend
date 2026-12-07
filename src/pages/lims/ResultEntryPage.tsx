import React, { useEffect, useRef, useState } from 'react';
import { Calculator, Play, CheckCircle2, AlertCircle, Loader2, X, ChevronDown, Check } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { LIMSLayout } from './LIMSLayout';
import { TablePagination } from '../../components/common/TablePagination';
import { InstrumentFeedPanel } from '../../components/lims/InstrumentFeedPanel';

const DIRECT_PARAMETERS = [
  { code: 'SiO2', label: 'SiO2 (Chemical)', unit: '%' },
  { code: 'Al2O3', label: 'Al2O3 (Chemical)', unit: '%' },
  { code: 'Fe2O3', label: 'Fe2O3 (Chemical)', unit: '%' },
  { code: 'TiO2', label: 'TiO2 (Chemical)', unit: '%' },
  { code: 'CaO', label: 'CaO (Chemical)', unit: '%' },
  { code: 'K2O', label: 'K2O (Chemical)', unit: '%' },
  { code: 'Na2O', label: 'Na2O (Chemical)', unit: '%' },
  { code: 'K2O_Na2O', label: 'K2O + Na2O (Total Alkalies)', unit: '%' },
  { code: 'MgO', label: 'MgO (Chemical)', unit: '%' },
  { code: 'P2O5', label: 'P2O5 (Chemical)', unit: '%' },
  { code: 'CREEP', label: 'Creep in Compression', unit: '%' },
  { code: 'RUL_T0.5', label: 'RUL T(0.5%)', unit: '°C' },
  { code: 'RUL_T2', label: 'RUL T(2%)', unit: '°C' },
  { code: 'RUL_T5', label: 'RUL T(5%)', unit: '°C' },
  { code: 'RESIDUAL_QUARTZ', label: 'Residual Quartz', unit: '%' },
];

export const ResultEntryPage: React.FC = () => {
  const [runs, setRuns] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [methods, setMethods] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [resultPage, setResultPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [activeRunId, setActiveRunId] = useState('');
  const [formula, setFormula] = useState<'AP_BD' | 'CCS' | 'PLC'>('AP_BD');
  const [m1, setM1] = useState('');
  const [m3, setM3] = useState('');
  const [m2, setM2] = useState('');
  const [peakLoadN, setPeakLoadN] = useState('');
  const [areaMm2, setAreaMm2] = useState('');
  const [l0Mm, setL0Mm] = useState('');
  const [l1Mm, setL1Mm] = useState('');

  const [directParam, setDirectParam] = useState(DIRECT_PARAMETERS[0].code);
  const [directMethodId, setDirectMethodId] = useState('');
  const [directValue, setDirectValue] = useState('');
  const [isParamOpen, setIsParamOpen] = useState(false);
  const [isMethodOpen, setIsMethodOpen] = useState(false);
  const paramDropdownRef = useRef<HTMLDivElement>(null);
  const methodDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (paramDropdownRef.current && !paramDropdownRef.current.contains(event.target as Node)) {
        setIsParamOpen(false);
      }
      if (methodDropdownRef.current && !methodDropdownRef.current.contains(event.target as Node)) {
        setIsMethodOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const matchMethodForParameter = (paramCode: string, methodList: any[]) => {
    if (!methodList.length) return '';
    let targetStd = 'ISO 12677';
    if (paramCode === 'CREEP') targetStd = 'ISO 3187';
    else if (paramCode.startsWith('RUL')) targetStd = 'ISO 1893';
    else if (paramCode === 'RESIDUAL_QUARTZ') targetStd = 'DCTS-XRD';
    const matched = methodList.find(
      (m) => m.standard_code?.toUpperCase().includes(targetStd) || m.title?.toUpperCase().includes(targetStd)
    );
    return matched ? matched.id : methodList[0].id;
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [runsRes, assignRes, methRes, entryRes] = await Promise.all([
        apiClient.request<any>('/api/v1/results/runs/'),
        apiClient.request<any>('/api/v1/work-orders/assignments/'),
        apiClient.request<any>('/api/v1/catalogue/methods/'),
        apiClient.request<any>('/api/v1/results/entries/'),
      ]);
      const rList = runsRes.results || runsRes || [];
      const aList = assignRes.results || assignRes || [];
      const mList = methRes.results || methRes || [];
      setRuns(rList);
      setAssignments(aList);
      setMethods(mList);
      setResults(entryRes.results || entryRes || []);
      if (rList.length > 0 && !activeRunId) setActiveRunId(rList[0].id);
      if (aList.length > 0 && !selectedAssignmentId) setSelectedAssignmentId(aList[0].id);
      if (mList.length > 0 && !directMethodId) {
        setDirectMethodId(matchMethodForParameter(directParam, mList));
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Failed to load bench runs or assignments.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStartRun = async () => {
    const chosen = assignments.find((a) => a.id === selectedAssignmentId);
    if (!chosen) return;
    setStatusMsg(null);
    try {
      const created = await apiClient.request<any>('/api/v1/results/runs/', {
        method: 'POST',
        body: JSON.stringify({
          assignment: chosen.id,
          instrument: chosen.instrument,
          started_at: new Date().toISOString(),
        }),
      });
      setActiveRunId(created.id);
      setStatusMsg({ type: 'ok', text: `Started Test Run #${created.run_number} on ${created.instrument_name}.` });
      await loadData();
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Unable to start test run.' });
    }
  };



  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRunId) {
      setStatusMsg({ type: 'err', text: 'Select or start a Test Run first.' });
      return;
    }
    setStatusMsg(null);
    let inputs: Record<string, string> = {};
    if (formula === 'AP_BD') {
      inputs = { dry_mass_g: m1, soaked_mass_g: m3, hydrostatic_mass_g: m2 };
    } else if (formula === 'CCS') {
      inputs = { peak_load_n: peakLoadN, area_mm2: areaMm2 };
    } else if (formula === 'PLC') {
      inputs = { initial_length_mm: l0Mm, final_length_mm: l1Mm };
    }

    try {
      const saved = await apiClient.request<any[]>(`/api/v1/results/runs/${activeRunId}/calculate/`, {
        method: 'POST',
        body: JSON.stringify({ formula, inputs }),
      });
      const summary = saved.map((r) => `${r.parameter_code}: ${r.raw_input_text} ${r.unit}`).join(' | ');
      setStatusMsg({ type: 'ok', text: `Auto-calculated & saved: ${summary}` });
      await loadData();
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Calculation failed.' });
    }
  };

  const handleDirectSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRunId || !directValue.trim()) return;
    setStatusMsg(null);
    const paramMeta = DIRECT_PARAMETERS.find((p) => p.code === directParam);
    try {
      await apiClient.request('/api/v1/results/entries/', {
        method: 'POST',
        body: JSON.stringify({
          test_run: activeRunId,
          test_method: directMethodId,
          parameter_code: directParam,
          raw_input_text: directValue.trim(),
          unit: paramMeta?.unit || '%',
        }),
      });
      setDirectValue('');
      setStatusMsg({ type: 'ok', text: `Saved ${directParam} = ${directValue.trim()} ${paramMeta?.unit || ''}.` });
      await loadData();
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Failed to save result.' });
    }
  };

  const inputClass =
    'w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#D75D36] focus:ring-2 focus:ring-[#D75D36]/20';

  return (
    <LIMSLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#D75D36]">
            Bench Metrology &amp; Auto-Calculation Engine
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Result Entry &amp; ISO Calculations
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Enter raw bench measurements for deterministic AP/BD (kg/m³), CCS (MPa), and PLC (%) calculation, or log chemical oxide assays.
          </p>
        </div>

        {statusMsg && (
          <div
            className={`p-4 rounded-lg border text-sm flex items-center justify-between gap-2.5 ${
              statusMsg.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {statusMsg.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span>{statusMsg.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMsg(null)}
              className="text-slate-400 hover:text-slate-600 p-0.5 rounded transition-colors shrink-0"
              title="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Step 1: Select or Start Test Run */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-2 min-w-0">
            <label className="block text-xs font-semibold text-slate-700">Active Test Run</label>
            <select
              value={activeRunId}
              onChange={(e) => setActiveRunId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36] truncate"
            >
              <option value="">-- Select an active Test Run --</option>
              {runs.map((r) => (
                <option key={r.id} value={r.id}>
                  Run #{r.run_number} — {r.instrument_name} ({r.status})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 min-w-0">
            <label className="block text-xs font-semibold text-slate-700">
              Start New Run from Assignment
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5 min-w-0">
              <select
                value={selectedAssignmentId}
                onChange={(e) => setSelectedAssignmentId(e.target.value)}
                className="flex-1 min-w-0 h-11 px-3.5 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36] truncate"
              >
                <option value="">-- Select Assigned Test --</option>
                {assignments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.specimen_code} • {a.standard_code} ({a.instrument_name})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleStartRun}
                disabled={!selectedAssignmentId}
                className="h-11 px-4 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 disabled:opacity-50 transition-colors whitespace-nowrap shadow-sm"
              >
                <Play className="w-3.5 h-3.5 text-[#D75D36] fill-current shrink-0" />
                <span>Start Run</span>
              </button>
            </div>
          </div>
        </div>

        {/* Step 2: Two Entry Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCalculate} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">Auto-Calculation Engine</h2>
              <Calculator className="w-5 h-5 text-[#D75D36]" />
            </div>
            <div className="accent-rule" />

            <div className="flex flex-wrap gap-2">
              {(['AP_BD', 'CCS', 'PLC'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormula(f)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                    formula === f
                      ? 'bg-[#D75D36] text-white border-[#D75D36]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {f === 'AP_BD' ? 'AP & BD (ISO 5017)' : f === 'CCS' ? 'CCS (ISO 10059-1)' : 'PLC (ISO 2478)'}
                </button>
              ))}
            </div>

            {formula === 'AP_BD' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Dry Mass m1 (g)</label>
                  <input
                    value={m1}
                    onChange={(e) => setM1(e.target.value)}
                    placeholder="e.g. 185.9"
                    required
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Saturated m3 (g)</label>
                  <input
                    value={m3}
                    onChange={(e) => setM3(e.target.value)}
                    placeholder="e.g. 205.8"
                    required
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Suspended m2 (g)</label>
                  <input
                    value={m2}
                    onChange={(e) => setM2(e.target.value)}
                    placeholder="e.g. 105.8"
                    required
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            )}

            {formula === 'CCS' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Peak Load Fmax (N)</label>
                  <input
                    value={peakLoadN}
                    onChange={(e) => setPeakLoadN(e.target.value)}
                    placeholder="e.g. 222500"
                    required
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Area A0 (mm²)</label>
                  <input
                    value={areaMm2}
                    onChange={(e) => setAreaMm2(e.target.value)}
                    placeholder="e.g. 2500"
                    required
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            )}

            {formula === 'PLC' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Length L0 (mm)</label>
                  <input
                    value={l0Mm}
                    onChange={(e) => setL0Mm(e.target.value)}
                    placeholder="e.g. 50.0"
                    required
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Fired Length L1 (mm)</label>
                  <input
                    value={l1Mm}
                    onChange={(e) => setL1Mm(e.target.value)}
                    placeholder="e.g. 50.2"
                    required
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-semibold transition-colors shadow-sm"
            >
              Calculate &amp; Save Verified Result
            </button>
          </form>

          {/* Direct / Chemical Oxide Entry */}
          <form onSubmit={handleDirectSave} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Chemical Oxide &amp; Thermal Entry</h2>
            <div className="accent-rule" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative" ref={paramDropdownRef}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Parameter</label>
                <button
                  type="button"
                  onClick={() => {
                    setIsParamOpen((prev) => !prev);
                    setIsMethodOpen(false);
                  }}
                  className={`${inputClass} flex items-center justify-between text-left cursor-pointer`}
                >
                  <span className="truncate pr-2">
                    {(() => {
                      const selected = DIRECT_PARAMETERS.find((p) => p.code === directParam);
                      return selected ? `${selected.label} [${selected.unit}]` : 'Select Parameter';
                    })()}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${isParamOpen ? 'rotate-180' : ''}`} />
                </button>
                {isParamOpen && (
                  <div className="absolute left-0 mt-1 w-full sm:w-72 max-h-64 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl z-50 py-1">
                    {DIRECT_PARAMETERS.map((p) => {
                      const isSelected = p.code === directParam;
                      return (
                        <button
                          key={p.code}
                          type="button"
                          onClick={() => {
                            setDirectParam(p.code);
                            const autoMethod = matchMethodForParameter(p.code, methods);
                            if (autoMethod) setDirectMethodId(autoMethod);
                            setIsParamOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-orange-50 transition-colors cursor-pointer ${
                            isSelected ? 'bg-orange-50/80 text-[#B84522] font-semibold' : 'text-slate-700'
                          }`}
                        >
                          <span className="leading-snug">
                            {p.label} <span className="text-slate-400 font-mono">[{p.unit}]</span>
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#D75D36] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="relative" ref={methodDropdownRef}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ISO Method</label>
                <button
                  type="button"
                  onClick={() => setIsMethodOpen((prev) => !prev)}
                  className={`${inputClass} flex items-center justify-between text-left cursor-pointer`}
                >
                  <span className="truncate pr-2">
                    {(() => {
                      const selected = methods.find((m) => m.id === directMethodId);
                      return selected ? `${selected.standard_code} — ${selected.title}` : 'Select ISO Method';
                    })()}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${isMethodOpen ? 'rotate-180' : ''}`} />
                </button>
                {isMethodOpen && (
                  <div className="absolute right-0 mt-1 w-full sm:w-80 max-h-64 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl z-50 py-1">
                    {methods.map((m) => {
                      const isSelected = m.id === directMethodId;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setDirectMethodId(m.id);
                            setIsMethodOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-orange-50 transition-colors cursor-pointer ${
                            isSelected ? 'bg-orange-50/80 text-[#B84522] font-semibold' : 'text-slate-700'
                          }`}
                        >
                          <span className="leading-snug">
                            <span className="font-mono font-bold">{m.standard_code}</span> — {m.title}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#D75D36] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Measured Reading (exact e.g. 96.0 or qualified e.g. &gt;1600, &lt;0.05)
              </label>
              <input
                type="text"
                required
                value={directValue}
                onChange={(e) => setDirectValue(e.target.value)}
                placeholder="e.g. 96.0 or >1600"
                className={`${inputClass} font-mono`}
              />
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
            >
              Record Result
            </button>
          </form>
        </div>

        {/* Phase 2 Direct Hardware Adapter Feed */}
        <InstrumentFeedPanel
          activeRunId={activeRunId}
          onSuccess={async (msg) => {
            setStatusMsg({ type: 'ok', text: msg });
            await loadData();
          }}
          onError={(msg) => setStatusMsg({ type: 'err', text: msg })}
        />

        {/* Recorded Results Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            Recorded Test Results ({results.length})
          </h2>
          <div className="accent-rule" />
          {isLoading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#D75D36]" />
            </div>
          ) : results.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No test results recorded yet.</p>
          ) : (
            <div className="overflow-x-auto -mx-6 px-6 sm:mx-0 sm:px-0">
              <table className="w-full text-left border-collapse text-sm min-w-[640px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Specimen</th>
                    <th className="py-3 px-4">Parameter</th>
                    <th className="py-3 px-4">Measured Value</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Technician</th>
                    <th className="py-3 px-4 text-right">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.slice((resultPage - 1) * 10, resultPage * 10).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#B84522]">{r.specimen_code}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{r.parameter_code}</td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 tabular-nums">
                        {r.raw_input_text} <span className="text-xs text-slate-500 font-normal">{r.unit}</span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">{r.method_code}</td>
                      <td className="py-3 px-4 text-slate-600">{r.technician_name}</td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            r.verification_status === 'VERIFIED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {r.verification_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <TablePagination
                currentPage={resultPage}
                totalItems={results.length}
                pageSize={10}
                onPageChange={setResultPage}
              />
            </div>
          )}
        </div>
      </div>
    </LIMSLayout>
  );
};
