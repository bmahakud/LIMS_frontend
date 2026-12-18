import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Loader2,
  Eye,
  Plus,
  ArrowRight,
  FileCheck2,
  Calculator,
  ClipboardCheck,
  FileText,
  Package,
  FlaskConical,
  Activity,
  Building2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import { LIMSLayout } from './lims/LIMSLayout';
import { TablePagination } from '../components/common/TablePagination';

const STATUS_BADGE: Record<string, string> = {
  REGISTERED: 'bg-slate-100 text-slate-700 border-slate-200',
  DISPATCHED: 'bg-violet-50 text-violet-700 border-violet-200',
  RECEIVED: 'bg-sky-50 text-sky-700 border-sky-200',
  HELD_DAMAGED: 'bg-rose-50 text-rose-700 border-rose-200',
  PREPARATION: 'bg-amber-50 text-amber-700 border-amber-200',
  TESTING: 'bg-[#FFF4F0] text-[#B84522] border-[#FBD8CC]',
  QA_REVIEW: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  REPORT_ISSUED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  STORED: 'bg-slate-100 text-slate-600 border-slate-200',
  DISPOSED: 'bg-slate-100 text-slate-500 border-slate-200',
};

const STATUS_LABEL: Record<string, string> = {
  REGISTERED: 'Registered',
  DISPATCHED: 'In Transit',
  RECEIVED: 'Received',
  HELD_DAMAGED: 'Held — Damaged',
  PREPARATION: 'Preparation',
  TESTING: 'Testing',
  QA_REVIEW: 'QA Review',
  REPORT_ISSUED: 'Report Issued',
  STORED: 'Stored',
  DISPOSED: 'Disposed',
};

// Two-series monthly chart colours (validated for colour-blind separation and contrast on white).
const SERIES_SAMPLES = '#257de0';
const SERIES_CERTS = '#D75D36';

