import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Loader2,
  FileCheck2,
  Scissors,
  QrCode,
  ClipboardList,
  RefreshCw,
  Printer,
  CheckCircle2,
  BookOpen,
  Info,
  HelpCircle,
  Layers,
  Sparkles,
  Archive,
} from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { LIMSLayout } from './LIMSLayout';
import { TablePagination } from '../../components/common/TablePagination';
import {
  TEST_CATALOGUE,
  R01_TESTS,
  TEST_PRESETS,
  inferPresetKey,
  standardFor,
  standardsSummary,
} from '../../constants/testPresets';
import {
  ChecklistConditionsFields,
  EMPTY_CONDITIONS,
  conditionsFromChecklist,
  conditionsPayload,
  type ChecklistConditions,
} from '../../components/lims/ChecklistConditionsFields';
import { ThemedNativeSelect } from '../../components/common/ThemedSelect';
import { useToastMessage, showNextStep } from '../../components/common/Toast';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000';

export const SampleDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [sample, setSample] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  useToastMessage(errorMessage, 'error');
  const [specimenPage, setSpecimenPage] = useState(1);

  // QR Label Modal
  const [qrData, setQrData] = useState<any>(null);
  const [showQrModal, setShowQrModal] = useState(false);

  // Specimen Cutting Modal
  const [isPreparing, setIsPreparing] = useState(false);
  const [cuttingCount, setCuttingCount] = useState('2'); // text, so the box can be cleared while typing
  const [cuttingGeometry, setCuttingGeometry] = useState('Standard Test Specimen (Procedure R-01 — BD, AP, CCS, PLC)');
  const [isSubmittingCutting, setIsSubmittingCutting] = useState(false);

  // R-01 Digital Test Checklist Modal
  const [showChecklistModal, setShowChecklistModal] = useState(false);
  const [selectedPresetKey, setSelectedPresetKey] = useState('STANDARD_R01');
  // Phase 2: tests added beyond the predefined set need a reason
  const [addOnReason, setAddOnReason] = useState('');
  // R-01 checklist conditions: CCS temp/soaking, TC T1-T4, Others
  const [conditions, setConditions] = useState<ChecklistConditions>(EMPTY_CONDITIONS);
  const [checklistError, setChecklistError] = useState('');
  const [isCustomizingTests, setIsCustomizingTests] = useState(false);
  const [selectedTests, setSelectedTests] = useState<string[]>(['AP', 'BD', 'CCS', 'PLC', 'CHEMICAL_ANALYSIS']);
  const [plcTemp, setPlcTemp] = useState('1500');
  const [plcHours, setPlcHours] = useState('5.0');
  const [checklistSaving, setChecklistSaving] = useState(false);

  // Retest Modal
  const [showRetestModal, setShowRetestModal] = useState(false);
  const [retestReason, setRetestReason] = useState('');
  const [retestSaving, setRetestSaving] = useState(false);

  // Phase 2: per-laboratory reports + consolidated sample report
  const [labReports, setLabReports] = useState<any>(null);
  const [labReportsError, setLabReportsError] = useState('');
  useToastMessage(labReportsError, 'error');

  useEffect(() => {
    fetchSample();
    fetchLabReports();
  }, [id]);

  const fetchLabReports = async () => {
    setLabReportsError('');
    try {
      const data = await apiClient.request<any>(`/api/v1/samples/samples/${id}/lab-reports/`);
      setLabReports(data);
    } catch {
      setLabReports(null);
      setLabReportsError('Laboratory reports could not be loaded.');
    }
  };

  const openLabReportPdf = (laboratoryId?: string) => {
    const query = laboratoryId ? `?laboratory=${encodeURIComponent(laboratoryId)}` : '';
    window.open(`${API_BASE_URL}/api/v1/samples/samples/${id}/lab-reports/pdf/${query}`, '_blank');
  };

  const fetchSample = async () => {
    setIsLoading(true);
    try {
      const data = await apiClient.request<any>(`/api/v1/samples/samples/${id}/`);
      setSample(data);
      if (data.test_checklist?.tests_selected?.length) {
        setSelectedTests(data.test_checklist.tests_selected);
        setSelectedPresetKey(
          data.test_checklist.preset_key ||
            inferPresetKey(data.sample_category || 'BRICKS', data.material_name || '')
        );
        setAddOnReason(data.test_checklist.additional_tests_reason || '');
        setConditions(conditionsFromChecklist(data.test_checklist));
        if (data.test_checklist.plc_temp_c) setPlcTemp(String(data.test_checklist.plc_temp_c));
        if (data.test_checklist.plc_soaking_hours) setPlcHours(String(data.test_checklist.plc_soaking_hours));
      } else {
        const inferredKey = inferPresetKey(data.sample_category || 'BRICKS', data.material_name || '');
        const preset = TEST_PRESETS.find((p) => p.key === inferredKey);
        setSelectedPresetKey(inferredKey);
        if (preset) {
          setSelectedTests(preset.tests);
          setPlcTemp(preset.plcTemp);
          setPlcHours(preset.plcHours);
        }
      }
    } catch {
      setErrorMessage('Could not load sample record.');
    } finally {
      setIsLoading(false);
    }
  };

  const openQrLabel = async () => {
    try {
      const data = await apiClient.request<any>(`/api/v1/samples/samples/${id}/qr-label/`);
      setQrData(data);
      setShowQrModal(true);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Unable to generate QR label.');
    }
  };

  const handlePrepareSpecimens = async (e: React.FormEvent) => {
    e.preventDefault();
    const count = parseInt(cuttingCount, 10);
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      alert('Enter a number of test specimens from 1 to 20.');
      return;
    }
    setIsSubmittingCutting(true);
    try {
      await apiClient.request(`/api/v1/samples/samples/${id}/prepare-specimens/`, {
        method: 'POST',
        body: JSON.stringify({
          count,
          geometry: cuttingGeometry,
          length_mm: 50.0,
          width_mm: 50.0,
          height_mm: 50.0,
        }),
      });
      setIsPreparing(false);
      await fetchSample();
      showNextStep({
        title: 'Specimens prepared',
        message: `${count} test specimen(s) have been cut and labelled.`,
        next: 'Send them to the labs: on Work Orders, click Auto-Route by Checklist and choose this sample.',
        nextLabel: 'Go to Work Orders',
        nextPath: '/lims/work-orders',
      });
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to prepare specimens.');
    } finally {
      setIsSubmittingCutting(false);
    }
  };

  const presetTests = TEST_PRESETS.find((p) => p.key === selectedPresetKey)?.tests || [];
  const additionalTests = selectedTests.filter((t) => !presetTests.includes(t));

  const handleSaveChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecklistError('');
    if (additionalTests.length > 0 && addOnReason.trim().length < 5) {
      setChecklistError('Please give a reason (min 5 characters) for the tests added beyond the predefined set.');
      return;
    }
    setChecklistSaving(true);
    try {
      await apiClient.request(`/api/v1/samples/samples/${id}/checklist/`, {
        method: 'POST',
        body: JSON.stringify({
          tests_selected: selectedTests,
          plc_temp_c: plcTemp ? parseInt(plcTemp) : null,
          plc_soaking_hours: plcHours || null,
          chemical_elements: selectedTests.includes('CHEMICAL_ANALYSIS')
            ? ['Al2O3', 'SiO2', 'Fe2O3', 'TiO2', 'K2O', 'Na2O', 'CaO', 'MgO', 'P2O5']
            : [],
          testing_standards_followed: standardsSummary(selectedTests, selectedPresetKey),
          ...conditionsPayload(conditions, selectedTests),
          preset_key: selectedPresetKey,
          additional_tests: additionalTests,
          additional_tests_reason: additionalTests.length > 0 ? addOnReason.trim() : '',
        }),
      });
      setShowChecklistModal(false);
      await fetchSample();
      showNextStep({
        title: 'Tests configured',
        message: `${selectedTests.length} test(s) saved for this sample.`,
        next: 'Click Cut Specimens on this page to prepare the test pieces.',
      });
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to save test checklist.');
    } finally {
      setChecklistSaving(false);
    }
  };

  // R-01: after the certificate, the counter-sample is kept in storage for a set period.
  // Moving it to STORED starts that period; the daily disposal-due job then reminds the
  // Storage Custodian / Lab Manager before it ends.
  const handleMoveToStorage = async () => {
    if (!sample) return;
    if (!window.confirm(`Move ${sample.sample_code} to counter-sample storage?\n\nThis starts its retention period. A disposal reminder is sent before the period ends.`)) return;
    try {
      await apiClient.request(`/api/v1/samples/samples/${id}/advance-status/`, {
        method: 'POST',
        body: JSON.stringify({ status: 'STORED' }),
      });
      await fetchSample();
      showNextStep({
        title: 'Sample moved to storage',
        message: `${sample.sample_code} is now in counter-sample storage. Its retention period has started.`,
        next: 'Nothing more to do. The Storage Custodian and Lab Manager get a disposal-due reminder before the retention period ends.',
      });
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to move the sample to storage.');
    }
  };

  const handleSpawnRetest = async (e: React.FormEvent) => {
    e.preventDefault();
    setRetestSaving(true);
    try {
      const created = await apiClient.request<any>(`/api/v1/samples/samples/${id}/retest/`, {
        method: 'POST',
        body: JSON.stringify({ reason: retestReason }),
      });
      setShowRetestModal(false);
      navigate(`/lims/samples/${created.id}`);
      showNextStep({
        title: 'Linked retest created',
        message: `Retest sample ${created.sample_code} has been created with the same test list.`,
        next: 'On this retest page, click Cut Specimens, then Auto-Route it on Work Orders.',
      });
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to create linked retest.');
    } finally {
      setRetestSaving(false);
    }
  };

  const toggleTest = (code: string) => {
    setSelectedTests((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  return (
    <LIMSLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <Link
          to="/lims/samples"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#D75D36] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Sample Registry</span>
        </Link>

        {isLoading ? (
          <div className="py-20 flex flex-col items-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#D75D36]" />
            <span>Loading sample profile...</span>
          </div>
        ) : errorMessage || !sample ? (
          <div className="p-6 bg-white border border-rose-200 rounded-xl text-sm text-rose-700">
            {errorMessage || 'Sample not found.'}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Overview Header */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight font-mono">
                    {sample.sample_code}
                  </h1>
                  {sample.crc_code && (
                    <span
                      title="Ceramics Research Centre — Blind Laboratory Accession Number for unbiased testing"
                      className="px-2.5 py-1 rounded bg-[#FFF4F0] border border-[#FBD8CC] text-[#B84522] font-mono text-xs font-semibold inline-flex items-center gap-1.5 cursor-help"
                    >
                      <span className="text-[10px] uppercase font-bold text-slate-500">Lab ID (CRC):</span>
                      <span>{sample.crc_code}</span>
                    </span>
                  )}
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                    Status: {sample.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-2 flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900" title="Refractory Quality Grade">
                    {sample.material_name}
                  </span>
                  <span className="text-slate-300">•</span>
                  <span>
                    Batch (Lot): <strong className="text-slate-900 font-mono">{sample.lot_number}</strong>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span>
                    Campaign: <span className="font-mono font-medium text-slate-800">{sample.project_code}</span>
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={openQrLabel}
                  className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:border-[#D75D36] hover:text-[#D75D36] text-sm font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors"
                >
                  <QrCode className="w-4 h-4 text-[#D75D36]" />
                  <span>QR Label</span>
                </button>

                <button
                  onClick={() => setShowChecklistModal(true)}
                  className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:border-[#D75D36] hover:text-[#D75D36] text-sm font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors"
                >
                  <ClipboardList className="w-4 h-4 text-[#D75D36]" />
                  <span>Configure Tests</span>
                </button>

                {sample.status === 'REGISTERED' && (
                  <button
                    onClick={() => navigate(`/lims/receipt?sample=${sample.id}`)}
                    className="h-10 px-4 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    <span>Confirm Receipt</span>
                  </button>
                )}

                {(sample.status === 'RECEIVED' || sample.status === 'PREPARATION') && (
                  <button
                    onClick={() => setIsPreparing(true)}
                    className="h-10 px-4 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <Scissors className="w-4 h-4" />
                    <span>Cut Specimens</span>
                  </button>
                )}

                {sample.status === 'REPORT_ISSUED' && (
                  <button
                    onClick={handleMoveToStorage}
                    className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Archive className="w-4 h-4" />
                    <span>Move to Storage</span>
                  </button>
                )}

                {sample.status === 'REPORT_ISSUED' && (
                  <button
                    onClick={() => setShowRetestModal(true)}
                    className="h-10 px-4 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Create Retest</span>
                  </button>
                )}
              </div>
            </div>

            {/* Plain-English Refractory Laboratory Guide Banner */}
            <div className="bg-gradient-to-r from-orange-50/70 via-slate-50 to-slate-50 border border-orange-200/80 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-[#FFF4F0] border border-[#FBD8CC] text-[#D75D36] shrink-0 mt-0.5">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <span>Understanding Laboratory Terms &amp; Codes</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-[#B84522] uppercase tracking-wide">
                      Quick Guide
                    </span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-xs text-slate-600 mt-1">
                    <div className="bg-white/80 p-2 rounded-lg border border-slate-200/70">
                      <strong className="text-slate-900 font-semibold block">LCC (Low Cement Castable)</strong>
                      <span className="text-[11px] text-slate-500">Refractory concrete with &le;7% cement engineered for 1600&deg;C furnaces.</span>
                    </div>
                    <div className="bg-white/80 p-2 rounded-lg border border-slate-200/70">
                      <strong className="text-slate-900 font-semibold block">CRC (Ceramics Research Centre)</strong>
                      <span className="text-[11px] text-slate-500">Blind lab job number so technicians test samples without vendor bias.</span>
                    </div>
                    <div className="bg-white/80 p-2 rounded-lg border border-slate-200/70">
                      <strong className="text-slate-900 font-semibold block">Lot (Production Batch)</strong>
                      <span className="text-[11px] text-slate-500">A single manufacturing batch baked together in the supplier's kiln.</span>
                    </div>
                    <div className="bg-white/80 p-2 rounded-lg border border-slate-200/70">
                      <strong className="text-slate-900 font-semibold block">Sample Code</strong>
                      <span className="text-[11px] text-slate-500">The physical delivery barcode stamped on the pallet crate.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Phase 2: Per-Laboratory Reports + Consolidated Sample Report */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 tracking-tight">Laboratory Reports</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Each laboratory's report, merged automatically into one Consolidated Sample Report
                  </p>
                </div>
                <button
                  onClick={() => openLabReportPdf()}
                  disabled={!labReports || labReports.laboratories?.length === 0}
                  className="text-xs font-semibold text-white bg-[#D75D36] hover:bg-[#BE4D29] disabled:opacity-40 px-3 py-1.5 rounded-lg transition-colors"
                >
                  Consolidated Sample Report (PDF)
                </button>
              </div>
              <div className="accent-rule" />
              {labReportsError ? (
                <p className="text-xs text-rose-600">{labReportsError}</p>
              ) : !labReports ? (
                <p className="text-xs text-slate-500">Loading laboratory reports...</p>
              ) : labReports.laboratories.length === 0 ? (
                <p className="text-xs text-slate-500">No test results recorded yet for this sample.</p>
              ) : (
                <div className="space-y-2">
                  {labReports.laboratories.map((lab: any) => (
                    <div
                      key={lab.laboratory_id}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900">
                          {lab.laboratory_name} <span className="font-mono text-slate-500">({lab.laboratory_code})</span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {lab.results_count} result(s) • Work orders: {lab.work_orders.join(', ') || '—'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            lab.status === 'COMPLETE'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {lab.status === 'COMPLETE' ? 'Verified' : 'In progress'}
                        </span>
                        <button
                          onClick={() => openLabReportPdf(lab.laboratory_id)}
                          className="text-xs font-semibold text-[#D75D36] px-2.5 py-1 rounded-lg border border-[#FBD8CC] bg-[#FFF4F0] hover:bg-[#FFEAE2]"
                        >
                          Lab Report PDF
                        </button>
                      </div>
                    </div>
                  ))}
                  <p className="text-[11px] text-slate-500">
                    Final decision:{' '}
                    {labReports.consolidated.final_decision
                      ? `${labReports.consolidated.final_decision.outcome_display} (${labReports.consolidated.final_decision.approver})`
                      : 'pending QA approval'}
                  </p>
                </div>
              )}
            </div>

            {/* Two-Column Testing Requirements (Left) & Provenance Details (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Testing Requirements Checklist */}
              <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 tracking-tight">Testing Requirements Checklist</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Accredited tests assigned per Procedure R-01</p>
                  </div>
                  <button
                    onClick={() => setShowChecklistModal(true)}
                    className="text-xs font-semibold text-[#D75D36] hover:text-[#BE4D29] px-2.5 py-1.5 rounded-lg border border-[#FBD8CC] bg-[#FFF4F0] hover:bg-[#FFEAE2] transition-colors"
                  >
                    Edit Checklist
                  </button>
                </div>
                <div className="accent-rule" />
                {sample.test_checklist?.tests_selected?.length ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {sample.test_checklist.tests_selected.map((code: string) => {
                        const info = TEST_CATALOGUE[code];
                        return (
                          <div
                            key={code}
                            className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-50 transition-colors flex flex-col justify-between"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-xs text-slate-900">
                                {info?.name || code}
                              </span>
                              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFF4F0] text-[#B84522] border border-[#FBD8CC] shrink-0">
                                {code}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                              {info?.meaning || 'Accredited refractory standard testing method'}
                            </p>
                            <div className="flex items-center gap-2 mt-2 pt-1 border-t border-slate-200/60 text-[10px] text-slate-400">
                              <span className="font-mono font-medium text-slate-600">{standardFor(code, sample.test_checklist.preset_key)}</span>
                              <span>•</span>
                              <span>Unit: {info?.unit || '—'}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {sample.test_checklist.plc_temp_c && (
                      <div className="p-2.5 rounded-lg bg-orange-50/60 border border-orange-200 text-xs text-slate-700 flex items-center justify-between">
                        <span>
                          <strong>Permanent Linear Change (PLC) Heating:</strong> Baked at{' '}
                          <strong className="text-slate-900">{sample.test_checklist.plc_temp_c}&deg;C</strong> for{' '}
                          <strong className="text-slate-900">{sample.test_checklist.plc_soaking_hours} hrs</strong>
                        </span>
                        <span className="text-[11px] font-mono text-[#B84522] font-semibold">{standardFor('PLC', sample.test_checklist.preset_key)}</span>
                      </div>
                    )}
                    {sample.test_checklist.ccs_temp_c != null && (
                      <div className="p-2.5 rounded-lg bg-orange-50/60 border border-orange-200 text-xs text-slate-700">
                        <strong>Cold Crushing Strength (CCS):</strong> at{' '}
                        <strong className="text-slate-900">{sample.test_checklist.ccs_temp_c}&deg;C</strong>
                        {sample.test_checklist.ccs_soaking_hours != null && (
                          <> , soaking <strong className="text-slate-900">{sample.test_checklist.ccs_soaking_hours} hrs</strong></>
                        )}
                      </div>
                    )}
                    {sample.test_checklist.tc_temperatures_c?.length > 0 && (
                      <div className="p-2.5 rounded-lg bg-orange-50/60 border border-orange-200 text-xs text-slate-700">
                        <strong>Thermal Conductivity (TC) temperatures:</strong>{' '}
                        {sample.test_checklist.tc_temperatures_c
                          .map((t: number, i: number) => `T${i + 1} ${t}°C`)
                          .join(', ')}
                      </div>
                    )}
                    {sample.test_checklist.other_tests_description && (
                      <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700">
                        <strong>Other tests:</strong> {sample.test_checklist.other_tests_description}
                      </div>
                    )}
                    <p className="text-xs text-slate-500">
                      Standard Governance: {sample.test_checklist.testing_standards_followed}
                    </p>
                    {sample.test_checklist.additional_tests?.length > 0 && (
                      <div className="p-2.5 rounded-lg border border-amber-200 bg-amber-50 text-xs text-amber-900">
                        <strong>Additional tests:</strong> {sample.test_checklist.additional_tests.join(', ')}
                        {sample.test_checklist.additional_tests_reason && (
                          <> — <strong>Reason:</strong> {sample.test_checklist.additional_tests_reason}</>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-6 text-center space-y-2">
                    <p className="text-sm text-slate-500">
                      No tests selected on the testing requirements checklist yet.
                    </p>
                    <button
                      onClick={() => setShowChecklistModal(true)}
                      className="px-3 py-1.5 rounded-lg bg-[#D75D36] text-white text-xs font-semibold hover:bg-[#BE4D29] transition-colors"
                    >
                      Configure Required Tests
                    </button>
                  </div>
                )}
              </div>

              {/* Right Column: Sample & Lot Details */}
              <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3 text-sm">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">Sample &amp; Lot Details</h2>
                <div className="accent-rule" />
                <div className="flex justify-between gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-500">Vendor / Manufacturer</span>
                  <span className="font-semibold text-slate-900 text-right">{sample.vendor_name || '—'}</span>
                </div>
                <div className="flex justify-between gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-500">Receiving Facility</span>
                  <span className="font-semibold text-slate-900 text-right">{sample.facility_name}</span>
                </div>
                <div className="flex justify-between gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-500">Quantity / Category</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {sample.quantity_bricks} units ({sample.sample_category})
                  </span>
                </div>
                <div className="flex justify-between gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-500">Sampling Date &amp; Inspector</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {sample.sampling_date} • {sample.sampled_by}
                  </span>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <div>
                    <span className="text-slate-500 block">QR Barcode Scan Token</span>
                    <span className="text-[11px] text-slate-400">Scan to open this file on mobile or bench</span>
                  </div>
                  <span className="font-mono text-xs text-[#B84522] font-semibold break-all text-right self-center">
                    {sample.qr_code_token}
                  </span>
                </div>
              </div>
            </div>

            {/* Condition Photos (captured on intake, e.g. from the mobile app) */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Condition Photos ({sample.photos ? sample.photos.length : 0})
                </h2>
                <div className="accent-rule mt-2" />
              </div>
              {!sample.photos || sample.photos.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  No photos yet. Capture them with the mobile app after scanning the sample QR.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {sample.photos.map((photo: any) => {
                    const raw = photo.resolved_url || photo.image_url || photo.image || '';
                    const src = /^https?:\/\//.test(raw) ? raw : `${API_BASE_URL}${raw.startsWith('/') ? '' : '/'}${raw}`;
                    return (
                      <a
                        key={photo.id}
                        href={src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block rounded-lg border border-slate-200 overflow-hidden hover:border-orange-400 transition"
                      >
                        <img src={src} alt={photo.caption || 'Sample photo'} className="w-full h-36 object-cover bg-slate-100" loading="lazy" />
                        <div className="p-2 space-y-0.5">
                          <p className="text-xs font-semibold text-slate-800 truncate">{photo.caption || 'Sample photo'}</p>
                          <p className="text-[11px] text-slate-500">
                            {photo.uploaded_at ? new Date(photo.uploaded_at).toLocaleString() : ''}
                            {photo.is_damage_evidence ? ' • Damage evidence' : ''}
                          </p>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Child Specimens Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Prepared Child Specimens ({sample.specimens ? sample.specimens.length : 0})
                </h2>
                <div className="accent-rule mt-2" />
              </div>

              {!sample.specimens || sample.specimens.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  No specimens cut yet. Confirm intake receipt, then click <strong>Cut Specimens</strong>.
                </p>
              ) : (
                <div className="overflow-x-auto -mx-6 px-6 sm:mx-0 sm:px-0">
                  <table className="w-full text-left border-collapse text-sm min-w-[540px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        <th className="py-3 px-4">Specimen Code</th>
                        <th className="py-3 px-4">Geometry</th>
                        <th className="py-3 px-4">Dimensions (mm)</th>
                        <th className="py-3 px-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sample.specimens.slice((specimenPage - 1) * 10, specimenPage * 10).map((spec: any) => (
                        <tr key={spec.id} className="hover:bg-slate-50">
                          <td className="py-3.5 px-4 font-mono font-semibold text-[#B84522]">{spec.specimen_code}</td>
                          <td className="py-3.5 px-4 text-slate-900">{spec.geometry}</td>
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                            {spec.length_mm ? `${spec.length_mm} × ${spec.width_mm} × ${spec.height_mm}` : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {spec.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <TablePagination
                    currentPage={specimenPage}
                    totalItems={sample.specimens.length}
                    pageSize={10}
                    onPageChange={setSpecimenPage}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* QR Label Modal */}
        {showQrModal && qrData && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-2xl text-center">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#D75D36] block">
                  ISO/IEC 17025 Accredited Sample Label
                </span>
                <h3 className="text-xl font-bold text-slate-900 tracking-tight mt-0.5">Sample QR Tracking Label</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Adhesive thermal barcode label for physical pallet crate and specimen trays.
                </p>
              </div>

              <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 inline-block shadow-sm">
                <img
                  src={`data:image/png;base64,${qrData.qr_png_base64}`}
                  alt="Sample QR Code"
                  className="w-48 h-48 mx-auto"
                />
              </div>

              <div className="text-xs space-y-2 bg-slate-50/90 p-4 rounded-xl border border-slate-200 text-left">
                <div className="flex justify-between items-center py-0.5 border-b border-slate-200/60">
                  <span className="text-slate-500 font-medium">Pallet Delivery Code:</span>
                  <span className="font-mono font-bold text-[#B84522] text-sm">{qrData.sample_code}</span>
                </div>
                {qrData.crc_code && (
                  <div className="flex justify-between items-center py-0.5 border-b border-slate-200/60">
                    <div>
                      <span className="text-slate-500 font-medium block">Blind Lab ID (CRC):</span>
                      <span className="text-[10px] text-slate-400">Ceramics Research Centre ledger</span>
                    </div>
                    <span className="font-mono font-bold text-slate-800 text-sm">{qrData.crc_code}</span>
                  </div>
                )}
                <div className="flex justify-between items-center py-0.5 border-b border-slate-200/60">
                  <div>
                    <span className="text-slate-500 font-medium block">Material Grade:</span>
                    <span className="text-[10px] text-slate-400">Refractory specification</span>
                  </div>
                  <span className="font-semibold text-slate-900 text-right">{qrData.material_name}</span>
                </div>
                <div className="flex justify-between items-center py-0.5 border-b border-slate-200/60">
                  <div>
                    <span className="text-slate-500 font-medium block">Production Batch (Lot):</span>
                    <span className="text-[10px] text-slate-400">Factory kiln firing run</span>
                  </div>
                  <span className="font-mono text-slate-800 font-medium">{qrData.lot_number}</span>
                </div>
                <div className="flex justify-between items-center py-0.5">
                  <span className="text-slate-500 font-medium">Scan Token:</span>
                  <span className="font-mono text-[11px] text-[#B84522]">{qrData.qr_code_token}</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-orange-50/60 border border-orange-200 text-left text-[11px] text-slate-600 flex items-start gap-2">
                <Info className="w-4 h-4 text-[#D75D36] shrink-0 mt-0.5" />
                <span>
                  <strong>Scanning this QR code:</strong> Any smartphone camera or shop-floor scanner will read this code and instantly open this exact sample record on the lab tablet or workstation without manual typing.
                </span>
              </div>

              <div className="flex justify-center gap-3 pt-2">
                <button
                  onClick={() => window.print()}
                  className="px-5 py-2.5 rounded-xl bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  Print Label
                </button>
                <button
                  onClick={() => setShowQrModal(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* R-01 Digital 13-Test Checklist Modal */}
        {showChecklistModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#D75D36] block">
                    Digital Procedure R-01 Matrix
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 tracking-tight mt-0.5">
                    Configure Required Laboratory Tests
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Pick a standard material test preset or click Customize Tests to adjust manually.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCustomizingTests((prev) => !prev)}
                  className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                    isCustomizingTests
                      ? 'bg-[#D75D36] text-white border-[#D75D36]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {isCustomizingTests ? 'Hide Custom List' : 'Customize Tests'}
                </button>
              </div>

              {/* Standard Test Preset Dropdown */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-800">
                    Standard Test Preset (Auto-Select by Material / Brick Type)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTests(R01_TESTS);
                        setIsCustomizingTests(true);
                      }}
                      className="text-[11px] font-semibold text-slate-600 hover:text-[#D75D36] cursor-pointer"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTests([]);
                        setIsCustomizingTests(true);
                      }}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <ThemedNativeSelect
                  value={selectedPresetKey}
                  onChange={(e) => {
                    const preset = TEST_PRESETS.find((p) => p.key === e.target.value);
                    setSelectedPresetKey(e.target.value);
                    if (preset) {
                      setSelectedTests(preset.tests);
                      setPlcTemp(preset.plcTemp);
                      setPlcHours(preset.plcHours);
                    }
                  }}
                  className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:border-[#D75D36] cursor-pointer"
                >
                  {TEST_PRESETS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.label}
                    </option>
                  ))}
                </ThemedNativeSelect>
                <p className="text-[11px] text-slate-500">
                  {TEST_PRESETS.find((p) => p.key === selectedPresetKey)?.description}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedTests.map((code) => (
                    <span
                      key={code}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-orange-200 text-[11px] font-semibold text-[#B84522]"
                    >
                      {TEST_CATALOGUE[code]?.name || code}
                    </span>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSaveChecklist} className="space-y-4">
                {isCustomizingTests && (
                <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-1">
                  {R01_TESTS.map((code) => {
                    const info = TEST_CATALOGUE[code];
                    const isChecked = selectedTests.includes(code);
                    return (
                      <label
                        key={code}
                        className={`flex items-start gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-[#FFF8F5] border-[#D75D36] shadow-xs'
                            : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleTest(code)}
                          className="w-4 h-4 accent-[#D75D36] mt-0.5 shrink-0 cursor-pointer"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 text-xs">
                              {info?.name || code}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                {code}
                              </span>
                              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-orange-100/70 text-[#B84522] border border-orange-200">
                                {standardFor(code, selectedPresetKey)}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                            {info?.meaning}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400">
                            <span className="font-medium text-slate-600">Discipline: {info?.discipline}</span>
                            <span>•</span>
                            <span>Report Unit: {info?.unit}</span>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
                )}

                {selectedTests.includes('PLC') && (
                  <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-200 space-y-2">
                    <span className="text-xs font-bold text-orange-950 uppercase tracking-wide block">
                      Permanent Linear Change (PLC) Heating Schedule ({standardFor('PLC', selectedPresetKey)})
                    </span>
                    <p className="text-[11px] text-orange-800">
                      Specify the target furnace firing temperature and dwell time to test high-heat shrinkage/expansion:
                    </p>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Furnace Firing Temp (&deg;C) *
                        </label>
                        <input
                          type="number"
                          value={plcTemp}
                          onChange={(e) => setPlcTemp(e.target.value)}
                          placeholder="e.g. 1500"
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:border-[#D75D36]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Soaking Duration (Hours) *
                        </label>
                        <input
                          type="text"
                          value={plcHours}
                          onChange={(e) => setPlcHours(e.target.value)}
                          placeholder="e.g. 5.0"
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:border-[#D75D36]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <ChecklistConditionsFields
                  selectedTests={selectedTests}
                  value={conditions}
                  onChange={setConditions}
                />

                {additionalTests.length > 0 && (
                  <div className="p-3 rounded-lg border border-amber-300 bg-amber-50 space-y-2">
                    <div className="text-xs font-semibold text-amber-800">
                      Added beyond the predefined set:{' '}
                      {additionalTests.map((c) => TEST_CATALOGUE[c]?.name || c).join(', ')}
                    </div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Reason for additional tests <span className="text-[#D75D36]">*</span>
                    </label>
                    <textarea
                      value={addOnReason}
                      onChange={(e) => setAddOnReason(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs outline-none focus:border-[#D75D36]"
                    />
                  </div>
                )}
                {checklistError && (
                  <p className="text-xs font-semibold text-red-600">{checklistError}</p>
                )}

                <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowChecklistModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={checklistSaving}
                    className="px-6 py-2 rounded-xl bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    {checklistSaving ? 'Saving Checklist...' : `Save Checklist (${selectedTests.length} Tests Selected)`}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Specimen Cutting Modal */}
        {isPreparing && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#D75D36] block">
                  Danieli Corus Procedure R-01
                </span>
                <h3 className="text-xl font-bold text-slate-900 tracking-tight mt-0.5">Prepare Test Specimens</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Cut and prepare test specimens from parent lot for accredited physical and thermal testing.
                </p>
              </div>

              <form onSubmit={handlePrepareSpecimens} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Number of Test Specimens *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={cuttingCount}
                    onChange={(e) => setCuttingCount(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#D75D36]"
                  />
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Enter 1–20. Typically 2–3 specimens per lot (e.g. Lot 10 kka/01, kka/02 per DC Report P004934).
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Specimen Specification *
                  </label>
                  <ThemedNativeSelect
                    value={cuttingGeometry}
                    onChange={(e) => setCuttingGeometry(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-[#D75D36] cursor-pointer"
                  >
                    <option value="Standard Refractory Specimen (Procedure R-01 — BD, AP, CCS, PLC)">
                      Standard Refractory Specimen (Procedure R-01 &mdash; BD, AP, CCS, PLC)
                    </option>
                    <option value="Flexural Bending Bar (ISO 5013 — MOR)">
                      Flexural Bending Bar (ISO 5013 &mdash; MOR 3-Point Bending)
                    </option>
                    <option value="Bored Cylinder Specimen (ISO 3187 / ISO 1893 — Creep & RUL)">
                      Bored Cylinder Specimen (ISO 3187 / ISO 1893 &mdash; Creep &amp; RUL)
                    </option>
                    <option value="Pulverized Fused Bead (ISO 12677 — XRF Chemical Assay)">
                      Pulverized Fused Bead (ISO 12677 &mdash; XRF Chemical Assay)
                    </option>
                  </ThemedNativeSelect>
                </div>
                <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsPreparing(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingCutting}
                    className="px-5 py-2 rounded-xl bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    {isSubmittingCutting ? 'Cutting...' : 'Generate Child Specimens'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Linked Retest Modal */}
        {showRetestModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">Initiate Linked Retest</h3>
              <p className="text-sm text-slate-600">
                Creates a linked retest sample (e.g. <span className="font-mono text-slate-900">{sample.crc_code || sample.sample_code}-RT1</span>) while preserving the original report permanently.
              </p>
              <form onSubmit={handleSpawnRetest} className="space-y-4">
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={retestReason}
                  onChange={(e) => setRetestReason(e.target.value)}
                  placeholder="Enter technical reason for retest..."
                  className="w-full p-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#D75D36]"
                />
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowRetestModal(false)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={retestSaving}
                    className="px-5 py-2 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-semibold"
                  >
                    {retestSaving ? 'Creating...' : 'Create Retest Record'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </LIMSLayout>
  );
};
