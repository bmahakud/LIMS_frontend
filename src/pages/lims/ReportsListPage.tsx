import React, { useState, useEffect } from 'react';
import { FileText, Download, Loader2, CheckCircle2 } from 'lucide-react';
import { apiClient } from '../../api/client';
import { LIMSLayout } from './LIMSLayout';
import { TablePagination } from '../../components/common/TablePagination';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000';

export const ReportsListPage: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [crcReports, setCrcReports] = useState<any[]>([]);
  const [reportPage, setReportPage] = useState(1);
  const [crcPage, setCrcPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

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
  }, []);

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
                    <th className="py-3 px-4">Certificate No.</th>
                    <th className="py-3 px-4">Sample / CRC</th>
                    <th className="py-3 px-4">Authorized Approver</th>
                    <th className="py-3 px-4">SHA-256 Seal</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reports.slice((reportPage - 1) * 10, reportPage * 10).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#B84522]">{r.report_number}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-800">
                        {r.sample_code} {r.crc_code ? `(${r.crc_code})` : ''}
                      </td>
                      <td className="py-3.5 px-4 text-slate-800">{r.issued_by_name || '—'}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                        {r.sha256_hash ? `${r.sha256_hash.slice(0, 16)}…` : '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => downloadPdf('reports', r.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-semibold transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </button>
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
      </div>
    </LIMSLayout>
  );
};
