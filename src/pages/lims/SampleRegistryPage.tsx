import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Plus,
  Filter,
  Loader2,
  Eye,
  QrCode,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { fetchAllPages } from '../../api/fetchAllPages';
import { LIMSLayout } from './LIMSLayout';
import { TablePagination } from '../../components/common/TablePagination';
import { ThemedNativeSelect } from '../../components/common/ThemedSelect';
import { useToastMessage } from '../../components/common/Toast';

export const SampleRegistryPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [samples, setSamples] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('lookup') || '');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [lookupError, setLookupError] = useState('');
  useToastMessage(lookupError, 'error');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  useEffect(() => {
    fetchSamples();
  }, []);

  const fetchSamples = async () => {
    setIsLoading(true);
    try {
      const data = await fetchAllPages('/api/v1/samples/samples/');
      setSamples(data || []);
    } catch {
      setSamples([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDirectLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = searchQuery.trim();
    if (!code) return;
    setLookupError('');
    try {
      const found = await apiClient.request<any>(
        `/api/v1/samples/samples/lookup/?code=${encodeURIComponent(code)}`
      );
      if (found?.id) {
        navigate(`/lims/samples/${found.id}`);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setLookupError(`No exact QR / CRC / Sample Code match for "${code}". Showing filtered table below.`);
      }
    }
  };

  const filteredSamples = samples.filter((s) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      s.sample_code?.toLowerCase().includes(q) ||
      s.crc_code?.toLowerCase().includes(q) ||
      s.qr_code_token?.toLowerCase().includes(q) ||
      s.lot_number?.toLowerCase().includes(q) ||
      s.material_name?.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const renderStatus = (status: string) => {
    if (status === 'REPORT_ISSUED' || status === 'STORED' || status === 'APPROVED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {status.replace(/_/g, ' ')}
        </span>
      );
    }
    if (status === 'HELD_DAMAGED' || status === 'REJECTED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          <AlertTriangle className="w-3.5 h-3.5" />
          {status.replace(/_/g, ' ')}
        </span>
      );
    }
    if (status === 'QA_REVIEW' || status === 'PREPARATION') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          {status.replace(/_/g, ' ')}
        </span>
      );
    }
    if (status === 'TESTING' || status === 'IN_TESTING') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FFF4F0] text-[#B84522] border border-[#FBD8CC]">
          {status.replace(/_/g, ' ')}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
        {status.replace(/_/g, ' ')}
      </span>
    );
  };

  return (
    <LIMSLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#D75D36]">
              Laboratory Chain of Custody
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-1">
              Sample Registry
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Track refractory samples by Sample Code, CRC Code, or QR scan token.
            </p>
          </div>
          <button
            onClick={() => navigate('/lims/samples/new')}
            className="h-11 px-5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-colors self-start sm:self-center"
          >
            <Plus className="w-4 h-4" />
            <span>Register Sample</span>
          </button>
        </div>

        {/* Search, QR Lookup & Status Filter */}
        <form
          onSubmit={handleDirectLookup}
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                  setLookupError('');
                }}
                placeholder="Scan QR token or type Sample Code, CRC Code (e.g. 87563), Lot..."
                className="w-full h-11 pl-10 pr-4 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#D75D36] focus:ring-2 focus:ring-[#D75D36]/20"
              />
            </div>

            <div className="md:col-span-3 relative">
              <Filter className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <ThemedNativeSelect
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-11 pl-10 pr-4 rounded-lg bg-white border border-slate-300 text-sm font-medium text-slate-800 focus:outline-none focus:border-[#D75D36] focus:ring-2 focus:ring-[#D75D36]/20"
              >
                <option value="ALL">All Statuses ({samples.length})</option>
                <option value="REGISTERED">Registered</option>
                <option value="RECEIVED">Received</option>
                <option value="PREPARATION">Preparation</option>
                <option value="TESTING">Active Testing</option>
                <option value="QA_REVIEW">QA Review</option>
                <option value="HELD_DAMAGED">Held (Damaged)</option>
                <option value="REPORT_ISSUED">Report Issued</option>
              </ThemedNativeSelect>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full h-11 px-4 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <QrCode className="w-4 h-4 text-[#D75D36]" />
                <span>Lookup</span>
              </button>
            </div>
          </div>

          {lookupError && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {lookupError}
            </p>
          )}
        </form>

        {/* Samples Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-sm text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#D75D36]" />
              <span>Loading samples...</span>
            </div>
          ) : filteredSamples.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500 space-y-3">
              <p className="font-semibold text-slate-900">No matching samples found.</p>
              <button
                onClick={() => navigate('/lims/samples/new')}
                className="px-4 py-2 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-semibold transition-colors"
              >
                Register New Sample
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[720px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Lab ID (CRC) &amp; Pallet</th>
                    <th className="py-3.5 px-5">Material Quality &amp; Kiln Lot</th>
                    <th className="py-3.5 px-5">Campaign</th>
                    <th className="py-3.5 px-4">Units</th>
                    <th className="py-3.5 px-4">Specimens</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredSamples.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((sample) => (
                    <tr
                      key={sample.id}
                      onClick={() => navigate(`/lims/samples/${sample.id}`)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-400 font-sans font-bold">CRC:</span>
                          {sample.crc_code ? (
                            <span className="inline-block px-2 py-0.5 rounded bg-[#FFF4F0] border border-[#FBD8CC] text-[#B84522] font-mono text-xs font-semibold">
                              {sample.crc_code}
                            </span>
                          ) : (
                            <span
                              className="inline-block px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-500 text-xs font-medium"
                              title={['REGISTERED', 'DISPATCHED'].includes(sample.status) ? 'The CRC code is assigned when the sample is received at intake.' : 'This sample was received before CRC codes were assigned at intake.'}
                            >
                              {['REGISTERED', 'DISPATCHED'].includes(sample.status) ? 'Assigned at intake' : 'Not assigned'}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-1 font-mono flex items-center gap-1">
                          <span className="text-[10px] text-slate-400 font-sans">Pallet:</span>
                          <span className="font-semibold text-slate-800">{sample.sample_code}</span>
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <div className="text-sm font-semibold text-slate-900 whitespace-nowrap">{sample.material_name}</div>
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                          <span className="text-[10px] text-slate-400 font-sans">Batch (Lot):</span>
                          <span className="font-mono text-slate-700">{sample.lot_number}</span>
                        </div>
                      </td>
                      <td className="py-4 px-5 font-mono text-xs text-slate-600">
                        {sample.project_code}
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-800 tabular-nums">
                        {sample.quantity_bricks}
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600 tabular-nums">
                        {sample.specimens ? sample.specimens.length : 0} cut
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        {renderStatus(sample.status)}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-[#D75D36] hover:text-[#D75D36]">
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <TablePagination
                currentPage={currentPage}
                totalItems={filteredSamples.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </div>
      </div>
    </LIMSLayout>
  );
};
