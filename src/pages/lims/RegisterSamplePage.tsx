import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, AlertCircle, Plus, Layers, CheckCircle2, ClipboardList } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { LIMSLayout } from './LIMSLayout';
import {
  TEST_CATALOGUE,
  R01_TESTS,
  TEST_PRESETS,
  inferPresetKey,
  standardFor,
  standardsSummary,
} from '../../constants/testPresets';
import {
  ChecklistConditionsFields,
  EMPTY_CONDITIONS,
  conditionsPayload,
  type ChecklistConditions,
} from '../../components/lims/ChecklistConditionsFields';
import { ThemedNativeSelect } from '../../components/common/ThemedSelect';
import { useToastMessage, showNextStep } from '../../components/common/Toast';

export const RegisterSamplePage: React.FC = () => {
  const navigate = useNavigate();
  const [materialLots, setMaterialLots] = useState<any[]>([]);
  const [facilities, setFacilities] = useState<{ id: string; name: string }[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [showAddLot, setShowAddLot] = useState(false);
  const [newLotForm, setNewLotForm] = useState({
    lot_number: 'LOT-2026-001',
    project: '',
    material: '',
    vendor: '',
    quantity_units: 5000,
    manufacturing_date: new Date().toISOString().split('T')[0],
  });
  const [isAddingLot, setIsAddingLot] = useState(false);
  const [addLotError, setAddLotError] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  useToastMessage(errorMessage, 'error');
  const [customCategory, setCustomCategory] = useState('');

  // Standard Test Preset & Customize State (Procedure R-01)
  const [selectedPresetKey, setSelectedPresetKey] = useState('STANDARD_R01');
  const [isCustomizingTests, setIsCustomizingTests] = useState(false);
  const [hasManuallyCustomized, setHasManuallyCustomized] = useState(false);
  const [selectedTests, setSelectedTests] = useState<string[]>(['BD', 'AP', 'CCS', 'PLC', 'CHEMICAL_ANALYSIS']);
  const [plcTemp, setPlcTemp] = useState('1500');
  const [plcHours, setPlcHours] = useState('5.0');
  // Phase 2: tests added beyond the predefined set need a reason
  const [addOnReason, setAddOnReason] = useState('');
  // R-01 checklist conditions: CCS temp/soaking, TC T1-T4, Others
  const [conditions, setConditions] = useState<ChecklistConditions>(EMPTY_CONDITIONS);

  const [formData, setFormData] = useState({
    // Blank = the server generates a unique code (DC-SMP-<year>-0001 / next CRC number)
    sample_code: '',
    crc_code: '',
    material_lot: '',
    current_facility: '',
    sample_category: 'BRICKS',
    quantity_bricks: 6,
    sampling_date: new Date().toISOString().split('T')[0],
    sampled_by: 'DC Inspector',
    lead_time_days: 7,
    is_counter_sample: false,
    notes: 'Sampled per Danieli Corus Quality Standards.',
  });

  useEffect(() => {
    const loadMasterData = async () => {
      setIsLoading(true);
      try {
        const [lotsData, labsData, pData, mData, vData] = await Promise.all([
          apiClient.request<any>('/api/v1/projects/lots/'),
          apiClient.request<any>('/api/v1/laboratory/labs/'),
          apiClient.request<any>('/api/v1/projects/projects/'),
          apiClient.request<any>('/api/v1/projects/materials/'),
          apiClient.request<any>('/api/v1/projects/vendors/'),
        ]);
        const lots = lotsData.results || lotsData || [];
        const labs = labsData.results || labsData || [];
        const pList = pData.results || pData || [];
        const mList = mData.results || mData || [];
        const vList = vData.results || vData || [];

        setMaterialLots(lots);
        setProjects(pList);
        setMaterials(mList);
        setVendors(vList);

        if (lots.length === 0) {
          setShowAddLot(true);
        }

        setNewLotForm(prev => ({
          ...prev,
          project: pList.length > 0 ? pList[0].id : '',
          material: mList.length > 0 ? mList[0].id : '',
          vendor: vList.length > 0 ? vList[0].id : '',
        }));

        const facMap = new Map<string, string>();
        for (const l of labs) {
          if (l.facility && !facMap.has(l.facility)) {
            facMap.set(l.facility, l.facility_name || 'Refractory Testing Lab');
          }
        }
        const uniqueFacilities = Array.from(facMap.entries()).map(([id, name]) => ({ id, name }));
        setFacilities(uniqueFacilities);

        setFormData((prev) => ({
          ...prev,
          material_lot: lots.length > 0 ? lots[0].id : '',
          current_facility: uniqueFacilities.length > 0 ? uniqueFacilities[0].id : '',
        }));
      } catch {
        setErrorMessage('Could not load material lots or facilities from server.');
      } finally {
        setIsLoading(false);
      }
    };
    loadMasterData();
  }, []);

  useEffect(() => {
    if (hasManuallyCustomized) return;
    const activeLot = materialLots.find((l) => l.id === formData.material_lot);
    const inferredKey = inferPresetKey(formData.sample_category, activeLot?.material_name || '');
    const preset = TEST_PRESETS.find((p) => p.key === inferredKey);
    if (preset) {
      setSelectedPresetKey(inferredKey);
      setSelectedTests(preset.tests);
      setPlcTemp(preset.plcTemp);
      setPlcHours(preset.plcHours);
    }
  }, [formData.sample_category, formData.material_lot, materialLots, hasManuallyCustomized]);

  const applyPreset = (presetKey: string) => {
    const preset = TEST_PRESETS.find((p) => p.key === presetKey);
    setSelectedPresetKey(presetKey);
    setHasManuallyCustomized(true);
    if (preset) {
      setSelectedTests(preset.tests);
      setPlcTemp(preset.plcTemp);
      setPlcHours(preset.plcHours);
    }
  };

  const presetTests = TEST_PRESETS.find((p) => p.key === selectedPresetKey)?.tests || [];
  const additionalTests = selectedTests.filter((t) => !presetTests.includes(t));

  const toggleTestCode = (code: string) => {
    setHasManuallyCustomized(true);
    setSelectedTests((prev) =>
      prev.includes(code) ? prev.filter((t) => t !== code) : [...prev, code]
    );
  };

  const handleCreateLot = async () => {
    if (!newLotForm.lot_number.trim() || !newLotForm.project || !newLotForm.material || !newLotForm.vendor) {
      setAddLotError('Please fill in lot number, project, material grade, and vendor.');
      return;
    }
    setIsAddingLot(true);
    setAddLotError('');
    try {
      const created = await apiClient.request<any>('/api/v1/projects/lots/', {
        method: 'POST',
        body: JSON.stringify({
          ...newLotForm,
          quantity_units: parseInt(String(newLotForm.quantity_units)) || 1000,
          manufacturing_date: newLotForm.manufacturing_date || null,
        }),
      });
      const proj = projects.find(p => p.id === created.project);
      const mat = materials.find(m => m.id === created.material);
      const vend = vendors.find(v => v.id === created.vendor);
      const fullLot = {
        ...created,
        project_code: proj?.code || '',
        material_name: mat?.name || 'Refractory Grade',
        vendor_name: vend?.name || '',
      };
      setMaterialLots(prev => [fullLot, ...prev]);
      setFormData(prev => ({ ...prev, material_lot: created.id }));
      setShowAddLot(false);
    } catch (err: any) {
      setAddLotError(err instanceof ApiError ? err.message : 'Failed to register delivery lot.');
    } finally {
      setIsAddingLot(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      let lotId = formData.material_lot;
      if (!lotId && showAddLot) {
        if (!newLotForm.lot_number.trim() || !newLotForm.project || !newLotForm.material || !newLotForm.vendor) {
          setErrorMessage('Please fill in lot number, project, material grade, and vendor.');
          setIsSubmitting(false);
          return;
        }
        const createdLot = await apiClient.request<any>('/api/v1/projects/lots/', {
          method: 'POST',
          body: JSON.stringify({
            ...newLotForm,
            quantity_units: parseInt(String(newLotForm.quantity_units)) || 1000,
            manufacturing_date: newLotForm.manufacturing_date || null,
          }),
        });
        lotId = createdLot.id;
        setFormData((prev) => ({ ...prev, material_lot: createdLot.id }));
        setShowAddLot(false);
      }

      if (additionalTests.length > 0 && addOnReason.trim().length < 5) {
        setErrorMessage('Please give a reason (min 5 characters) for the tests added beyond the predefined set.');
        setIsSubmitting(false);
        return;
      }

      if (!lotId || !formData.current_facility) {
        setErrorMessage('Please select a material lot and receiving facility.');
        setIsSubmitting(false);
        return;
      }

      let finalNotes = formData.notes;
      if (formData.sample_category === 'OTHER' && customCategory.trim()) {
        finalNotes = `[Custom Category: ${customCategory.trim()}] ${finalNotes}`.trim();
      }
      const payload = {
        ...formData,
        material_lot: lotId,
        notes: finalNotes,
        sample_code: formData.sample_code.trim(),
        crc_code: formData.crc_code.trim(),
      };
      const created = await apiClient.request<any>('/api/v1/samples/samples/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (selectedTests.length > 0) {
        await apiClient.request(`/api/v1/samples/samples/${created.id}/checklist/`, {
          method: 'POST',
          body: JSON.stringify({
            tests_selected: selectedTests,
            plc_temp_c: plcTemp ? parseInt(plcTemp) : null,
            plc_soaking_hours: plcHours || null,
            chemical_elements: selectedTests.includes('CHEMICAL_ANALYSIS')
              ? ['Al2O3', 'SiO2', 'Fe2O3', 'TiO2', 'K2O', 'Na2O', 'CaO', 'MgO', 'P2O5']
              : [],
            testing_standards_followed: standardsSummary(selectedTests, selectedPresetKey),
            ...conditionsPayload(conditions, selectedTests),
            preset_key: selectedPresetKey,
            additional_tests: additionalTests,
            additional_tests_reason: additionalTests.length > 0 ? addOnReason.trim() : '',
          }),
        });
      }
      navigate(`/lims/samples/${created.id}`);
      showNextStep({
        title: 'Sample registered',
        message: `Sample ${created.sample_code} has been registered with its unique sample and CRC codes.`,
        next: 'When the sample arrives at the lab, record its intake and inspection (by web, or by scanning its QR with the mobile app).',
        nextLabel: 'Go to Intake & Inspection',
        nextPath: `/lims/receipt?sample=${created.id}`,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to register sample.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#D75D36] focus:ring-2 focus:ring-[#D75D36]/20 transition-all';

  return (
    <LIMSLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        <Link
          to="/lims/samples"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#D75D36] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Sample Registry</span>
        </Link>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="pb-5 mb-6 border-b border-slate-200">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#D75D36]">
              Sample Intake Registration
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-1">
              Register New Refractory Sample
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Creates a permanent sample record with a unique QR barcode token for shop-floor tracking.
            </p>
          </div>

          {/* Educational Quick Guide Card */}
          <div className="mb-6 p-4 rounded-xl bg-orange-50/60 border border-orange-200/80 text-xs text-slate-700">
            <span className="font-bold text-orange-950 uppercase tracking-wider text-[11px] block mb-1">
              Key Terms Explained:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-slate-600">
              <div>
                <strong className="text-slate-900 block font-semibold">1. Sample Code (Pallet ID):</strong>
                The delivery tag stamped on the physical crate arriving at the laboratory.
              </div>
              <div>
                <strong className="text-slate-900 block font-semibold">2. CRC Lab Code:</strong>
                Ceramics Research Centre blind ledger ID for objective, unbiased testing.
              </div>
              <div>
                <strong className="text-slate-900 block font-semibold">3. Material Lot (Batch):</strong>
                The manufacturer's batch baked in the factory kiln under identical heat.
              </div>
            </div>
          </div>

          {errorMessage && (
            <div className="mb-6 p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {isLoading ? (
            <div className="py-16 flex flex-col items-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#D75D36]" />
              <span>Loading lots and facilities...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Sample Code (Pallet ID)
                  </label>
                  <p className="text-[11px] text-slate-500 mb-1.5">Supplier pallet tag, or leave blank to auto-generate</p>
                  <input
                    type="text"
                    value={formData.sample_code}
                    onChange={(e) => setFormData({ ...formData, sample_code: e.target.value })}
                    placeholder="Auto: DC-SMP-2026-0001"
                    className={`${inputClass} font-mono font-medium`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    CRC Lab Code
                  </label>
                  <p className="text-[11px] text-slate-500 mb-1.5">Blind testing ledger ID, or leave blank to auto-generate</p>
                  <input
                    type="text"
                    value={formData.crc_code}
                    onChange={(e) => setFormData({ ...formData, crc_code: e.target.value })}
                    placeholder="Auto: next CRC number"
                    className={`${inputClass} font-mono font-medium`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Sample Category *
                  </label>
                  <p className="text-[11px] text-slate-500 mb-1.5">Type of refractory product</p>
                  <ThemedNativeSelect
                    value={formData.sample_category}
                    onChange={(e) => setFormData({ ...formData, sample_category: e.target.value })}
                    className={inputClass}
                  >
                    <option value="BRICKS">Pre-fired Shaped Bricks</option>
                    <option value="CASTABLE">Castable / Monolithic Mix (e.g. LCC)</option>
                    <option value="INSULATION">Thermal Insulation Bricks &amp; Boards</option>
                    <option value="MORTAR">High-Temp Jointing Mortar</option>
                    <option value="OTHER">Other / Custom Category</option>
                  </ThemedNativeSelect>
                </div>
              </div>

              {formData.sample_category === 'OTHER' && (
                <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 animate-in fade-in duration-150">
                  <label className="block text-xs font-bold text-amber-900 uppercase tracking-wider mb-1.5">
                    Specify Custom Refractory Category *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ceramic Fiber, Taphole Clay, Pre-cast Shapes, Slide Gate Plate"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className={`${inputClass} border-amber-300 focus:border-[#D75D36]`}
                  />
                  <p className="text-[11px] text-amber-700 mt-1">
                    Enter the client-specific or unlisted refractory type to be logged with this sample.
                  </p>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-slate-700">
                    Material Delivery Lot &amp; Refractory Quality *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddLot(!showAddLot);
                      setAddLotError('');
                    }}
                    className="text-xs font-bold text-[#D75D36] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    {showAddLot ? '← Select Existing Lot' : '+ Quick Register Delivery Lot'}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mb-1.5">
                  Select Project Campaign, Kiln Production Batch (Lot), and Material Grade
                </p>

                {showAddLot ? (
                  <div className="p-4 bg-orange-50/50 border border-orange-200 rounded-xl space-y-3 mb-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#B84522]">
                      <Layers className="w-4 h-4 text-[#D75D36]" />
                      <span>Register Incoming Kiln Delivery Lot</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Lot Number / Heat *</label>
                        <input
                          type="text"
                          required
                          value={newLotForm.lot_number}
                          onChange={(e) => setNewLotForm({ ...newLotForm, lot_number: e.target.value })}
                          className={`${inputClass} font-mono`}
                          placeholder="e.g. LOT-2026-001"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Project Campaign *</label>
                        <ThemedNativeSelect
                          value={newLotForm.project}
                          onChange={(e) => setNewLotForm({ ...newLotForm, project: e.target.value })}
                          className={inputClass}
                        >
                          {projects.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.code} ({p.name})
                            </option>
                          ))}
                        </ThemedNativeSelect>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Refractory Material Grade *</label>
                        <ThemedNativeSelect
                          value={newLotForm.material}
                          onChange={(e) => setNewLotForm({ ...newLotForm, material: e.target.value })}
                          className={inputClass}
                        >
                          {materials.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.code})
                            </option>
                          ))}
                        </ThemedNativeSelect>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Manufacturer / Vendor *</label>
                        <ThemedNativeSelect
                          value={newLotForm.vendor}
                          onChange={(e) => setNewLotForm({ ...newLotForm, vendor: e.target.value })}
                          className={inputClass}
                        >
                          {vendors.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name} [{v.vendor_code}]
                            </option>
                          ))}
                        </ThemedNativeSelect>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Total Delivery Units *</label>
                        <input
                          type="number"
                          min={1}
                          value={newLotForm.quantity_units}
                          onChange={(e) => setNewLotForm({ ...newLotForm, quantity_units: parseInt(e.target.value) || 1 })}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Manufacturing Date</label>
                        <input
                          type="date"
                          value={newLotForm.manufacturing_date}
                          onChange={(e) => setNewLotForm({ ...newLotForm, manufacturing_date: e.target.value })}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      {addLotError ? (
                        <p className="text-xs text-rose-600 font-medium">{addLotError}</p>
                      ) : (
                        <span className="text-[11px] text-slate-500">Links batch to project campaign and vendor</span>
                      )}
                      <button
                        type="button"
                        disabled={isAddingLot}
                        onClick={handleCreateLot}
                        className="h-9 px-4 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold transition shadow-sm cursor-pointer disabled:opacity-50"
                      >
                        {isAddingLot ? 'Registering...' : 'Save & Select Lot'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <ThemedNativeSelect
                    value={formData.material_lot}
                    onChange={(e) => setFormData({ ...formData, material_lot: e.target.value })}
                    required
                    className={inputClass}
                  >
                    {materialLots.length === 0 ? (
                      <option value="">No lots registered. Click "+ Quick Register Delivery Lot" above.</option>
                    ) : (
                      materialLots.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.project_code} — {l.lot_number} — {l.material_name} ({l.vendor_name})
                        </option>
                      ))
                    )}
                  </ThemedNativeSelect>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Receiving Facility *
                  </label>
                  <p className="text-[11px] text-slate-500 mb-1.5">Testing laboratory site</p>
                  <ThemedNativeSelect
                    value={formData.current_facility}
                    onChange={(e) => setFormData({ ...formData, current_facility: e.target.value })}
                    required
                    className={inputClass}
                  >
                    {facilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </ThemedNativeSelect>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Quantity (Units) *
                  </label>
                  <p className="text-[11px] text-slate-500 mb-1.5">Full-size bricks / bags delivered</p>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={formData.quantity_bricks}
                    onChange={(e) => setFormData({ ...formData, quantity_bricks: parseInt(e.target.value) || 1 })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Lead Time (Days)
                  </label>
                  <p className="text-[11px] text-slate-500 mb-1.5">Turnaround for certificate release</p>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={formData.lead_time_days}
                    onChange={(e) => setFormData({ ...formData, lead_time_days: parseInt(e.target.value) || 7 })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Sampling Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.sampling_date}
                    onChange={(e) => setFormData({ ...formData, sampling_date: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Sampled By (Inspector) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.sampled_by}
                    onChange={(e) => setFormData({ ...formData, sampled_by: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_counter_sample}
                  onChange={(e) => setFormData({ ...formData, is_counter_sample: e.target.checked })}
                  className="w-4 h-4 accent-[#D75D36]"
                />
                <span className="text-sm font-medium text-slate-800">
                  Designate as retained Counter-Sample (Quality Archive)
                </span>
              </label>

              {/* Standard Test Selection Dropdown + Customize Toggle */}
              <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-[#D75D36]" />
                    <span className="text-sm font-bold text-slate-900">
                      Standard Test Selection (Procedure R-01)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCustomizingTests((prev) => !prev)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer self-start sm:self-auto ${
                      isCustomizingTests
                        ? 'bg-[#D75D36] text-white border-[#D75D36]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {isCustomizingTests ? 'Hide Custom Tests' : `Customize Tests (${selectedTests.length})`}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Standard Brick / Material Test Preset *
                  </label>
                  <ThemedNativeSelect
                    value={selectedPresetKey}
                    onChange={(e) => applyPreset(e.target.value)}
                    className={inputClass}
                  >
                    {TEST_PRESETS.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                      </option>
                    ))}
                  </ThemedNativeSelect>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {TEST_PRESETS.find((p) => p.key === selectedPresetKey)?.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {selectedTests.map((code) => (
                    <span
                      key={code}
                      className="inline-flex items-center px-2 py-0.5 rounded-md bg-white border border-orange-200 text-[11px] font-semibold text-[#B84522]"
                    >
                      {TEST_CATALOGUE[code]?.name || code}
                    </span>
                  ))}
                </div>

                {additionalTests.length > 0 && (
                  <div className="p-3 rounded-lg border border-amber-300 bg-amber-50 space-y-2">
                    <div className="text-xs font-semibold text-amber-800">
                      Added beyond the predefined set:{' '}
                      {additionalTests.map((c) => TEST_CATALOGUE[c]?.name || c).join(', ')}
                    </div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Reason for additional tests <span className="text-[#D75D36]">*</span>
                    </label>
                    <textarea
                      value={addOnReason}
                      onChange={(e) => setAddOnReason(e.target.value)}
                      rows={2}
                      placeholder="e.g. Client requested RUL confirmation for this lot"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs outline-none focus:border-[#D75D36]"
                    />
                  </div>
                )}

                {isCustomizingTests && (
                  <div className="pt-2 space-y-3 border-t border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Customize Individual Tests ({selectedTests.length} selected)
                      </span>
                      <div className="flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setHasManuallyCustomized(true);
                            setSelectedTests(R01_TESTS);
                          }}
                          className="font-semibold text-[#D75D36] hover:underline cursor-pointer"
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setHasManuallyCustomized(true);
                            setSelectedTests([]);
                          }}
                          className="font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                      {R01_TESTS.map((code) => {
                        const info = TEST_CATALOGUE[code];
                        const isChecked = selectedTests.includes(code);
                        return (
                          <label
                            key={code}
                            className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                              isChecked
                                ? 'bg-[#FFF8F5] border-[#D75D36]'
                                : 'bg-white border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleTestCode(code)}
                              className="w-4 h-4 accent-[#D75D36] mt-0.5 shrink-0 cursor-pointer"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900">{info?.name || code}</div>
                              <div className="text-[10px] text-slate-500">{standardFor(code, selectedPresetKey)} • {info?.unit}</div>
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    {selectedTests.includes('PLC') && (
                      <div className="p-3 rounded-lg bg-orange-50/70 border border-orange-200 grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            PLC Furnace Temp (&deg;C)
                          </label>
                          <input
                            type="number"
                            value={plcTemp}
                            onChange={(e) => setPlcTemp(e.target.value)}
                            className="w-full h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs font-mono focus:outline-none focus:border-[#D75D36]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            PLC Soaking (Hours)
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            value={plcHours}
                            onChange={(e) => setPlcHours(e.target.value)}
                            className="w-full h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs font-mono focus:outline-none focus:border-[#D75D36]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {selectedTests.length > 0 && (
                  <ChecklistConditionsFields
                    selectedTests={selectedTests}
                    value={conditions}
                    onChange={setConditions}
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Sampling Notes
                </label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full p-3.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#D75D36] focus:ring-2 focus:ring-[#D75D36]/20"
                />
              </div>

              <div className="pt-5 border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/lims/samples')}
                  className="h-11 px-5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-11 px-6 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 transition-colors"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isSubmitting ? 'Saving...' : 'Register Sample & Generate QR'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </LIMSLayout>
  );
};
