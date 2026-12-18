import React, { useState } from 'react';
import { Cpu, Upload, FileSpreadsheet, Scale, Gauge, Loader2, Sparkles, Flame, Thermometer } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';

interface InstrumentFeedPanelProps {
  activeRunId: string;
  onSuccess: (message: string) => Promise<void> | void;
  onError: (message: string) => void;
}

type AdapterTab = 'XRF' | 'BALANCE' | 'CCS' | 'TC' | 'RUL' | 'DIL';

export const InstrumentFeedPanel: React.FC<InstrumentFeedPanelProps> = ({
  activeRunId,
  onSuccess,
  onError,
}) => {
  const [activeTab, setActiveTab] = useState<AdapterTab>('XRF');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // XRF state
  // Starts empty: an example in the box could be ingested by mistake as real results.
  const [xrfText, setXrfText] = useState('');

  // Digital Balance state
  const [dryMass, setDryMass] = useState('');
  const [soakedMass, setSoakedMass] = useState('');
  const [hydroMass, setHydroMass] = useState('');
  const [waterDensity, setWaterDensity] = useState('1.000');

  // CCS PLC state
  const [peakLoadKn, setPeakLoadKn] = useState('');
  const [areaMm2, setAreaMm2] = useState('2500');

  // Thermal Conductivity state
  const [tcText, setTcText] = useState('');

  // RUL / Creep state
  const [rulT05, setRulT05] = useState('');
  const [rulT2, setRulT2] = useState('');
  const [rulT5, setRulT5] = useState('');
  const [creepPct, setCreepPct] = useState('');

  // Dilatometer state
  const [dilTemp, setDilTemp] = useState('1000');
  const [dilExpPct, setDilExpPct] = useState('');

  const parseXrfFileContent = (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    try {
      if (trimmed.startsWith('{')) {
        const parsed = JSON.parse(trimmed);
        const lines = Object.entries(parsed).map(([k, v]) => `${k}: ${v}`);
        setXrfText(lines.join('\n'));
        return;
      }
    } catch {
      // Fall through to CSV / line parser
    }
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const pairs: string[] = [];
    for (const line of lines) {
      const parts = line.split(/[,:;\t=]+/).map((p) => p.trim());
      if (parts.length >= 2 && !Number.isNaN(Number(parts[1]))) {
        pairs.push(`${parts[0]}: ${parts[1]}`);
      }
    }
    if (pairs.length > 0) {
      setXrfText(pairs.join('\n'));
    }
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: AdapterTab
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      if (target === 'XRF') {
        parseXrfFileContent(text);
      } else if (target === 'BALANCE') {
        const nums = text.match(/[-+]?\d*\.?\d+/g) || [];
        if (nums.length >= 3) {
          setDryMass(nums[0] || '');
          setSoakedMass(nums[1] || '');
          setHydroMass(nums[2] || '');
          if (nums[3]) setWaterDensity(nums[3]);
        }
      } else if (target === 'CCS') {
        try {
          if (text.trim().startsWith('{')) {
            const parsed = JSON.parse(text);
            if (parsed.peak_load_kn) setPeakLoadKn(String(parsed.peak_load_kn));
            if (parsed.area_mm2) setAreaMm2(String(parsed.area_mm2));
            return;
          }
        } catch {
          // Fall through to numeric regex
        }
        const nums = text.match(/[-+]?\d*\.?\d+/g) || [];
        if (nums.length >= 1) setPeakLoadKn(nums[0] || '');
        if (nums.length >= 2) setAreaMm2(nums[1] || '');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleXrfSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRunId) {
      onError('Select or start an Active Test Run before importing instrument data.');
      return;
    }
    const oxides: Record<string, number> = {};
    for (const line of xrfText.split(/\r?\n/)) {
      const cleaned = line.trim();
      if (!cleaned) continue;
      const parts = cleaned.split(/[,:;\t=]+/).map((p) => p.trim());
      if (parts.length >= 2 && !Number.isNaN(Number(parts[1]))) {
        oxides[parts[0]] = Number(parts[1]);
      }
    }
    if (Object.keys(oxides).length === 0) {
      onError('No valid oxide key/value pairs found (e.g. SiO2: 96.20).');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await apiClient.request<any[]>(
        `/api/v1/results/runs/${activeRunId}/xrf-import/`,
        {
          method: 'POST',
          body: JSON.stringify({ oxides }),
        }
      );
      await onSuccess(`XRF Adapter ingested ${data.length} oxide results cleanly.`);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'XRF import failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBalanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRunId) {
      onError('Select or start an Active Test Run before importing balance readings.');
      return;
    }
    setIsSubmitting(true);
    try {
      const data = await apiClient.request<any[]>(
        `/api/v1/results/runs/${activeRunId}/balance-feed/`,
        {
          method: 'POST',
          body: JSON.stringify({
            dry_mass_g: dryMass,
            soaked_mass_g: soakedMass,
            hydrostatic_mass_g: hydroMass,
            water_density_g_cm3: waterDensity || '1.000',
            bd_unit: 'kg/m3',
          }),
        }
      );
      await onSuccess(
        `Digital Balance Adapter computed ${data.length} ISO 5017 AP/BD result(s).`
      );
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Balance feed failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCcsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRunId) {
      onError('Select or start an Active Test Run before importing CCS machine data.');
      return;
    }
    setIsSubmitting(true);
    try {
      const data = await apiClient.request<any[]>(
        `/api/v1/results/runs/${activeRunId}/ccs-machine/`,
        {
          method: 'POST',
          body: JSON.stringify({
            peak_load_kn: peakLoadKn,
            area_mm2: areaMm2,
          }),
        }
      );
      await onSuccess(
        `CCS PLC Adapter computed ${data.length} ISO 10059-1 compressive strength result(s).`
      );
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'CCS PLC feed failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTcSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRunId) {
      onError('Select or start an Active Test Run before importing Thermal Conductivity data.');
      return;
    }
    const readings: { temp_c: number; k_w_mk: number }[] = [];
    for (const line of tcText.split(/\r?\n/)) {
      const parts = line.trim().split(/[,:;\t=]+/).map((p) => p.trim());
      if (parts.length >= 2 && !Number.isNaN(Number(parts[0])) && !Number.isNaN(Number(parts[1]))) {
        readings.push({ temp_c: Number(parts[0]), k_w_mk: Number(parts[1]) });
      }
    }
    if (readings.length === 0) {
      onError('Enter valid temperature:conductivity pairs (e.g. 400: 1.42).');
      return;
    }
    setIsSubmitting(true);
    try {
      const data = await apiClient.request<any[]>(
        `/api/v1/results/runs/${activeRunId}/thermal-conductivity/`,
        { method: 'POST', body: JSON.stringify({ readings }) }
      );
      await onSuccess(`Thermal Conductivity Adapter ingested ${data.length} curve point(s).`);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Thermal Conductivity import failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRulSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRunId) {
      onError('Select or start an Active Test Run before importing RUL/Creep data.');
      return;
    }
    setIsSubmitting(true);
    try {
      const data = await apiClient.request<any[]>(
        `/api/v1/results/runs/${activeRunId}/rul-creep/`,
        {
          method: 'POST',
          body: JSON.stringify({
            t05_c: rulT05 || null,
            t2_c: rulT2 || null,
            t5_c: rulT5 || null,
            creep_pct: creepPct || null,
          }),
        }
      );
      await onSuccess(`RUL & Creep Adapter ingested ${data.length} result(s).`);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'RUL/Creep import failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDilSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRunId) {
      onError('Select or start an Active Test Run before importing Dilatometer data.');
      return;
    }
    setIsSubmitting(true);
    try {
      const data = await apiClient.request<any[]>(
        `/api/v1/results/runs/${activeRunId}/dilatometer/`,
        {
          method: 'POST',
          body: JSON.stringify({
            max_temp_c: dilTemp,
            linear_expansion_pct: dilExpPct,
          }),
        }
      );
      await onSuccess(`Dilatometer Adapter recorded ${data.length} thermal expansion result.`);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Dilatometer import failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#D75D36] focus:ring-2 focus:ring-[#D75D36]/20';

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D75D36]">
            <Cpu className="w-3.5 h-3.5" />
            Phase 2 Direct Instrument Adapters
          </div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight mt-0.5">
            Automated Instrument Feed (XRF / Digital Balance / CCS PLC)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Import instrument export files (.csv, .txt, .json) or stream readings directly into the selected Test Run.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('XRF')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              activeTab === 'XRF'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            WD-XRF Export
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('BALANCE')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              activeTab === 'BALANCE'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            Digital Balance
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('CCS')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              activeTab === 'CCS'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            CCS PLC Press
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('TC')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              activeTab === 'TC'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Thermal Cond
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('RUL')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              activeTab === 'RUL'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Thermometer className="w-3.5 h-3.5" />
            RUL / Creep
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('DIL')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              activeTab === 'DIL'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            Dilatometer
          </button>
        </div>
      </div>

      {activeTab === 'XRF' && (
        <form onSubmit={handleXrfSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-700">
              Oxide Composition Export (CSV / Key-Value / JSON)
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Upload XRF File
              <input
                type="file"
                accept=".csv,.txt,.json"
                onChange={(e) => handleFileUpload(e, 'XRF')}
                className="hidden"
              />
            </label>
          </div>
          <textarea
            rows={4}
            value={xrfText}
            placeholder={'Paste the XRF export or click Upload XRF File, e.g.\nAl2O3: 71.5\nSiO2: 23.8\nFe2O3: 1.6'}
            onChange={(e) => setXrfText(e.target.value)}
            className="w-full p-3 rounded-lg border border-slate-300 font-mono text-xs text-slate-800 focus:outline-none focus:border-[#D75D36]"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D75D36] hover:bg-[#c04e2a] text-white text-xs font-semibold disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Ingest XRF Oxides into Active Run
          </button>
        </form>
      )}

      {activeTab === 'BALANCE' && (
        <form onSubmit={handleBalanceSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Serial / USB Weighing Balance Stream (ISO 5017)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDryMass('185.40');
                  setSoakedMass('208.10');
                  setHydroMass('108.35');
                  setWaterDensity('1.000');
                }}
                className="px-3 py-1.5 rounded-lg bg-orange-50 text-[#D75D36] border border-orange-200 text-xs font-semibold hover:bg-orange-100"
              >
                Load Sample Stream
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Serial Log
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={(e) => handleFileUpload(e, 'BALANCE')}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Dry Mass m1 (g)</label>
              <input value={dryMass} onChange={(e) => setDryMass(e.target.value)} required className={inputClass} placeholder="185.40" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Soaked Mass m3 (g)</label>
              <input value={soakedMass} onChange={(e) => setSoakedMass(e.target.value)} required className={inputClass} placeholder="208.10" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hydrostatic m2 (g)</label>
              <input value={hydroMass} onChange={(e) => setHydroMass(e.target.value)} required className={inputClass} placeholder="108.35" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Water Density (g/cm³)</label>
              <input value={waterDensity} onChange={(e) => setWaterDensity(e.target.value)} className={inputClass} placeholder="1.000" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D75D36] hover:bg-[#c04e2a] text-white text-xs font-semibold disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Scale className="w-4 h-4" />}
            Ingest Balance Readings &amp; Compute AP/BD
          </button>
        </form>
      )}

      {activeTab === 'CCS' && (
        <form onSubmit={handleCcsSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Compression Press PLC Output (ISO 10059-1)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPeakLoadKn('145.5');
                  setAreaMm2('2500');
                }}
                className="px-3 py-1.5 rounded-lg bg-orange-50 text-[#D75D36] border border-orange-200 text-xs font-semibold hover:bg-orange-100"
              >
                Load Sample PLC Pull
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload PLC File
                <input
                  type="file"
                  accept=".csv,.txt,.json"
                  onChange={(e) => handleFileUpload(e, 'CCS')}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Peak Load (kN)</label>
              <input value={peakLoadKn} onChange={(e) => setPeakLoadKn(e.target.value)} required className={inputClass} placeholder="145.5" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cross-Sectional Area (mm²)</label>
              <input value={areaMm2} onChange={(e) => setAreaMm2(e.target.value)} required className={inputClass} placeholder="2500" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D75D36] hover:bg-[#c04e2a] text-white text-xs font-semibold disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gauge className="w-4 h-4" />}
            Ingest CCS PLC Data &amp; Compute MPa
          </button>
        </form>
      )}

      {activeTab === 'TC' && (
        <form onSubmit={handleTcSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Sino Steel 04T Hot-Wire Curve (Temp °C : Conductivity W/mK)
            </span>
          </div>
          <textarea
            rows={4}
            value={tcText}
            placeholder={'Temperature °C : conductivity W/mK, one per line, e.g.\n400: 1.420\n800: 1.610'}
            onChange={(e) => setTcText(e.target.value)}
            className="w-full p-3 rounded-lg border border-slate-300 font-mono text-xs text-slate-800 focus:outline-none focus:border-[#D75D36]"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D75D36] hover:bg-[#c04e2a] text-white text-xs font-semibold disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flame className="w-4 h-4" />}
            Ingest Thermal Conductivity Curve
          </button>
        </form>
      )}

      {activeTab === 'RUL' && (
        <form onSubmit={handleRulSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              NETZSCH RUL/CIC 421 High-Temp Softening &amp; 50h Creep (ISO 3187 / ISO 1893)
            </span>
            <button
              type="button"
              onClick={() => {
                setRulT05('1580');
                setRulT2('1635');
                setRulT5('1670');
                setCreepPct('0.18');
              }}
              className="px-3 py-1.5 rounded-lg bg-orange-50 text-[#D75D36] border border-orange-200 text-xs font-semibold hover:bg-orange-100"
            >
              Load Sample Curve
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">RUL T(0.5%) °C</label>
              <input value={rulT05} onChange={(e) => setRulT05(e.target.value)} className={inputClass} placeholder="1580" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">RUL T(2%) °C</label>
              <input value={rulT2} onChange={(e) => setRulT2(e.target.value)} className={inputClass} placeholder="1635" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">RUL T(5%) °C</label>
              <input value={rulT5} onChange={(e) => setRulT5(e.target.value)} className={inputClass} placeholder="1670" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Creep (%)</label>
              <input value={creepPct} onChange={(e) => setCreepPct(e.target.value)} className={inputClass} placeholder="0.18" />
            </div>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D75D36] hover:bg-[#c04e2a] text-white text-xs font-semibold disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Thermometer className="w-4 h-4" />}
            Ingest RUL / Creep Data
          </button>
        </form>
      )}

      {activeTab === 'DIL' && (
        <form onSubmit={handleDilSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Dilatometer Reversible Thermal Expansion (EN 993-19)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Temperature (°C)</label>
              <input value={dilTemp} onChange={(e) => setDilTemp(e.target.value)} required className={inputClass} placeholder="1000" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Linear Expansion (%)</label>
              <input value={dilExpPct} onChange={(e) => setDilExpPct(e.target.value)} required className={inputClass} placeholder="0.68" />
            </div>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D75D36] hover:bg-[#c04e2a] text-white text-xs font-semibold disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cpu className="w-4 h-4" />}
            Ingest Dilatometer Expansion
          </button>
        </form>
      )}
    </div>
  );
};
