import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { projectImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { BarangayProject } from '../types';

// ─── Constants ───────────────────────────────────────────────────────────────

const PROJECT_STATUSES = ['Completed', 'Ongoing', 'Upcoming'] as const;

const statusColors: Record<string, string> = {
  Completed: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  Ongoing: 'bg-amber-100 text-amber-800 ring-amber-200',
  Upcoming: 'bg-sky-100 text-sky-800 ring-sky-200',
};

const categoryIcons: Record<string, string> = {
  Infrastructure: 'M4 21V7l8-4 8 4v14M9 21v-8h6v8',
  Safety: 'M12 21s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 11-7 11Z',
  Environment: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5Z',
  'Public Service': 'M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m14-10a4 4 0 1 0 0-8',
};

const allCategories = ['All', 'Infrastructure', 'Safety', 'Environment', 'Public Service'];

// ─── ProjectStats ────────────────────────────────────────────────────────────

function ProjectStats({ projects }: { projects: BarangayProject[] }) {
  const total = projects.length;
  const ongoing = projects.filter((p) => p.status === 'Ongoing').length;
  const completed = projects.filter((p) => p.status === 'Completed').length;
  const upcoming = projects.filter((p) => p.status === 'Upcoming').length;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {[
        { label: 'Total Projects', value: total, color: 'text-slate-950' },
        { label: 'Ongoing', value: ongoing, color: 'text-amber-700' },
        { label: 'Completed', value: completed, color: 'text-emerald-700' },
        { label: 'Upcoming', value: upcoming, color: 'text-sky-700' },
      ].map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

// ─── ProjectCard ────────────────────────────────────────────────────────────

function ProjectCard({
  project,
  onEdit,
  onDelete,
}: {
  project: BarangayProject;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const iconPath = categoryIcons[project.category] ?? 'M4 21V7l8-4 8 4v14M9 21v-8h6v8';

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      {project.image_url ? (
        <div className="h-44 overflow-hidden">
          <img src={project.image_url} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
        </div>
      ) : (
        <div className="flex h-44 items-center justify-center bg-gradient-to-br from-sky-100 via-emerald-50 to-white">
          <svg className="h-16 w-16 text-sky-800/25" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.3"><path d={iconPath} /></svg>
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{project.title}</p>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ${statusColors[project.status] ?? 'bg-slate-100 text-slate-600'}`}>
              {project.status}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-slate-600">{project.category}</span>
            <span className="text-xs text-slate-400">{project.year}</span>
          </div>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{project.description}</p>
        </div>

        <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onEdit} className="inline-flex min-h-9 flex-1 items-center justify-center rounded-lg bg-sky-100 px-3 py-2 text-xs font-black text-sky-800 transition-colors duration-200 hover:bg-sky-200">
            Edit
          </button>
          <button type="button" onClick={onDelete} className="inline-flex min-h-9 flex-1 items-center justify-center rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-100">
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── ProjectFormModal ───────────────────────────────────────────────────────

function ProjectFormModal({
  open,
  editing,
  imageFile,
  imageFileName,
  onFileChange,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: BarangayProject | null;
  imageFile: File | null;
  imageFileName: string;
  onFileChange: (file: File | null, name: string) => void;
  onClose: () => void;
  onSave: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit project' : 'Add project'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Project' : 'New Project'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Title</label>
              <input name="title" required defaultValue={editing?.title ?? ''} placeholder="Project title" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Category</label>
              <input name="category" required defaultValue={editing?.category ?? ''} placeholder="e.g. Infrastructure" className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Year</label>
              <input name="year" required defaultValue={editing?.year ?? ''} placeholder="e.g. 2025" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Status</label>
              <select name="status" required defaultValue={editing?.status ?? 'Ongoing'} className="input">
                {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Description</label>
            <textarea name="description" required defaultValue={editing?.description ?? ''} placeholder="Describe the project..." rows={4} className="input" />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Image</label>
            <div className="flex flex-wrap items-start gap-4">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-4 transition-colors duration-200 hover:border-sky-300 hover:bg-sky-50">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-800">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
                </span>
                <div>
                  <p className="text-sm font-black text-sky-800">{imageFileName || 'Choose image'}</p>
                  <p className="text-[10px] text-slate-500">JPG, PNG, WEBP</p>
                </div>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] ?? null; onFileChange(f, f?.name ?? ''); }} className="sr-only" />
              </label>
              {editing?.image_url && !imageFile ? (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
                  <div className="h-10 w-10 overflow-hidden rounded-md bg-slate-100">
                    <img src={editing.image_url} alt="" className="h-full w-full object-cover" />
                  </div>
                  <p className="text-xs text-slate-500">Current</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Project</button>
        </div>
      </form>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function AdminProjects() {
  const [projects, setProjects] = useState<BarangayProject[]>([]);
  const [editing, setEditing] = useState<BarangayProject | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<BarangayProject | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageFileName, setImageFileName] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => { void load(); }, []);
  useRealtime('projects', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('projects').select('*').order('created_at', { ascending: false }).limit(100);
    if (fetchError) setError(fetchError.message);
    setProjects((data ?? []) as BarangayProject[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError(''); setNotice('');
    const formElement = event.currentTarget;
    const fd = new FormData(formElement);
    let imageUrl = editing?.image_url || null;

    if (imageFile) {
      const safeName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const filePath = `${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from(projectImagesBucket).upload(filePath, imageFile, { upsert: false });
      if (uploadError) { setError(`Image upload failed: ${uploadError.message}`); return; }
      const { data: pub } = supabase.storage.from(projectImagesBucket).getPublicUrl(filePath);
      imageUrl = pub.publicUrl;
    }

    const payload = {
      title: String(fd.get('title')),
      category: String(fd.get('category')),
      description: String(fd.get('description')),
      year: String(fd.get('year')),
      status: String(fd.get('status')),
      image_url: imageUrl,
      updated_at: new Date().toISOString(),
    };
    const result = editing
      ? await supabase.from('projects').update(payload).eq('id', editing.id)
      : await supabase.from('projects').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Project updated.' : 'Project added.');
    setEditing(null);
    setModalOpen(false);
    setImageFile(null);
    setImageFileName('');
    formElement.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('projects').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Project deleted.');
    await load();
  }

  function openAddModal() {
    setEditing(null);
    setImageFile(null);
    setImageFileName('');
    setModalOpen(true);
  }

  function openEditModal(project: BarangayProject) {
    setEditing(project);
    setImageFile(null);
    setImageFileName('');
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
    setImageFile(null);
    setImageFileName('');
  }

  const filtered = projects.filter((p) => {
    if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
    if (statusFilter !== 'All' && p.status !== statusFilter) return false;
    if (search && !p.title.toLowerCase().includes(search.toLowerCase()) && !p.category.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <AdminPageShell title="Barangay Projects">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      {/* Stats */}
      <ProjectStats projects={projects} />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input min-h-11 py-2 text-sm">
            {allCategories.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input min-h-11 py-2 text-sm">
            <option>All</option>
            {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Project
        </button>
      </div>

      {/* Grid */}
      {loading ? <LoadingSpinner label="Loading projects" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M4 21V7l8-4 8 4v14M9 21v-8h6v8" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search || categoryFilter !== 'All' || statusFilter !== 'All' ? 'No matches found' : 'No projects yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search || categoryFilter !== 'All' || statusFilter !== 'All' ? 'Try different filters.' : 'Click "Add Project" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <ProjectCard
              key={item.id}
              project={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <ProjectFormModal
        open={modalOpen}
        editing={editing}
        imageFile={imageFile}
        imageFileName={imageFileName}
        onFileChange={(file, name) => { setImageFile(file); setImageFileName(name); }}
        onClose={closeModal}
        onSave={save}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project?"
        message={`This will permanently delete "${deleteTarget?.title ?? 'this project'}".`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
