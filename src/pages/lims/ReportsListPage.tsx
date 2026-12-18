import React, { useState, useEffect } from 'react';
import { FileText, Download, Loader2, CheckCircle2, Ban, X } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { showNextStep } from '../../components/common/Toast';
import { LIMSLayout } from './LIMSLayout';
import { TablePagination } from '../../components/common/TablePagination';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000';

export const ReportsListPage: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [crcReports, setCrcReports] = useState<any[]>([]);
  const [reportPage, setReportPage] = useState(1);
  const [crcPage, setCrcPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const canWithdraw =
    !!(user as any)?.is_superuser ||
    !!user?.memberships?.some(
      (m) => m.is_active && ['SUPER_ADMIN', 'QA_REVIEWER', 'AUTHORIZED_APPROVER'].includes(m.role.role_type)
    );
  const [withdrawTarget, setWithdrawTarget] = useState<any>(null);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawPassword, setWithdrawPassword] = useState('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!withdrawTarget) return;
    if (withdrawReason.trim().length < 10) {
      setWithdrawError('Please give a reason of at least 10 characters.');
      return;
    }
    if (!withdrawPassword) {
      setWithdrawError('Enter your login password to sign the withdrawal.');
      return;
    }
    setIsWithdrawing(true);
    setWithdrawError(null);
    try {
      await apiClient.request(`/api/v1/reports/reports/${withdrawTarget.id}/withdraw/`, {
        method: 'POST',
        body: JSON.stringify({ reason: withdrawReason.trim(), signature_password: withdrawPassword }),
      });
      const num = withdrawTarget.report_number;
      setWithdrawTarget(null);
      setWithdrawReason('');
      setWithdrawPassword('');
      setReloadKey((k) => k + 1);
      showNextStep({
        title: 'Certificate withdrawn',
        message: `${num} is now marked WITHDRAWN. The vendor can no longer download it, and QA, approvers and the vendor have been notified.`,
        next: 'To issue a corrected certificate, open the sample and click Initiate Linked Retest, then test and approve the retest sample.',
        nextLabel: 'Go to Sample Registry',
        nextPath: '/lims/samples',
      });
    } catch (err) {
      setWithdrawError(err instanceof ApiError ? err.message : 'Could not withdraw the certificate.');
    } finally {
      setIsWithdrawing(false);
    }
  };

  useEffect(() => {
    const fetchAll = async () => {
      setIsLoading(true);
      try {
        const [indData, crcData] = await Promise.all([
          apiClient.request<any>('/api/v1/reports/reports/'),
          apiClient.request<any>('/api/v1/reports/crc/'),
        ]);
        setReports(indData.results || indData || []);
        setCrcReports(crcData.results || crcData || []);
      } catch {
        setReports([]);
        setCrcReports([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAll();
  }, [reloadKey]);

  const downloadPdf = (type: 'reports' | 'crc', id: string) => {
    window.open(`${API_BASE_URL}/api/v1/reports/${type}/${id}/pdf/`, '_blank');
  };

  return (
    <LIMSLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#D75D36]">
            ISO/IEC 17025 Accredited Archive
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-1">
            CRC Certificates &amp; Test Reports
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Official signed Ceramics Research Centre (CRC) certificates with immutable SHA-256 verification seals.
          </p>
        </div>

        {/* Individual Sample Certificates */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Individual Sample Certificates ({reports.length})
            </h2>
            <div className="accent-rule mt-2" />
          </div>

          {isLoading ? (
            <div className="py-16 flex flex-col items-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#D75D36]" />
              <span>Loading certificates...</span>
            </div>
          ) : reports.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No signed certificates released yet. Approve verified results under <strong>QA &amp; Approval</strong> to issue a certificate.
            </p>
          ) : (
            <div className="overflow-x-auto -mx-6 px-6 sm:mx-0 sm:px-0">
              <table className="w-full text-left border-collapse text-sm min-w-[680px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Certificate No. / Sample</th>
                    <th className="py-3 px-4">Outcome</th>
                    <th className="py-3 px-4">Approver</th>
                    <th className="py-3 px-4">Seal</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reports.slice((reportPage - 1) * 10, reportPage * 10).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4">
                        <span className="block font-mono text-xs font-semibold text-[#B84522]">{r.report_number}</span>
                        <span className="block font-mono text-[11px] text-slate-500 mt-0.5">
                          {r.sample_code} {r.crc_code ? `(${r.crc_code})` : ''}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {r.outcome ? (
                          <span
                            title={r.outcome_label || r.outcome}
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              r.outcome === 'APPROVED_SPEC'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : r.outcome === 'APPROVED_DEVIATION'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}
                          >
                            {({ APPROVED_SPEC: 'According to Spec', APPROVED_DEVIATION: 'Deviation Accepted', NOT_APPROVED: 'Not Approved' } as Record<string, string>)[r.outcome] || r.outcome_label || r.outcome}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-sm text-slate-800 whitespace-nowrap">{r.issued_by_name || '—'}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                        {r.sha256_hash ? <span title={r.sha256_hash}>{`${r.sha256_hash.slice(0, 8)}…`}</span> : '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        {r.status === 'WITHDRAWN' ? (
                          <span
                            title={`Withdrawn${r.withdrawn_by_name ? ` by ${r.withdrawn_by_name}` : ''}${r.withdrawn_at ? ` on ${new Date(r.withdrawn_at).toLocaleString()}` : ''}: ${r.withdrawal_reason || ''}`}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 cursor-help"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            WITHDRAWN
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {r.status}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex flex-col items-stretch gap-1.5">
                          {canWithdraw && r.status === 'ISSUED' && (
                            <button
                              onClick={() => {
                                setWithdrawTarget(r);
                                setWithdrawReason('');
                                setWithdrawPassword('');
                                setWithdrawError(null);
                              }}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors"
                              title="Withdraw this certificate (requires a reason and your e-signature)"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              Withdraw
                            </button>
                          )}
                          <button
                            onClick={() => downloadPdf('reports', r.id)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-semibold transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <TablePagination
                currentPage={reportPage}
                totalItems={reports.length}
                pageSize={10}
                onPageChange={setReportPage}
              />
            </div>
          )}
        </div>

        {/* Consolidated Multi-Sample CRC Certificates */}
        {crcReports.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Consolidated Multi-Sample CRC Reports ({crcReports.length})
              </h2>
              <div className="accent-rule mt-2" />
            </div>

            <div className="overflow-x-auto -mx-6 px-6 sm:mx-0 sm:px-0">
              <table className="w-full text-left border-collapse text-sm min-w-[640px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">CRC Number</th>
                    <th className="py-3 px-4">Project</th>
                    <th className="py-3 px-4">Approved By</th>
                    <th className="py-3 px-4">SHA-256 Seal</th>
                    <th className="py-3 px-4 text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {crcReports.slice((crcPage - 1) * 10, crcPage * 10).map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#B84522]">{c.crc_number}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-800">{c.project_code}</td>
                      <td className="py-3.5 px-4 text-slate-800">{c.approved_by_name || '—'}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                        {c.sha256_hash ? `${c.sha256_hash.slice(0, 16)}…` : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => downloadPdf('crc', c.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-semibold transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Download CRC PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <TablePagination
                currentPage={crcPage}
                totalItems={crcReports.length}
                pageSize={10}
                onPageChange={setCrcPage}
              />
            </div>
          </div>
        )}
        {withdrawTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={handleWithdraw} className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                    <Ban className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Withdraw Certificate</h3>
                    <p className="text-xs text-slate-500 mt-0.5 font-mono">
                      {withdrawTarget.report_number} • {withdrawTarget.sample_code}
                    </p>
                  </div>
                </div>
                <button type="button" onClick={() => setWithdrawTarget(null)} className="text-slate-400 hover:text-slate-700" title="Close">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                The certificate is <strong>not deleted</strong>. It stays in the archive marked WITHDRAWN, with your reason and
                signature, and the vendor can no longer download it. QA, approvers and the vendor are notified. This cannot be undone.
              </p>
              {withdrawError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">{withdrawError}</div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for withdrawal *</label>
                <textarea
                  rows={3}
                  value={withdrawReason}
                  onChange={(e) => setWithdrawReason(e.target.value)}
                  placeholder="e.g. Issued against the wrong DC specification set"
                  className="w-full p-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">E-Signature: your login password *</label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={withdrawPassword}
                  onChange={(e) => setWithdrawPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setWithdrawTarget(null)} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100">
                  Cancel
                </button>
                <button type="submit" disabled={isWithdrawing} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50">
                  {isWithdrawing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ban className="w-4 h-4" />}
                  <span>Sign &amp; Withdraw</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </LIMSLayout>
  );
};
