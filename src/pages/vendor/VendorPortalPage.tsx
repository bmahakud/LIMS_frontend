import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  ShieldCheck,
  Package,
  Truck,
  FileCheck2,
  Download,
  Plus,
  Loader2,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Clock,
  Printer,
  X,
  QrCode,
  LogOut,
  MapPin,
  Calendar,
} from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { TablePagination } from '../../components/common/TablePagination';

export const VendorPortalPage: React.FC = () => {
  const [vendorCodeInput, setVendorCodeInput] = useState('');
  const [activeVendor, setActiveVendor] = useState<any>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'DISPATCH' | 'SHIPMENTS'>('SHIPMENTS');
  const [projects, setProjects] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [isLoadingShipments, setIsLoadingShipments] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  // Dispatch Form State
  const [lotNumber, setLotNumber] = useState('');
  const [projectId, setProjectId] = useState('');
  const [materialGrade, setMaterialGrade] = useState('Silica SLC (BFS)');
  const [quantityBricks, setQuantityBricks] = useState<string>('5000');
  const [transporterLr, setTransporterLr] = useState('');
  const [kilnDate, setKilnDate] = useState('2026-11-24');
  const [dispatchNotes, setDispatchNotes] = useState('');
  const [isDispatching, setIsDispatching] = useState(false);
  const [dispatchSuccess, setDispatchSuccess] = useState<any>(null);
  const [dispatchError, setDispatchError] = useState<string | null>(null);

  // Auto-login from URL param or previously saved in session
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const codeParam = urlParams.get('code');
    const saved = localStorage.getItem('vendor_code');
    if (codeParam) {
      handleLookup(codeParam);
    } else if (saved) {
      handleLookup(saved);
    }
  }, []);

  const handleLookup = async (codeToLookup?: string) => {
    const code = (codeToLookup || vendorCodeInput).trim();
    if (!code) return;
    setIsVerifying(true);
    setLoginError(null);

    try {
      const vendorData = await apiClient.request<any>(`/api/v1/projects/vendors/portal-lookup/?code=${encodeURIComponent(code)}`);
      setActiveVendor(vendorData);
      localStorage.setItem('vendor_code', vendorData.vendor_code);
      setVendorCodeInput(vendorData.vendor_code);
      loadProjectsAndShipments(vendorData.id);
    } catch (err) {
      setActiveVendor(null);
      setLoginError(err instanceof ApiError ? err.message : `No vendor account found matching '${code}'. Please check your code or email.`);
    } finally {
      setIsVerifying(false);
    }
  };

  const loadProjectsAndShipments = async (vendorId: string) => {
    setIsLoadingShipments(true);
    try {
      const [projRes, matRes, shipRes] = await Promise.all([
        apiClient.request<any>('/api/v1/projects/projects/'),
        apiClient.request<any>('/api/v1/projects/materials/'),
        apiClient.request<any>(`/api/v1/projects/vendors/${vendorId}/shipments/`),
      ]);
      const pList = projRes.results || projRes || [];
      const mList = matRes.results || matRes || [];
      setProjects(pList);
      setMaterials(mList);
      if (pList.length > 0 && !projectId) {
        setProjectId(pList[0].id);
      } else if (pList.length === 0) {
        setProjectId('');
      }
      if (mList.length > 0 && (!materialGrade || !mList.some((m: any) => m.name === materialGrade))) {
        setMaterialGrade(mList[0].name);
      }
      setShipments(shipRes || []);
    } catch {
      setShipments([]);
    } finally {
      setIsLoadingShipments(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('vendor_code');
    setActiveVendor(null);
    setShipments([]);
  };

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVendor) return;
    setIsDispatching(true);
    setDispatchError(null);
    setDispatchSuccess(null);

    try {
      const res = await apiClient.request<any>(`/api/v1/projects/vendors/${activeVendor.id}/dispatch-lot/`, {
        method: 'POST',
        body: JSON.stringify({
          lot_number: lotNumber.trim(),
          project_id: projectId,
          material_grade: materialGrade.trim(),
          quantity_bricks: Number(quantityBricks),
          transporter_lr: transporterLr.trim(),
          kiln_firing_date: kilnDate,
          notes: dispatchNotes.trim(),
        }),
      });
      setDispatchSuccess(res);
      setLotNumber('');
      setTransporterLr('');
      setDispatchNotes('');
      // Reload shipments
      loadProjectsAndShipments(activeVendor.id);
      setActiveTab('SHIPMENTS');
    } catch (err) {
      setDispatchError(err instanceof ApiError ? err.message : 'Failed to dispatch lot.');
    } finally {
      setIsDispatching(false);
    }
  };

  const pagedShipments = shipments.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const openPrintWindow = (slip: any) => {
    const printWindow = window.open('', '_blank', 'width=800,height=900');
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Danieli Corus Crate Slip - ${slip.lot_number || 'Consignment'}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 30px; color: #111; }
            .crate-tag { border: 3px solid #111; padding: 24px; border-radius: 8px; max-width: 650px; margin: auto; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #111; padding-bottom: 12px; margin-bottom: 16px; }
            .logo { font-size: 22px; font-weight: 900; letter-spacing: 1px; color: #D75D36; }
            .badge { font-size: 11px; background: #111; color: #fff; padding: 4px 8px; border-radius: 4px; font-weight: bold; }
            .title { font-size: 15px; font-weight: 800; text-transform: uppercase; margin-top: 4px; color: #0f172a; }
            .qr-box { text-align: center; margin: 20px 0; padding: 16px; background: #f8fafc; border: 2px dashed #94a3b8; border-radius: 8px; }
            .qr-token { font-family: monospace; font-size: 20px; font-weight: bold; letter-spacing: 2px; color: #0f172a; margin-top: 6px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 16px; font-size: 13px; }
            .field { border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
            .field label { font-size: 10px; font-weight: bold; text-transform: uppercase; color: #64748b; display: block; margin-bottom: 2px; }
            .field .val { font-weight: bold; color: #0f172a; }
            .footer { margin-top: 24px; padding-top: 12px; border-top: 2px solid #111; font-size: 11px; text-align: center; color: #475569; }
          </style>
        </head>
        <body>
          <div class="crate-tag">
            <div class="header">
              <div>
                <div class="logo">DANIELI CORUS</div>
                <div class="title">Refractory Crate Packing Slip</div>
              </div>
              <div class="badge">ISO/IEC 17025 ACCREDITED</div>
            </div>

            <div class="qr-box">
              <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b;">Consignment Pre-Intake QR Token</div>
              ${slip.qr_png_base64 ? `<img src="data:image/png;base64,${slip.qr_png_base64}" alt="Consignment QR Code" style="width: 140px; height: 140px; margin: 10px auto 6px; display: block;" />` : ''}
              <div class="qr-token">${slip.qr_token || slip.qr_code_token || 'DCQR-PENDING'}</div>
              <div style="font-size: 11px; color: #64748b; margin-top: 4px;">Sample Code: <strong>${slip.sample_code || 'N/A'}</strong></div>
            </div>

            <div class="grid">
              <div class="field">
                <label>Manufacturer / Kiln Plant</label>
                <div class="val">${activeVendor?.name || activeVendor?.organization_name || 'Approved Supplier'} (${activeVendor?.vendor_code})</div>
              </div>
              <div class="field">
                <label>Production Lot Number</label>
                <div class="val">${slip.lot_number || 'N/A'}</div>
              </div>
              <div class="field">
                <label>Client Campaign / Project</label>
                <div class="val">${slip.project_name || 'JSW Toranagallu Hot Blast Stove Checkers'}</div>
              </div>
              <div class="field">
                <label>Material Specification</label>
                <div class="val">${slip.material_grade || 'Silica SLC (BFS)'}</div>
              </div>
              <div class="field">
                <label>Quantity of Units</label>
                <div class="val">${slip.quantity || slip.quantity_bricks || 5000} Bricks</div>
              </div>
              <div class="field">
                <label>Dispatch Date</label>
                <div class="val">${slip.created_at || new Date().toLocaleDateString()}</div>
              </div>
            </div>

            <div class="footer">
              <strong>ATTENTION RECEIVING GATE:</strong> Scan QR code upon truck arrival at Danieli Corus Testing Bay.<br/>
              Inspect crate moisture barrier and verify seal integrity before unloading.
            </div>
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 py-3.5 px-6 sm:px-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#111827] flex items-center justify-center text-white font-black text-sm">
            DC
          </div>
          <div>
            <span className="text-xs font-semibold tracking-wider text-[#D75D36] uppercase block">
              Danieli Corus Supply Chain
            </span>
            <span className="text-sm font-bold text-slate-900">
              Refractory Supplier Dispatch &amp; Tracking Portal
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to="/vendor/register"
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors hidden sm:block"
          >
            New Vendor Registration
          </Link>
          <Link
            to="/login"
            className="text-xs font-semibold text-[#D75D36] hover:text-[#BE4D29] flex items-center gap-1.5 transition-colors"
          >
            <span>Lab Staff Login</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 flex-1 space-y-6">
        {/* Vendor Lookup / Active Vendor Bar */}
        {!activeVendor ? (
          <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-6 mt-8">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#D75D36] flex items-center justify-center mx-auto border border-orange-100">
              <Building2 className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Sign in to Vendor Portal</h1>
              <p className="text-xs text-slate-500 mt-1">
                Enter your company's registered contact email to manage production lot dispatches and view live lab testing certificates.
              </p>
            </div>

            {loginError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2 text-left">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{loginError}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLookup();
              }}
              className="space-y-4 text-left"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Registered Supplier Email (or Vendor Code)
                </label>
                <input
                  type="email"
                  required
                  value={vendorCodeInput}
                  onChange={(e) => setVendorCodeInput(e.target.value)}
                  placeholder="Enter your registered company email..."
                  className="w-full h-11 px-3.5 rounded-lg bg-white border border-slate-300 text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#D75D36]"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Enter your company's registered quality or dispatch email.
                </p>
              </div>

              <button
                type="submit"
                disabled={isVerifying}
                className="w-full h-11 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Access Supplier Workspace</span>}
              </button>
            </form>

            <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
              New manufacturer?{' '}
              <Link to="/vendor/register" className="font-semibold text-[#D75D36] hover:underline">
                Register your manufacturing plant &rarr;
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Active Vendor Banner Card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#111827] text-white flex items-center justify-center shrink-0">
                  <Building2 className="w-6 h-6 text-[#D75D36]" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                      {activeVendor.name}
                    </h1>
                    <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold border border-slate-200">
                      {activeVendor.vendor_code}
                    </span>
                    {activeVendor.status === 'APPROVED' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Danieli Corus Approved Supplier</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>{activeVendor.status || 'Pending Approval'}</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-4">
                    <span>Country: {activeVendor.country}</span>
                    {activeVendor.plant_location && <span>Plant: {activeVendor.plant_location}</span>}
                    {activeVendor.contact_person && <span>Quality Rep: {activeVendor.contact_person}</span>}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 h-9 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5 text-slate-500" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {/* Quick Alert if Success */}
            {dispatchSuccess && (
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">{dispatchSuccess.message}</h3>
                    <p className="text-xs text-emerald-700 mt-0.5">
                      Sample Code: <strong>{dispatchSuccess.sample_code}</strong> • Pre-Intake Barcode:{' '}
                      <strong className="font-mono">{dispatchSuccess.qr_code_token}</strong>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      openPrintWindow({
                        lot_number: lotNumber || dispatchSuccess.lot_number || 'Lot 01 - Belpahar Silica',
                        sample_code: dispatchSuccess.sample_code,
                        qr_token: dispatchSuccess.qr_code_token,
                        qr_png_base64: dispatchSuccess.qr_png_base64,
                        project_name: projects.find((p) => p.id === projectId)?.name || 'JSW Toranagallu Hot Blast Stove Checkers',
                        material_grade: materialGrade,
                        quantity: quantityBricks,
                      })
                    }
                    className="px-4 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Pallet Crate Barcode</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDispatchSuccess(null)}
                    className="p-2 text-emerald-600 hover:text-emerald-800 rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <button
                type="button"
                onClick={() => setActiveTab('SHIPMENTS')}
                className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors ${
                  activeTab === 'SHIPMENTS'
                    ? 'bg-[#111827] text-white'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>Dispatched Batches &amp; Testing Tracking ({shipments.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('DISPATCH')}
                className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors ${
                  activeTab === 'DISPATCH'
                    ? 'bg-[#D75D36] text-white shadow-sm'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Dispatch New Production Batch</span>
              </button>
            </div>

            {/* TAB 1: Dispatch New Production Batch */}
            {activeTab === 'DISPATCH' && (
              activeVendor.status !== 'APPROVED' ? (
                <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-8 text-center space-y-4 max-w-2xl mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
                    <Clock className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Accreditation Review in Progress</h2>
                    <p className="text-xs text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
                      Your supplier registration application for <strong>{activeVendor.name}</strong> is currently being audited by Danieli Corus Quality Assurance.
                    </p>
                  </div>
                  <div className="bg-amber-50 rounded-xl p-4 border border-amber-200 text-xs text-amber-900 max-w-md mx-auto text-left">
                    <p className="font-semibold flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-amber-600" />
                      Quality Governance Rule:
                    </p>
                    <p className="mt-1 text-amber-800">
                      Under ISO/IEC 17025 compliance, kiln production lots and Advance Sample Notices (ASN) cannot be dispatched until facility ISO credentials and kiln specifications are verified and approved by Danieli Corus Admin.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6 max-w-4xl">
                  <div>
                    <span className="text-xs font-semibold tracking-wider text-[#D75D36] uppercase block">
                      Advance Sample Notice (ASN)
                    </span>
                    <h2 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
                      Log Production Lot Delivery to Laboratory
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Pre-register kiln production lots before loading onto the delivery truck. The laboratory receiving dock will scan this consignment barcode upon arrival.
                    </p>
                  </div>

                {dispatchError && (
                  <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{dispatchError}</span>
                  </div>
                )}

                {projects.length === 0 && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>No Active Campaign Projects Found:</strong> A Lab Administrator must first create an active relining project under <span className="font-semibold text-slate-900">Relining Projects &amp; Material Lots</span> before production lots can be dispatched.
                    </div>
                  </div>
                )}

                <form onSubmit={handleDispatchSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Production Lot Number *
                      </label>
                      <input
                        type="text"
                        required
                        value={lotNumber}
                        onChange={(e) => setLotNumber(e.target.value)}
                        placeholder="e.g. Lot 11 or BATCH-2026-04"
                        className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36] font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Client Campaign / Relining Project *
                      </label>
                      <select
                        value={projectId}
                        onChange={(e) => setProjectId(e.target.value)}
                        required
                        disabled={projects.length === 0}
                        className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36] disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        {projects.length === 0 ? (
                          <option value="">No active projects — Admin must create one first</option>
                        ) : (
                          projects.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.code} — {p.name}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Material Grade / Brick Quality *
                      </label>
                      <select
                        required
                        value={materialGrade}
                        onChange={(e) => setMaterialGrade(e.target.value)}
                        disabled={materials.length === 0}
                        className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36] disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        {materials.length === 0 ? (
                          <option value="">No accredited material grades available</option>
                        ) : (
                          materials.map((m) => (
                            <option key={m.id} value={m.name}>
                              {m.name} ({m.code})
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Quantity of Units / Bricks *
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={quantityBricks}
                        onChange={(e) => setQuantityBricks(e.target.value)}
                        placeholder="e.g. 5000"
                        className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Kiln Firing Date
                      </label>
                      <input
                        type="date"
                        value={kilnDate}
                        onChange={(e) => setKilnDate(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Transporter LR # / Truck Plate #
                      </label>
                      <input
                        type="text"
                        value={transporterLr}
                        onChange={(e) => setTransporterLr(e.target.value)}
                        placeholder="e.g. TCI-DEL-9842 (Truck OD-02-AK-9921)"
                        className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Packaging / Moisture Barrier Notes
                    </label>
                    <textarea
                      rows={2}
                      value={dispatchNotes}
                      onChange={(e) => setDispatchNotes(e.target.value)}
                      placeholder="e.g. Wooden crate strapped with waterproof shrink-wrap. Heat numbers stenciled on side..."
                      className="w-full p-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                    />
                  </div>

                  <div className="pt-3">
                    <button
                      type="submit"
                      disabled={isDispatching || projects.length === 0 || !projectId}
                      className="w-full sm:w-auto px-8 h-11 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isDispatching ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Generating Consignment Barcode...</span>
                        </>
                      ) : (
                        <>
                          <Truck className="w-4 h-4" />
                          <span>Confirm Dispatch &amp; Generate Barcode</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
              )
            )}

            {/* TAB 2: Dispatched Batches & Live Testing Tracking */}
            {activeTab === 'SHIPMENTS' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                      Dispatched Shipments &amp; Testing Status
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Live status tracking of your refractory bricks across the Danieli Corus laboratory testing bays.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => activeVendor && loadProjectsAndShipments(activeVendor.id)}
                    className="px-3 h-8 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
                  >
                    Refresh Status
                  </button>
                </div>

                {isLoadingShipments ? (
                  <div className="py-12 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-[#D75D36]" />
                    <span className="text-xs">Loading vendor shipments...</span>
                  </div>
                ) : shipments.length === 0 ? (
                  <div className="py-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <Truck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <h3 className="text-sm font-bold text-slate-800">No Dispatched Shipments Yet</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Click the &ldquo;Dispatch New Production Batch&rdquo; button above to submit your first kiln delivery notice to Danieli Corus.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                          <th className="py-3 px-3">Production Lot</th>
                          <th className="py-3 px-3">Sample Code</th>
                          <th className="py-3 px-3">Campaign Project</th>
                          <th className="py-3 px-3">Pre-Intake QR</th>
                          <th className="py-3 px-3">Live Status</th>
                          <th className="py-3 px-3 text-right">Certificate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pagedShipments.map((s) => (
                          <tr key={s.sample_id} className="hover:bg-slate-50">
                            <td className="py-3.5 px-3 font-bold text-slate-900">
                              {s.lot_number}
                              <span className="block text-[11px] font-normal text-slate-500">
                                {s.quantity} units • {s.created_at}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 font-mono font-semibold text-slate-800">
                              {s.sample_code}
                              {s.crc_code && (
                                <span className="block text-[10px] text-emerald-700 font-bold">
                                  Blind CRC: {s.crc_code}
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-slate-700">{s.project_name}</td>
                            <td className="py-3.5 px-3 font-mono text-[11px] text-slate-600">
                              <div className="flex items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                                  <QrCode className="w-3 h-3 text-[#D75D36]" />
                                  <span>{s.qr_token}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => openPrintWindow(s)}
                                  className="p-1 hover:bg-slate-200 rounded text-slate-500 hover:text-[#D75D36] transition-colors cursor-pointer"
                                  title="Print Crate Packing Slip"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                            <td className="py-3.5 px-3">
                              {s.status === 'REPORT_ISSUED' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Report Released</span>
                                </span>
                              ) : s.status === 'TESTING' || s.status === 'PREPARATION' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
                                  <Clock className="w-3 h-3 text-blue-600 animate-spin" />
                                  <span>In Lab Testing</span>
                                </span>
                              ) : s.status === 'DISPATCHED' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                                  <Truck className="w-3 h-3 text-amber-600" />
                                  <span>In Transit to Dock</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800">
                                  <span>{s.status}</span>
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-right">
                              {s.status === 'REPORT_ISSUED' && s.report_id ? (
                                <a
                                  href={`/api/v1/reports/reports/${s.report_id}/pdf/`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold transition-colors shadow-sm"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Download PDF</span>
                                </a>
                              ) : (
                                <span className="text-[11px] text-slate-400 italic">Testing in progress</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <TablePagination
                      currentPage={currentPage}
                      totalItems={shipments.length}
                      pageSize={PAGE_SIZE}
                      onPageChange={setCurrentPage}
                    />
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-6 text-center text-xs text-slate-500">
        Danieli Corus India (DCRS) Refractory Quality Assurance • Procedure R-01 Supplier Management
      </footer>
    </div>
  );
};
