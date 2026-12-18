import React, { useState, useEffect, useMemo } from 'react';
import {
  Gauge,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  PowerOff,
  Loader2,
  Calendar,
  Wrench,
  X,
  ClipboardList,
} from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { LIMSLayout } from './LIMSLayout';
import { TablePagination } from '../../components/common/TablePagination';
import { useToastMessage } from '../../components/common/Toast';
import { EquipmentTimersPanel } from '../../components/lims/EquipmentTimersPanel';
import { MaintenanceLogModal } from '../../components/lims/MaintenanceLogModal';

interface Instrument {
  id: number;
  asset_tag: string;
  machine_sl_no: string;
  name: string;
  laboratory: number | null;
  laboratory_name: string | null;
  area: number | null;
  area_name: string | null;
  manufacturer: string;
  model_number: string;
  serial_number: string;
  interface_type: string;
  max_temperature_c: string | number | null;
  max_load_kn: string | number | null;
  is_operational: boolean;
  next_calibration_due: string | null;
  is_calibration_valid: boolean;
  created_at: string;
}

type ReadinessStatus = 'VALID' | 'EXPIRING' | 'OVERDUE' | 'OFFLINE';

function getReadinessStatus(inst: Instrument): ReadinessStatus {
  if (!inst.is_operational) return 'OFFLINE';
  if (!inst.is_calibration_valid) return 'OVERDUE';
  if (inst.next_calibration_due) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(`${inst.next_calibration_due}T00:00:00`);
    const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 30) return 'EXPIRING';
  }
  return 'VALID';
}

