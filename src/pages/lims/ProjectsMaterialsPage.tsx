import React, { useState, useEffect } from 'react';
import { Layers, Search, Loader2, FolderKanban, Plus, X, CheckCircle2, AlertCircle, Building2, Package, Calendar, Hash, FlaskConical, ShieldCheck, Flame, Trash2 } from 'lucide-react';
import { apiClient, ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { LIMSLayout } from './LIMSLayout';
import { TablePagination } from '../../components/common/TablePagination';
import { ThemedNativeSelect } from '../../components/common/ThemedSelect';
import { showNextStep } from '../../components/common/Toast';

export const ProjectsMaterialsPage: React.FC = () => {
  const { activeMembership } = useAuth();
  const isSuperAdmin = activeMembership?.role?.role_type === 'SUPER_ADMIN';
  const [projects, setProjects] = useState<any[]>([]);
  const [lots, setLots] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Pagination (above 10 records)
  const [projectPage, setProjectPage] = useState(1);
  const [lotPage, setLotPage] = useState(1);
  const [materialPage, setMaterialPage] = useState(1);
  const PAGE_SIZE = 10;

  // Modals
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isLotModalOpen, setIsLotModalOpen] = useState(false);
  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [deleteError, setDeleteError] = useState('');

  // Dynamic Add Client Authority State
  const [showAddClient, setShowAddClient] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [isAddingClient, setIsAddingClient] = useState(false);
  const [addClientError, setAddClientError] = useState('');

  // Inline Add Vendor State
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [newVendorName, setNewVendorName] = useState('');
  const [newVendorCode, setNewVendorCode] = useState('');
  const [isAddingVendor, setIsAddingVendor] = useState(false);
  const [addVendorError, setAddVendorError] = useState('');

  // Inline Add Material Grade State
  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [newMaterialName, setNewMaterialName] = useState('');
  const [newMaterialCode, setNewMaterialCode] = useState('');
  const [newMaterialCategory, setNewMaterialCategory] = useState('SHAPED_DENSE');
  const [isAddingMaterial, setIsAddingMaterial] = useState(false);
  const [addMaterialError, setAddMaterialError] = useState('');

  // Standalone Material Grade Form
  const [materialForm, setMaterialForm] = useState({
    name: '',
    code: '',
    dc_code: '',
    category: 'SHAPED_DENSE',
    nominal_al2o3_pct: '',
    nominal_sio2_pct: '',
    max_service_temp_c: '',
  });

  // Form States
  const [projectForm, setProjectForm] = useState({
    code: '',
    name: '',
    client: '',
    plant_asset: '',
    start_date: new Date().toISOString().split('T')[0],
    target_completion: '',
  });

  const [lotForm, setLotForm] = useState({
    lot_number: '',
    project: '',
    material: '',
    vendor: '',
    quantity_units: 5000,
    manufacturing_date: new Date().toISOString().split('T')[0],
  });

  const handleDeleteProject = async (proj: any) => {
    if (!window.confirm(`Delete project "${proj.code} — ${proj.name}"? This cannot be undone.`)) return;
    setDeleteError('');
    try {
      await apiClient.request(`/api/v1/projects/projects/${proj.id}/`, { method: 'DELETE' });
      setToastMessage(`Deleted project ${proj.code}.`);
      setTimeout(() => setToastMessage(''), 4000);
      await fetchData();
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Failed to delete project.');
    }
  };

  const handleDeleteMaterial = async (mat: any) => {
    if (!window.confirm(`Delete material grade "${mat.code} — ${mat.name}"? This cannot be undone.`)) return;
    setDeleteError('');
    try {
      await apiClient.request(`/api/v1/projects/materials/${mat.id}/`, { method: 'DELETE' });
      setToastMessage(`Deleted material grade ${mat.code}.`);
      setTimeout(() => setToastMessage(''), 4000);
      await fetchData();
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Failed to delete material grade.');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [pData, lData, cData, mData, vData] = await Promise.all([
        apiClient.request<any>('/api/v1/projects/projects/'),
        apiClient.request<any>('/api/v1/projects/lots/'),
        apiClient.request<any>('/api/v1/projects/clients/'),
        apiClient.request<any>('/api/v1/projects/materials/'),
        apiClient.request<any>('/api/v1/projects/vendors/'),
      ]);
      const pList = pData.results || pData || [];
      const lList = lData.results || lData || [];
      const cList = cData.results || cData || [];
      const mList = mData.results || mData || [];
      const vList = vData.results || vData || [];

      setProjects(pList);
      setLots(lList);
      setClients(cList);
      setMaterials(mList);
      setVendors(vList);

      // Pre-select defaults for forms
      if (cList.length > 0 && !projectForm.client) {
        setProjectForm(prev => ({ ...prev, client: cList[0].id }));
      }
      if (pList.length > 0 && !lotForm.project) {
        setLotForm(prev => ({ ...prev, project: pList[0].id }));
      }
      if (mList.length > 0 && !lotForm.material) {
        setLotForm(prev => ({ ...prev, material: mList[0].id }));
      }
      if (vList.length > 0 && !lotForm.vendor) {
        setLotForm(prev => ({ ...prev, vendor: vList[0].id }));
      }
    } catch {
      setProjects([]);
      setLots([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectForm.code.trim() || !projectForm.name.trim() || !projectForm.client) {
      setModalError('Please fill in all mandatory project fields.');
      return;
    }
    setModalError('');
    setIsSubmitting(true);
    try {
      await apiClient.request('/api/v1/projects/projects/', {
        method: 'POST',
        body: JSON.stringify({
          ...projectForm,
          target_completion: projectForm.target_completion || null,
        }),
      });
      showNextStep({
        title: 'Project created',
        message: `Project "${projectForm.code}" has been created.`,
        next: 'Add its material grades and lots here, or register a sample for testing.',
        nextLabel: 'Register a Sample',
        nextPath: '/lims/samples/new',
      });
      setIsProjectModalOpen(false);
      setProjectForm({
        code: '',
        name: '',
        client: clients.length > 0 ? clients[0].id : '',
        plant_asset: '',
        start_date: new Date().toISOString().split('T')[0],
        target_completion: '',
      });
      fetchData();
    } catch (err: any) {
      if (err instanceof ApiError) {
        setModalError(err.message);
      } else {
        setModalError('Failed to create project. Please ensure code is unique.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateClient = async () => {
    const name = newClientName.trim();
    if (!name) return;
    setIsAddingClient(true);
    setAddClientError('');
    try {
      const created = await apiClient.request<any>('/api/v1/projects/clients/', {
        method: 'POST',
        body: JSON.stringify({ organization_name: name }),
      });
      setClients((prev) => [...prev, created]);
      setProjectForm((prev) => ({ ...prev, client: created.id }));
      setShowAddClient(false);
      setNewClientName('');
    } catch (err: any) {
      setAddClientError(err instanceof ApiError ? err.message : 'Failed to add client authority.');
    } finally {
      setIsAddingClient(false);
    }
  };

  const handleCreateVendor = async () => {
    const orgName = newVendorName.trim();
    if (!orgName) return;
    const vCode = newVendorCode.trim().toUpperCase() || `VEND-${Math.floor(100 + Math.random() * 900)}`;
    setIsAddingVendor(true);
    setAddVendorError('');
    try {
      const created = await apiClient.request<any>('/api/v1/projects/vendors/', {
        method: 'POST',
        body: JSON.stringify({
          organization_name: orgName,
          vendor_code: vCode,
          iso_certified: true,
        }),
      });
      setVendors((prev) => [...prev, created]);
      setLotForm((prev) => ({ ...prev, vendor: created.id }));
      setShowAddVendor(false);
      setNewVendorName('');
      setNewVendorCode('');
    } catch (err: any) {
      setAddVendorError(err instanceof ApiError ? err.message : 'Failed to add vendor.');
    } finally {
      setIsAddingVendor(false);
    }
  };

  const handleCreateMaterial = async () => {
    const matName = newMaterialName.trim();
    if (!matName) return;
    const matCode = newMaterialCode.trim().toUpperCase() || `MAT-${matName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase()}`;
    setIsAddingMaterial(true);
    setAddMaterialError('');
    try {
      const created = await apiClient.request<any>('/api/v1/projects/materials/', {
        method: 'POST',
        body: JSON.stringify({
          name: matName,
          code: matCode,
          category: newMaterialCategory,
        }),
      });
      setMaterials((prev) => [...prev, created]);
      setLotForm((prev) => ({ ...prev, material: created.id }));
      setShowAddMaterial(false);
      setNewMaterialName('');
      setNewMaterialCode('');
      setToastMessage(`Refractory Grade "${created.name}" (${created.code}) registered!`);
      setTimeout(() => setToastMessage(''), 4000);
    } catch (err: any) {
      setAddMaterialError(err instanceof ApiError ? err.message : 'Failed to add material grade.');
    } finally {
      setIsAddingMaterial(false);
    }
  };

  const handleCreateMaterialModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!materialForm.name.trim() || !materialForm.code.trim()) {
      setModalError('Please fill in material grade name and code.');
      return;
    }
    setModalError('');
    setIsSubmitting(true);
    try {
      const payload: any = {
        name: materialForm.name.trim(),
        code: materialForm.code.trim().toUpperCase(),
        category: materialForm.category,
        dc_code: materialForm.dc_code.trim(),
      };
      if (materialForm.nominal_al2o3_pct) payload.nominal_al2o3_pct = parseFloat(materialForm.nominal_al2o3_pct);
      if (materialForm.nominal_sio2_pct) payload.nominal_sio2_pct = parseFloat(materialForm.nominal_sio2_pct);
      if (materialForm.max_service_temp_c) payload.max_service_temp_c = parseInt(materialForm.max_service_temp_c);

      const created = await apiClient.request<any>('/api/v1/projects/materials/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMaterials((prev) => [...prev, created]);
      setToastMessage(`Refractory Grade "${created.name}" (${created.code}) added to Master Catalog!`);
      setTimeout(() => setToastMessage(''), 4000);
      setIsMaterialModalOpen(false);
      setMaterialForm({
        name: '',
        code: '',
        dc_code: '',
        category: 'SHAPED_DENSE',
        nominal_al2o3_pct: '',
        nominal_sio2_pct: '',
        max_service_temp_c: '',
      });
    } catch (err: any) {
      if (err instanceof ApiError) {
        setModalError(err.message);
      } else {
        setModalError('Failed to register material grade. Ensure code is unique.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateLot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lotForm.lot_number.trim() || !lotForm.project || !lotForm.material || !lotForm.vendor) {
      setModalError('Please fill in all required material lot fields.');
      return;
    }
    setModalError('');
    setIsSubmitting(true);
    try {
      await apiClient.request('/api/v1/projects/lots/', {
        method: 'POST',
        body: JSON.stringify({
          ...lotForm,
          quantity_units: parseInt(String(lotForm.quantity_units)) || 1000,
          manufacturing_date: lotForm.manufacturing_date || null,
        }),
      });
      showNextStep({
        title: 'Material lot registered',
        message: `Material Lot "${lotForm.lot_number}" has been registered.`,
        next: 'Register a sample from this lot for testing.',
        nextLabel: 'Register a Sample',
        nextPath: '/lims/samples/new',
      });
      setIsLotModalOpen(false);
      setLotForm({
        lot_number: '',
        project: projects.length > 0 ? projects[0].id : '',
        material: materials.length > 0 ? materials[0].id : '',
        vendor: vendors.length > 0 ? vendors[0].id : '',
        quantity_units: 5000,
        manufacturing_date: new Date().toISOString().split('T')[0],
      });
      fetchData();
    } catch (err: any) {
      if (err instanceof ApiError) {
        setModalError(err.message);
      } else {
        setModalError('Failed to register material lot. Please verify inputs.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#D75D36] focus:ring-2 focus:ring-[#D75D36]/20 transition-all';

  return (
    <LIMSLayout>
      <div className="space-y-8 max-w-6xl mx-auto font-sans">
        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed top-5 right-5 z-50 p-4 rounded-xl bg-emerald-600 text-white shadow-lg flex items-center gap-2.5 animate-in fade-in slide-in-from-top-3 duration-200">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span className="text-sm font-semibold">{toastMessage}</span>
          </div>
        )}

        {/* Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-teal-50 border border-teal-200 text-teal-800 text-[11px] font-semibold tracking-wider uppercase mb-2">
              <FolderKanban className="w-3.5 h-3.5 text-teal-700" />
              <span>Refractory Campaign Authority</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Relining Projects &amp; Refractory Grades
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
              Active blast furnace campaigns, client project authorities, and accredited refractory grade standards.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              onClick={() => {
                setModalError('');
                setIsProjectModalOpen(true);
              }}
              className="h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>Add Project</span>
            </button>
            <button
              onClick={() => {
                setModalError('');
                setIsMaterialModalOpen(true);
              }}
              className="h-10 px-4 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <FlaskConical className="w-4 h-4 text-white" />
              <span>Add Material Grade</span>
            </button>
          </div>
        </div>

        {/* Projects Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm uppercase font-bold text-slate-800 tracking-wider flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-[#D75D36]" />
              <span>Active Relining Projects ({projects.length})</span>
            </h2>
            <button
              onClick={() => {
                setModalError('');
                setIsProjectModalOpen(true);
              }}
              className="text-xs font-semibold text-[#D75D36] hover:text-[#BE4D29] inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Project</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            {deleteError && (
              <div className="m-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-2">
                <span>{deleteError}</span>
                <button onClick={() => setDeleteError('')} className="text-rose-500 hover:text-rose-700">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {isLoading ? (
              <div className="py-16 flex justify-center text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin text-[#D75D36]" />
              </div>
            ) : projects.length === 0 ? (
              <div className="py-12 text-center text-slate-500 space-y-2">
                <FolderKanban className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">No active relining projects found.</p>
                <p className="text-[11px] text-slate-400">Create a project campaign (e.g. AMNS Blast Furnace 1) to link material batches.</p>
                <button
                  onClick={() => {
                    setModalError('');
                    setIsProjectModalOpen(true);
                  }}
                  className="mt-2 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>+ Add First Project</span>
                </button>
              </div>
            ) : (
              <>
                <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-5">Project Code</th>
                    <th className="py-3 px-5">Campaign Name</th>
                    <th className="py-3 px-5">Client Authority</th>
                    <th className="py-3 px-5">Asset / Blast Furnace</th>
                    <th className="py-3 px-5">Start Date</th>
                    {isSuperAdmin && <th className="py-3 px-5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projects.slice((projectPage - 1) * PAGE_SIZE, projectPage * PAGE_SIZE).map((p, idx) => (
                    <tr key={p.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                      <td className="py-3.5 px-5 font-bold text-slate-900 font-mono text-xs">{p.code}</td>
                      <td className="py-3.5 px-5 font-semibold text-slate-800 text-sm">{p.name}</td>
                      <td className="py-3.5 px-5 text-slate-600 text-xs">{p.client_name || '—'}</td>
                      <td className="py-3.5 px-5 text-slate-600 text-xs">{p.plant_asset || p.asset_name || '—'}</td>
                      <td className="py-3.5 px-5 text-slate-500 font-mono text-xs">{p.start_date || '—'}</td>
                      {isSuperAdmin && (
                        <td className="py-3.5 px-5 text-right">
                          <button
                            onClick={() => handleDeleteProject(p)}
                            title="Delete Project"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              <TablePagination
                currentPage={projectPage}
                totalItems={projects.length}
                pageSize={PAGE_SIZE}
                onPageChange={setProjectPage}
              />
            </>
            )}
          </div>
        </div>

        {/* Refractory Material Master Catalog Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm uppercase font-bold text-slate-800 tracking-wider flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-[#D75D36]" />
              <span>Accredited Refractory Material Grades ({materials.length})</span>
            </h2>
            <button
              onClick={() => {
                setModalError('');
                setIsMaterialModalOpen(true);
              }}
              className="text-xs font-semibold text-[#D75D36] hover:text-[#BE4D29] inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Material Grade</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            {deleteError && (
              <div className="m-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-2">
                <span>{deleteError}</span>
                <button onClick={() => setDeleteError('')} className="text-rose-500 hover:text-rose-700">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {isLoading ? (
              <div className="py-16 flex justify-center text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin text-[#D75D36]" />
              </div>
            ) : materials.length === 0 ? (
              <div className="py-12 text-center text-slate-500 space-y-2">
                <FlaskConical className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">No refractory material grades catalogued.</p>
                <p className="text-[11px] text-slate-400">Add an ISO accredited refractory grade formula.</p>
                <button
                  onClick={() => {
                    setModalError('');
                    setIsMaterialModalOpen(true);
                  }}
                  className="mt-2 px-3.5 py-1.5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold transition shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-white" />
                  <span>Add First Material Grade</span>
                </button>
              </div>
            ) : (
              <>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-3.5">Grade Code</th>
                      <th className="py-3 px-3.5">Material Grade Name</th>
                      <th className="py-3 px-3.5">Category / Application</th>
                      <th className="py-3 px-3.5">DC Code</th>
                      <th className="py-3 px-3.5">Chemistry / Service Temp</th>
                      <th className="py-3 px-3.5 text-right">Standard Status</th>
                      {isSuperAdmin && <th className="py-3 px-3.5 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {materials.slice((materialPage - 1) * PAGE_SIZE, materialPage * PAGE_SIZE).map((m, idx) => (
                      <tr key={m.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                        <td className="py-3.5 px-3.5 font-bold text-slate-900 font-mono text-xs">{m.code}</td>
                        <td className="py-3.5 px-3.5 font-semibold text-slate-800 text-sm">
                          {String(m.name || '').split(' ').map((w: string, i: number) => (
                            <React.Fragment key={i}>{i > 0 && ' '}<span className="whitespace-nowrap">{w}</span></React.Fragment>
                          ))}
                        </td>
                        <td className="py-3.5 px-3.5 text-slate-600 text-xs">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
                            {m.category?.replace(/_/g, ' ') || 'General Refractory'}
                          </span>
                        </td>
                        <td className="py-3.5 px-3.5 text-slate-600 font-mono text-xs">{m.dc_code || '—'}</td>
                        <td className="py-3.5 px-3.5 text-slate-500 text-xs font-mono !whitespace-normal">
                          <span className="block whitespace-nowrap">
                            {m.nominal_al2o3_pct ? `Al₂O₃ ${m.nominal_al2o3_pct}% ` : ''}
                            {m.nominal_sio2_pct ? `SiO₂ ${m.nominal_sio2_pct}%` : ''}
                          </span>
                          {m.max_service_temp_c ? <span className="block text-slate-400">max {m.max_service_temp_c}°C</span> : ''}
                          {!m.nominal_al2o3_pct && !m.nominal_sio2_pct && !m.max_service_temp_c && '—'}
                        </td>
                        <td className="py-3.5 px-3.5 text-right text-xs">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <ShieldCheck className="w-3 h-3 text-emerald-600" />
                            Accredited
                          </span>
                        </td>
                        {isSuperAdmin && (
                          <td className="py-3.5 px-3.5 text-right">
                            <button
                              onClick={() => handleDeleteMaterial(m)}
                              title="Delete Material Grade"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <TablePagination
                  currentPage={materialPage}
                  totalItems={materials.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setMaterialPage}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modal 1: Add Project */}
      {isProjectModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 sm:p-7 relative animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setIsProjectModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#D75D36]">Master Project Authority</span>
              <h3 className="text-xl font-bold text-slate-900 mt-0.5">Add New Relining Project</h3>
              <p className="text-xs text-slate-500 mt-1">
                Creates a new blast furnace relining campaign to group material deliveries and test orders.
              </p>
            </div>

            {modalError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Project Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={projectForm.code}
                    onChange={(e) => setProjectForm({ ...projectForm, code: e.target.value })}
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Client Authority *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddClient(!showAddClient);
                        setNewClientName('');
                        setAddClientError('');
                      }}
                      className="text-[11px] font-bold text-[#D75D36] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {showAddClient ? '← Select Existing' : '+ Add New Client'}
                    </button>
                  </div>

                  {showAddClient ? (
                    <div className="space-y-1.5">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newClientName}
                          onChange={(e) => {
                            setNewClientName(e.target.value);
                            setAddClientError('');
                          }}
                          className={`${inputClass} flex-1`}
                          autoFocus
                        />
                        <button
                          type="button"
                          disabled={isAddingClient || !newClientName.trim()}
                          onClick={handleCreateClient}
                          className="px-3 py-1.5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer shrink-0"
                        >
                          {isAddingClient ? 'Adding...' : 'Add & Select'}
                        </button>
                      </div>
                      {addClientError && (
                        <p className="text-[11px] text-red-600 font-medium">{addClientError}</p>
                      )}
                    </div>
                  ) : (
                    <ThemedNativeSelect
                      value={projectForm.client}
                      onChange={(e) => setProjectForm({ ...projectForm, client: e.target.value })}
                      required
                      className={inputClass}
                    >
                      <option value="">Select Client Authority</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </ThemedNativeSelect>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Campaign / Project Name *
                </label>
                <input
                  type="text"
                  required
                  value={projectForm.name}
                  onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Plant Asset / Blast Furnace *
                </label>
                <input
                  type="text"
                  required
                  value={projectForm.plant_asset}
                  onChange={(e) => setProjectForm({ ...projectForm, plant_asset: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={projectForm.start_date}
                    onChange={(e) => setProjectForm({ ...projectForm, start_date: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Completion
                  </label>
                  <input
                    type="date"
                    value={projectForm.target_completion}
                    onChange={(e) => setProjectForm({ ...projectForm, target_completion: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsProjectModalOpen(false)}
                  className="h-10 px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 px-5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60 transition-colors"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? 'Saving...' : 'Create Project'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Add Material Lot */}
      {isLotModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 sm:p-7 relative animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setIsLotModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#D75D36]">Delivery Lot Master</span>
              <h3 className="text-xl font-bold text-slate-900 mt-0.5">Register New Material Lot</h3>
              <p className="text-xs text-slate-500 mt-1">
                Adds a production delivery batch from an approved manufacturer under an active relining project.
              </p>
            </div>

            {modalError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleCreateLot} className="space-y-4">
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lot Number / Heat *
                  </label>
                  <input
                    type="text"
                    required
                    value={lotForm.lot_number}
                    onChange={(e) => setLotForm({ ...lotForm, lot_number: e.target.value })}
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Project Campaign *
                  </label>
                  <ThemedNativeSelect
                    value={lotForm.project}
                    onChange={(e) => setLotForm({ ...lotForm, project: e.target.value })}
                    required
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

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Refractory Material Grade *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddMaterial(!showAddMaterial);
                      setNewMaterialName('');
                      setNewMaterialCode('');
                      setAddMaterialError('');
                    }}
                    className="text-[11px] font-bold text-[#D75D36] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {showAddMaterial ? '← Select Existing Grade' : '+ Add New Material Grade'}
                  </button>
                </div>

                {showAddMaterial ? (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 mb-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Grade Name *</label>
                        <input
                          type="text"
                          placeholder="e.g. High Alumina HA-80"
                          value={newMaterialName}
                          onChange={(e) => {
                            setNewMaterialName(e.target.value);
                            setAddMaterialError('');
                          }}
                          className={inputClass}
                          autoFocus
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Grade Code *</label>
                        <input
                          type="text"
                          placeholder="e.g. MAT-HA-80"
                          value={newMaterialCode}
                          onChange={(e) => {
                            setNewMaterialCode(e.target.value);
                            setAddMaterialError('');
                          }}
                          className={`${inputClass} font-mono uppercase`}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Refractory Category *</label>
                      <ThemedNativeSelect
                        value={newMaterialCategory}
                        onChange={(e) => setNewMaterialCategory(e.target.value)}
                        className={inputClass}
                      >
                        <option value="SHAPED_DENSE">Dense Shaped Refractory Bricks</option>
                        <option value="SILICA_CHECKERS">Silica / Andalusite Stove Checkers</option>
                        <option value="UNSHAPED_CASTABLE">Unshaped Monolithics &amp; Castables</option>
                        <option value="MORTARS">Refractory Mortars &amp; Jointing Mixes</option>
                        <option value="CARBON_MICROPOROUS">Carbon &amp; Microporous Blocks</option>
                        <option value="INSULATING_FIREBRICK">Insulating Firebricks (IFB)</option>
                      </ThemedNativeSelect>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      {addMaterialError ? (
                        <p className="text-[11px] text-red-600 font-medium">{addMaterialError}</p>
                      ) : (
                        <span className="text-[10px] text-slate-400">Instantly saves to laboratory Master Catalog</span>
                      )}
                      <button
                        type="button"
                        disabled={isAddingMaterial || !newMaterialName.trim()}
                        onClick={handleCreateMaterial}
                        className="px-3 py-1.5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        {isAddingMaterial ? 'Adding...' : 'Save & Select Grade'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <ThemedNativeSelect
                    value={lotForm.material}
                    onChange={(e) => setLotForm({ ...lotForm, material: e.target.value })}
                    required
                    className={inputClass}
                  >
                    <option value="">Select Refractory Material Grade</option>
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.code})
                      </option>
                    ))}
                  </ThemedNativeSelect>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Manufacturer / Vendor *
                </label>
                <ThemedNativeSelect
                  value={lotForm.vendor}
                  onChange={(e) => setLotForm({ ...lotForm, vendor: e.target.value })}
                  required
                  className={inputClass}
                >
                  <option value="">Select Manufacturer / Vendor</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} [{v.vendor_code}]
                    </option>
                  ))}
                </ThemedNativeSelect>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Quantity (Units/Bricks) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={lotForm.quantity_units}
                    onChange={(e) => setLotForm({ ...lotForm, quantity_units: parseInt(e.target.value) || 1 })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Manufacturing Date
                  </label>
                  <input
                    type="date"
                    value={lotForm.manufacturing_date}
                    onChange={(e) => setLotForm({ ...lotForm, manufacturing_date: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsLotModalOpen(false)}
                  className="h-10 px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 px-5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? 'Registering...' : 'Register Lot'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Add Material Grade (Master Catalog) */}
      {isMaterialModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 sm:p-7 relative animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setIsMaterialModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#D75D36]">Accredited Specification Master</span>
              <h3 className="text-xl font-bold text-slate-900 mt-0.5">Register New Material Grade</h3>
              <p className="text-xs text-slate-500 mt-1">
                Adds a new refractory material formula or grade to the laboratory master catalog for quality compliance testing.
              </p>
            </div>

            {modalError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleCreateMaterialModal} className="space-y-4">
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Grade Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MAT-HA-80"
                    value={materialForm.code}
                    onChange={(e) => setMaterialForm({ ...materialForm, code: e.target.value.toUpperCase() })}
                    className={`${inputClass} font-mono uppercase`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    DC Shape / Product Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. K or R-80"
                    value={materialForm.dc_code}
                    onChange={(e) => setMaterialForm({ ...materialForm, dc_code: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Material Grade Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. High Alumina HA-80 (Bosh / Lower Stack)"
                  value={materialForm.name}
                  onChange={(e) => setMaterialForm({ ...materialForm, name: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Refractory Classification Category *
                </label>
                <ThemedNativeSelect
                  value={materialForm.category}
                  onChange={(e) => setMaterialForm({ ...materialForm, category: e.target.value })}
                  required
                  className={inputClass}
                >
                  <option value="SHAPED_DENSE">Dense Shaped Refractory Bricks</option>
                  <option value="SILICA_CHECKERS">Silica / Andalusite Stove Checkers</option>
                  <option value="UNSHAPED_CASTABLE">Unshaped Monolithics &amp; Castables</option>
                  <option value="MORTARS">Refractory Mortars &amp; Jointing Mixes</option>
                  <option value="CARBON_MICROPOROUS">Carbon &amp; Microporous Blocks</option>
                  <option value="INSULATING_FIREBRICK">Insulating Firebricks (IFB)</option>
                </ThemedNativeSelect>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nominal Al₂O₃ %
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    placeholder="e.g. 80.0"
                    value={materialForm.nominal_al2o3_pct}
                    onChange={(e) => setMaterialForm({ ...materialForm, nominal_al2o3_pct: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nominal SiO₂ %
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    placeholder="e.g. 15.0"
                    value={materialForm.nominal_sio2_pct}
                    onChange={(e) => setMaterialForm({ ...materialForm, nominal_sio2_pct: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Max Temp (°C)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 1750"
                    value={materialForm.max_service_temp_c}
                    onChange={(e) => setMaterialForm({ ...materialForm, max_service_temp_c: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsMaterialModalOpen(false)}
                  className="h-10 px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 px-5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? 'Saving...' : 'Register Grade'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </LIMSLayout>
  );
};
