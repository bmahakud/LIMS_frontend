import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Search,
  Loader2,
  ShieldCheck,
  Plus,
  CheckCircle2,
  Clock,
  MapPin,
  X,
  FileCheck2,
  Phone,
  Mail,
  User,
  AlertTriangle,
  XCircle,
  KeyRound,
} from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { LIMSLayout } from './LIMSLayout';
import { TablePagination } from '../../components/common/TablePagination';
import { showNextStep } from '../../components/common/Toast';
import { useAuth } from '../../context/AuthContext';

export const VendorRegistryPage: React.FC = () => {
  const [vendors, setVendors] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState<'APPROVED' | 'PENDING'>('APPROVED');
  const PAGE_SIZE = 10;

  // Registration modal state
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const { user } = useAuth();
  // Global practice: only senior staff may reset a supplier's credentials.
  const canResetPassword =
    !!(user as any)?.is_superuser ||
    !!user?.memberships?.some((m) => m.is_active && ['SUPER_ADMIN', 'FACILITY_MANAGER'].includes(m.role.role_type));
  const [passwordVendor, setPasswordVendor] = useState<any>(null);
  const [emailReady, setEmailReady] = useState<boolean | null>(null);
  const [blockNow, setBlockNow] = useState(false);
  const [resetLink, setResetLink] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [newVendor, setNewVendor] = useState({
    organization_name: '',
    organization_country: 'IN',
    vendor_code: '',
    iso_certified: false,
  });

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    setIsLoading(true);
    try {
      const data = await apiClient.request<any>('/api/v1/projects/vendors/');
      setVendors(data.results || data || []);
    } catch {
      setVendors([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenRegister = () => {
    const randomCode = `VEND-${Math.floor(100 + Math.random() * 900)}`;
    setNewVendor({
      organization_name: '',
      organization_country: 'IN',
      vendor_code: randomCode,
      iso_certified: false,
    });
    setShowRegisterModal(true);
  };

  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await apiClient.request('/api/v1/projects/vendors/', {
        method: 'POST',
        body: JSON.stringify({
          organization_name: newVendor.organization_name.trim(),
          organization_country: newVendor.organization_country,
          vendor_code: newVendor.vendor_code.trim().toUpperCase(),
          iso_certified: newVendor.iso_certified,
        }),
      });
      setShowRegisterModal(false);
      await fetchVendors();
      showNextStep({
        title: 'Vendor registered',
        message: `${newVendor.organization_name.trim()} has been added to the vendor list.`,
        next: 'Approve the vendor in the list so it can log in and create batches.',
      });
    } catch (err: any) {
      alert(err instanceof ApiError ? err.message : 'Failed to register vendor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApproveVendor = async (vendorId: string) => {
    setActionLoadingId(vendorId);
    try {
      await apiClient.request(`/api/v1/projects/vendors/${vendorId}/approve/`, {
        method: 'POST',
      });
      await fetchVendors();
      showNextStep({
        title: 'Vendor approved',
        message: 'The vendor can now log in to the vendor portal and create production batches for dispatch.',
        next: 'Set up the project and material grades this vendor supplies.',
        nextLabel: 'Go to Projects & Material Grades',
        nextPath: '/lims/projects',
      });
    } catch (err: any) {
      alert(err instanceof ApiError ? err.message : 'Failed to approve vendor.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const openPasswordLink = async (v: any) => {
    setPasswordVendor(v);
    setPasswordError(null);
    setBlockNow(false);
    setResetLink('');
    setLinkCopied(false);
    setEmailReady(null);
    try {
      const res = await apiClient.request<any>('/api/v1/projects/vendors/email-status/');
      setEmailReady(!!res.email_ready);
    } catch {
      setEmailReady(false);
    }
  };

  const sendPasswordLink = async (delivery: 'email' | 'copy') => {
    if (!passwordVendor) return;
    setIsSavingPassword(true);
    setPasswordError(null);
    try {
      const res = await apiClient.request<any>(`/api/v1/projects/vendors/${passwordVendor.id}/send-reset-link/`, {
        method: 'POST',
        body: JSON.stringify({ delivery, block_now: blockNow }),
      });
      if (delivery === 'copy') {
        setResetLink(res.link);
      } else {
        setPasswordVendor(null);
        showNextStep({
          title: 'Password link sent',
          message: `An email was sent to ${res.email}. The vendor opens the link and chooses their own password. The link works once, for 24 hours.`,
          next: 'Nothing more to do. If the email does not arrive, ask the vendor to check the spam folder or send a new link.',
        });
      }
    } catch (err) {
      setPasswordError(err instanceof ApiError ? err.message : 'Could not create the password link.');
    } finally {
      setIsSavingPassword(false);
      fetchVendors();
    }
  };

  const copyResetLink = async () => {
    try {
      await navigator.clipboard.writeText(resetLink);
      setLinkCopied(true);
    } catch {
      setPasswordError('Could not copy automatically. Select the link and copy it yourself.');
    }
  };

  const handleRejectVendor = async (vendorId: string) => {
    setActionLoadingId(vendorId);
    try {
      await apiClient.request(`/api/v1/projects/vendors/${vendorId}/reject/`, {
        method: 'POST',
      });
      await fetchVendors();
    } catch (err: any) {
      alert(err instanceof ApiError ? err.message : 'Failed to reject vendor.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const pendingList = vendors.filter((v) => v.status === 'PENDING_APPROVAL');
  const approvedList = vendors.filter((v) => v.status !== 'PENDING_APPROVAL');

  const currentTabList = activeTab === 'APPROVED' ? approvedList : pendingList;

  const filtered = currentTabList.filter(
    (v) =>
      v.name?.toLowerCase().includes(search.toLowerCase()) ||
      v.vendor_code?.toLowerCase().includes(search.toLowerCase()) ||
      v.contact_person?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <LIMSLayout>
      <div className="space-y-6 max-w-6xl mx-auto font-sans">
        {/* Header */}
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-xs dark:shadow-md transition-colors flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/30 text-teal-800 dark:text-teal-300 text-[11px] font-semibold tracking-wider uppercase mb-2">
              <Building2 className="w-3.5 h-3.5" />
              <span>Approved Manufacturer Register</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Vendor &amp; Manufacturer Registry
            </h1>
            <p className="text-xs sm:text-sm font-sans text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Register refractory brickworks, audit ISO certifications, approve supplier self-registrations, and govern procurement.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-shrink-0">
            <button
              onClick={handleOpenRegister}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Vendor Manually</span>
            </button>
          </div>
        </div>

        {/* Tab Selector: Approved vs Pending Supplier Applications */}
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab('APPROVED');
              setCurrentPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${
              activeTab === 'APPROVED'
                ? 'bg-[#111827] text-white shadow-xs'
                : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Approved Suppliers ({approvedList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('PENDING');
              setCurrentPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${
              activeTab === 'PENDING'
                ? 'bg-[#D75D36] text-white shadow-sm'
                : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <Clock className="w-4 h-4 text-amber-500" />
            <span>Pending Self-Registrations</span>
            {pendingList.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-200 text-amber-900 text-[10px] font-black">
                {pendingList.length}
              </span>
            )}
          </button>
        </div>

        {/* Process Flow Hint Banner */}
        <div className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 rounded-xl p-4 flex items-start gap-3">
          <FileCheck2 className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
            <strong>Danieli Corus Quality Governance:</strong> Vendors must be approved and ISO verified before any of their manufactured bricks or castables can be received at the dock or tested in the laboratory. Approving a vendor automatically unlocks their self-service lot dispatch portal.
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search vendor by name, code, or contact..."
            className="w-full h-11 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl pl-9 pr-4 text-xs sm:text-sm text-charcoal dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-industrial-orange shadow-inner"
          />
        </div>

        {/* Vendors Table */}
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs dark:shadow-md transition-colors">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400 text-xs gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-industrial-orange" />
              <span>Querying Vendor Database...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-slate-400 space-y-2">
              <Building2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="font-semibold text-slate-700 dark:text-slate-300 text-sm">
                {activeTab === 'APPROVED' ? 'No approved refractory manufacturers yet.' : 'No pending vendor applications awaiting review.'}
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {activeTab === 'APPROVED'
                  ? 'Start the workflow by onboarding your first vendor or approving applications.'
                  : 'All manufacturer applications have been audited and resolved.'}
              </p>
            </div>
          ) : (
            <>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-5">Vendor Code</th>
                    <th className="py-3 px-5">Manufacturer Name</th>
                    <th className="py-3 px-5">Plant Location &amp; Contact</th>
                    <th className="py-3 px-5">Accreditation Status</th>
                    <th className="py-3 px-5 text-right">Admin Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((v, idx) => (
                    <tr
                      key={v.id}
                      className={idx % 2 === 0 ? 'bg-white dark:bg-[#1E293B]' : 'bg-slate-50/50 dark:bg-slate-900/30'}
                    >
                      <td className="py-3.5 px-5 font-bold text-charcoal-900 dark:text-white font-mono text-xs">
                        {v.vendor_code}
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-slate-800 dark:text-slate-200 font-sans text-sm">
                        {v.name}
                        {v.registration_notes && (
                          <span className="block text-[11px] font-normal text-slate-500 italic mt-0.5">
                            {v.registration_notes}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-slate-600 dark:text-slate-400 font-sans text-xs">
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{v.plant_location || v.country || 'India'}</span>
                          </span>
                          {v.contact_person && (
                            <span className="block text-[11px] text-slate-500">
                              {v.contact_person} {v.contact_email ? `• ${v.contact_email}` : ''}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        {v.status === 'APPROVED' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>Danieli Corus Approved</span>
                          </span>
                        ) : v.status === 'REJECTED' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3.5 h-3.5 text-rose-600" />
                            <span>Application Rejected</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30">
                            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            <span>Pending QA Audit</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {v.status === 'APPROVED' ? (
                          <div className="inline-flex flex-col items-end gap-1.5">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Qualified Supplier</span>
                            </span>
                            {v.portal_password_must_change && (
                              <span className="text-[11px] text-amber-700" title="The vendor signs in with the temporary password and must then choose their own.">
                                Temporary password: vendor must change it
                              </span>
                            )}
                            {canResetPassword ? (
                            <button
                              type="button"
                              onClick={() => openPasswordLink(v)}
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold hover:underline cursor-pointer ${v.has_portal_password ? 'text-slate-600' : 'text-[#D75D36]'}`}
                              title={v.has_portal_password ? 'Send the vendor a link to choose a new password.' : 'This vendor cannot sign in until they choose a password.'}
                            >
                              <KeyRound className="w-3 h-3" />
                              <span>{v.has_portal_password ? 'Send password reset link' : 'Send password link (not set)'}</span>
                            </button>
                            ) : !v.has_portal_password ? (
                              <span className="text-[11px] text-slate-500" title="Only a Super Admin or Facility Manager can set vendor portal passwords.">
                                Portal password not set
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => handleApproveVendor(v.id)}
                              disabled={actionLoadingId === v.id}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs disabled:opacity-50"
                            >
                              {actionLoadingId === v.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              <span>Approve</span>
                            </button>
                            <button
                              onClick={() => handleRejectVendor(v.id)}
                              disabled={actionLoadingId === v.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600 text-xs font-bold transition disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <TablePagination
                currentPage={currentPage}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </div>

        {/* Onboard New Vendor Modal */}
        {showRegisterModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#D75D36] block">
                    Supplier Qualification
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
                    Onboard Refractory Vendor
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Register a new brick or castable manufacturer into Danieli Corus procurement directory.
              </p>

              <form onSubmit={handleCreateVendor} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Organization / Manufacturer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newVendor.organization_name}
                    onChange={(e) =>
                      setNewVendor({ ...newVendor, organization_name: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-industrial-orange font-sans"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Vendor Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={newVendor.vendor_code}
                      onChange={(e) =>
                        setNewVendor({ ...newVendor, vendor_code: e.target.value.toUpperCase() })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-industrial-orange uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      value={newVendor.organization_country}
                      onChange={(e) =>
                        setNewVendor({
                          ...newVendor,
                          organization_country: e.target.value.toUpperCase(),
                        })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-industrial-orange uppercase"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newVendor.iso_certified}
                    onChange={(e) =>
                      setNewVendor({ ...newVendor, iso_certified: e.target.checked })
                    }
                    className="w-4 h-4 rounded text-industrial-orange focus:ring-orange-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      ISO 9001 Audited Supplier
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Manufacturer has passed Danieli Corus technical qualification audit.
                    </span>
                  </div>
                </label>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRegisterModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold shadow-sm transition disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>Complete Onboarding</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {passwordVendor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div role="dialog" aria-modal="true" aria-labelledby="password-link-title" className="w-full max-w-md bg-white dark:bg-[#1E293B] rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 id="password-link-title" className="text-base font-bold text-slate-900 dark:text-white">
                    {resetLink ? 'Send This Link to the Vendor' : 'Vendor Password Link'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {passwordVendor.name} ({passwordVendor.vendor_code})
                  </p>
                </div>
                <button type="button" onClick={() => setPasswordVendor(null)} className="text-slate-400 hover:text-slate-700" title="Close">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {passwordError && (
                <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">{passwordError}</div>
              )}
              {resetLink ? (
                <>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Send it only to the registered contact
                    {passwordVendor.contact_email ? <>: <strong>{passwordVendor.contact_email}</strong></> : ''}. It works once, for 24 hours.
                  </p>
                  <textarea
                    readOnly
                    rows={4}
                    value={resetLink}
                    onFocus={(e) => e.target.select()}
                    aria-label="Password link"
                    className="w-full p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[11px] font-mono text-slate-700 dark:text-slate-200 break-all resize-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setPasswordVendor(null)} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
                      Close
                    </button>
                    <button type="button" onClick={copyResetLink} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold">
                      <span>{linkCopied ? 'Copied' : 'Copy Link'}</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700 rounded-lg p-3">
                    The vendor opens a one-time link and chooses their own password. You never see it. This is recorded in the audit trail.
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Registered email: <strong>{passwordVendor.contact_email || 'none'}</strong>
                  </p>
                  {emailReady === false && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                      Automatic email is not set up yet. Create the link and send it to the vendor from your own work email.
                    </p>
                  )}
                  {passwordVendor.has_portal_password && (
                    <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input type="checkbox" checked={blockNow} onChange={(e) => setBlockNow(e.target.checked)} className="mt-0.5 accent-[#D75D36]" />
                      <span>Block the current password now. Use this if someone else may know it.</span>
                    </label>
                  )}
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setPasswordVendor(null)} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
                      Cancel
                    </button>
                    {emailReady && passwordVendor.contact_email && (
                      <button type="button" disabled={isSavingPassword} onClick={() => sendPasswordLink('copy')} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 disabled:opacity-50">
                        Create Link to Copy
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isSavingPassword || emailReady === null}
                      onClick={() => sendPasswordLink(emailReady && passwordVendor.contact_email ? 'email' : 'copy')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold disabled:opacity-50"
                    >
                      {isSavingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                      <span>{emailReady && passwordVendor.contact_email ? 'Email Link' : 'Create Link'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </LIMSLayout>
  );
};
