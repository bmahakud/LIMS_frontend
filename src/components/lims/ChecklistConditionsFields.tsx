/**
 * Extra R-01 checklist conditions (DC Procedure R-01, page 5):
 *   CCS Temperature [..°C] Soaking [..] Hours
 *   TC Temperature T1, T2, T3, T4 [°C]
 *   OTHERS ........
 * Shown in the Register Sample page and the sample's Configure Tests window.
 */

export interface ChecklistConditions {
  ccsTemp: string;
  ccsHours: string;
  tcTemps: string[]; // always 4 entries: T1..T4
  others: string;
}

export const EMPTY_CONDITIONS: ChecklistConditions = {
  ccsTemp: '',
  ccsHours: '',
  tcTemps: ['', '', '', ''],
  others: '',
};

/** Restore the form values from a saved checklist. */
export function conditionsFromChecklist(checklist: any): ChecklistConditions {
  const tc: any[] = Array.isArray(checklist?.tc_temperatures_c) ? checklist.tc_temperatures_c : [];
  return {
    ccsTemp: checklist?.ccs_temp_c != null ? String(checklist.ccs_temp_c) : '',
    ccsHours: checklist?.ccs_soaking_hours != null ? String(checklist.ccs_soaking_hours) : '',
    tcTemps: [0, 1, 2, 3].map((i) => (tc[i] != null ? String(tc[i]) : '')),
    others: checklist?.other_tests_description || '',
  };
}

/** Fields to send to the checklist API (only for the tests that are selected). */
export function conditionsPayload(c: ChecklistConditions, selectedTests: string[]) {
  const hasCcs = selectedTests.includes('CCS');
  const hasTc = selectedTests.includes('TC');
  return {
    ccs_temp_c: hasCcs && c.ccsTemp ? parseInt(c.ccsTemp, 10) : null,
    ccs_soaking_hours: hasCcs && c.ccsHours ? c.ccsHours : null,
    tc_temperatures_c: hasTc
      ? c.tcTemps.filter((t) => t.trim() !== '').map((t) => parseInt(t, 10)).filter((n) => !Number.isNaN(n))
      : [],
    other_tests_description: c.others.trim(),
  };
}

const inputClass =
  'w-full h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs font-mono focus:outline-none focus:border-[#D75D36]';

export function ChecklistConditionsFields({
  selectedTests,
  value,
  onChange,
}: {
  selectedTests: string[];
  value: ChecklistConditions;
  onChange: (next: ChecklistConditions) => void;
}) {
  const set = (patch: Partial<ChecklistConditions>) => onChange({ ...value, ...patch });

  return (
    <div className="space-y-3">
      {selectedTests.includes('CCS') && (
        <div className="p-3 rounded-lg bg-orange-50/70 border border-orange-200 space-y-2">
          <div className="text-[11px] font-bold text-slate-800">
            Cold Crushing Strength (CCS) — test temperature &amp; soaking (R-01)
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">CCS Temperature (&deg;C)</label>
              <input
                type="number"
                value={value.ccsTemp}
                onChange={(e) => set({ ccsTemp: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">CCS Soaking (Hours)</label>
              <input
                type="number"
                step="0.5"
                value={value.ccsHours}
                onChange={(e) => set({ ccsHours: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <p className="text-[10px] text-slate-500">Leave empty for CCS at room temperature (as received).</p>
        </div>
      )}

      {selectedTests.includes('TC') && (
        <div className="p-3 rounded-lg bg-orange-50/70 border border-orange-200 space-y-2">
          <div className="text-[11px] font-bold text-slate-800">
            Thermal Conductivity (TC) — measuring temperatures (R-01)
          </div>
          <div className="grid grid-cols-4 gap-2">
            {value.tcTemps.map((t, i) => (
              <div key={i}>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">T{i + 1} (&deg;C)</label>
                <input
                  type="number"
                  value={t}
                  onChange={(e) => {
                    const next = [...value.tcTemps];
                    next[i] = e.target.value;
                    set({ tcTemps: next });
                  }}
                  className={inputClass}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
          Others (tests not in the list, optional)
        </label>
        <input
          type="text"
          value={value.others}
          onChange={(e) => set({ others: e.target.value })}
          className="w-full h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs focus:outline-none focus:border-[#D75D36]"
        />
      </div>
    </div>
  );
}
