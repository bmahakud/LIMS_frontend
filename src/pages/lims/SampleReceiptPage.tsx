import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { FileCheck2, AlertTriangle, CheckCircle2, Loader2, ArrowLeft, ShieldCheck, Package } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { fetchAllPages } from '../../api/fetchAllPages';
import { LIMSLayout } from './LIMSLayout';
import { TablePagination } from '../../components/common/TablePagination';
import { ThemedNativeSelect } from '../../components/common/ThemedSelect';
import { useToastMessage, showNextStep } from '../../components/common/Toast';

export const SampleReceiptPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const preselectedSampleId = searchParams.get('sample');

  const [samples, setSamples] = useState<any[]>([]);
  const [inspectedSamples, setInspectedSamples] = useState<any[]>([]);
  const [selectedSampleId, setSelectedSampleId] = useState(preselectedSampleId || '');
  const [recentPage, setRecentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  useToastMessage(errorMessage, 'error');
  useToastMessage(successMessage, 'success');

  const [packagingCondition, setPackagingCondition] = useState('INTACT');
  const [moistureBarrierIntact, setMoistureBarrierIntact] = useState(true);
  const [heatNumbersVerified, setHeatNumbersVerified] = useState(true);
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    fetchEligibleSamples();
  }, []);

  const fetchEligibleSamples = async () => {
    setIsLoading(true);
    try {
      const data = await fetchAllPages('/api/v1/samples/samples/');
      const list = data || [];
      const eligible = list.filter((s: any) => s.status === 'REGISTERED' || s.status === 'DISPATCHED' || s.id === preselectedSampleId);
      const inspected = list.filter((s: any) => s.status !== 'REGISTERED' && s.status !== 'DISPATCHED');
      setSamples(eligible);
      setInspectedSamples(inspected);
      if (eligible.length > 0 && !selectedSampleId) {
        setSelectedSampleId(eligible[0].id);
      }
    } catch {
      setErrorMessage('Could not load samples.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSampleId) {
      setErrorMessage('Please select a sample.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const updated = await apiClient.request<any>(`/api/v1/samples/samples/${selectedSampleId}/receipt/`, {
        method: 'POST',
        body: JSON.stringify({
          packaging_condition: packagingCondition,
          moisture_barrier_intact: moistureBarrierIntact,
          heat_numbers_verified: heatNumbersVerified,
          remarks: remarks || 'Package intake inspected and verified upon arrival.',
        }),
      });
      setSuccessMessage(`Receipt confirmed for ${updated.sample_code}. Status transitioned to RECEIVED.`);
      setTimeout(() => {
        navigate(`/lims/samples/${selectedSampleId}`);
        showNextStep({
          title: 'Sample received',
          message: `Receipt confirmed for ${updated.sample_code}. Its status is now RECEIVED.`,
          next: 'On this sample page, click Configure Tests to choose the tests, then Cut Specimens.',
          nextLabel: 'OK',
        });
      }, 1200);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to log sample receipt in database.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <LIMSLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
          <Link to="/lims/samples" className="hover:text-industrial-orange transition-colors flex items-center gap-1.5">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Sample Registry</span>
          </Link>
          <span className="text-slate-300 dark:text-charcoal-700">/</span>
          <span className="text-charcoal-900 dark:text-white font-semibold">Intake Verification</span>
        </nav>

        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-9 shadow-xs dark:shadow-xl transition-colors">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-6 mb-7">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/30 text-teal-800 dark:text-teal-300 text-[11px] font-mono font-semibold tracking-wider uppercase mb-2.5">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Sample Chain-of-Custody Intake</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Physical Sample Intake &amp; Verification
            </h1>
            <p className="text-xs sm:text-sm font-sans text-slate-500 dark:text-slate-400 mt-1.5 max-w-2xl leading-relaxed">
              Log arrival condition, verify packaging moisture seals, and register sample into the physical laboratory tracking system.
            </p>
          </div>

          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-mono flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-6 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-mono flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400 font-mono text-xs gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#D75D36]" />
              <span>Loading Samples Awaiting Intake...</span>
            </div>
          ) : samples.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-600">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Receiving Dock Queue is Clear</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                  All physical refractory shipments have completed intake verification, packaging inspection, and moisture checks.
                </p>
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/lims/samples/new')}
                  className="px-4 py-2 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  + Register New Sample Shipment
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <form onSubmit={handleSubmit} className="space-y-6 font-sans">
              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wide mb-1 text-xs">
                  Select Sample for Intake *
                </label>
                <p className="text-[11px] text-slate-500 mb-2">
                  Select the physical brick pallet delivered to the laboratory receiving dock:
                </p>
                <ThemedNativeSelect
                  value={selectedSampleId}
                  onChange={(e) => setSelectedSampleId(e.target.value)}
                  className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl px-3.5 text-xs sm:text-sm text-slate-900 font-medium focus:ring-2 focus:ring-orange-500/40 focus:border-[#D75D36] cursor-pointer"
                >
                  {samples.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.sample_code} — Batch Lot #{s.lot_number} ({s.material_name})
                    </option>
                  ))}
                </ThemedNativeSelect>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wide mb-1 text-xs">
                    Packaging Condition *
                  </label>
                  <ThemedNativeSelect
                    value={packagingCondition}
                    onChange={(e) => setPackagingCondition(e.target.value)}
                    className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl px-3 text-xs sm:text-sm text-slate-900 font-medium focus:ring-2 focus:ring-orange-500/40 focus:border-[#D75D36] cursor-pointer"
                  >
                    <option value="INTACT">Intact / Undamaged</option>
                    <option value="DAMAGED_CRUSHED">Damaged in Transit (Broken / Crushed)</option>
                  </ThemedNativeSelect>
                  <p className="text-[10px] text-slate-500 mt-1">Verifies wooden pallet &amp; brick corners are uncrushed</p>
                </div>

                <div>
                  <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/50 h-full cursor-pointer">
                    <input
                      type="checkbox"
                      checked={moistureBarrierIntact}
                      onChange={(e) => setMoistureBarrierIntact(e.target.checked)}
                      className="w-4 h-4 rounded text-[#D75D36] accent-[#D75D36] mt-0.5"
                    />
                    <div>
                      <span className="text-slate-900 font-semibold text-xs block">
                        Moisture Barrier Intact
                      </span>
                      <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">
                        Waterproof plastic wrap is sealed &amp; dry (critical for castables/LCC)
                      </span>
                    </div>
                  </label>
                </div>

                <div>
                  <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/50 h-full cursor-pointer">
                    <input
                      type="checkbox"
                      checked={heatNumbersVerified}
                      onChange={(e) => setHeatNumbersVerified(e.target.checked)}
                      className="w-4 h-4 rounded text-[#D75D36] accent-[#D75D36] mt-0.5"
                    />
                    <div>
                      <span className="text-slate-900 font-semibold text-xs block">
                        Heat Numbers Verified
                      </span>
                      <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">
                        Paint stamps on physical bricks match supplier delivery manifest
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wide mb-1.5 text-xs">
                  Arrival Inspection Remarks
                </label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Record pallet numbers, seal integrity, visual brick surface condition..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs sm:text-sm text-slate-900 focus:ring-2 focus:ring-orange-500/40 focus:border-[#D75D36] resize-none"
                />
              </div>

              <div className="pt-5 border-t border-slate-200 flex justify-end gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate('/lims/samples')}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-[#D75D36] hover:bg-[#BE4D29] text-white font-bold flex items-center gap-2 shadow-sm transition-all active:scale-[0.98] text-xs"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Logging Intake...</span>
                    </>
                  ) : (
                    <span>Confirm Intake & Update Status</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
        </div>

        {/* Recently Inspected & Processed Log */}
        {inspectedSamples.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Recently Received &amp; Inspected Shipments ({inspectedSamples.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Physical samples that have successfully completed receiving dock inspection and entered specimen preparation.
              </p>
            </div>
            <div className="accent-rule" />

            <div className="overflow-x-auto -mx-6 px-6 sm:mx-0 sm:px-0">
              <table className="w-full text-left border-collapse text-sm min-w-[640px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Sample / Pallet</th>
                    <th className="py-3 px-4">Material Grade</th>
                    <th className="py-3 px-4">Production Lot</th>
                    <th className="py-3 px-4">Intake Inspection</th>
                    <th className="py-3 px-4">Current Status</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inspectedSamples.slice((recentPage - 1) * 10, recentPage * 10).map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#B84522]">
                        {s.sample_code} {s.crc_code ? `(${s.crc_code})` : ''}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800 text-xs whitespace-nowrap">{s.material_name}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                        {s.lot_number?.toString().toLowerCase().startsWith('lot') ? s.lot_number : `Lot #${s.lot_number}`}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Intact &amp; Verified
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                          {String(s.status || '').replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => navigate(`/lims/samples/${s.id}`)}
                          className="px-3.5 py-1.5 rounded-lg border border-slate-300 hover:border-[#D75D36] hover:text-[#D75D36] text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shadow-xs"
                        >
                          View Specimen Cuts →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <TablePagination
                currentPage={recentPage}
                totalItems={inspectedSamples.length}
                pageSize={10}
                onPageChange={setRecentPage}
              />
            </div>
          </div>
        )}
      </div>
    </LIMSLayout>
  );
};
