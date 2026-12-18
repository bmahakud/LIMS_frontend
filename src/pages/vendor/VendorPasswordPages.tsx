import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2, Mail } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';

const inputClass =
  'w-full h-11 px-3.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#D75D36]';
const buttonClass =
  'w-full h-11 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-50 cursor-pointer';

const PasswordCard: React.FC<{ icon: React.ElementType; title: string; text: React.ReactNode; children?: React.ReactNode }> = ({
  icon: Icon,
  title,
  text,
  children,
}) => (
  <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
    <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-5">
      <div className="text-center">
        <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#D75D36] flex items-center justify-center mx-auto border border-orange-100">
          <Icon className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 mt-4">{title}</h1>
        <p className="text-xs text-slate-500 mt-1 leading-relaxed">{text}</p>
      </div>
      {children}
      <Link
        to="/login?tab=vendor"
        className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to vendor sign-in
      </Link>
    </div>
  </div>
);

const ErrorBox: React.FC<{ text: string }> = ({ text }) => (
  <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
    <span>{text}</span>
  </div>
);

export const VendorForgotPasswordPage: React.FC = () => {
  const [login, setLogin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiClient.request<any>('/api/v1/projects/vendors/forgot-password/', {
        method: 'POST',
        body: JSON.stringify({ login: login.trim() }),
      });
      setDone(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to connect to the laboratory server. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (done) return <PasswordCard icon={Mail} title="Check your email" text={done} />;
  return (
    <PasswordCard
      icon={KeyRound}
      title="Forgot your password?"
      text="Enter your vendor code or registered email. We will send a link to your registered email so you can choose a new password."
    >
      <form onSubmit={submit} className="space-y-4">
        {error && <ErrorBox text={error} />}
        <div>
          <label htmlFor="forgot-login" className="block text-xs font-semibold text-slate-700 mb-1">
            Vendor Code or Registered Email
          </label>
          <input
            id="forgot-login"
            required
            autoFocus
            autoComplete="username"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            className={inputClass}
          />
        </div>
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Send Password Link</span>}
        </button>
      </form>
    </PasswordCard>
  );
};

export const VendorResetPasswordPage: React.FC = () => {
  const [token] = useState(() => window.location.hash.slice(1));
  const [vendor, setVendor] = useState<any>(null);
  const [linkProblem, setLinkProblem] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const send = (body: object) =>
    apiClient.request<any>('/api/v1/projects/vendors/reset-password/', { method: 'POST', body: JSON.stringify(body) });

  useEffect(() => {
    send({ token })
      .then(setVendor)
      .catch((err) =>
        setLinkProblem(err instanceof ApiError ? err.message : 'Unable to connect to the laboratory server. Please try again.')
      );
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) return setError('The two passwords do not match.');
    setBusy(true);
    setError('');
    try {
      await send({ token, new_password: password });
      sessionStorage.removeItem('vendor_token'); // any older session has ended
      window.history.replaceState(null, '', window.location.pathname);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the password. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <PasswordCard icon={CheckCircle2} title="Password saved" text={`Sign in with ${vendor.vendor_code} and your new password.`}>
        <Link to="/login?tab=vendor" className={buttonClass}>
          Go to Vendor Sign-in
        </Link>
      </PasswordCard>
    );
  }
  if (linkProblem) {
    return (
      <PasswordCard icon={AlertCircle} title="This link cannot be used" text={linkProblem}>
        <Link to="/vendor/forgot-password" className={buttonClass}>
          Request a New Link
        </Link>
      </PasswordCard>
    );
  }
  if (!vendor) return <PasswordCard icon={KeyRound} title="Checking your link" text="One moment, please." />;
  return (
    <PasswordCard
      icon={KeyRound}
      title="Choose your password"
      text={`${vendor.name} (${vendor.vendor_code}). Only you will know this password. Danieli Corus cannot see it.`}
    >
      <form onSubmit={submit} className="space-y-4">
        {error && <ErrorBox text={error} />}
        <input type="text" autoComplete="username" value={vendor.vendor_code} readOnly hidden />
        <div>
          <label htmlFor="new-password" className="block text-xs font-semibold text-slate-700 mb-1">
            New password
          </label>
          <input
            id="new-password"
            type="password"
            required
            autoFocus
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
          <p className="text-[11px] text-slate-500 mt-1">
            At least 8 characters, with a letter and a number. It must not contain your vendor code.
          </p>
        </div>
        <div>
          <label htmlFor="confirm-password" className="block text-xs font-semibold text-slate-700 mb-1">
            Confirm new password
          </label>
          <input
            id="confirm-password"
            type="password"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={inputClass}
          />
        </div>
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Save Password</span>}
        </button>
      </form>
    </PasswordCard>
  );
};