export const InstrumentCalibrationPage: React.FC = () => {
  const { activeMembership } = useAuth();
  const activeRoleType = activeMembership?.role?.role_type || '';
  const canManageCalibration = ['SUPER_ADMIN', 'LAB_MANAGER', 'FACILITY_MANAGER'].includes(
    activeRoleType
  );
  const canAddMaintenance = canManageCalibration || activeRoleType === 'LAB_TECHNICIAN';
  const [maintenanceInst, setMaintenanceInst] = useState<Instrument | null>(null);

  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successNotice, setSuccessNotice] = useState('');
  useToastMessage(errorMsg, 'error');
  useToastMessage(successNotice, 'success');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReadinessStatus>('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const [editingInst, setEditingInst] = useState<Instrument | null>(null);
  const [formDueDate, setFormDueDate] = useState('');
  const [formOperational, setFormOperational] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const fetchInstruments = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await apiClient.request<any>('/api/v1/laboratory/instruments/');
      const list = Array.isArray(data) ? data : data.results || [];
      setInstruments(list);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : 'Failed to load laboratory instruments.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInstruments();
  }, []);

  const stats = useMemo(() => {
    let valid = 0;
    let expiring = 0;
    let attention = 0;
    instruments.forEach((inst) => {
      const st = getReadinessStatus(inst);
      if (st === 'VALID') valid += 1;
      else if (st === 'EXPIRING') expiring += 1;
      else attention += 1;
    });
    return { total: instruments.length, valid, expiring, attention };
  }, [instruments]);

  const filteredInstruments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return instruments.filter((inst) => {
      const st = getReadinessStatus(inst);
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        inst.name?.toLowerCase().includes(q) ||
        inst.asset_tag?.toLowerCase().includes(q) ||
        inst.machine_sl_no?.toLowerCase().includes(q) ||
        inst.laboratory_name?.toLowerCase().includes(q) ||
        inst.manufacturer?.toLowerCase().includes(q) ||
        inst.model_number?.toLowerCase().includes(q) ||
        inst.serial_number?.toLowerCase().includes(q)
      );
    });
  }, [instruments, searchTerm, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const pageSize = 10;
  const paginatedInstruments = filteredInstruments.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const openEditModal = (inst: Instrument) => {
    setEditingInst(inst);
    setFormDueDate(inst.next_calibration_due || '');
    setFormOperational(inst.is_operational);
    setErrorMsg('');
  };

  const handleSaveCalibration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInst) return;
    setIsSaving(true);
    setErrorMsg('');
    try {
      await apiClient.request<any>(`/api/v1/laboratory/instruments/${editingInst.id}/`, {
        method: 'PATCH',
        body: JSON.stringify({
          next_calibration_due: formDueDate ? formDueDate : null,
          is_operational: formOperational,
        }),
      });
      setSuccessNotice(
        `Updated calibration & readiness for ${editingInst.name} (${editingInst.asset_tag}).`
      );
      setEditingInst(null);
      await fetchInstruments();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : 'Failed to update instrument calibration.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const renderStatusBadge = (status: ReadinessStatus) => {
    switch (status) {
      case 'VALID':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Operational & Valid
          </span>
        );
      case 'EXPIRING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5" />
            Expiring Soon
          </span>
        );
      case 'OVERDUE':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
            <XCircle className="w-3.5 h-3.5" />
            Calibration Overdue
          </span>
        );
      case 'OFFLINE':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <PowerOff className="w-3.5 h-3.5" />
            Non-Operational
          </span>
        );
    }
  };

  return (
    <LIMSLayout>
      <div className="space-y-6">
        {/* Header Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#D75D36] text-xs font-bold tracking-wider uppercase mb-2">
                <Gauge className="w-3.5 h-3.5" />
                ISO/IEC 17025 EQUIPMENT READINESS
              </div>
              <h1 className="text-2xl font-bold text-slate-900">
                Instrument Calibration & Readiness
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Monitor laboratory equipment calibration validity, operational readiness, and
                dispatch eligibility across all testing bays.
              </p>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Instruments
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</p>
          </div>
          <div className="bg-white rounded-xl border border-emerald-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
              Operational & Valid
            </p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{stats.valid}</p>
          </div>
          <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
              Expiring Soon (&le; 30d)
            </p>
            <p className="text-2xl font-bold text-amber-700 mt-1">{stats.expiring}</p>
          </div>
          <div className="bg-white rounded-xl border border-red-200 p-4 shadow-sm">
            <p className="text-xs font-semibold text-red-600 uppercase tracking-wider">
              Overdue / Non-Operational
            </p>
            <p className="text-2xl font-bold text-red-700 mt-1">{stats.attention}</p>
          </div>
        </div>

        {successNotice && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{successNotice}</span>
            </div>
            <button
              onClick={() => setSuccessNotice('')}
              className="text-emerald-600 hover:text-emerald-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorMsg && !editingInst && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {errorMsg}
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'ALL', label: 'All Equipment' },
                { key: 'VALID', label: 'Valid' },
                { key: 'EXPIRING', label: 'Expiring Soon' },
                { key: 'OVERDUE', label: 'Overdue' },
                { key: 'OFFLINE', label: 'Non-Operational' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  statusFilter === tab.key
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search tag, name, lab, model..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#D75D36]/20 focus:border-[#D75D36]"
            />
          </div>
        </div>

        {/* Instruments Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin mr-2 text-[#D75D36]" />
              Loading laboratory instruments...
            </div>
          ) : filteredInstruments.length === 0 ? (
            <div className="text-center py-16 px-4">
              <Gauge className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-700 font-semibold">No instruments match this filter</p>
              <p className="text-sm text-slate-500 mt-1">
                Try clearing the search query or switching the readiness filter.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3.5 px-5">Asset Tag / Sl. No.</th>
                      <th className="py-3.5 px-5">Instrument & Model</th>
                      <th className="py-3.5 px-5">Laboratory Bay</th>
                      <th className="py-3.5 px-5">Interface / Limits</th>
                      <th className="py-3.5 px-5">Next Calibration Due</th>
                      <th className="py-3.5 px-5">Readiness Status</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {paginatedInstruments.map((inst) => {
                      const status = getReadinessStatus(inst);
                      return (
                        <tr key={inst.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-4 px-5">
                            <div className="font-mono font-bold text-slate-900">
                              {inst.asset_tag}
                            </div>
                            {inst.machine_sl_no && (
                              <div className="text-xs text-slate-500 font-mono mt-0.5">
                                {inst.machine_sl_no}
                              </div>
                            )}
                          </td>
                          <td className="py-4 px-5">
                            <div className="font-semibold text-slate-900">{inst.name}</div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {[inst.manufacturer, inst.model_number].filter(Boolean).join(' • ') ||
                                'Standard Equipment'}
                              {inst.serial_number ? ` (S/N: ${inst.serial_number})` : ''}
                            </div>
                          </td>
                          <td className="py-4 px-5">
                            <div className="font-medium text-slate-800">
                              {inst.laboratory_name || 'Unassigned Lab'}
                            </div>
                            {inst.area_name && (
                              <div className="text-xs text-slate-500 mt-0.5">{inst.area_name}</div>
                            )}
                          </td>
                          <td className="py-4 px-5 text-xs text-slate-600">
                            <div className="font-medium text-slate-700">
                              {inst.interface_type || 'MANUAL'}
                            </div>
                            <div className="text-slate-500 mt-0.5">
                              {inst.max_temperature_c ? `Max ${inst.max_temperature_c}°C` : ''}
                              {inst.max_temperature_c && inst.max_load_kn ? ' • ' : ''}
                              {inst.max_load_kn ? `Max ${inst.max_load_kn} kN` : ''}
                            </div>
                          </td>
                          <td className="py-4 px-5">
                            <div className="inline-flex items-center gap-1.5 text-slate-700 font-medium whitespace-nowrap">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              {inst.next_calibration_due || 'Not Scheduled'}
                            </div>
                          </td>
                          <td className="py-4 px-5">{renderStatusBadge(status)}</td>
                          <td className="py-4 px-5 text-right">
                            <div className="inline-flex flex-col items-end gap-1.5">
                              {canManageCalibration && (
                                <button
                                  onClick={() => openEditModal(inst)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors whitespace-nowrap"
                                >
                                  <Wrench className="w-3.5 h-3.5" />
                                  Update Calibration
                                </button>
                              )}
                              <button
                                onClick={() => setMaintenanceInst(inst)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap"
                              >
                                <ClipboardList className="w-3.5 h-3.5" />
                                Maintenance
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <TablePagination
                currentPage={currentPage}
                totalItems={filteredInstruments.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </div>
        <EquipmentTimersPanel />
      </div>

      {maintenanceInst && (
        <MaintenanceLogModal
          instrument={maintenanceInst}
          canAdd={canAddMaintenance}
          onClose={() => setMaintenanceInst(null)}
        />
      )}

      {/* Update Calibration Modal */}
      {editingInst && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#D75D36]">
                  Calibration & Readiness Control
                </p>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">{editingInst.name}</h2>
                <p className="text-xs text-slate-500 font-mono">
                  {editingInst.asset_tag} • {editingInst.laboratory_name || 'Lab'}
                </p>
              </div>
              <button
                onClick={() => setEditingInst(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSaveCalibration} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Next Calibration Due Date
                </label>
                <input
                  type="date"
                  value={formDueDate}
                  onChange={(e) => setFormDueDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#D75D36]/20 focus:border-[#D75D36]"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Instrument Operational
                    </div>
                    <div className="text-xs text-slate-500">
                      Available for automated Work Order dispatch
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={formOperational}
                    onChange={(e) => setFormOperational(e.target.checked)}
                    className="w-4 h-4 accent-[#D75D36] rounded"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingInst(null)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#D75D36] hover:bg-[#c04e2a] text-white disabled:opacity-50"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </LIMSLayout>
  );
};
