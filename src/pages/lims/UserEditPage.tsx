import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Edit2,
  ArrowLeft,
  Mail,
  User,
  Briefcase,
  Phone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { LIMSLayout } from './LIMSLayout';
import {
  apiClient,
  UserRecord,
  UpdateUserInput,
  ApiError,
} from '../../api/client';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { ThemedNativeSelect } from '../../components/common/ThemedSelect';
import { useToastMessage } from '../../components/common/Toast';

export const UserEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { theme } = useTheme();
  const { user: currentUser, refreshUser } = useAuth();
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  const [user, setUser] = useState<UserRecord | null>(null);
  const [form, setForm] = useState<UpdateUserInput>({
    email: '',
    first_name: '',
    last_name: '',
    job_title: '',
    phone_number: '',
    is_active: true,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  useToastMessage(errorMsg, 'error');
  useToastMessage(successMsg, 'success');

  useEffect(() => {
    const fetchUser = async () => {
      if (!id) return;
      try {
        const u = await apiClient.getUser(id);
        setUser(u);
        setForm({
          email: u.email,
          first_name: u.first_name,
          last_name: u.last_name,
          job_title: u.job_title || '',
          phone_number: u.phone_number || '',
          is_active: u.is_active,
        });
      } catch (err: any) {
        setErrorMsg('Failed to load user profile.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchUser();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setErrorMsg('');
    setSuccessMsg('');

    if (!form.email?.trim() || !form.first_name?.trim() || !form.last_name?.trim()) {
      setErrorMsg('Email, first name, and last name are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await apiClient.updateUser(id, form);
      if (currentUser?.id === id) {
        await refreshUser();
      }
      setSuccessMsg(`Successfully updated personnel record for ${updated.email}.`);
      setTimeout(() => {
        navigate(`/lims/admin/users`);
      }, 1000);
    } catch (err: any) {
      setErrorMsg(err instanceof ApiError ? err.message : (err?.message || 'Failed to update user.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <LIMSLayout>
        <div className="flex flex-col items-center justify-center p-24 text-sm text-slate-500 font-sans">
          <Loader2 className="w-6 h-6 animate-spin text-[#D75D36] mb-2" />
          <span>Loading personnel dossier...</span>
        </div>
      </LIMSLayout>
    );
  }

  return (
    <LIMSLayout>
      <div className="max-w-2xl mx-auto space-y-6 font-sans">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/lims/admin/users`)}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-xs"
            title="Back to User Management"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#FFF0E8] border border-[#F6C8B8] text-[11px] font-bold uppercase tracking-wider text-[#B84522] mb-1">
              <Edit2 className="w-3 h-3 text-[#D75D36]" />
              <span>Security &amp; RBAC Profile</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Edit Personnel Profile
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Update name, email identity, designation, and laboratory access status.
            </p>
          </div>
        </div>

        {/* Alerts */}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3 shadow-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span className="font-medium">{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-3 shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{successMsg}</span>
          </div>
        )}

        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-6"
        >
          {/* Corporate Email Field (Editable) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Corporate Email / Username *
              </label>
              <span className="text-[11px] text-slate-400">Primary login credential</span>
            </div>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="e.g. admin@dcrs.in"
                className="w-full h-11 pl-10 pr-3.5 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-[#D75D36] focus:ring-4 focus:ring-[#D75D36]/10 transition-all"
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Note: Changing this will change the email address used to sign in to the LIMS.
            </p>
          </div>

          {/* First & Last Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                First Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={form.first_name}
                  onChange={e => setForm({ ...form, first_name: e.target.value })}
                  placeholder="First Name"
                  className="w-full h-11 pl-10 pr-3.5 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-[#D75D36] focus:ring-4 focus:ring-[#D75D36]/10 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Last Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={form.last_name}
                  onChange={e => setForm({ ...form, last_name: e.target.value })}
                  placeholder="Last Name"
                  className="w-full h-11 pl-10 pr-3.5 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-[#D75D36] focus:ring-4 focus:ring-[#D75D36]/10 transition-all"
                />
              </div>
            </div>
          </div>

          {/* Job Title */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Job Title / Technical Designation
            </label>
            <div className="relative">
              <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={form.job_title}
                onChange={e => setForm({ ...form, job_title: e.target.value })}
                placeholder="e.g. LIMS Super Administrator / QA Lead"
                className="w-full h-11 pl-10 pr-3.5 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-[#D75D36] focus:ring-4 focus:ring-[#D75D36]/10 transition-all"
              />
            </div>
          </div>

          {/* Phone Number */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="tel"
                value={form.phone_number}
                onChange={e => setForm({ ...form, phone_number: e.target.value })}
                placeholder="e.g. +91 98765 43210"
                className="w-full h-11 pl-10 pr-3.5 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-[#D75D36] focus:ring-4 focus:ring-[#D75D36]/10 transition-all"
              />
            </div>
          </div>

          {/* Account Status */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Account Status
            </label>
            <ThemedNativeSelect
              value={form.is_active ? 'ACTIVE' : 'INACTIVE'}
              onChange={e => setForm({ ...form, is_active: e.target.value === 'ACTIVE' })}
              className="w-full h-11 px-3.5 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-[#D75D36] focus:ring-4 focus:ring-[#D75D36]/10 transition-all cursor-pointer"
            >
              <option value="ACTIVE">Active (Can log in &amp; perform authorized testing)</option>
              <option value="INACTIVE">Deactivated (Access strictly revoked)</option>
            </ThemedNativeSelect>
          </div>

          {/* Buttons */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate(`/lims/admin/users`)}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-bold shadow-md shadow-[#D75D36]/20 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </LIMSLayout>
  );
};
