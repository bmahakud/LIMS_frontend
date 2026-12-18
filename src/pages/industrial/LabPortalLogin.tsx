import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  FlaskConical,
  Loader2,
  AlertTriangle,
  Flame,
  Binary,
  Factory,
  KeyRound,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, ApiError } from '../../api/client';

const LOGIN_SLIDES = [
  {
    image: '/images/hero-poster.jpg',
    position: 'object-right',
    taglinePrimary: 'Where Material Quality',
    taglineSecondary: 'Meets Testing Precision.',
    fullTagline: 'Where Material Quality Meets Testing Precision.',
    description:
      'Secure digital access to Danieli Corus testing bays — governing QR chain-of-custody, automated ISO calculations, and audit-ready CRC releases.',
    label: 'Refractory Inspection & Chemistry Bay',
    governing: 'ISO/IEC 17025:2017 Accredited',
    icon: FlaskConical,
  },
  {
    image: '/images/equipment/furnace-line-2.jpg',
    position: 'object-center',
    taglinePrimary: 'Reliable Testing. Traceable Results.',
    taglineSecondary: 'Assured Quality.',
    fullTagline: 'Reliable Testing. Traceable Results. Assured Quality.',
    description:
      'High-temperature furnace evaluations and rigorous compliance tracking against Danieli Corus blast furnace and hot blast stove specifications.',
    label: 'High-Temperature Thermal Bay',
    governing: 'ISO 1893 (RUL) & DIN 51045 (PLC)',
    icon: Flame,
  },
  {
    image: '/images/equipment/furnace-line-1.jpg',
    position: 'object-center',
    taglinePrimary: 'Driving Refractory Excellence',
    taglineSecondary: 'Through Digital Innovation.',
    fullTagline: 'Driving Refractory Excellence Through Digital Innovation.',
    description:
      'Direct instrument integration for spectrometers, balances, and load frames with immutable SHA-256 sealed CRC reporting.',
    label: 'Mechanical & Physical Testing Hall',
    governing: 'ISO 5017 (BD/AP) & ISO 10059 (CCS)',
    icon: Binary,
  },
];

type AuthTab = 'staff' | 'vendor';

