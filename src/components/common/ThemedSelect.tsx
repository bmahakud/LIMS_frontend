import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

/**
 * Themed dropdown with the same look as the Results page selector
 * (white field, orange focus, rounded list with an orange check on the selected item).
 * A drop-in replacement for a native <select>: the browser draws native option lists
 * itself, so they can't follow the site theme.
 *
 * The list is rendered in a portal with fixed positioning so it is never clipped
 * inside scrollable modals. `required` is enforced through a hidden input, so the
 * browser's normal form validation still works.
 */
export interface ThemedSelectOption {
  value: string;
  label: React.ReactNode;
  /** Small grey text after the label, e.g. a unit. */
  hint?: React.ReactNode;
  disabled?: boolean;
  /** Optional heading; consecutive options with the same group are listed under it. */
  group?: string;
}

interface ThemedSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: ThemedSelectOption[];
  placeholder?: string;
  /** Shown (disabled) when there are no options. */
  emptyText?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  /** Extra classes for the field itself (e.g. 'pl-10' when an icon sits inside it). */
  fieldClassName?: string;
  id?: string;
  'aria-label'?: string;
}

const fieldClass =
  'w-full pr-3 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-300 dark:border-slate-700 ' +
  'text-xs sm:text-sm text-slate-900 dark:text-white flex items-center justify-between text-left ' +
  'focus:outline-none focus:border-[#D75D36] focus:ring-2 focus:ring-[#D75D36]/20 transition-colors';

export const ThemedSelect: React.FC<ThemedSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  emptyText = 'No options available',
  required,
  disabled,
  className = '',
  fieldClassName = '',
  id,
  'aria-label': ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState<{ left: number; top: number; width: number; bottom: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);
  const isEmpty = options.length === 0;

  const measure = useCallback(() => {
    const r = buttonRef.current?.getBoundingClientRect();
    if (r) setRect({ left: r.left, top: r.top, width: r.width, bottom: r.bottom });
  }, []);

  useLayoutEffect(() => {
    if (open) measure();
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (buttonRef.current?.contains(t) || listRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onScroll = (e: Event) => {
      // Keep the list attached to the field; ignore scrolling inside the list itself.
      if (listRef.current && e.target instanceof Node && listRef.current.contains(e.target)) return;
      measure();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, measure]);

  // Open upwards when there isn't room below.
  const LIST_MAX = 256;
  const openUp = rect ? window.innerHeight - rect.bottom < LIST_MAX + 8 && rect.top > window.innerHeight - rect.bottom : false;

  return (
    <div className={`relative ${className}`}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled || isEmpty}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((p) => !p)}
        className={`${fieldClass} ${/(^|\s)pl-/.test(fieldClassName) ? '' : 'pl-3'} ${/(^|\s)h-/.test(fieldClassName) ? '' : 'h-10'} ${fieldClassName} ${disabled || isEmpty ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span className={`truncate pr-2 ${selected ? '' : 'text-slate-400'}`}>
          {isEmpty ? emptyText : selected ? (
            <>
              {selected.label}
              {selected.hint && <span className="text-slate-400"> {selected.hint}</span>}
            </>
          ) : (
            placeholder
          )}
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => undefined}
          onFocus={() => buttonRef.current?.focus()}
          className="absolute left-0 bottom-0 w-full h-px opacity-0 pointer-events-none"
        />
      )}

      {open &&
        rect &&
        createPortal(
          <div
            ref={listRef}
            role="listbox"
            style={{
              position: 'fixed',
              left: rect.left,
              width: Math.max(rect.width, 220),
              ...(openUp ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
              maxHeight: LIST_MAX,
            }}
            className="overflow-y-auto rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 shadow-xl z-[1000] py-1"
          >
            {options.map((o, idx) => {
              const isSelected = o.value === value;
              const showGroup = !!o.group && (idx === 0 || options[idx - 1].group !== o.group);
              return (
                <React.Fragment key={o.value}>
                {showGroup && (
                  <div className="px-3 pt-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-t first:border-t-0 border-slate-100 dark:border-slate-700">
                    {o.group}
                  </div>
                )}
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={o.disabled}
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                    buttonRef.current?.focus();
                  }}
                  className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                    o.disabled
                      ? 'text-slate-300 cursor-not-allowed'
                      : 'hover:bg-orange-50 dark:hover:bg-slate-700 cursor-pointer'
                  } ${isSelected ? 'bg-orange-50/80 dark:bg-slate-700 text-[#B84522] font-semibold' : 'text-slate-700 dark:text-slate-200'}`}
                >
                  <span className="leading-snug">
                    {o.label}
                    {o.hint && <span className="text-slate-400"> {o.hint}</span>}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#D75D36] shrink-0" />}
                </button>
                </React.Fragment>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
};


/* ------------------------------------------------------------------------------------------
 * Drop-in replacement for a native <select>: same <option> children, same
 * onChange={(e) => ... e.target.value ...} handlers, so a page only renames the tag.
 * Layout classes from the old className (width, flex, left padding for an inside icon) are
 * kept; colours, heights and borders come from the shared theme so every dropdown matches.
 * ------------------------------------------------------------------------------------------ */
export interface NativeLikeChangeEvent {
  target: { value: string };
  currentTarget: { value: string };
}

interface ThemedNativeSelectProps {
  value: string | number | null | undefined;
  onChange?: (e: NativeLikeChangeEvent) => void;
  children?: React.ReactNode;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  id?: string;
  'aria-label'?: string;
}

function optionText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(optionText).join('');
  if (React.isValidElement(node)) return optionText((node.props as any).children);
  return '';
}

function collectOptions(children: React.ReactNode, out: ThemedSelectOption[] = []): ThemedSelectOption[] {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const props = child.props as any;
    if (child.type === React.Fragment) {
      collectOptions(props.children, out);
      return;
    }
    if (child.type === 'option') {
      const value = props.value !== undefined && props.value !== null ? String(props.value) : optionText(props.children);
      out.push({ value, label: props.children, disabled: !!props.disabled });
    }
  });
  return out;
}

const LAYOUT_CLASS = /^((sm|md|lg|xl):)?(w-|min-w-|max-w-|flex-1|flex-auto|flex-none|grow|shrink|basis-|col-span-)/;
const INNER_PAD_CLASS = /^((sm|md|lg|xl):)?(pl-|h-(9|10|11|12)$)/;

export const ThemedNativeSelect: React.FC<ThemedNativeSelectProps> = ({
  value,
  onChange,
  children,
  required,
  disabled,
  className = '',
  placeholder,
  id,
  'aria-label': ariaLabel,
}) => {
  const options = collectOptions(children);
  const tokens = className.split(/\s+/).filter(Boolean);
  const wrapperClass = tokens.filter((t) => LAYOUT_CLASS.test(t)).join(' ') || 'w-full';
  const innerPad = tokens.filter((t) => INNER_PAD_CLASS.test(t)).join(' ');
  return (
    <ThemedSelect
      id={id}
      aria-label={ariaLabel}
      value={value === null || value === undefined ? '' : String(value)}
      onChange={(v) => onChange?.({ target: { value: v }, currentTarget: { value: v } })}
      options={options}
      required={required}
      disabled={disabled}
      placeholder={placeholder}
      className={wrapperClass}
      fieldClassName={innerPad}
    />
  );
};
