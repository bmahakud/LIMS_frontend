import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calculator, Play, CheckCircle2, AlertCircle, Loader2, X, ChevronDown, Check } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { LIMSLayout } from './LIMSLayout';
import { TablePagination } from '../../components/common/TablePagination';
import { InstrumentFeedPanel } from '../../components/lims/InstrumentFeedPanel';
import { EquipmentTimersPanel } from '../../components/lims/EquipmentTimersPanel';
import { CurveChart, MachineCurve } from '../../components/lims/CurveChart';
import { ThemedNativeSelect, ThemedSelect } from '../../components/common/ThemedSelect';
import { useAuth } from '../../context/AuthContext';
import { useToastStatus, showNextStep } from '../../components/common/Toast';

/** Loads every page of a paginated list (the server sends 20 per page by default). */
const fetchAllPages = async (path: string): Promise<any[]> => {
  const out: any[] = [];
  let next: string | null = `${path}${path.includes('?') ? '&' : '?'}limit=200`;
  for (let guard = 0; next && guard < 100; guard++) {
    const res: any = await apiClient.request<any>(next);
    if (Array.isArray(res)) return res;
    out.push(...(res?.results || []));
    next = res?.next || null;
  }
  return out;
};

type Formula = 'AP_BD' | 'CCS' | 'PLC' | 'MOR' | 'SIEVE' | 'WET_CHEM';
const FORMULA_LABELS: Record<Formula, string> = {
  AP_BD: 'AP & BD (ISO 5017)',
  CCS: 'CCS (ISO 10059-1)',
  PLC: 'PLC (ISO 2478)',
  MOR: 'MOR (ISO 5013)',
  SIEVE: 'Grain Size (Sieve)',
  WET_CHEM: 'Wet Chemistry',
};
const DEFAULT_SIEVES = ['5 mm', '3 mm', '1 mm', '0.5 mm', '0.2 mm'];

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
  const { user } = useAuth();
  const [runs, setRuns] = useState<any[]>([]);
  // Job list filters (so the list stays short with many samples)
  const [jobScope, setJobScope] = useState<'mine' | 'all'>('mine');
  const scopeChosenRef = useRef(false);
  const [sampleFilter, setSampleFilter] = useState('');
  const [labFilter, setLabFilter] = useState('');
  const [showCompleted, setShowCompleted] = useState(false);
  const [jobSearch, setJobSearch] = useState('');
  const [assignments, setAssignments] = useState<any[]>([]);
  const [methods, setMethods] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [resultPage, setResultPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  useToastStatus(statusMsg);

  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [activeRunId, setActiveRunId] = useState('');
  const [formula, setFormula] = useState<Formula>('AP_BD');
  // Grain size (sieve shaker)
  const [feedG, setFeedG] = useState('');
  const [panG, setPanG] = useState('');
  const [sieveRows, setSieveRows] = useState(() => DEFAULT_SIEVES.map((mesh) => ({ mesh, grams: '' })));
  // Wet chemistry
  const [wcAnalyte, setWcAnalyte] = useState('');
  const [wcMethod, setWcMethod] = useState<'GRAVIMETRIC' | 'TITRATION'>('GRAVIMETRIC');
  const [wcSample, setWcSample] = useState('');
  const [wcResidue, setWcResidue] = useState('');
  const [wcBlank, setWcBlank] = useState('');
  const [wcFactor, setWcFactor] = useState('');
  const [wcTitre, setWcTitre] = useState('');
  const [wcBlankMl, setWcBlankMl] = useState('');
  const [wcTitreFactor, setWcTitreFactor] = useState('');
  const [wcAliquot, setWcAliquot] = useState('');
  // Curve recorded by the machine for the active run (CCS stress-strain)
  const [runCurve, setRunCurve] = useState<MachineCurve | null>(null);
  // MOR (ISO 5013) 3-point bending inputs
  const [morLoadN, setMorLoadN] = useState('');
  const [morSpanMm, setMorSpanMm] = useState('');
  const [morWidthMm, setMorWidthMm] = useState('');
  const [morHeightMm, setMorHeightMm] = useState('');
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
      // Open jobs only, unless "Show completed" is ticked. Runs: of open jobs, or all runs of the chosen sample.
      const runsPath = sampleFilter
        ? `/api/v1/results/runs/?sample=${sampleFilter}`
        : showCompleted ? '/api/v1/results/runs/' : '/api/v1/results/runs/?open=1';
      const [rListRaw, aList, mList] = await Promise.all([
        fetchAllPages(runsPath),
        fetchAllPages(`/api/v1/work-orders/assignments/${showCompleted ? '' : '?open=1'}`),
        fetchAllPages('/api/v1/catalogue/methods/'),
      ]);
      let rList = rListRaw;
      // Keep the run being worked on visible even after its job is completed.
      if (activeRunId && !rList.some((r) => r.id === activeRunId)) {
        try {
          const current = await apiClient.request<any>(`/api/v1/results/runs/${activeRunId}/`);
          if (current?.id) rList = [current, ...rList];
        } catch {
          /* run no longer accessible: ignore */
        }
      }
      setRuns(rList);
      setAssignments(aList);
      setMethods(mList);
      if (!scopeChosenRef.current && user?.id) {
        scopeChosenRef.current = true;
        setJobScope(aList.some((a: any) => a.assigned_technician === user.id) ? 'mine' : 'all');
      }
      if (rList.length > 0) setActiveRunId((prev) => prev || rList[0].id);
      if (mList.length > 0 && !directMethodId) {
        setDirectMethodId(matchMethodForParameter(directParam, mList));
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Failed to load bench runs or assignments.' });
    } finally {
      setIsLoading(false);
    }
  };

  // Recorded results: the chosen sample's, else the active run's, else the latest.
  const loadResults = async (runId: string = activeRunId) => {
    try {
      if (sampleFilter) {
        setResults(await fetchAllPages(`/api/v1/results/entries/?sample=${sampleFilter}`));
      } else if (runId) {
        setResults(await fetchAllPages(`/api/v1/results/entries/?test_run=${runId}`));
      } else {
        const res = await apiClient.request<any>('/api/v1/results/entries/?limit=200');
        setResults(res?.results || res || []);
      }
      setResultPage(1);
    } catch {
      setStatusMsg({ type: 'err', text: 'Failed to load recorded results.' });
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampleFilter, showCompleted]);

  // Reload the results table after every data load and whenever the active run changes.
  useEffect(() => {
    if (!isLoading) loadResults(activeRunId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRunId, isLoading]);

  // ---- Job list filtering -------------------------------------------------------------
  const jobLabel = (a: any) =>
    `${a.specimen_code} • ${a.test_name ? `${a.test_name} (${a.standard_code})` : a.standard_code} — ${a.instrument_name}`;

  const sampleOptions = useMemo(() => {
    const map = new Map<string, { code: string; open: number }>();
    assignments.forEach((a) => {
      if (!a.sample_id) return;
      const entry = map.get(a.sample_id) || { code: a.sample_code || 'Sample', open: 0 };
      if (a.status === 'QUEUED' || a.status === 'RUNNING') entry.open += 1;
      map.set(a.sample_id, entry);
    });
    if (sampleFilter && !map.has(sampleFilter)) map.set(sampleFilter, { code: 'Selected sample', open: 0 });
    return [
      { value: '', label: 'All samples' },
      ...Array.from(map.entries())
        .sort((x, y) => x[1].code.localeCompare(y[1].code))
        .map(([id, v]) => ({ value: id, label: v.code, hint: `(${v.open} open)` })),
    ];
  }, [assignments, sampleFilter]);

  const labOptions = useMemo(() => {
    const map = new Map<string, string>();
    assignments.forEach((a) => a.laboratory_id && map.set(a.laboratory_id, a.laboratory_name || 'Laboratory'));
    return [
      { value: '', label: 'All laboratories' },
      ...Array.from(map.entries()).sort((x, y) => x[1].localeCompare(y[1])).map(([id, name]) => ({ value: id, label: name })),
    ];
  }, [assignments]);

  const visibleAssignments = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    return assignments
      .filter((a) => jobScope === 'all' || a.assigned_technician === user?.id)
      .filter((a) => !sampleFilter || a.sample_id === sampleFilter)
      .filter((a) => !labFilter || a.laboratory_id === labFilter)
      .filter((a) => !q || `${jobLabel(a)} ${a.sample_code || ''} ${a.order_number || ''} ${a.laboratory_name || ''}`.toLowerCase().includes(q))
      .sort((x, y) =>
        (x.sample_code || '').localeCompare(y.sample_code || '') ||
        (x.specimen_code || '').localeCompare(y.specimen_code || '') ||
        (x.test_name || '').localeCompare(y.test_name || ''));
  }, [assignments, jobScope, sampleFilter, labFilter, jobSearch, user?.id]);

  // Keep the chosen job inside the filtered list.
  useEffect(() => {
    if (!visibleAssignments.some((a) => a.id === selectedAssignmentId)) {
      setSelectedAssignmentId(visibleAssignments[0]?.id || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleAssignments]);

  const assignmentById = useMemo(() => new Map(assignments.map((a) => [a.id, a])), [assignments]);

  const visibleRuns = useMemo(
    () => runs.filter((r) => {
      if (r.id === activeRunId) return true;
      const a = assignmentById.get(r.assignment);
      if (!a) return !labFilter && jobScope === 'all';
      if (labFilter && a.laboratory_id !== labFilter) return false;
      if (jobScope === 'mine' && a.assigned_technician !== user?.id) return false;
      return true;
    }),
    [runs, activeRunId, assignmentById, labFilter, jobScope, user?.id],
  );

  // Open the calculator tab that matches the chosen test (BD/AP, CCS, PLC or MOR).
  const formulaForAssignment = (a: any): Formula | null => {
    const text = `${a?.test_name || ''} ${a?.standard_code || ''}`.toLowerCase();
    if (text.includes('5017') || text.includes('bulk density') || text.includes('porosity')) return 'AP_BD';
    if (text.includes('10059') || text.includes('crushing')) return 'CCS';
    if (text.includes('2478') || text.includes('2477') || text.includes('linear change')) return 'PLC';
    if (text.includes('5013') || text.includes('5014') || text.includes('rupture')) return 'MOR';
    if (text.includes('1927') || text.includes('grain') || text.includes('sieve')) return 'SIEVE';
    return null;
  };

  useEffect(() => {
    const fromAssignment = assignments.find((a) => a.id === selectedAssignmentId);
    const run = runs.find((r) => r.id === activeRunId);
    const fromRun = run ? assignments.find((a) => a.id === run.assignment) : undefined;
    const next = formulaForAssignment(fromRun || fromAssignment);
    if (next) setFormula(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAssignmentId, activeRunId]);

  // Caliper (Instrument Bridge) already measured L0 before firing: show it in the PLC form.
  const activeRun = runs.find((r) => r.id === activeRunId);
  const caliperL0 = (activeRun?.measurements || []).find(
    (m: any) => m.parameter_name === 'Initial Length (L0)' && m.source === 'CALIPER',
  );
  useEffect(() => {
    if (caliperL0 && !l0Mm) setL0Mm(String(caliperL0.raw_input_text));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caliperL0?.id]);

  // The curve the CCS machine recorded for the active run, if any.
  useEffect(() => {
    let cancelled = false;
    setRunCurve(null);
    if (!activeRunId) return;
    apiClient
      .request<MachineCurve>(`/api/v1/results/runs/${activeRunId}/curve/`)
      .then((c) => { if (!cancelled && c?.points?.length) setRunCurve(c); })
      .catch(() => { /* 404: no curve for this run */ });
    return () => { cancelled = true; };
  }, [activeRunId, runs]);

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



  // After a result is saved: say how many jobs are left for that sample, or send the user to QA
  // once all of them are done. Only a hint, so any failure here is ignored.
  const promptNextAfterResult = async (savedText: string) => {
    try {
      if (!activeRunId) return;
      const run = await apiClient.request<any>(`/api/v1/results/runs/${activeRunId}/`);
      const asg = await apiClient.request<any>(`/api/v1/work-orders/assignments/${run.assignment}/`);
      const open = await fetchAllPages(`/api/v1/work-orders/assignments/?sample=${asg.sample_id}&open=1`);
      const stillOpen = open;
      if (stillOpen.length === 0) {
        showNextStep({
          title: 'All tests done for this sample',
          message: `${savedText}\nEvery job for ${asg.sample_code} is now finished.`,
          next: 'QA verifies the results, evaluates them against the DC specification and issues the certificate.',
          nextLabel: 'Go to Quality Assurance',
          nextPath: '/lims/qa-review',
        });
      } else {
        showNextStep({
          title: 'Result saved',
          message: `${savedText}\n${stillOpen.length} job(s) still open for ${asg.sample_code}.`,
          next: 'Choose the next job in "Start New Run from Assignment" and click Start Run.',
          nextLabel: 'Continue',
        });
      }
    } catch {
      /* the green message is already shown */
    }
  };

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRunId) {
      setStatusMsg({ type: 'err', text: 'Select or start a Test Run first.' });
      return;
    }
    setStatusMsg(null);
    let inputs: Record<string, unknown> = {};
    if (formula === 'AP_BD') {
      inputs = { dry_mass_g: m1, soaked_mass_g: m3, hydrostatic_mass_g: m2 };
    } else if (formula === 'CCS') {
      inputs = { peak_load_n: peakLoadN, area_mm2: areaMm2 };
    } else if (formula === 'PLC') {
      inputs = { initial_length_mm: l0Mm, final_length_mm: l1Mm };
    } else if (formula === 'MOR') {
      inputs = { peak_load_n: morLoadN, span_mm: morSpanMm, width_mm: morWidthMm, height_mm: morHeightMm };
    } else if (formula === 'SIEVE') {
      const filled = sieveRows.filter((row) => row.mesh.trim() && row.grams.trim());
      if (filled.length === 0) {
        setStatusMsg({ type: 'err', text: 'Enter the weight retained on at least one sieve.' });
        return;
      }
      inputs = { total_feed_g: feedG, pan_g: panG, sieves: filled.map((row) => ({ mesh: row.mesh.trim(), retained_g: row.grams.trim() })) };
    } else if (formula === 'WET_CHEM') {
      inputs = wcMethod === 'GRAVIMETRIC'
        ? { analyte: wcAnalyte.trim(), method: wcMethod, sample_mass_g: wcSample, residue_mass_g: wcResidue, blank_mass_g: wcBlank, gravimetric_factor: wcFactor }
        : { analyte: wcAnalyte.trim(), method: wcMethod, sample_mass_g: wcSample, titre_ml: wcTitre, blank_ml: wcBlankMl, titre_factor_mg_per_ml: wcTitreFactor, aliquot_fraction: wcAliquot };
    }

    try {
      const saved = await apiClient.request<any[]>(`/api/v1/results/runs/${activeRunId}/calculate/`, {
        method: 'POST',
        body: JSON.stringify({ formula, inputs }),
      });
      const summary = saved.map((r) => `${r.parameter_code}: ${r.raw_input_text} ${r.unit}`).join(' | ');
      setStatusMsg({ type: 'ok', text: `Auto-calculated & saved: ${summary}` });
      await loadData();
      await promptNextAfterResult(`Saved: ${summary}`);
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
      await promptNextAfterResult(`Saved ${directParam} = ${directValue.trim()} ${paramMeta?.unit || ''}.`);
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
          <div className="lg:col-span-2 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700">
                Find a job{' '}
                <span className="font-normal text-slate-500">
                  — showing {visibleAssignments.length} {showCompleted ? '' : 'open '}job{visibleAssignments.length === 1 ? '' : 's'}
                  {jobScope === 'mine' ? ' assigned to you' : ''}
                </span>
              </p>
              <div className="inline-flex rounded-lg border border-slate-300 p-0.5 bg-slate-50">
                {(['mine', 'all'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => { scopeChosenRef.current = true; setJobScope(sc); }}
                    className={`px-3 h-8 rounded-md text-xs font-semibold transition-colors ${jobScope === sc ? 'bg-[#111827] text-white' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    {sc === 'mine' ? 'My jobs' : 'All jobs'}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <ThemedSelect value={sampleFilter} onChange={setSampleFilter} options={sampleOptions} fieldClassName="h-10" />
              <ThemedSelect value={labFilter} onChange={setLabFilter} options={labOptions} fieldClassName="h-10" />
              <input
                type="text"
                value={jobSearch}
                onChange={(e) => setJobSearch(e.target.value)}
                placeholder="Search specimen, test or order"
                className="h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
              />
              <label className="h-10 inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showCompleted}
                  onChange={(e) => setShowCompleted(e.target.checked)}
                  className="w-4 h-4 accent-[#D75D36]"
                />
                Show completed jobs
              </label>
            </div>
          </div>
          <div className="space-y-2 min-w-0">
            <label className="block text-xs font-semibold text-slate-700">Active Test Run</label>
            <ThemedNativeSelect
              value={activeRunId}
              onChange={(e) => setActiveRunId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36] truncate"
            >
              <option value="">-- Select an active Test Run --</option>
              {visibleRuns.map((r) => {
                const a = assignmentById.get(r.assignment);
                return (
                  <option key={r.id} value={r.id}>
                    Run #{r.run_number} — {a ? `${a.specimen_code} • ${a.test_name || a.standard_code}` : r.instrument_name} ({r.status})
                  </option>
                );
              })}
            </ThemedNativeSelect>
          </div>

          <div className="space-y-2 min-w-0">
            <label className="block text-xs font-semibold text-slate-700">
              Start New Run from Assignment
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5 min-w-0">
              <ThemedSelect
                value={selectedAssignmentId}
                onChange={setSelectedAssignmentId}
                placeholder="-- Select Assigned Test --"
                emptyText={assignments.length === 0 ? 'No open jobs' : 'No jobs match these filters'}
                className="flex-1 min-w-0"
                fieldClassName="h-11"
                options={visibleAssignments.map((a) => {
                  const done = !(a.status === 'QUEUED' || a.status === 'RUNNING');
                  return {
                    value: a.id,
                    group: `${a.sample_code || 'Sample'} · ${a.laboratory_name || ''}`,
                    label: `${done ? '✓ ' : ''}${jobLabel(a)}${done ? ' (done)' : ''}`,
                  };
                })}
              />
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
              {(Object.keys(FORMULA_LABELS) as Formula[]).map((f) => (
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
                  {FORMULA_LABELS[f]}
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
                  {caliperL0 && (
                    <p className="text-[11px] text-emerald-700 mb-1">Measured by the caliper: {caliperL0.raw_input_text} mm</p>
                  )}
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

            {formula === 'SIEVE' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Feed weight (g)</label>
                    <input value={feedG} onChange={(e) => setFeedG(e.target.value)} placeholder="e.g. 500" required className={`${inputClass} font-mono`} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Weight in the pan (g)</label>
                    <input value={panG} onChange={(e) => setPanG(e.target.value)} placeholder="optional" className={`${inputClass} font-mono`} />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">Sieves from the largest opening (top) to the smallest. Leave a weight empty to skip that sieve.</p>
                {sieveRows.map((row, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                    <input aria-label={`Sieve ${i + 1} size`} value={row.mesh} placeholder="Sieve size, e.g. 1 mm"
                      onChange={(e) => setSieveRows((rows) => rows.map((x, k) => (k === i ? { ...x, mesh: e.target.value } : x)))}
                      className={inputClass} />
                    <input aria-label={`Weight on sieve ${row.mesh || i + 1} (g)`} value={row.grams} placeholder="Retained (g)"
                      onChange={(e) => setSieveRows((rows) => rows.map((x, k) => (k === i ? { ...x, grams: e.target.value } : x)))}
                      className={`${inputClass} font-mono`} />
                    <button type="button" aria-label={`Remove sieve ${row.mesh || i + 1}`} disabled={sieveRows.length <= 1}
                      onClick={() => setSieveRows((rows) => rows.filter((_, k) => k !== i))}
                      className="h-10 w-10 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30">
                      <X className="w-4 h-4 mx-auto" />
                    </button>
                  </div>
                ))}
                <button type="button" onClick={() => setSieveRows((rows) => [...rows, { mesh: '', grams: '' }])}
                  className="text-xs font-semibold text-[#B84522] hover:underline">+ Add a sieve</button>
                <p className="text-[11px] text-slate-500">% retained = weight on the sieve / feed weight × 100.</p>
              </div>
            )}

            {formula === 'WET_CHEM' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Analyte</label>
                    <input value={wcAnalyte} onChange={(e) => setWcAnalyte(e.target.value)} placeholder="e.g. SiO2, CaO, LOI" required className={`${inputClass} font-mono`} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Method</label>
                    <ThemedSelect value={wcMethod} onChange={(v) => setWcMethod(v as 'GRAVIMETRIC' | 'TITRATION')} fieldClassName="h-10"
                      options={[{ value: 'GRAVIMETRIC', label: 'Gravimetric (weighing)' }, { value: 'TITRATION', label: 'Titration' }]} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Sample mass (g)</label>
                    <input value={wcSample} onChange={(e) => setWcSample(e.target.value)} placeholder="e.g. 1.0000" required className={`${inputClass} font-mono`} />
                  </div>
                  {wcMethod === 'GRAVIMETRIC' ? (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Residue / precipitate mass (g)</label>
                        <input value={wcResidue} onChange={(e) => setWcResidue(e.target.value)} placeholder="e.g. 0.9612" required className={`${inputClass} font-mono`} />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Blank residue (g, optional)</label>
                        <input value={wcBlank} onChange={(e) => setWcBlank(e.target.value)} placeholder="0" className={`${inputClass} font-mono`} />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Gravimetric factor (optional)</label>
                        <input value={wcFactor} onChange={(e) => setWcFactor(e.target.value)} placeholder="1" className={`${inputClass} font-mono`} />
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Titre volume (mL)</label>
                        <input value={wcTitre} onChange={(e) => setWcTitre(e.target.value)} placeholder="e.g. 12.6" required className={`${inputClass} font-mono`} />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Blank titre (mL, optional)</label>
                        <input value={wcBlankMl} onChange={(e) => setWcBlankMl(e.target.value)} placeholder="0" className={`${inputClass} font-mono`} />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Titre factor (mg analyte per mL)</label>
                        <input value={wcTitreFactor} onChange={(e) => setWcTitreFactor(e.target.value)} placeholder="e.g. 2.0" required className={`${inputClass} font-mono`} />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Aliquot fraction (optional)</label>
                        <input value={wcAliquot} onChange={(e) => setWcAliquot(e.target.value)} placeholder="1 = whole solution" className={`${inputClass} font-mono`} />
                      </div>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  {wcMethod === 'GRAVIMETRIC'
                    ? '% = (residue − blank) × factor / sample mass × 100'
                    : '% = (titre − blank) × titre factor / (sample mass × 1000 × aliquot) × 100'}
                </p>
              </div>
            )}

            {formula === 'MOR' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Peak Load Fmax (N)</label>
                  <input
                    value={morLoadN}
                    onChange={(e) => setMorLoadN(e.target.value)}
                    placeholder="e.g. 2400"
                    required
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Support Span L (mm)</label>
                  <input
                    value={morSpanMm}
                    onChange={(e) => setMorSpanMm(e.target.value)}
                    placeholder="e.g. 125"
                    required
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Width b (mm)</label>
                  <input
                    value={morWidthMm}
                    onChange={(e) => setMorWidthMm(e.target.value)}
                    placeholder="e.g. 25"
                    required
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Height h (mm)</label>
                  <input
                    value={morHeightMm}
                    onChange={(e) => setMorHeightMm(e.target.value)}
                    placeholder="e.g. 25"
                    required
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <p className="sm:col-span-2 text-[11px] text-slate-500">
                  MOR = 3 &middot; F &middot; L / (2 &middot; b &middot; h&sup2;), 3-point bending (ISO 5013).
                </p>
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
            await promptNextAfterResult(msg);
          }}
          onError={(msg) => setStatusMsg({ type: 'err', text: msg })}
        />

        {runCurve && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Machine Curve</h2>
            <p className="text-xs text-slate-500 -mt-2">Recorded by the CCS machine for the active test run.</p>
            <div className="accent-rule" />
            <CurveChart curve={runCurve} />
          </div>
        )}

        <EquipmentTimersPanel />

        {/* Recorded Results Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            Recorded Test Results ({results.length})
          </h2>
          <p className="text-xs text-slate-500 -mt-2">
            {sampleFilter
              ? `All results for ${sampleOptions.find((o) => o.value === sampleFilter)?.label || 'the selected sample'}`
              : activeRunId
                ? 'Results of the active test run'
                : 'Latest recorded results'}
          </p>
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
                    <tr key={r.id} className={`hover:bg-slate-50 ${r.is_latest === false ? 'opacity-60' : ''}`}>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#B84522]">{r.specimen_code}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{r.parameter_code}</td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 tabular-nums">
                        <span className={r.is_latest === false ? 'line-through' : ''}>{r.raw_input_text}</span>{' '}
                        <span className="text-xs text-slate-500 font-normal">{r.unit}</span>
                        {r.revision_number > 1 && r.is_latest !== false && (
                          <span className="ml-2 text-[10px] font-semibold text-sky-700">rev {r.revision_number}</span>
                        )}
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
                        {r.is_latest === false && (
                          <span
                            className="ml-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-slate-100 text-slate-600 border-slate-300"
                            title="Replaced by a later re-entry; kept for the audit trail and not used by QA or reports."
                          >
                            SUPERSEDED
                          </span>
                        )}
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
