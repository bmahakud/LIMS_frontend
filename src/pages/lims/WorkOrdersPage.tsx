import React, { useState, useEffect } from 'react';
import { ListTodo, Plus, Loader2, CheckCircle2, Sparkles, UserCheck } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { fetchAllPages } from '../../api/fetchAllPages';
import { useAuth } from '../../context/AuthContext';
import { LIMSLayout } from './LIMSLayout';
import { ThemedSelect } from '../../components/common/ThemedSelect';
import { TablePagination } from '../../components/common/TablePagination';
import { useToastMessage, showNextStep } from '../../components/common/Toast';

export const WorkOrdersPage: React.FC = () => {
  const { user, activeMembership } = useAuth();
  const [workOrders, setWorkOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isAutoRouting, setIsAutoRouting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [laboratories, setLaboratories] = useState<any[]>([]);
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [samples, setSamples] = useState<any[]>([]);
  const [selectedLabFilter, setSelectedLabFilter] = useState('ALL');
  const [myTasksOnly, setMyTasksOnly] = useState(false);
  const [routeNotice, setRouteNotice] = useState('');
  useToastMessage(routeNotice, 'success');
  const [autoSampleId, setAutoSampleId] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [newOrder, setNewOrder] = useState({
    order_number: '',
    sample: '',
    laboratory: '',
    assigned_technician: '',
    priority: 'ROUTINE',
    target_completion_date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchWorkOrders();
  }, []);

  const fetchWorkOrders = async () => {
    setIsLoading(true);
    try {
      const [woData, labsData, techData, sampleData] = await Promise.all([
        apiClient.request<any>('/api/v1/work-orders/orders/'),
        apiClient.request<any>('/api/v1/laboratory/labs/'),
        apiClient.request<any>('/api/v1/work-orders/orders/technicians/').catch(() => []),
        fetchAllPages('/api/v1/samples/samples/').catch(() => []),
      ]);
      const orders = woData.results || woData || [];
      const labs = labsData.results || labsData || [];
      const techs = techData.results || techData || [];
      const smpList = ((sampleData as any[]) || []).filter(
        (s: any) => s.specimens && s.specimens.length > 0
      );
      setWorkOrders(orders);
      setLaboratories(labs);
      setTechnicians(techs);
      setSamples(smpList);
      if (labs.length > 0 && !newOrder.laboratory) {
        setNewOrder((prev) => ({ ...prev, laboratory: labs[0].id }));
      }
      if (smpList.length > 0 && !autoSampleId) {
        setAutoSampleId(smpList[0].id);
      }
    } catch {
      setWorkOrders([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload: any = {
        order_number: newOrder.order_number,
        sample: newOrder.sample,
        laboratory: newOrder.laboratory,
        priority: newOrder.priority,
        target_completion_date: newOrder.target_completion_date,
      };
      if (newOrder.assigned_technician) {
        payload.assigned_technician = newOrder.assigned_technician;
      }
      await apiClient.request('/api/v1/work-orders/orders/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setIsCreating(false);
      setRouteNotice(`Work Order ${newOrder.order_number} scheduled & department technician notified.`);
      setTimeout(() => setRouteNotice(''), 5000);
      await fetchWorkOrders();
      showNextStep({
        title: 'Work order created',
        message: `Work Order ${newOrder.order_number} has been scheduled and the lab technician notified.`,
        next: 'The technician starts a run for each job and enters the results.',
        nextLabel: 'Go to Results & Calculations',
        nextPath: '/lims/results',
      });
    } catch (err) {
      if (err instanceof ApiError) {
        alert(err.message);
      } else {
        alert('Failed to create work order.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAutoRouteSample = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!autoSampleId) return;
    setIsSubmitting(true);
    try {
      const res = await apiClient.request<any>('/api/v1/work-orders/orders/auto-dispatch/', {
        method: 'POST',
        body: JSON.stringify({ sample_id: autoSampleId }),
      });
      setIsAutoRouting(false);
      setRouteNotice(res.message || 'Sample auto-routed to respective lab departments.');
      setTimeout(() => setRouteNotice(''), 6000);
      await fetchWorkOrders();
      showNextStep({
        title: 'Sample routed to the labs',
        message: res.message || 'Work orders were created for each lab and the technicians notified.',
        next: 'Each lab starts a run for its jobs and enters the results.',
        nextLabel: 'Go to Results & Calculations',
        nextPath: '/lims/results',
      });
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to auto-route sample.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/20 dark:text-rose-300">Urgent</span>;
      case 'HIGH':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/20 dark:text-amber-300">High</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300">Routine</span>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300">Completed</span>;
      case 'IN_PROGRESS':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-orange-50 text-industrial-orange border border-orange-200 dark:bg-industrial-orange/20 dark:text-industrial-orange">In Testing</span>;
      default:
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-500/20 dark:text-sky-300">Draft Scheduled</span>;
    }
  };

  const activeRoleType = activeMembership?.role?.role_type || '';
  const myTasksCount = workOrders.filter((wo) =>
    wo.assignments?.some((a: any) => a.assigned_technician === user?.id)
  ).length;

  const filteredWorkOrders = workOrders.filter((wo) => {
    const matchesLab =
      selectedLabFilter === 'ALL' ||
      wo.laboratory === selectedLabFilter ||
      wo.laboratory_name === selectedLabFilter;
    const matchesMine =
      !myTasksOnly ||
      wo.assignments?.some((a: any) => a.assigned_technician === user?.id);
    return matchesLab && matchesMine;
  });
  const pagedWorkOrders = filteredWorkOrders.slice((currentPage - 1) * 10, currentPage * 10);

  return (
    <LIMSLayout>
      <div className="space-y-6 max-w-7xl mx-auto font-sans">
        {/* Header */}
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-xs dark:shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/30 text-teal-800 dark:text-teal-300 text-[11px] font-semibold tracking-wider uppercase mb-2">
              <ListTodo className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>Furnace &amp; Bench Batch Operations</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Laboratory Work Orders &amp; Batches
            </h1>
            <p className="text-xs sm:text-sm font-sans text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Route specimen groups automatically to their respective testing departments and notify assigned lab technicians.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              onClick={() => setIsAutoRouting(true)}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Auto-Route by Checklist</span>
            </button>
            <button
              onClick={() => setIsCreating(true)}
              className="px-4 py-2.5 rounded-xl bg-industrial-orange hover:bg-industrial-darkOrange text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Work Order</span>
            </button>
          </div>
        </div>

        {routeNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{routeNotice}</span>
          </div>
        )}

        {/* Auto-Route Modal */}
        {isAutoRouting && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#D75D36] block">
                  Smart Department Routing
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  Auto-Route Sample to Respective Labs
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Reads the sample&apos;s saved Procedure R-01 test checklist and dispatches Work Orders to every required department automatically.
                </p>
              </div>
              <form onSubmit={handleAutoRouteSample} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Select Prepared Sample *
                  </label>
                  <ThemedSelect
                    value={autoSampleId}
                    onChange={setAutoSampleId}
                    required
                    placeholder="Select a prepared sample"
                    emptyText="No samples with cut specimens available"
                    options={samples.map((s) => ({
                      value: s.id,
                      label: `${s.sample_code} — ${s.material_name}`,
                      hint: `(${s.specimens?.length || 0} specimens)`,
                    }))}
                  />
                </div>
                <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsAutoRouting(false)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !autoSampleId}
                    className="px-4 py-2 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Auto-Dispatch &amp; Notify</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Create Modal */}
        {isCreating && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in fade-in">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#D75D36] block">Laboratory Operations</span>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">New Laboratory Batch Order</h3>
                </div>
              </div>
              <form onSubmit={handleCreateOrder} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Select Prepared Sample *
                  </label>
                  <ThemedSelect
                    value={newOrder.sample}
                    onChange={(v) => setNewOrder({ ...newOrder, sample: v })}
                    required
                    placeholder="Select the sample to test"
                    emptyText="No samples with cut specimens available"
                    options={samples.map((s) => ({
                      value: s.id,
                      label: `${s.sample_code} — ${s.material_name}`,
                      hint: `(${s.specimens?.length || 0} specimens)`,
                    }))}
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Only this sample&apos;s specimens are sent to the lab.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Order Reference *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. WO-2026-001 or WO-JSW-PHYS-01"
                    value={newOrder.order_number}
                    onChange={(e) => setNewOrder({ ...newOrder, order_number: e.target.value.toUpperCase() })}
                    className="w-full h-10 bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-slate-700 rounded-lg px-3 text-xs sm:text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#D75D36] focus:ring-1 focus:ring-[#D75D36]"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Unique laboratory job authorization number.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Target Laboratory Facility *
                  </label>
                  <ThemedSelect
                    value={newOrder.laboratory}
                    onChange={(v) => setNewOrder({ ...newOrder, laboratory: v })}
                    required
                    placeholder="Select a laboratory"
                    emptyText="No laboratories available"
                    options={laboratories.map((lab) => ({
                      value: lab.id,
                      label: lab.name,
                      hint: `(${lab.facility_name})`,
                    }))}
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Select which specialized testing bay executes this batch.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Assign Lab Technician (Department Sub-Role)
                  </label>
                  <ThemedSelect
                    value={newOrder.assigned_technician}
                    onChange={(v) => setNewOrder({ ...newOrder, assigned_technician: v })}
                    options={[
                      { value: '', label: 'Auto-Assign to Department Technician' },
                      ...technicians
                        .filter((t, i, all) => all.findIndex((x) => x.id === t.id) === i)
                        .map((t) => ({ value: t.id, label: t.name, hint: `— ${t.laboratory_area_name}` })),
                    ]}
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Assigned technician receives an instant task notification.</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Priority *
                    </label>
                    <ThemedSelect
                      value={newOrder.priority}
                      onChange={(v) => setNewOrder({ ...newOrder, priority: v })}
                      options={[
                        { value: 'ROUTINE', label: 'Routine' },
                        { value: 'HIGH', label: 'High' },
                        { value: 'URGENT', label: 'Urgent (Blast Furnace Outage)' },
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Target Completion *
                    </label>
                    <input
                      type="date"
                      required
                      value={newOrder.target_completion_date}
                      onChange={(e) => setNewOrder({ ...newOrder, target_completion_date: e.target.value })}
                      className="w-full h-10 bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#D75D36] focus:ring-1 focus:ring-[#D75D36]"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 rounded-xl bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    {isSubmitting ? 'Creating...' : 'Schedule Batch'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Multi-Lab Division Filter + Technician Queue */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedLabFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              selectedLabFilter === 'ALL'
                ? 'bg-[#111827] text-white border-[#111827]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
            }`}
          >
            All Divisions ({workOrders.length})
          </button>
          {laboratories.map((lab) => (
            <button
              key={lab.id}
              onClick={() => setSelectedLabFilter(lab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                selectedLabFilter === lab.id
                  ? 'bg-[#D75D36] text-white border-[#D75D36]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {lab.name}
            </button>
          ))}
          <button
            onClick={() => setMyTasksOnly((prev) => !prev)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              myTasksOnly
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>My Assigned Tasks ({myTasksCount})</span>
          </button>
          {activeRoleType === 'LAB_TECHNICIAN' && activeMembership?.laboratory_area_name && (
            <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-orange-50 text-[#B84522] border border-orange-200">
              Dept: {activeMembership.laboratory_area_name}
            </span>
          )}
        </div>

        {/* Work Orders Table */}
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs dark:shadow-md transition-colors">
          {isLoading ? (
            <div className="py-20 flex justify-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-industrial-orange" />
            </div>
          ) : workOrders.length === 0 ? (
            <div className="py-16 text-center text-slate-400 font-mono text-xs">
              <ListTodo className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="font-semibold text-charcoal-700 dark:text-charcoal-300">No active laboratory work orders.</p>
            </div>
          ) : (
            <>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-5">Order Reference</th>
                    <th className="py-3 px-5">Laboratory Line &amp; Assigned Tech</th>
                    <th className="py-3 px-5">Priority</th>
                    <th className="py-3 px-5">Target Deadline</th>
                    <th className="py-3 px-5 text-right">Batch Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {pagedWorkOrders.map((wo, idx) => (
                    <tr key={wo.id} className={idx % 2 === 0 ? 'bg-white dark:bg-[#1E293B]' : 'bg-slate-50/50 dark:bg-slate-900/30'}>
                      <td className="py-3.5 px-5 font-bold text-slate-900 dark:text-white font-mono text-xs">{wo.order_number}</td>
                      <td className="py-3.5 px-5 font-semibold text-slate-800 dark:text-slate-200 font-sans text-sm">
                        <div>{wo.laboratory_name || 'Thermo-Mechanical Line'}</div>
                        {wo.assignments && wo.assignments.length > 0 && (
                          <div className="text-[11px] text-emerald-700 font-mono mt-0.5 font-semibold">
                            ✓ {wo.assignments.length} tests ({wo.assignments.map((a: any) => a.test_name).filter((v: any, i: any, a: any) => a.indexOf(v) === i).join(', ')})
                          </div>
                        )}
                        {wo.assignments && wo.assignments.length > 0 && (
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            Specimens: {wo.assignments.map((a: any) => a.specimen_code).filter((v: any, i: any, a: any) => a.indexOf(v) === i).join(', ')}
                            {' • '}Assigned to:{' '}
                            <span className="font-semibold text-slate-700">
                              {wo.assignments.map((a: any) => a.technician_name).filter((v: any, i: any, a: any) => v && a.indexOf(v) === i).join(', ') || 'Lab Team'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-5">{getPriorityBadge(wo.priority)}</td>
                      <td className="py-3.5 px-5 text-slate-500 dark:text-slate-400 font-mono text-xs">{wo.target_completion_date}</td>
                      <td className="py-3.5 px-5 text-right">{getStatusBadge(wo.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <TablePagination
                currentPage={currentPage}
                totalItems={filteredWorkOrders.length}
                pageSize={10}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </div>
      </div>
    </LIMSLayout>
  );
};
