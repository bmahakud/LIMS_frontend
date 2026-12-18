import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, ShieldCheck, FileCheck, Loader2, Download, RefreshCw, AlertTriangle, X } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { LIMSLayout } from './LIMSLayout';
import { TablePagination } from '../../components/common/TablePagination';
import { ThemedNativeSelect } from '../../components/common/ThemedSelect';
import { useToastStatus, showNextStep } from '../../components/common/Toast';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000';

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

// A value outside its DC limit: numeric out-of-range results are DEVIATION, qualified ones FAIL.
// A specification set applies to a sample when one of its limits names the sample's material
// (or a limit names no material at all, i.e. it applies to every material).
const specAppliesTo = (spec: any, materialName: string | undefined) => {
  const want = (materialName || '').trim().toLowerCase();
  if (!want) return false;
  return (spec?.limits || []).some((l: any) => {
    const names = [l.material_name, l.material_grade].map((x: any) => (x || '').trim().toLowerCase());
    return names.includes(want) || (!names[0] && !names[1]);
  });
};

const isOutOfSpec = (r: any) => r.evaluation_status === 'FAIL' || r.evaluation_status === 'DEVIATION';

export const QAReviewPage: React.FC = () => {
  const [samples, setSamples] = useState<any[]>([]);
  const [specSets, setSpecSets] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [selectedSampleId, setSelectedSampleId] = useState('');
  const [selectedSpecId, setSelectedSpecId] = useState('');
  const [verifyPage, setVerifyPage] = useState(1);
  const [evalPage, setEvalPage] = useState(1);
  const [outcome, setOutcome] = useState('APPROVED_SPEC');
  const [decisionNotes, setDecisionNotes] = useState('');
  // E-signature: approver re-enters their password when signing the final decision
  const [signaturePassword, setSignaturePassword] = useState('');
  const [issuedReport, setIssuedReport] = useState<any>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isVerifyingAll, setIsVerifyingAll] = useState(false);

  // Quality Deviation & Re-Test Modal State
  const [showDeviationModal, setShowDeviationModal] = useState(false);
  const [issueError, setIssueError] = useState<string | null>(null);
  useToastStatus(msg && !(msg.type === 'err' && issueError) ? msg : null);
  const [activeReviewId, setActiveReviewId] = useState('');
  const [deviationComments, setDeviationComments] = useState('');
  const [retestTechId, setRetestTechId] = useState('');
  const [deviationAction, setDeviationAction] = useState<'RETEST' | 'ACCEPT_DEVIATION' | 'REJECT'>('RETEST');
  const [isSavingDeviation, setIsSavingDeviation] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [sList, spList, techRes] = await Promise.all([
        fetchAllPages('/api/v1/samples/samples/'),
        fetchAllPages('/api/v1/catalogue/specifications/'),
        apiClient.request<any>('/api/v1/work-orders/orders/technicians/').catch(() => []),
      ]);
      const techList = techRes.results || techRes || [];
      setSamples(sList);
      setSpecSets(spList);
      setTechnicians(techList);
      const sampleId = selectedSampleId || sList[0]?.id || '';
      if (!selectedSampleId && sampleId) setSelectedSampleId(sampleId);
      if (spList.length > 0 && !selectedSpecId) setSelectedSpecId(spList[0].id);
      await loadSampleData(sampleId);
    } catch {
      setMsg({ type: 'err', text: 'Failed to load QA data.' });
    } finally {
      setIsLoading(false);
    }
  };

  // Results and spec evaluations of the selected sample only. Superseded (re-entered) values are
  // left out: they are kept in the audit trail but are not verified, evaluated or certified.
  const loadSampleData = async (sampleId: string = selectedSampleId) => {
    if (!sampleId) {
      setResults([]);
      setReviews([]);
      return;
    }
    const [rList, revList] = await Promise.all([
      fetchAllPages(`/api/v1/results/entries/?sample=${sampleId}`),
      fetchAllPages(`/api/v1/quality/reviews/?sample=${sampleId}`),
    ]);
    const current = rList.filter((r: any) => r.is_latest !== false);
    // Unverified first, so the reviewer sees what still needs doing.
    current.sort((a: any, b: any) => Number(a.verification_status === 'VERIFIED') - Number(b.verification_status === 'VERIFIED'));
    setResults(current);
    setReviews(revList);
    setVerifyPage(1);
    setEvalPage(1);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isLoading && selectedSampleId) loadSampleData(selectedSampleId).catch(() => setMsg({ type: 'err', text: 'Failed to load QA data.' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSampleId]);

  // Choose the DC Specification Set for the sample's material, so a sample is never evaluated or
  // certified against another material's limits by accident. A matching manual choice is kept.
  const selectedSample = samples.find((x) => x.id === selectedSampleId);
  const selectedSpec = specSets.find((x) => x.id === selectedSpecId);
  const specMismatch = Boolean(selectedSample && selectedSpec && !specAppliesTo(selectedSpec, selectedSample.material_name));
  useEffect(() => {
    if (!selectedSample || specSets.length === 0) return;
    const current = specSets.find((x) => x.id === selectedSpecId);
    if (current && specAppliesTo(current, selectedSample.material_name)) return;
    const match = specSets.find((x) => specAppliesTo(x, selectedSample.material_name));
    if (match) setSelectedSpecId(match.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSampleId, samples, specSets]);

  const handleVerifyResult = async (resultId: string) => {
    setMsg(null);
    try {
      await apiClient.request(`/api/v1/results/entries/${resultId}/verify/`, {
        method: 'POST',
        body: JSON.stringify({ comments: 'Verified by QA Reviewer.' }),
      });
      setMsg({ type: 'ok', text: 'Result scientifically verified.' });
      await loadData();
      if (results.filter((r) => r.verification_status !== 'VERIFIED' && r.id !== resultId).length === 0) {
        showNextStep({
          title: 'All results verified',
          message: 'Every result of this sample has been checked and verified.',
          next: 'Check the DC Specification Set matches the material, then evaluate the results against it.',
          nextLabel: 'Evaluate DC Specs now',
          onNext: () => { void handleEvaluateSample(); },
        });
      }
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Verification failed.' });
    }
  };

  // Verify all: the reviewer confirms every pending result of this sample at once.
  // Each one still goes through the normal verify endpoint, so the same permission
  // checks and one audit entry per result apply as for single clicks.
  const handleVerifyAll = async () => {
    const pending = results.filter((r) => r.verification_status !== 'VERIFIED');
    if (pending.length === 0) return;
    const ok = window.confirm(
      `Verify all ${pending.length} pending result(s) for this sample?\n\n` +
        'Only confirm if you have reviewed every value in the queue. ' +
        'Each verification is recorded under your name in the audit trail.'
    );
    if (!ok) return;
    setMsg(null);
    setIsVerifyingAll(true);
    let done = 0;
    const failures: string[] = [];
    for (const r of pending) {
      try {
        await apiClient.request(`/api/v1/results/entries/${r.id}/verify/`, {
          method: 'POST',
          body: JSON.stringify({ comments: 'Verified by QA Reviewer (Verify all).' }),
        });
        done += 1;
      } catch (err) {
        failures.push(`${r.specimen_code} ${r.parameter_code}: ${err instanceof ApiError ? err.message : 'failed'}`);
      }
    }
    setIsVerifyingAll(false);
    if (failures.length === 0) {
      setMsg({ type: 'ok', text: `Verified ${done} result(s).` });
      showNextStep({
        title: 'All results verified',
        message: `${done} result(s) verified and recorded under your name.`,
        next: 'Check the DC Specification Set matches the material, then evaluate the results against it.',
        nextLabel: 'Evaluate DC Specs now',
        onNext: () => { void handleEvaluateSample(); },
      });
    } else {
      setMsg({
        type: 'err',
        text: `Verified ${done} of ${pending.length}. Not verified: ${failures.slice(0, 3).join('; ')}${failures.length > 3 ? ' …' : ''}`,
      });
    }
    await loadData();
  };

  const handleEvaluateSample = async () => {
    if (!selectedSampleId || !selectedSpecId) return;
    setMsg(null);
    try {
      const evals = await apiClient.request<any[]>('/api/v1/quality/reviews/evaluate-sample/', {
        method: 'POST',
        body: JSON.stringify({
          sample_id: selectedSampleId,
          specification_set_id: selectedSpecId,
        }),
      });
      if (evals.length === 0) {
        const sample = samples.find((x) => x.id === selectedSampleId);
        const material = sample?.material_name || sample?.material || "this sample's material";
        setMsg({
          type: 'err',
          text: `No limit in this specification set applies to ${material}. Choose the DC Specification Set for this sample's material.`,
        });
      } else {
        setMsg({ type: 'ok', text: `Evaluated ${evals.length} parameter(s) against DC Specifications.` });
        const outside = evals.filter((r: any) => isOutOfSpec(r));
        if (outside.length > 0) {
          showNextStep({
            tone: 'warning',
            title: `${outside.length} value(s) outside DC limits`,
            message: outside
              .slice(0, 6)
              .map((r: any) => `• ${r.parameter_code} ${r.measured_text ?? ''}: ${r.evaluation_notes || 'out of specification'}`)
              .join('\n'),
            next: 'Click Resolve Deviation: add a comment and choose Re-Test, Accept with Deviation, or Reject.',
            nextLabel: 'Resolve Deviation now',
            onNext: () => handleOpenDeviationModal(outside[0].id),
          });
        } else {
          showNextStep({
            title: 'All values within DC limits',
            message: `${evals.length} parameter(s) evaluated, all PASS.`,
            next: "Choose 'According to Specification — APPROVED', add a note, enter your password and click Sign & Issue CRC Certificate.",
          });
        }
      }
      await loadData();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Spec evaluation failed.' });
    }
  };

  const handleIssueReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSampleId || !selectedSpecId) return;
    setMsg(null);
    try {
      const rep = await apiClient.request<any>('/api/v1/reports/reports/issue/', {
        method: 'POST',
        body: JSON.stringify({
          sample_id: selectedSampleId,
          specification_set_id: selectedSpecId,
          outcome,
          decision_notes: decisionNotes,
          signature_password: signaturePassword,
        }),
      });
      setSignaturePassword('');
      setIssuedReport(rep);
      setMsg({ type: 'ok', text: `Certificate ${rep.report_number} issued and sealed (SHA-256).` });
      await loadData();
      showNextStep({
        title: 'Certificate issued',
        message: `Certificate ${rep.report_number} has been signed, issued and sealed (SHA-256). The sample is now locked.`,
        next: 'Download the PDF with the Download PDF button at the top of this page, or see all certificates under Quality Test Certificates.',
        nextLabel: 'Go to Quality Test Certificates',
        nextPath: '/lims/reports',
      });
    } catch (err) {
      const text = err instanceof ApiError ? err.message : 'Failed to issue certificate.';
      setMsg({ type: 'err', text });
      setIssueError(text);
    }
  };

  const handleOpenDeviationModal = (reviewId = '') => {
    setActiveReviewId(reviewId || (reviews.find((r) => isOutOfSpec(r))?.id || ''));
    setDeviationComments('');
    setDeviationAction('RETEST');
    setShowDeviationModal(true);
  };

  const handleSubmitDeviation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deviationComments.trim() || !selectedSampleId) return;
    setIsSavingDeviation(true);
    setMsg(null);
    try {
      // 1. Log a formal Deviation record for every out-of-spec value not handled yet (the decision
      //    covers the whole sample). The report can only be released once each one is logged.
      const toLog = unresolvedReviews.length > 0
        ? unresolvedReviews
        : reviews.filter((r) => r.id === activeReviewId && !r.deviation);
      for (const targetReview of toLog) {
        await apiClient.request('/api/v1/quality/deviations/', {
          method: 'POST',
          body: JSON.stringify({
            qa_review: targetReview.id,
            severity: deviationAction === 'ACCEPT_DEVIATION' ? 'MINOR' : 'CRITICAL',
            deviation_description: `${targetReview.parameter_code} measured ${targetReview.measured_text} (${targetReview.evaluation_notes || 'Out of spec'})`,
            technical_justification: deviationComments.trim(),
            is_acceptable: deviationAction === 'ACCEPT_DEVIATION',
          }),
        });
      }

      if (deviationAction === 'RETEST') {
        const retest = await apiClient.request<any>(`/api/v1/samples/samples/${selectedSampleId}/retest/`, {
          method: 'POST',
          body: JSON.stringify({
            reason: deviationComments.trim(),
            assigned_technician_id: retestTechId || undefined,
          }),
        });
        setShowDeviationModal(false);
        setMsg({
          type: 'ok',
          text: `Deviation logged & linked Re-Test ${retest.sample_code} created${retestTechId ? ' and assigned technician notified' : ''}.`,
        });
        await loadData();
        showNextStep({
          title: 'Re-test created',
          message: `Deviation logged. Linked retest ${retest.sample_code} has been created${retestTechId ? ' and the technician notified' : ''}.`,
          next: 'Open the retest sample, click Cut Specimens, then Auto-Route it on Work Orders.',
          nextLabel: 'Open retest sample',
          nextPath: `/lims/samples/${retest.id}`,
        });
      } else if (deviationAction === 'ACCEPT_DEVIATION') {
        setOutcome('APPROVED_DEVIATION');
        setDecisionNotes(deviationComments.trim());
        setShowDeviationModal(false);
        setMsg({
          type: 'ok',
          text: 'Deviation logged as acceptable. Review Final 3-Outcome Approval on the right to release report.',
        });
        await loadData();
        showNextStep({
          title: 'Deviation accepted',
          message: "The deviation and your comment are logged. The outcome is set to 'Deviation Acceptable — APPROVED'.",
          next: 'Enter your password in E-Signature and click Sign & Issue CRC Certificate.',
        });
      } else {
        setOutcome('NOT_APPROVED');
        setDecisionNotes(deviationComments.trim());
        setShowDeviationModal(false);
        setMsg({
          type: 'err',
          text: 'Test/Batch marked as Deviation Not Acceptable (Rejected). Click Sign & Issue CRC Certificate to record rejection.',
        });
        await loadData();
        showNextStep({
          tone: 'warning',
          title: 'Marked as rejected',
          message: "The deviation and your comment are logged. The outcome is set to 'Deviation Not Acceptable — NOT APPROVED'.",
          next: 'Enter your password in E-Signature and click Sign & Issue CRC Certificate to record the rejection.',
        });
      }
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Failed to process deviation.' });
    } finally {
      setIsSavingDeviation(false);
    }
  };

  const failedReviews = reviews.filter((r) => isOutOfSpec(r));
  const unresolvedReviews = failedReviews.filter((r) => !r.deviation);

  return (
    <LIMSLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#D75D36]">
            ISO/IEC 17025 Four-Eyes QA Sign-Off
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-1">
            QA Verification &amp; 3-Outcome Approval
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Verify technician measurements, compare against Danieli Corus tolerances, and release official CRC certificates.
          </p>
        </div>

        {msg && (
          <div
            className={`p-4 rounded-lg border text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              msg.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            <span className="flex items-center gap-2">
              {msg.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              {msg.text}
            </span>
            {issuedReport && (
              <a
                href={`${API_BASE_URL}/api/v1/reports/reports/${issuedReport.id}/pdf/`}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-1.5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF
              </a>
            )}
          </div>
        )}

        {/* Controls Bar: Sample + Specification Set */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5 min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Target Sample</label>
            <ThemedNativeSelect
              value={selectedSampleId}
              onChange={(e) => setSelectedSampleId(e.target.value)}
              disabled={samples.length === 0}
              className="w-full h-11 px-3.5 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36] disabled:bg-slate-50 disabled:text-slate-400 truncate"
            >
              {samples.length === 0 ? (
                <option value="">No samples awaiting QA review</option>
              ) : (
                samples.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.sample_code} {s.crc_code ? `(CRC ${s.crc_code})` : ''} — {s.status}
                  </option>
                ))
              )}
            </ThemedNativeSelect>
          </div>
          <div className="md:col-span-4 min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">DC Specification Set</label>
            <ThemedNativeSelect
              value={selectedSpecId}
              onChange={(e) => setSelectedSpecId(e.target.value)}
              disabled={specSets.length === 0}
              className="w-full h-11 px-3.5 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36] disabled:bg-slate-50 disabled:text-slate-400 truncate"
            >
              {specSets.length === 0 ? (
                <option value="">No specification sets loaded</option>
              ) : (
                specSets.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.code} — {sp.title}
                  </option>
                ))
              )}
            </ThemedNativeSelect>
            {specMismatch && (
              <p className="mt-1.5 text-[11px] font-semibold text-amber-700">
                This set has no limits for {selectedSample?.material_name}. Choose the set for this sample's material.
              </p>
            )}
          </div>
          <div className="md:col-span-3">
            <button
              type="button"
              onClick={handleEvaluateSample}
              disabled={!selectedSampleId || !selectedSpecId}
              className="w-full h-11 px-4 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-40 shadow-sm"
            >
              <ShieldCheck className="w-4 h-4 text-[#D75D36] shrink-0" />
              <span>Evaluate DC Specs</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Results Verification & Spec Evaluations */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">Pending Verification Queue</h2>
                {!isLoading && results.some((r) => r.verification_status !== 'VERIFIED') && (
                  <button
                    type="button"
                    onClick={handleVerifyAll}
                    disabled={isVerifyingAll}
                    className="px-3 py-1.5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {isVerifyingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    {isVerifyingAll
                      ? 'Verifying…'
                      : `Verify all (${results.filter((r) => r.verification_status !== 'VERIFIED').length})`}
                  </button>
                )}
              </div>
              <div className="accent-rule" />
              {isLoading ? (
                <div className="py-10 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-[#D75D36]" />
                </div>
              ) : results.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs">
                  <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="font-semibold text-slate-700">No test results pending QA verification.</p>
                  <p className="text-slate-400 mt-1">Results saved in the calculation engine will appear here for 4-eyes review.</p>
                </div>
              ) : (
                <div className="overflow-x-auto -mx-6 px-6 sm:mx-0 sm:px-0">
                  <table className="w-full text-left border-collapse text-sm min-w-[460px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        <th className="py-2.5 px-3">Specimen</th>
                        <th className="py-2.5 px-3">Parameter</th>
                        <th className="py-2.5 px-3">Reading</th>
                        <th className="py-2.5 px-3 text-right">Verify</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {results.slice((verifyPage - 1) * 10, verifyPage * 10).map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="py-3 px-3 font-mono text-xs font-semibold text-[#B84522]">{r.specimen_code}</td>
                          <td className="py-3 px-3 font-semibold text-slate-900">{r.parameter_code}</td>
                          <td className="py-3 px-3 font-mono text-sm tabular-nums text-slate-800">
                            {r.raw_input_text} {r.unit}
                          </td>
                          <td className="py-3 px-3 text-right">
                            {r.verification_status === 'VERIFIED' ? (
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Verified
                              </span>
                            ) : (
                              <button
                                onClick={() => handleVerifyResult(r.id)}
                                className="px-3 py-1 rounded-md bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-semibold transition-colors"
                              >
                                Verify
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <TablePagination
                    currentPage={verifyPage}
                    totalItems={results.length}
                    pageSize={10}
                    onPageChange={setVerifyPage}
                  />
                </div>
              )}
            </div>

            {reviews.length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-slate-900 tracking-tight">DC Specification Evaluation</h2>
                  <button
                    type="button"
                    onClick={() => handleOpenDeviationModal()}
                    className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#D75D36]" />
                    <span>Handle Deviation / Re-Test</span>
                  </button>
                </div>
                <div className="accent-rule" />

                {failedReviews.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-start gap-2 text-xs text-rose-800">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-bold block">Specification Deviation Detected ({failedReviews.length} outside DC limits)</strong>
                        <span>Add mandatory deviation comments to re-conduct the test, accept with deviation, or reject before release.</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenDeviationModal(failedReviews[0].id)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Resolve Deviation
                    </button>
                  </div>
                )}

                <div className="overflow-x-auto -mx-6 px-6 sm:mx-0 sm:px-0">
                  <table className="w-full text-left border-collapse text-sm min-w-[460px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        <th className="py-2.5 px-3">Parameter</th>
                        <th className="py-2.5 px-3">Measured</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Notes / Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reviews.slice((evalPage - 1) * 10, evalPage * 10).map((rev) => (
                        <tr key={rev.id} className="hover:bg-slate-50">
                          <td className="py-3 px-3 font-semibold text-slate-900">{rev.parameter_code}</td>
                          <td className="py-3 px-3 font-mono text-slate-800">{rev.measured_text}</td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                rev.evaluation_status === 'PASS'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : rev.evaluation_status === 'FAIL'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {rev.evaluation_status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-500">
                            <div>{rev.evaluation_notes}</div>
                            {rev.deviation && (
                              <div className="text-[11px] text-amber-800 font-semibold mt-0.5">
                                Deviation Logged: {rev.deviation.technical_justification}
                              </div>
                            )}
                            {isOutOfSpec(rev) && !rev.deviation && (
                              <button
                                type="button"
                                onClick={() => handleOpenDeviationModal(rev.id)}
                                className="mt-1 text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                              >
                                + Log Deviation / Trigger Re-Test
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <TablePagination
                    currentPage={evalPage}
                    totalItems={reviews.length}
                    pageSize={10}
                    onPageChange={setEvalPage}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right 5 cols: 3-Outcome CRC Certificate Issuance */}
          <form onSubmit={handleIssueReport} className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Final 3-Outcome Approval</h2>
            <div className="accent-rule" />

            <div className="space-y-2.5">
              {[
                { val: 'APPROVED_SPEC', label: 'According to Specification — APPROVED', tone: 'border-emerald-300 bg-emerald-50/70' },
                { val: 'APPROVED_DEVIATION', label: 'Deviation Acceptable — APPROVED', tone: 'border-amber-300 bg-amber-50/70' },
                { val: 'NOT_APPROVED', label: 'Deviation Not Acceptable — NOT APPROVED', tone: 'border-rose-300 bg-rose-50/70' },
              ].map((opt) => (
                <label
                  key={opt.val}
                  className={`flex items-center gap-3 p-3.5 rounded-lg border cursor-pointer text-sm font-semibold text-slate-900 transition-all ${
                    outcome === opt.val ? `${opt.tone} ring-2 ring-[#D75D36]/25` : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="outcome"
                    value={opt.val}
                    checked={outcome === opt.val}
                    onChange={(e) => setOutcome(e.target.value)}
                    className="accent-[#D75D36]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Engineering Justification / Notes *
              </label>
              <textarea
                rows={3}
                required
                value={decisionNotes}
                onChange={(e) => setDecisionNotes(e.target.value)}
                placeholder="Enter engineering justification, tolerance evaluation, or compliance remarks..."
                className="w-full p-3 rounded-lg border border-slate-300 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#D75D36] focus:ring-2 focus:ring-[#D75D36]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                E-Signature — re-enter your password to sign *
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={signaturePassword}
                onChange={(e) => setSignaturePassword(e.target.value)}
                placeholder="Your LIMS password"
                className="w-full p-3 rounded-lg border border-slate-300 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#D75D36] focus:ring-2 focus:ring-[#D75D36]/20"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Your signature, its meaning and the time are recorded in the audit trail (ISO/IEC 17025).
              </p>
            </div>

            <button
              type="submit"
              disabled={!selectedSampleId || !selectedSpecId || !signaturePassword}
              className="w-full h-11 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-40 cursor-pointer"
            >
              <FileCheck className="w-4 h-4" />
              <span>Sign &amp; Issue CRC Certificate</span>
            </button>
          </form>
        </div>

        {/* Certificate not issued: popup with the reason */}
        {issueError && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" role="alertdialog" aria-modal="true">
            <div className="bg-white rounded-2xl border border-rose-200 shadow-2xl max-w-lg w-full p-6 space-y-4 relative">
              <button
                type="button"
                onClick={() => setIssueError(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 block">Certificate Not Issued</span>
                  <h3 className="text-lg font-bold text-slate-900 mt-1">The certificate was not signed or issued</h3>
                </div>
              </div>
              <p className="text-sm text-slate-700 bg-rose-50 border border-rose-200 rounded-lg p-3 whitespace-pre-wrap">{issueError}</p>
              <p className="text-xs text-slate-500">Nothing was changed. Correct the problem above and sign again.</p>
              <div className="flex justify-end gap-2 pt-2">
                {failedReviews.length > 0 && (
                  <button
                    type="button"
                    onClick={() => { setIssueError(null); handleOpenDeviationModal(); }}
                    className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    Resolve Deviation
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIssueError(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Deviation Handling & Re-Test Modal */}
        {showDeviationModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 relative">
              <button
                type="button"
                onClick={() => setShowDeviationModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 block">
                  Quality Deviation Workflow
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-0.5">
                  Handle Deviation / Assign Re-Test
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Enter mandatory deviation comments and choose whether to re-conduct the test, accept with deviation, or reject before certificate release.
                </p>
              </div>

              <form onSubmit={handleSubmitDeviation} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    QA Action *
                  </label>
                  <div className="space-y-2">
                    {[
                      { val: 'RETEST', label: 'Re-Conduct Test (Create Linked Retest & Notify Technician)' },
                      { val: 'ACCEPT_DEVIATION', label: 'Accept with Deviation (Proceed to Conditional Approval)' },
                      { val: 'REJECT', label: 'Reject Test / Batch (Mark NOT APPROVED)' },
                    ].map((opt) => (
                      <label
                        key={opt.val}
                        className={`flex items-center gap-2.5 p-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                          deviationAction === opt.val
                            ? 'bg-orange-50/70 border-[#D75D36] text-slate-900'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name="deviationAction"
                          value={opt.val}
                          checked={deviationAction === opt.val}
                          onChange={(e) => setDeviationAction(e.target.value as any)}
                          className="accent-[#D75D36]"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {deviationAction === 'RETEST' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Assign Re-Test to Technician
                    </label>
                    <ThemedNativeSelect
                      value={retestTechId}
                      onChange={(e) => setRetestTechId(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                    >
                      <option value="">General Lab Queue (No specific person)</option>
                      {technicians.map((t) => (
                        <option key={`${t.id}-${t.laboratory_area_code || 'gen'}`} value={t.id}>
                          {t.name} — {t.laboratory_area_name}
                        </option>
                      ))}
                    </ThemedNativeSelect>
                  </div>
                )}

                {unresolvedReviews.length > 0 && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900">
                    <span className="font-semibold">This decision will be logged for: </span>
                    {unresolvedReviews.map((r) => `${r.parameter_code} ${r.measured_text}`).join(', ')}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Deviation Comments / Engineering Justification *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={deviationComments}
                    onChange={(e) => setDeviationComments(e.target.value)}
                    placeholder="Explain the out-of-spec deviation, root cause, or re-test instruction..."
                    className="w-full p-3 rounded-lg border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                  />
                </div>

                <div className="pt-3 border-t border-slate-200 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowDeviationModal(false)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingDeviation}
                    className="px-4 py-2 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {isSavingDeviation && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Confirm QA Action</span>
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