export const LabPortalLogin: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isAuthenticated } = useAuth();

  // Exactly 2 Clean Modes: Staff/Admin Login vs Vendor Portal
  const initialTabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<AuthTab>(
    initialTabParam === 'vendor' ? 'vendor' : 'staff'
  );

  // Staff Credentials State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Vendor sign-in state
  const [vendorCode, setVendorCode] = useState('');
  const [isVerifyingVendor, setIsVerifyingVendor] = useState(false);
  const [vendorPassword, setVendorPassword] = useState('');
  const [showVendorPassword, setShowVendorPassword] = useState(false);
  const [vendorLookupError, setVendorLookupError] = useState<string | null>(null);

  // Photography Slideshow
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/lims/dashboard');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % LOGIN_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = LOGIN_SLIDES[slideIdx];
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const CurrentSlideIcon = currentSlide.icon;

  const handleKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  // Staff Login Submit
  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your authorized laboratory email and password.');
      return;
    }

    setIsLoading(true);
    try {
      await login(email.trim(), password);
      setLoginSuccess(true);
      setTimeout(() => {
        navigate('/lims/dashboard');
      }, 350);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to connect to the laboratory server. Please ensure the backend is running.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Vendor sign-in: registered email or vendor code + portal password
  const handleVendorEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    const vendorLogin = vendorCode.trim();
    if (!vendorLogin || !vendorPassword) {
      setVendorLookupError('Enter your registered email or vendor code, and your portal password.');
      return;
    }

    setIsVerifyingVendor(true);
    setVendorLookupError(null);

    try {
      const res = await apiClient.request<any>('/api/v1/projects/vendors/portal-login/', {
        method: 'POST',
        body: JSON.stringify({ login: vendorLogin, password: vendorPassword }),
      });
      sessionStorage.setItem('vendor_token', res.token);
      // After a DC reset the portal asks the vendor to choose their own password first.
      navigate('/vendor/portal', res.must_change_password ? { state: { mustChangeVendor: res.vendor } } : undefined);
    } catch (err) {
      setVendorLookupError(
        err instanceof ApiError ? err.message : 'Unable to connect to the laboratory server. Please try again.'
      );
      setIsVerifyingVendor(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#F8FAFC] font-sans antialiased selection:bg-[#D75D36] selection:text-white">
      {/* Left Full-Height Brand & Laboratory Photography Panel */}
      <div className="hidden lg:flex lg:w-[48%] bg-[#0B0F17] text-white flex-col justify-between p-10 xl:p-14 relative overflow-hidden border-r-[3px] border-[#D75D36]">
        {/* Crisp Full-Bleed Refractory Lab Photography */}
        <img
          key={currentSlide.image}
          src={currentSlide.image}
          alt={currentSlide.label}
          className={`absolute inset-0 w-full h-full object-cover ${currentSlide.position} transition-all duration-1000 ease-in-out`}
        />

        {/* Balanced Gradient Overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(155deg, rgba(11, 15, 23, 0.88) 0%, rgba(17, 24, 39, 0.68) 50%, rgba(11, 15, 23, 0.90) 100%)',
          }}
        />

        {/* Top Bar: White Logo & Back to Home */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3.5 group">
            <img
              src="/images/danieli-corus-logo-white.svg"
              alt="Danieli Corus"
              className="h-8 w-auto object-contain transition-transform group-hover:scale-105"
            />
            <div className="border-l border-white/25 pl-3.5">
              <span className="text-xs font-bold tracking-wider text-white uppercase block">
                Refractory LIMS
              </span>
              <span className="text-[11px] text-slate-300">Danieli Corus India</span>
            </div>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-950/60 hover:bg-[#D75D36] backdrop-blur-md border border-white/20 hover:border-[#D75D36] text-xs font-semibold text-white transition-all shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </div>

        {/* Center Brand Message */}
        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-orange-200">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D75D36]" />
            <span>Blast Furnace &amp; Stove Refractory Testing</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl xl:text-[40px] font-extrabold leading-[1.14] tracking-tight text-white drop-shadow-sm">
              <span>{currentSlide.taglinePrimary}</span>
              <br />
              <span className="text-[#F59E82]">{currentSlide.taglineSecondary}</span>
            </h1>
            <div className="w-14 h-1.5 bg-[#D75D36] rounded-full" />
          </div>

          <p className="text-sm xl:text-[15px] text-slate-200 leading-relaxed drop-shadow-sm">
            {currentSlide.description}
          </p>

          <div className="flex items-center gap-4 bg-slate-950/70 backdrop-blur-md border border-white/15 rounded-xl p-4 shadow-lg">
            <div className="w-10 h-10 rounded-lg bg-[#D75D36] flex items-center justify-center shrink-0 shadow-md">
              <CurrentSlideIcon className="w-5 h-5 text-white" />
            </div>
            <div className="text-sm">
              <span className="text-[#F59E82] block text-[11px] uppercase tracking-wider font-bold">
                Governing Standard
              </span>
              <span className="text-white font-semibold tracking-wide">
                {currentSlide.governing}
              </span>
            </div>
          </div>

          {/* Interactive Photo & Tagline Selector */}
          <div className="pt-2 flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              {LOGIN_SLIDES.map((s, idx) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={s.label}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === slideIdx ? 'w-8 bg-[#D75D36]' : 'w-2 bg-white/40 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-medium text-slate-300/90 pl-1 border-l border-white/20">
              {currentSlide.label}
            </span>
          </div>
        </div>

        {/* Bottom Governance Footer */}
        <div className="relative z-10 pt-5 border-t border-white/15 flex items-center justify-between text-xs text-slate-300">
          <span className="flex items-center gap-2 font-medium">
            <ShieldCheck className="w-4 h-4 text-[#D75D36]" />
            Facility-Scoped RBAC &amp; Audit Trail
          </span>
          <span className="font-semibold text-white/90">Refractory Testing Laboratory • ISO/IEC 17025</span>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="flex-1 flex flex-col justify-between items-center p-6 sm:p-10 lg:p-12 relative overflow-y-auto bg-gradient-to-b from-[#FDFEFE] to-[#F8FAFC]">
        {/* Mobile Header (shown on small screens only) */}
        <div className="w-full lg:hidden flex items-center justify-between pb-4 border-b border-slate-200">
          <Link to="/" className="flex items-center gap-2">
            <img
              src="/images/danieli-corus-logo.svg"
              alt="Danieli Corus"
              className="h-7 w-auto object-contain"
            />
            <span className="text-xs font-bold text-slate-900 border-l border-slate-300 pl-2">
              Refractory LIMS
            </span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#D75D36]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </div>

        {/* Clean, Focused Sign-In Card */}
        <div className="w-full max-w-[480px] bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/50 p-7 sm:p-10 my-auto">
          {/* Exactly 2 Clear Tabs: Admin/Lab Login vs Vendor Portal */}
          <div className="flex bg-slate-100 p-1 rounded-xl mb-6 border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setActiveTab('staff');
                setErrorMessage('');
              }}
              className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                activeTab === 'staff'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FlaskConical className="w-4 h-4 text-[#D75D36]" />
              <span>Admin / Lab Login</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('vendor');
                setVendorLookupError(null);
              }}
              className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                activeTab === 'vendor'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Factory className="w-4 h-4 text-[#D75D36]" />
              <span>Vendor Portal</span>
            </button>
          </div>

          {/* ========================================================= */}
          {/* TAB 1: ADMIN & LABORATORY STAFF SIGN-IN                   */}
          {/* ========================================================= */}
          {activeTab === 'staff' && (
            <div>
              {/* Header */}
              <div className="mb-6 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[#D75D36] text-[11px] font-bold">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Laboratory Personnel &amp; QA Admin</span>
                </div>
                <h2 className="text-2xl font-bold text-[#111827] tracking-tight">
                  Sign in to LIMS
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Enter your Danieli Corus laboratory credentials to manage testing bays &amp; reports.
                </p>
              </div>

              {/* Error & Success Alerts */}
              {errorMessage && (
                <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800 shadow-sm animate-shake">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="flex-1 font-medium">{errorMessage}</div>
                </div>
              )}

              {loginSuccess && (
                <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-emerald-800 shadow-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Authentication successful. Opening laboratory workspace...</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleStaffSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Username
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errorMessage) setErrorMessage('');
                      }}
                      placeholder="Enter username"
                      required
                      autoComplete="username"
                      className="w-full h-11 pl-10 pr-10 bg-slate-50/60 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#D75D36] focus:ring-4 focus:ring-[#D75D36]/10 transition-all shadow-sm"
                    />
                    {isEmailValid && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMessage) setErrorMessage('');
                      }}
                      onKeyUp={handleKeyEvent}
                      onKeyDown={handleKeyEvent}
                      placeholder="Enter your password"
                      required
                      autoComplete="current-password"
                      className="w-full h-11 pl-10 pr-11 bg-slate-50/60 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#D75D36] focus:ring-4 focus:ring-[#D75D36]/10 transition-all shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-[#D75D36] transition-colors"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {capsLockOn && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-700">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      Caps Lock is currently enabled.
                    </p>
                  )}
                </div>

                {/* Submit CTA */}
                <button
                  type="submit"
                  disabled={isLoading || loginSuccess}
                  className="w-full h-11 bg-[#D75D36] hover:bg-[#BE4D29] active:scale-[0.99] text-white font-semibold rounded-xl text-sm tracking-wide transition-all duration-200 flex items-center justify-center gap-2 shadow-sm hover:shadow-md hover:shadow-[#D75D36]/20 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to LIMS</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Bottom Quick-Jump to Vendor */}
              <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-xs text-slate-500 block mb-1.5">
                  Are you a Refractory Brick Supplier?
                </span>
                <div className="flex items-center justify-center gap-3">
                  <Link
                    to="/vendor/register"
                    className="text-xs font-bold text-[#D75D36] hover:text-[#BE4D29] inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Register New Plant</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('vendor')}
                    className="text-xs font-bold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>Vendor Portal Login</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: REFRACTORY VENDOR PORTAL                           */}
          {/* ========================================================= */}
          {activeTab === 'vendor' && (
            <div>
              {/* Header */}
              <div className="mb-6 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                  <Factory className="w-3 h-3" />
                  <span>Refractory Brick Supplier Access</span>
                </div>
                <h2 className="text-2xl font-bold text-[#111827] tracking-tight">
                  Vendor Portal Access
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Sign in with your registered email or vendor code and your portal password to access your dispatch workspace, print crate barcodes, and download official CRC certificates.
                </p>
              </div>

              {/* Lookup Error / Success */}
              {vendorLookupError && (
                <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800 shadow-sm animate-shake">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="flex-1 font-medium">{vendorLookupError}</div>
                </div>
              )}

              {/* Vendor sign-in form */}
              <form onSubmit={handleVendorEnter} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Registered Email or Vendor Code
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      autoComplete="username"
                      value={vendorCode}
                      onChange={(e) => {
                        setVendorCode(e.target.value);
                        setVendorLookupError(null);
                      }}
                      placeholder="e.g. qa@company.com or VND-ABC-01"
                      required
                      className="w-full h-11 pl-10 pr-4 bg-slate-50/60 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#D75D36] focus:ring-4 focus:ring-[#D75D36]/10 transition-all shadow-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Portal Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showVendorPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={vendorPassword}
                      onChange={(e) => {
                        setVendorPassword(e.target.value);
                        setVendorLookupError(null);
                      }}
                      placeholder="Enter your portal password"
                      required
                      className="w-full h-11 pl-10 pr-11 bg-slate-50/60 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#D75D36] focus:ring-4 focus:ring-[#D75D36]/10 transition-all shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowVendorPassword(!showVendorPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-[#D75D36] transition-colors"
                      aria-label="Toggle vendor password visibility"
                    >
                      {showVendorPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <Link
                    to="/vendor/forgot-password"
                    className="inline-block text-xs font-semibold text-[#D75D36] hover:text-[#BE4D29] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                {/* Submit CTA */}
                <button
                  type="submit"
                  disabled={isVerifyingVendor}
                  className="w-full h-11 bg-[#D75D36] hover:bg-[#BE4D29] active:scale-[0.99] text-white font-semibold rounded-xl text-sm tracking-wide transition-all duration-200 flex items-center justify-center gap-2 shadow-sm hover:shadow-md hover:shadow-[#D75D36]/20 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isVerifyingVendor ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Enter Vendor Workspace</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* New Vendor Registration Callout */}
              <div className="mt-4 p-3.5 rounded-xl bg-orange-50/70 border border-orange-200 text-center">
                <span className="text-xs text-slate-700 block mb-1 font-medium">
                  Not registered as an approved Danieli Corus supplier yet?
                </span>
                <Link
                  to="/vendor/register"
                  className="text-xs font-bold text-[#D75D36] hover:text-[#BE4D29] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Register Your Kiln / Plant Facility</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* Simple, Clean Bottom Trust Note */}
          <div className="mt-5 pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-[#D75D36] shrink-0 mt-0.5" />
            <span>
              Protected by HttpOnly session authentication and ISO/IEC 17025 audit logging.
            </span>
          </div>
        </div>

        {/* Bottom Footer Information */}
        <div className="w-full pt-6 text-center text-xs text-slate-500">
          <p>
            &copy; {new Date().getFullYear()} Danieli Corus India (DCRS) &bull; Refractory Testing Laboratory
          </p>
        </div>
      </div>
    </div>
  );
};
