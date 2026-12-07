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

const STATUS_BADGE: Record<string, string> = {
  REGISTERED: 'bg-slate-100 text-slate-700 border-slate-200',
  RECEIVED: 'bg-sky-50 text-sky-700 border-sky-200',
  IN_PREPARATION: 'bg-amber-50 text-amber-700 border-amber-200',
  IN_TESTING: 'bg-[#FFF4F0] text-[#B84522] border-[#FBD8CC]',
  PENDING_REVIEW: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REPORTED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const LabDashboard: React.FC = () => {
  const { user, activeMembership } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<any>(null);
  const [recentSamples, setRecentSamples] = useState<any[]>([]);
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
          apiClient.request<any>('/api/v1/samples/samples/?limit=8'),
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Operational Workflow Pipeline */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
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
                  { stage: '1', title: 'Intake & Inspection', desc: 'Condition verified & barcoded', count: stats?.samples?.total ?? 0, path: '/lims/receipt' },
                  { stage: '2', title: 'Work Order Dispatch', desc: 'Assigned to physical/thermal bay', count: stats?.work_orders?.in_progress ?? 0, path: '/lims/work-orders' },
                  { stage: '3', title: 'Instrumental Testing', desc: 'Physical, mechanical & chemical runs', count: stats?.samples?.in_testing ?? 0, path: '/lims/results' },
                  { stage: '4', title: 'Quality Review & Approval', desc: 'Verified against Danieli standards', count: stats?.role_stats?.decisions_pending_approver ?? 0, path: '/lims/qa-review' },
                  { stage: '5', title: 'Certificate Issuance', desc: 'Official ISO/IEC 17025 test report', count: stats?.quality?.reports_issued ?? 0, path: '/lims/reports' },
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
          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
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
              <div className="overflow-x-auto -mx-6 px-6 sm:mx-0 sm:px-0">
                <table className="w-full text-left border-collapse min-w-[540px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 pr-4">CRC / Sample</th>
                      <th className="py-3 px-4">Lot &amp; Quality</th>
                      <th className="py-3 px-4">Project</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 pl-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {recentSamples.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <span className="inline-block px-2.5 py-0.5 rounded bg-[#FFF4F0] border border-[#FBD8CC] text-[#B84522] font-mono text-xs font-semibold">
                            {s.crc_code || s.sample_code}
                          </span>
                          {s.crc_code && (
                            <span className="block text-xs text-slate-400 font-mono mt-0.5">
                              {s.sample_code}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-slate-900 block">{s.material_name}</span>
                          <span className="text-xs text-slate-500">{s.lot_number}</span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                          {s.project_code}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              STATUS_BADGE[s.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {s.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 pl-4 text-right whitespace-nowrap">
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
              </div>
            )}
          </div>
        </div>

        {/* Phase 3 KPI Analytics: TAT, Rejection Rate, Vendor Scorecards & Instrument Utilisation */}
        {stats && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#D75D36]">
                  Turnaround &amp; Quality KPIs
                </span>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  TAT &amp; Rejection Rate
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Avg TAT</p>
                  <p className="text-xl font-bold text-slate-900 mt-1">
                    {stats.turnaround_time?.average_tat_days ?? 0}d
                  </p>
                  <p className="text-[11px] text-emerald-700 mt-0.5">
                    {stats.turnaround_time?.sla_compliance_pct ?? 100}% SLA on-time
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Rejection Rate</p>
                  <p className="text-xl font-bold text-slate-900 mt-1">
                    {stats.phase3_kpis?.rejection_rate_pct ?? 0}%
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {stats.phase3_kpis?.rejected_decisions ?? 0} of {stats.phase3_kpis?.total_decisions ?? 0} decided
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#D75D36]">
                  Supplier Quality
                </span>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  Vendor Scorecard
                </h2>
              </div>
              {(stats.phase3_kpis?.vendor_scorecard || []).length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No vendor samples recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {(stats.phase3_kpis?.vendor_scorecard || []).map((v: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-xs border-b border-slate-100 pb-2 last:border-0">
                      <span className="font-medium text-slate-800 truncate pr-2">{v.vendor_name}</span>
                      <span className="font-mono text-slate-600 shrink-0">
                        {v.approved_samples}/{v.total_samples} ({v.pass_rate_pct}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#D75D36]">
                  Asset Telemetry
                </span>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  Instrument Utilisation
                </h2>
              </div>
              {(stats.phase3_kpis?.instrument_utilization || []).length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No instruments registered yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {(stats.phase3_kpis?.instrument_utilization || []).map((inst: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-xs border-b border-slate-100 pb-2 last:border-0">
                      <span className="font-medium text-slate-800 truncate pr-2">
                        <span className="font-mono text-[#B84522]">{inst.asset_tag}</span> • {inst.name}
                      </span>
                      <span className="font-mono font-semibold text-slate-700 shrink-0">
                        {inst.runs_count} run(s)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </LIMSLayout>
  );
};
