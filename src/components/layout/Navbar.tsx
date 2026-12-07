import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Factory, UserPlus, Shield } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur border-t-[3px] border-t-[#D75D36] border-b border-slate-200 font-sans">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
        {/* Left: Official Logo & Product Title */}
        <Link to="/" className="flex items-center gap-3 min-w-0">
          <img
            src="/images/danieli-corus-logo.svg"
            alt="Danieli Corus"
            className="h-7 sm:h-8 w-auto object-contain shrink-0"
          />
          <span className="hidden sm:inline-block border-l border-slate-200 pl-3 text-sm font-semibold tracking-tight text-slate-900 truncate">
            Refractory LIMS
          </span>
        </Link>

        {/* Right: Public Actions — Vendor Self-Registration, Vendor Portal & Lab Login */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            to="/vendor/register"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-[#D75D36] hover:bg-orange-50 border border-slate-200 transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#D75D36]" />
            <span>Vendor Registration</span>
          </Link>
          <Link
            to="/vendor/portal"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold text-slate-700 hover:text-[#D75D36] hover:bg-orange-50 border border-slate-200 transition-colors"
          >
            <Factory className="w-4 h-4 text-[#D75D36]" />
            <span>Vendor Portal</span>
          </Link>
          <Link
            to={isAuthenticated ? '/lims/dashboard' : '/login'}
            className="inline-flex items-center justify-center h-9 sm:h-10 px-4 sm:px-5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm gap-1.5"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{isAuthenticated ? 'Staff Dashboard' : 'Lab Login'}</span>
          </Link>
        </div>
      </div>
    </header>
  );
};