const MonthlyTrendChart: React.FC<{ months: any[] }> = ({ months }) => {
  const [hover, setHover] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const max = Math.max(1, ...months.map((m) => Math.max(m.samples_registered || 0, m.certificates_issued || 0)));
  const ticks = max <= 4 ? Array.from({ length: max + 1 }, (_, i) => i) : [0, Math.round(max / 2), max];
  const H = 160;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: SERIES_SAMPLES }} /> Samples registered
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: SERIES_CERTS }} /> Certificates issued
          </span>
        </div>
        <button
          onClick={() => setShowTable((v) => !v)}
          className="text-xs font-semibold text-[#D75D36] hover:text-[#BE4D29] hover:underline"
        >
          {showTable ? 'Show chart' : 'Show table'}
        </button>
      </div>

      {showTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-200">
                <th className="py-2 pr-4 font-semibold">Month</th>
                <th className="py-2 pr-4 font-semibold">Samples Registered</th>
                <th className="py-2 pr-4 font-semibold">Certificates Issued</th>
                <th className="py-2 pr-4 font-semibold">Average TAT</th>
                <th className="py-2 pr-4 font-semibold">QA Decisions</th>
                <th className="py-2 pr-4 font-semibold">Rejection Rate</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m: any) => (
                <tr key={m.month} className="border-b border-slate-100 text-slate-800">
                  <td className="py-2 pr-4 font-semibold">{m.label}</td>
                  <td className="py-2 pr-4 tabular-nums">{m.samples_registered}</td>
                  <td className="py-2 pr-4 tabular-nums">{m.certificates_issued}</td>
                  <td className="py-2 pr-4 tabular-nums">{m.average_tat_days == null ? '—' : `${m.average_tat_days}d`}</td>
                  <td className="py-2 pr-4 tabular-nums">{m.decisions}</td>
                  <td className="py-2 pr-4 tabular-nums">{m.rejection_rate_pct == null ? '—' : `${m.rejection_rate_pct}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex gap-2">
          {/* y axis */}
          <div className="relative w-6 shrink-0 text-[10px] text-slate-400 tabular-nums" style={{ height: H }}>
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: H - (t / max) * H }}>
                {t}
              </span>
            ))}
          </div>
          <div className="flex-1 min-w-0">
            <div className="relative" style={{ height: H }}>
              {ticks.map((t) => (
                <div key={t} className="absolute inset-x-0 border-t border-slate-100" style={{ top: H - (t / max) * H }} />
              ))}
              <div className="absolute inset-0 flex items-end">
                {months.map((m: any, i: number) => (
                  <div
                    key={m.month}
                    className={`relative flex-1 h-full flex items-end justify-center gap-[2px] cursor-default rounded-md ${hover === i ? 'bg-slate-50' : ''}`}
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                  >
                    <div
                      className="w-3.5 sm:w-5 rounded-t"
                      style={{ height: `${((m.samples_registered || 0) / max) * 100}%`, background: SERIES_SAMPLES, minHeight: m.samples_registered ? 3 : 0 }}
                    />
                    <div
                      className="w-3.5 sm:w-5 rounded-t"
                      style={{ height: `${((m.certificates_issued || 0) / max) * 100}%`, background: SERIES_CERTS, minHeight: m.certificates_issued ? 3 : 0 }}
                    />
                    {hover === i && (
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-10 w-44 rounded-lg bg-white border border-slate-200 shadow-lg p-2.5 text-[11px] text-slate-700 space-y-1 pointer-events-none">
                        <p className="font-bold text-slate-900">{m.label}</p>
                        <p className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm" style={{ background: SERIES_SAMPLES }} />Samples</span>
                          <span className="font-semibold tabular-nums">{m.samples_registered}</span>
                        </p>
                        <p className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm" style={{ background: SERIES_CERTS }} />Certificates</span>
                          <span className="font-semibold tabular-nums">{m.certificates_issued}</span>
                        </p>
                        <p className="flex justify-between gap-2"><span>Average TAT</span><span className="font-semibold tabular-nums">{m.average_tat_days == null ? '—' : `${m.average_tat_days}d`}</span></p>
                        <p className="flex justify-between gap-2"><span>Rejection rate</span><span className="font-semibold tabular-nums">{m.rejection_rate_pct == null ? '—' : `${m.rejection_rate_pct}%`}</span></p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex mt-1.5 border-t border-slate-200 pt-1.5">
              {months.map((m: any) => (
                <span key={m.month} className="flex-1 text-center text-[11px] text-slate-500 font-medium">
                  {m.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const LabDashboard: React.FC = () => {
  const { user, activeMembership } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<any>(null);
  const [recentSamples, setRecentSamples] = useState<any[]>([]);
  const [recentPage, setRecentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      setIsLoading(true);
      try {
        const facilityParam = activeMembership?.facility_id
          ? `?facility_id=${activeMembership.facility_id}`
          : '';
        const [statsData, samplesData] = await Promise.all([
          apiClient.request<any>(`/api/v1/laboratory/dashboard/stats/${facilityParam}`),
          apiClient.request<any>('/api/v1/samples/samples/'),
        ]);
        setStats(statsData);
        setRecentSamples(samplesData.results || samplesData || []);
      } catch {
        setStats(null);
        setRecentSamples([]);
      } finally {
        setIsLoading(false);
      }
    };
    if (activeMembership) {
      loadDashboard();
    } else {
      setIsLoading(false);
    }
  }, [activeMembership]);

  if (!activeMembership || !user?.memberships || user.memberships.length === 0) {
    return (
      <LIMSLayout>
        <div className="max-w-lg mx-auto py-16 text-center space-y-4 bg-white rounded-xl border border-slate-200 p-8 shadow-sm">
          <div className="w-12 h-12 mx-auto rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            No Active Laboratory Access Assigned
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your account ({user?.email}) does not currently hold an active facility membership. Contact your Super Administrator to assign a role.
          </p>
        </div>
      </LIMSLayout>
    );
  }

  const roleType = activeMembership.role.role_type;
  const facilityName = activeMembership.facility_name || 'Refractory Testing Lab';

  return (
    <LIMSLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Executive Header Banner with Danieli Refractory Accent */}
        <div className="bg-gradient-to-r from-white via-white to-[#FFF4F0]/40 rounded-xl border border-slate-200 border-l-4 border-l-[#D75D36] shadow-xs p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#FFF4F0] border border-[#FBD8CC] text-[#B84522] text-xs font-semibold mb-2 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D75D36]" />
              <span>{activeMembership.role.name}</span>
              <span className="text-slate-300">•</span>
              <span>{facilityName}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Welcome, {user?.first_name} {user?.last_name}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Real-time laboratory testing operations, sample tracking, and quality release.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {['SUPER_ADMIN', 'LAB_MANAGER', 'SAMPLE_CLERK', 'INSPECTOR'].includes(roleType) && (
              <button
                onClick={() => navigate('/lims/samples/new')}
                className="h-10 px-5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-xs hover:shadow transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Register Sample</span>
              </button>
            )}
            <button
              onClick={() => navigate('/lims/receipt')}
              className="h-10 px-4 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-2xs transition-colors"
            >
              <FileCheck2 className="w-4 h-4 text-slate-500" />
              <span>Intake Receipt</span>
            </button>
          </div>
        </div>

        {/* Executive Metric Cards (4 Key Operational Indicators) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Total Samples */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Samples
              </span>
              <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold text-slate-900 tabular-nums">
                {isLoading ? '—' : stats?.samples?.total ?? 0}
              </p>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">Enrolled laboratory records</p>
            </div>
          </div>

          {/* 2. In Testing & Preparation */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:border-[#FBD8CC] hover:shadow-sm transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                In Testing &amp; Prep
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#FFF4F0] text-[#D75D36] flex items-center justify-center">
                <FlaskConical className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold text-[#D75D36] tabular-nums">
                {isLoading ? '—' : stats?.samples?.in_testing ?? 0}
              </p>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">Physical &amp; thermal tests</p>
            </div>
          </div>

          {/* 3. Pending Quality Approval */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:border-amber-200 hover:shadow-sm transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pending QA Review
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <ClipboardCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold text-amber-600 tabular-nums">
                {isLoading ? '—' : stats?.role_stats?.decisions_pending_approver ?? 0}
              </p>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">Awaiting signatory release</p>
            </div>
          </div>

          {/* 4. Certificates Issued */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:border-emerald-200 hover:shadow-sm transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Certificates Issued
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <FileCheck2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-bold text-emerald-700 tabular-nums">
                {isLoading ? '—' : stats?.quality?.reports_issued ?? 0}
              </p>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">Approved test certificates</p>
            </div>
          </div>
        </div>

        {/* Two-Column Operational Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Panel: Operational Workflow Pipeline */}
          <div className="lg:col-span-4 flex min-w-0">
            <div className="flex-1 min-w-0 bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#D75D36]">
                  Testing Operations
                </span>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight mt-0.5">
                  Workflow Pipeline
                </h2>
                <div className="accent-rule mt-3" />
              </div>

              <p className="text-xs text-slate-500">
                Standard 5-stage laboratory execution from sample arrival to certified report release.
              </p>

              <div className="space-y-2 pt-1">
                {[
                  { stage: '1', title: 'Intake & Inspection', desc: 'Awaiting or received', count: (stats?.samples?.awaiting_receipt ?? 0) + (stats?.samples?.received ?? 0), path: '/lims/receipt' },
                  { stage: '2', title: 'Work Order Dispatch', desc: 'Open work orders', count: stats?.work_orders?.active ?? 0, path: '/lims/work-orders' },
                  { stage: '3', title: 'Instrumental Testing', desc: 'Preparation & testing', count: stats?.samples?.in_testing ?? 0, path: '/lims/results' },
                  { stage: '4', title: 'QA Review & Approval', desc: 'Awaiting sign-off', count: stats?.role_stats?.decisions_pending_approver ?? 0, path: '/lims/qa-review' },
                  { stage: '5', title: 'Certificate Issuance', desc: 'Issued so far', count: stats?.quality?.reports_issued ?? 0, path: '/lims/reports' },
                ].map((step) => (
                  <div
                    key={step.stage}
                    onClick={() => navigate(step.path)}
                    className="group p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-white hover:border-[#D75D36]/40 hover:shadow-xs transition-all flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-white border border-slate-200 group-hover:border-[#FBD8CC] group-hover:bg-[#FFF4F0] text-slate-700 group-hover:text-[#D75D36] text-xs font-bold flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                        {step.stage}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 group-hover:text-[#D75D36] transition-colors truncate">
                          {step.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{step.desc}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white border border-slate-200 text-slate-700 tabular-nums shadow-2xs group-hover:border-slate-300">
                        {step.count}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#D75D36] transition-colors" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Panel: Live Recent Samples Table */}
          <div className="lg:col-span-8 min-w-0 bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4 flex flex-col">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#D75D36]">
                  Live Sample Queue
                </span>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight mt-0.5">
                  Recent Laboratory Samples
                </h2>
              </div>
              <button
                onClick={() => navigate('/lims/samples')}
                className="text-xs font-semibold text-[#D75D36] hover:text-[#BE4D29] hover:underline transition-colors inline-flex items-center gap-1"
              >
                <span>View Sample Registry</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="accent-rule" />

            {isLoading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-[#D75D36]" />
                <span className="font-medium">Loading laboratory records...</span>
              </div>
            ) : recentSamples.length === 0 ? (
              <div className="py-14 px-4 text-center">
                <div className="max-w-md mx-auto space-y-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto shadow-2xs">
                    <Package className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      No Samples in the Testing Queue
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      The database is clean. Follow the 8-step workflow in the sidebar, or jump straight into registering your first sample.
                    </p>
                  </div>
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                    <button
                      onClick={() => navigate('/lims/vendors')}
                      className="w-full sm:w-auto h-10 px-4 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
                    >
                      <Building2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Step 1: Onboard Vendor</span>
                    </button>
                    <button
                      onClick={() => navigate('/lims/samples/new')}
                      className="w-full sm:w-auto h-10 px-5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Step 3: Register Sample</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 pr-3">Sample / Project</th>
                      <th className="py-3 px-3">Material &amp; Lot</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 pl-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {recentSamples.slice((recentPage - 1) * 6, recentPage * 6).map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 pr-3 align-middle">
                          <span className="inline-block px-2 py-0.5 rounded bg-[#FFF4F0] border border-[#FBD8CC] text-[#B84522] font-mono text-xs font-semibold break-all">
                            {s.crc_code || s.sample_code}
                          </span>
                          <span className="block text-[11px] text-slate-500 font-mono mt-1">
                            {s.crc_code ? `${s.sample_code} · ` : ''}{s.project_code}
                          </span>
                        </td>
                        <td className="py-3 px-3 align-middle">
                          <span className="font-medium text-slate-900 block text-sm whitespace-nowrap">{s.material_name}</span>
                          <span className="text-[11px] text-slate-500 font-mono">{s.lot_number}</span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap align-middle">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              STATUS_BADGE[s.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {STATUS_LABEL[s.status] || s.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap align-middle">
                          <button
                            onClick={() => navigate(`/lims/samples/${s.id}`)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:border-[#D75D36] hover:text-[#D75D36] text-xs font-medium text-slate-700 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <TablePagination
                  currentPage={recentPage}
                  totalItems={recentSamples.length}
                  pageSize={6}
                  onPageChange={setRecentPage}
                />
              </div>
            )}

            {stats?.samples && (
              <div className="mt-auto pt-4 border-t border-slate-100">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">Samples by stage</p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[
                    { label: 'Awaiting receipt', value: stats.samples.awaiting_receipt },
                    { label: 'Received', value: stats.samples.received },
                    { label: 'In testing', value: stats.samples.in_testing },
                    { label: 'Held / damaged', value: stats.samples.held_damaged },
                    { label: 'Report issued', value: stats.samples.approved },
                    { label: 'Stored', value: stats.samples.archived },
                  ].map((b) => (
                    <div key={b.label} className="rounded-lg bg-slate-50 border border-slate-200/80 px-2.5 py-2 text-center">
                      <p className="text-base font-bold text-slate-900 tabular-nums">{b.value ?? 0}</p>
                      <p className="text-[10px] text-slate-500 font-medium leading-tight">{b.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Phase 3 KPI Analytics: TAT, Rejection Rate, Vendor Scorecards & Instrument Utilisation */}
        {stats && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Card 1: TAT & Rejection Rate */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#D75D36]">
                    Turnaround &amp; Quality KPIs
                  </span>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                    TAT &amp; Rejection Rate
                  </h2>
                </div>
                <div className="w-9 h-9 rounded-lg bg-[#FFF4F0] border border-[#FBD8CC] flex items-center justify-center text-[#D75D36]">
                  <Activity className="w-4 h-4" />
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">Average Turnaround</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                      {stats.turnaround_time?.sla_compliance_pct == null
                        ? 'No data yet'
                        : `${stats.turnaround_time.sla_compliance_pct}% on time`}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
                      {stats.turnaround_time?.average_tat_days == null
                        ? '—'
                        : `${stats.turnaround_time.average_tat_days}d`}
                    </span>
                    <span className="text-xs text-slate-500">
                      {stats.turnaround_time?.average_tat_days == null
                        ? 'No certificate issued yet'
                        : `/ ${stats.turnaround_time?.sla_target_days ?? 7}d SLA target`}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{ width: `${Math.min(100, stats.turnaround_time?.sla_compliance_pct ?? 0)}%` }}
                    />
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-slate-600">QA Rejection Rate</span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {stats.phase3_kpis?.rejected_decisions ?? 0} of {stats.phase3_kpis?.total_decisions ?? 0} decided
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
                      {stats.phase3_kpis?.rejection_rate_pct ?? 0}%
                    </span>
                    <span className="text-xs text-slate-500">Non-conforming lots</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        (stats.phase3_kpis?.rejection_rate_pct ?? 0) > 10 ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.max(4, Math.min(100, stats.phase3_kpis?.rejection_rate_pct ?? 0))}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Vendor Scorecard */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#D75D36]">
                    Supplier Quality
                  </span>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                    Vendor Scorecard
                  </h2>
                </div>
                <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700">
                  <Building2 className="w-4 h-4" />
                </div>
              </div>

              {(stats.phase3_kpis?.vendor_scorecard || []).length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  No vendor samples recorded yet.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {(stats.phase3_kpis?.vendor_scorecard || []).map((v: any, idx: number) => {
                    const pct = Number(v.pass_rate_pct || 0);
                    return (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {v.vendor_name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 border ${
                              pct >= 80
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : pct > 0
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {v.approved_samples}/{v.total_samples} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              pct >= 80 ? 'bg-emerald-500' : pct > 0 ? 'bg-amber-500' : 'bg-slate-400'
                            }`}
                            style={{ width: `${Math.max(pct, 4)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Card 3: Instrument Utilisation */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#D75D36]">
                    Asset Telemetry
                  </span>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                    Instrument Utilisation
                  </h2>
                </div>
                <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700">
                  <FlaskConical className="w-4 h-4" />
                </div>
              </div>

              {(stats.phase3_kpis?.instrument_utilization || []).length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  No instruments registered yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {(stats.phase3_kpis?.instrument_utilization || []).filter((i: any) => i.runs_count > 0).length === 0 && (
                    <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      No test runs recorded on any instrument yet.
                    </div>
                  )}
                  {(stats.phase3_kpis?.instrument_utilization || []).filter((i: any) => i.runs_count > 0).map((inst: any, idx: number) => {
                    const maxRuns = Math.max(
                      1,
                      ...(stats.phase3_kpis?.instrument_utilization || []).map((i: any) => i.runs_count || 0)
                    );
                    const barPct = inst.runs_count > 0 ? Math.round((inst.runs_count / maxRuns) * 100) : 0;
                    return (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-2 py-0.5 rounded bg-[#FFF4F0] border border-[#FBD8CC] text-[#B84522] font-mono text-[11px] font-bold shrink-0">
                              {inst.asset_tag}
                            </span>
                            <span className="text-xs font-semibold text-slate-800 line-clamp-2" title={inst.name}>
                              {inst.name}
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 font-mono text-[11px] font-bold text-slate-700 shrink-0">
                            {inst.runs_count} {inst.runs_count === 1 ? 'run' : 'runs'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#D75D36] rounded-full transition-all"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Phase 3 KPI Trends: monthly TAT, certificates and rejection rate */}
        {stats?.phase3_kpis?.monthly_trends?.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#D75D36]">KPI Trends</span>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">Last 6 Months</h2>
              <p className="text-xs text-slate-500 mt-0.5">Hover a month for turnaround time and rejection rate.</p>
            </div>
            <MonthlyTrendChart months={stats.phase3_kpis.monthly_trends} />
          </div>
        )}
      </div>
    </LIMSLayout>
  );
};
