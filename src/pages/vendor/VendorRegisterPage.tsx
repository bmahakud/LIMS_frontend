import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ShieldCheck, CheckCircle2, AlertCircle, Loader2, ArrowLeft, Send, Factory, Phone, Mail, User, MapPin } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';

export const VendorRegisterPage: React.FC = () => {
  const [companyName, setCompanyName] = useState('');
  const [vendorCode, setVendorCode] = useState('');
  const [plantLocation, setPlantLocation] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [isoCertified, setIsoCertified] = useState(true);
  const [notes, setNotes] = useState('');
  const [portalPassword, setPortalPassword] = useState('');
  const [portalPasswordConfirm, setPortalPasswordConfirm] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (portalPassword.length < 8) {
      setErrorMsg('Portal password must be at least 8 characters.');
      return;
    }
    if (!/[A-Za-z]/.test(portalPassword) || !/[0-9]/.test(portalPassword)) {
      setErrorMsg('Portal password must contain at least one letter and one number.');
      return;
    }
    if (vendorCode.trim() && portalPassword.toLowerCase().includes(vendorCode.trim().toLowerCase())) {
      setErrorMsg('Portal password must not contain your vendor code.');
      return;
    }
    if (portalPassword !== portalPasswordConfirm) {
      setErrorMsg('The two portal passwords do not match.');
      return;
    }
    setIsSubmitting(true);

    try {
      const res = await apiClient.request<any>('/api/v1/projects/vendors/self-register/', {
        method: 'POST',
        body: JSON.stringify({
          company_name: companyName.trim(),
          vendor_code: vendorCode.trim().toUpperCase(),
          country: 'IN',
          plant_location: plantLocation.trim(),
          contact_person: contactPerson.trim(),
          contact_email: contactEmail.trim(),
          contact_phone: contactPhone.trim(),
          iso_certified: isoCertified,
          notes: notes.trim(),
          portal_password: portalPassword,
        }),
      });
      setSuccessData(res);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Registration failed. Please verify your details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 py-4 px-6 sm:px-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#111827] flex items-center justify-center text-white font-black text-sm">
            DC
          </div>
          <div>
            <span className="text-xs font-semibold tracking-wider text-[#D75D36] uppercase block">
              Danieli Corus Supply Chain
            </span>
            <span className="text-sm font-bold text-slate-900">
              Refractory Vendor &amp; Kiln Onboarding Portal
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>LIMS Login</span>
          </Link>
          <span className="text-slate-300">|</span>
          <Link
            to="/vendor/portal"
            className="text-xs font-semibold text-[#D75D36] hover:text-[#BE4D29] flex items-center gap-1.5 transition-colors"
          >
            <span>Existing Vendor? Access Portal</span>
            <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
          </Link>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-10">
        {successData ? (
          <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-8 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Registration Submitted Successfully!</h1>
              <p className="text-sm text-slate-600 mt-2 max-w-lg mx-auto">
                Thank you, <strong>{companyName}</strong>. Your accreditation application has been forwarded to Danieli Corus Quality Assurance for technical review.
              </p>
            </div>

            <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 text-left max-w-md mx-auto space-y-2 text-xs text-slate-700">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Assigned Vendor Code:</span>
                <span className="font-mono font-bold text-slate-900">{successData.vendor?.vendor_code}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Application Status:</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                  Pending Admin Approval
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Contact Email:</span>
                <span>{contactEmail}</span>
              </div>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/vendor/portal"
                className="w-full sm:w-auto px-6 h-11 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                Go to Vendor Dispatch Portal
              </Link>
              <Link
                to="/"
                className="w-full sm:w-auto px-6 h-11 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                Back to Home
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-xs font-semibold text-[#D75D36] mb-3">
                <Factory className="w-3.5 h-3.5" />
                <span>Supplier Self-Onboarding</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Refractory Manufacturer Registration
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-2">
                Register your refractory kiln manufacturing plant to qualify as a certified supplier for Danieli Corus blast furnace and hot blast stove relining campaigns.
              </p>
            </div>

            {errorMsg && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-3">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Company Info */}
              <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  1. Company &amp; Manufacturing Plant Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Company / Manufacturer Legal Name *
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full h-10 pl-10 pr-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Proposed Vendor Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={vendorCode}
                      onChange={(e) => setVendorCode(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-mono text-slate-900 focus:outline-none focus:border-[#D75D36] uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      disabled
                      value="India (IN)"
                      className="w-full h-10 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-500 cursor-not-allowed"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kiln / Manufacturing Plant Address *
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={plantLocation}
                        onChange={(e) => setPlantLocation(e.target.value)}
                        className="w-full h-10 pl-10 pr-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Quality & Contact Person */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  2. Quality Assurance Contact &amp; Accreditations
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Quality Manager Name *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={contactPerson}
                        onChange={(e) => setContactPerson(e.target.value)}
                        className="w-full h-10 pl-10 pr-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Quality Email *
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="w-full h-10 pl-10 pr-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone Number *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className="w-full h-10 pl-10 pr-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Portal Password * <span className="font-normal text-slate-500">(8+ characters, a letter and a number)</span>
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={portalPassword}
                      onChange={(e) => setPortalPassword(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password *</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={portalPasswordConfirm}
                      onChange={(e) => setPortalPasswordConfirm(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                    />
                  </div>
                  <p className="sm:col-span-2 text-[11px] text-slate-500 -mt-2">
                    You will use your vendor code or email with this password to sign in to the Vendor Portal once Danieli Corus approves your registration.
                  </p>
                </div>

                <div className="pt-2">
                  <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100 transition-colors">
                    <input
                      type="checkbox"
                      checked={isoCertified}
                      onChange={(e) => setIsoCertified(e.target.checked)}
                      className="w-4 h-4 rounded text-[#D75D36] focus:ring-[#D75D36]"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <span>ISO 9001 / ISO/IEC 17025 Certified Manufacturer</span>
                      </span>
                      <span className="text-xs text-slate-500">
                        Our production facilities possess active third-party quality management accreditation.
                      </span>
                    </div>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Manufacturing Capability &amp; Products Description
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full p-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]"
                  />
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-12 rounded-xl bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting Application...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Accreditation Application</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-6 text-center text-xs text-slate-500">
        Danieli Corus India (DCRS) Refractory Quality Assurance • Procedure R-01 Supplier Management
      </footer>
    </div>
  );
};
