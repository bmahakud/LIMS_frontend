import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, ArrowRight, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Site-wide popup messages ("toasts").
 *
 * Pages keep their existing inline banners; these popups are shown in addition, fixed to the
 * top-right corner, so a message is visible wherever the user has scrolled to.
 */
export type ToastKind = 'success' | 'error';

interface ToastItem {
  id: number;
  text: string;
  kind: ToastKind;
}

const TOAST_EVENT = 'lims-toast';
const TOAST_CLEAR_EVENT = 'lims-toast-clear-success';
let nextId = 1;
// While a "next step" popup is open its own text replaces the small green popup.
let suppressSuccessUntil = 0;

export function showToast(text: string, kind: ToastKind = 'success') {
  if (!text || typeof window === 'undefined') return;
  if (kind === 'success' && Date.now() < suppressSuccessUntil) return;
  window.dispatchEvent(new CustomEvent<ToastItem>(TOAST_EVENT, { detail: { id: nextId++, text, kind } }));
}

/** Pops up `text` each time it changes to a non-empty value. */
export function useToastMessage(text: string | null | undefined, kind: ToastKind) {
  useEffect(() => {
    if (text) showToast(text, kind);
  }, [text, kind]);
}

/** Same, for `{ type: 'ok' | 'err', text }` message objects; fires on every new object. */
export function useToastStatus(status: { type: string; text: string } | null | undefined) {
  useEffect(() => {
    if (status?.text) showToast(status.text, status.type === 'ok' || status.type === 'success' ? 'success' : 'error');
  }, [status]);
}

const DISMISS_MS: Record<ToastKind, number> = { success: 5000, error: 9000 };

export const ToastHost: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const onToast = (e: Event) => {
      const item = (e as CustomEvent<ToastItem>).detail;
      setItems((prev) => [...prev.filter((p) => p.text !== item.text), item].slice(-4));
      window.setTimeout(() => setItems((prev) => prev.filter((p) => p.id !== item.id)), DISMISS_MS[item.kind]);
    };
    const onClear = () => setItems((prev) => prev.filter((p) => p.kind !== 'success'));
    window.addEventListener(TOAST_EVENT, onToast);
    window.addEventListener(TOAST_CLEAR_EVENT, onClear);
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      window.removeEventListener(TOAST_CLEAR_EVENT, onClear);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="fixed top-20 right-5 z-[60] flex flex-col gap-2 w-[min(420px,calc(100vw-2.5rem))]" aria-live="polite">
      {items.map((t) => (
        <div
          key={t.id}
          role={t.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 p-3.5 rounded-xl border shadow-xl text-sm font-medium animate-in fade-in slide-in-from-top-3 duration-200 ${
            t.kind === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {t.kind === 'success'
            ? <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" />
            : <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />}
          <span className="flex-1 break-words">{t.text}</span>
          <button
            type="button"
            onClick={() => setItems((prev) => prev.filter((p) => p.id !== t.id))}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------------------------------ *
 * "Step completed -> next step" popup.
 *
 * Shown after each step of the R-01 workflow finishes, saying what was done and what to do
 * next, with a button that goes there. Closing it leaves the user where they are.
 * ------------------------------------------------------------------------------------------ */
export interface NextStepInfo {
  title: string;
  message: string;
  /** What to do next, shown as a highlighted line. */
  next?: string;
  /** Label of the main button. Without nextPath/onNext the button just closes the popup. */
  nextLabel?: string;
  nextPath?: string;
  onNext?: () => void;
  /** 'warning' for a step that found a problem (e.g. a deviation). */
  tone?: 'success' | 'warning';
}

const NEXT_STEP_EVENT = 'lims-next-step';

export function showNextStep(info: NextStepInfo) {
  if (typeof window === 'undefined') return;
  suppressSuccessUntil = Date.now() + 1500;
  window.dispatchEvent(new Event(TOAST_CLEAR_EVENT));
  window.dispatchEvent(new CustomEvent<NextStepInfo>(NEXT_STEP_EVENT, { detail: info }));
}

/** Mount once inside the router. */
export const NextStepHost: React.FC = () => {
  const [info, setInfo] = useState<NextStepInfo | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onShow = (e: Event) => setInfo((e as CustomEvent<NextStepInfo>).detail);
    window.addEventListener(NEXT_STEP_EVENT, onShow);
    return () => window.removeEventListener(NEXT_STEP_EVENT, onShow);
  }, []);

  if (!info) return null;
  const warn = info.tone === 'warning';
  const close = () => setInfo(null);
  const goNext = () => {
    const current = info;
    setInfo(null);
    if (current.onNext) current.onNext();
    else if (current.nextPath) navigate(current.nextPath);
  };
  const hasAction = Boolean(info.onNext || info.nextPath);

  return (
    <div className="fixed inset-0 z-[55] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 relative">
        <button type="button" onClick={close} className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer" aria-label="Close">
          <X className="w-5 h-5" />
        </button>
        <div className="flex items-start gap-3 pr-6">
          {warn
            ? <AlertTriangle className="w-6 h-6 shrink-0 text-amber-600 mt-0.5" />
            : <CheckCircle2 className="w-6 h-6 shrink-0 text-emerald-600 mt-0.5" />}
          <div>
            <span className={`text-[11px] font-bold uppercase tracking-wider block ${warn ? 'text-amber-600' : 'text-emerald-600'}`}>
              {warn ? 'Action Needed' : 'Step Completed'}
            </span>
            <h3 className="text-lg font-bold text-slate-900 mt-1">{info.title}</h3>
          </div>
        </div>
        <p className="text-sm text-slate-700 whitespace-pre-wrap">{info.message}</p>
        {info.next && (
          <div className="p-3 rounded-lg bg-orange-50 border border-orange-200 text-sm text-slate-800">
            <span className="font-semibold">Next: </span>{info.next}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          {hasAction && (
            <button type="button" onClick={close} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer">
              Stay here
            </button>
          )}
          <button type="button" onClick={goNext} className="px-4 py-2 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-semibold cursor-pointer inline-flex items-center gap-1.5">
            {info.nextLabel || 'OK'}
            {hasAction && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
