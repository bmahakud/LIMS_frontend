import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#111827] text-slate-400 border-t-2 border-[#D75D36] mt-auto font-sans">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
          <span className="font-semibold text-white">Danieli Corus India (DCRS)</span>
          <span className="text-slate-600 hidden sm:inline">|</span>
          <span className="text-slate-400">Refractory Testing Laboratory</span>
        </div>
        <div className="text-xs font-medium text-slate-400">
          Danieli Corus Refractory Testing Laboratory • ISO/IEC 17025 Compliant
        </div>
      </div>
    </footer>
  );
};
