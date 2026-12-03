import { useEffect, useState, useCallback } from "react";
import {
  Plus, Search, Edit, Trash2, Tag, RefreshCw,
  ChevronLeft, ChevronRight, X, ChevronDown, Save, AlertTriangle,
  Eye, CalendarDays
} from "lucide-react";
import { getTags, createTag, updateTag, deleteTag } from "../services/AdminTags";
import { logActivity } from "../../services/activityLog";
import { useToast } from "../context/ToastContext";
import { useDebounce } from "../hooks/useDebounce";

const colorOptions = [
  { value: "blue",   bg: "from-blue-100 to-blue-200 dark:from-blue-500/25 dark:to-blue-500/15", text: "text-blue-600 dark:text-blue-400", lightBg: "bg-blue-50 dark:bg-blue-500/15", border: "border-blue-200 dark:border-blue-500/30" },
  { value: "green",  bg: "from-green-100 to-green-200 dark:from-green-500/25 dark:to-green-500/15", text: "text-green-600 dark:text-green-400", lightBg: "bg-green-50 dark:bg-green-500/15", border: "border-green-200 dark:border-green-500/30" },
  { value: "purple", bg: "from-purple-100 to-purple-200 dark:from-purple-500/25 dark:to-purple-500/15", text: "text-purple-600 dark:text-purple-400", lightBg: "bg-purple-50 dark:bg-purple-500/15", border: "border-purple-200 dark:border-purple-500/30" },
  { value: "pink",   bg: "from-pink-100 to-pink-200 dark:from-pink-500/25 dark:to-pink-500/15", text: "text-pink-600 dark:text-pink-400", lightBg: "bg-pink-50 dark:bg-pink-500/15", border: "border-pink-200 dark:border-pink-500/30" },
  { value: "yellow", bg: "from-yellow-100 to-yellow-200 dark:from-yellow-500/25 dark:to-yellow-500/15", text: "text-yellow-600 dark:text-yellow-400", lightBg: "bg-yellow-50 dark:bg-yellow-500/15", border: "border-yellow-200 dark:border-yellow-500/30" },
  { value: "red",    bg: "from-red-100 to-red-200 dark:from-red-500/25 dark:to-red-500/15", text: "text-red-600 dark:text-red-400", lightBg: "bg-red-50 dark:bg-red-500/15", border: "border-red-200 dark:border-red-500/30" },
  { value: "indigo", bg: "from-indigo-100 to-indigo-200 dark:from-indigo-500/25 dark:to-indigo-500/15", text: "text-indigo-600 dark:text-indigo-400", lightBg: "bg-indigo-50 dark:bg-indigo-500/15", border: "border-indigo-200 dark:border-indigo-500/30" },
  { value: "teal",   bg: "from-teal-100 to-teal-200 dark:from-teal-500/25 dark:to-teal-500/15", text: "text-teal-600 dark:text-teal-400", lightBg: "bg-teal-50 dark:bg-teal-500/15", border: "border-teal-200 dark:border-teal-500/30" },
];

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function getColorStyle(color) {
  return colorOptions.find(c => c.value === color) || colorOptions[0];
}

// ── Shared Modal Shell ──────────────────────────────────────────────
function Modal({ isOpen, onClose, children }) {
  useEffect(() => {
    if (!isOpen) return;
    const y = window.scrollY;
    Object.assign(document.body.style, { overflow: "hidden", position: "fixed", width: "100%", top: `-${y}px` });
    return () => {
      const top = document.body.style.top;
      Object.assign(document.body.style, { overflow: "", position: "", width: "", top: "" });
      window.scrollTo(0, parseInt(top || "0") * -1);
    };
  }, [isOpen]);

  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      {children}
    </div>
  );
}

// ── Tag Form Modal ──────────────────────────────────────────────────
function TagModal({ isOpen, onClose, onSubmit, title, initialData, isEditing }) {
  const [form, setForm] = useState({ name: "", slug: "", color: "blue" });
  const [errors, setErrors] = useState({});
  const [slugManual, setSlugManual] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm({ name: initialData.name || "", slug: initialData.slug || "", color: initialData.color || "blue" });
      setSlugManual(!!initialData.slug);
    } else {
      setForm({ name: "", slug: "", color: "blue" });
      setSlugManual(false);
    }
    setErrors({});
  }, [initialData, isOpen]);

  const handleName = e => {
    const name = e.target.value;
    setForm(f => ({ ...f, name, slug: slugManual ? f.slug : slugify(name) }));
  };

  const handleSubmit = e => {
    e.preventDefault();
    if (!form.name.trim()) return setErrors({ name: "Nama tag harus diisi" });
    onSubmit(form);
  };

  const c = getColorStyle(form.color);

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="bg-surface rounded-2xl shadow-2xl w-full max-w-md" style={{ maxHeight: "90vh", overflowY: "auto" }}>
        {/* Header with gradient accent */}
        <div className="relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-blue-600" />
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-100 dark:bg-blue-500/15 rounded-lg">
                <Tag size={16} className="text-blue-600 dark:text-blue-400" />
              </div>
              <h2 className="text-base font-bold text-content">{title}</h2>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-surface-muted transition-all duration-200 text-content-muted hover:text-content-soft">
              <X size={16} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-5">
          {/* Name */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-content-soft">
              Nama Tag <span className="text-red-500">*</span>
            </label>
            <input
              autoFocus
              type="text"
              placeholder="Contoh: Best Seller, New Arrival, Promo"
              value={form.name}
              onChange={handleName}
              className={`w-full bg-surface-muted border-2 rounded-xl text-sm px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-surface transition-all duration-200
                ${errors.name ? "border-red-400 focus:ring-red-500" : "border-border hover:border-border"}`}
            />
            {errors.name && <p className="text-xs text-red-500 flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" /> {errors.name}</p>}
          </div>

          {/* Slug */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-content-soft">Slug (URL)</label>
            <div className="relative">
              <input
                type="text"
                placeholder="slug-tag-otomatis"
                value={form.slug}
                onChange={e => { setSlugManual(true); setForm(f => ({ ...f, slug: e.target.value })); }}
                className="w-full bg-surface-muted border-2 border-border rounded-xl text-sm font-mono px-4 py-2.5 pr-16 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-surface transition-all duration-200 text-content-soft"
              />
              {slugManual && (
                <button type="button" onClick={() => { setSlugManual(false); setForm(f => ({ ...f, slug: slugify(f.name) })); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 bg-surface px-2 py-1 rounded-lg shadow-sm">
                  Auto
                </button>
              )}
            </div>
            <p className="text-xs text-content-muted">Digunakan untuk URL tag</p>
          </div>

          {/* Color */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-content-soft">Warna Tag</label>
            <div className="flex gap-2 flex-wrap">
              {colorOptions.map(col => (
                <button
                  key={col.value}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, color: col.value }))}
                  className={`w-9 h-9 rounded-full transition-all duration-200 shadow-md bg-gradient-to-br ${col.bg}
                    ${form.color === col.value ? "ring-4 ring-offset-2 ring-offset-surface ring-blue-500 scale-110" : "hover:scale-105 hover:shadow-lg"}`}
                  title={col.value}
                />
              ))}
            </div>
          </div>

          {/* Preview */}
          <div className={`border-2 rounded-xl p-4 ${c.lightBg} ${c.border}`}>
            <p className="text-xs font-semibold text-content-muted mb-2">Preview Tag</p>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm bg-gradient-to-br ${c.bg}`}>
                <Tag size={16} className={c.text} />
              </div>
              <div className="flex-1 min-w-0">
                <span className={`inline-block px-3 py-1.5 rounded-lg text-sm font-semibold shadow-sm bg-gradient-to-r ${c.bg} ${c.text}`}>
                  {form.name || "Nama Tag"}
                </span>
              </div>
              <p className="text-xs text-content-muted font-mono truncate">{form.slug || "slug-tag"}</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2.5 border-2 border-border rounded-xl text-sm font-semibold text-content-soft hover:bg-surface-muted hover:border-border transition-all duration-200">
              Batal
            </button>
            <button type="submit"
              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg">
              <Save size={16} /> {isEditing ? "Update Tag" : "Simpan Tag"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

// ── Delete Modal ────────────────────────────────────────────────────
function DeleteModal({ isOpen, onClose, onConfirm, name, isDeleting }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="bg-surface rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="relative">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 to-red-600" />
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-red-100 dark:bg-red-500/15 rounded-full">
                <AlertTriangle size={18} className="text-red-600 dark:text-red-400" />
              </div>
              <h2 className="text-base font-bold text-content">Hapus Tag</h2>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-surface-muted transition-all duration-200 text-content-muted">
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="px-6 py-4">
          <p className="text-sm text-content-soft">
            Apakah Anda yakin ingin menghapus tag <span className="font-bold text-red-600 dark:text-red-400">“{name}”</span>?
          </p>
          <p className="text-xs text-content-muted mt-2">Tindakan ini tidak dapat dibatalkan dan akan menghapus semua data terkait.</p>
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 px-4 py-2.5 border-2 border-border rounded-xl text-sm font-semibold text-content-soft hover:bg-surface-muted transition-all duration-200">
            Batal
          </button>
          <button onClick={onConfirm} disabled={isDeleting}
            className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 shadow-md disabled:opacity-50 disabled:cursor-not-allowed">
            {isDeleting
              ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Menghapus...</>
              : <><Trash2 size={16} /> Hapus Permanen</>}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ── Main Page ───────────────────────────────────────────────────────
export default function Tags() {
  const [tags, setTags] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [sortBy, setSortBy] = useState("newest");

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const { showToast } = useToast();
  const debouncedSearch = useDebounce(search, 500);

  const load = useCallback(async () => {
    setLoading(true);
    try { setTags(await getTags()); }
    catch { showToast("Gagal memuat tag", "error"); }
    finally { setLoading(false); setInitialLoading(false); }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    let f = [...tags];
    if (debouncedSearch) f = f.filter(t => t.name?.toLowerCase().includes(debouncedSearch.toLowerCase()) || t.slug?.toLowerCase().includes(debouncedSearch.toLowerCase()));
    f.sort((a, b) => {
      if (sortBy === "oldest") return new Date(a.created_at) - new Date(b.created_at);
      if (sortBy === "name_asc") return a.name.localeCompare(b.name);
      if (sortBy === "name_desc") return b.name.localeCompare(a.name);
      return new Date(b.created_at) - new Date(a.created_at);
    });
    setFiltered(f); setPage(1);
  }, [tags, debouncedSearch, sortBy]);

  const handleCreate = async (data) => {
    try {
      await createTag(data);
      await logActivity({ action: "Menambahkan tag", target: data.name, type: "create" });
      showToast("Tag berhasil ditambahkan", "success"); setCreateOpen(false); load();
    }
    catch { showToast("Gagal menambahkan tag", "error"); }
  };
  const handleUpdate = async (data) => {
    try {
      await updateTag(selected.id, data);
      await logActivity({ action: "Mengupdate tag", target: data.name, type: "update" });
      showToast("Tag berhasil diperbarui", "success"); setEditOpen(false); setSelected(null); load();
    }
    catch { showToast("Gagal mengupdate tag", "error"); }
  };
  const handleDelete = async () => {
    if (!selected) return;
    setDeletingId(selected.id);
    try {
      await deleteTag(selected.id);
      await logActivity({ action: "Menghapus tag", target: selected.name, type: "delete" });
      showToast("Tag berhasil dihapus", "success"); setDeleteOpen(false); setSelected(null); load();
    }
    catch { showToast("Gagal menghapus tag", "error"); }
    finally { setDeletingId(null); }
  };

  const totalPages = Math.ceil(filtered.length / perPage);
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  if (initialLoading) return (
    <div className="space-y-5">
      <div className="animate-pulse space-y-2">
        <div className="w-20 h-6 bg-gray-200 dark:bg-white/10 rounded-lg" />
        <div className="w-32 h-4 bg-gray-200 dark:bg-white/10 rounded-lg" />
      </div>
      <div className="grid grid-cols-3 gap-4">
        {[1,2,3].map(i => <div key={i} className="bg-surface rounded-xl p-4 shadow-sm animate-pulse"><div className="w-16 h-3 bg-gray-200 dark:bg-white/10 rounded mb-2"/><div className="w-12 h-7 bg-gray-200 dark:bg-white/10 rounded"/></div>)}
      </div>
      <div className="bg-surface rounded-xl shadow-sm overflow-hidden animate-pulse">
        {[1,2,3,4,5].map(i => <div key={i} className="flex items-center gap-4 px-5 py-3"><div className="w-10 h-10 bg-gray-200 dark:bg-white/10 rounded-xl"/><div className="flex-1"><div className="w-28 h-3 bg-gray-200 dark:bg-white/10 rounded mb-1.5"/><div className="w-20 h-2 bg-gray-200 dark:bg-white/10 rounded"/></div></div>)}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <TagModal isOpen={createOpen} onClose={() => setCreateOpen(false)} onSubmit={handleCreate} title="Tambah Tag Baru" isEditing={false} />
      <TagModal isOpen={editOpen} onClose={() => { setEditOpen(false); setSelected(null); }} onSubmit={handleUpdate} title="Edit Tag" initialData={selected} isEditing={true} />
      <DeleteModal isOpen={deleteOpen} onClose={() => { setDeleteOpen(false); setSelected(null); }} onConfirm={handleDelete} name={selected?.name} isDeleting={deletingId === selected?.id} />

      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-content">
            Manajemen Tags
          </h1>
          <p className="text-sm text-content-muted mt-1">Kelola semua tag produk Anda</p>
        </div>
        <button onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-md transition-all duration-200 hover:scale-105">
          <Plus size={18} /> Tambah Tag
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total Tag", value: tags.length, icon: Tag, gradient: "from-blue-500 to-blue-600" },
          { label: "Ditampilkan", value: paginated.length, icon: Eye, gradient: "from-gray-500 to-gray-600" },
          { label: "Filter Aktif", value: search ? "Ya" : "Tidak", icon: Search, gradient: "from-purple-500 to-purple-600" },
        ].map(({ label, value, icon: Icon, gradient }) => (
          <div key={label} className="bg-surface rounded-xl shadow-md p-5 hover:shadow-lg transition-shadow duration-200 border border-border">
            <div className="flex items-center justify-between mb-2">
              <Icon className="w-6 h-6 text-content-soft" aria-hidden="true" />
              <span className={`text-xs font-semibold px-2 py-1 rounded-full bg-gradient-to-r ${gradient} text-white`}>
                {typeof value === 'number' ? `${value} item` : value}
              </span>
            </div>
            <p className="text-sm font-semibold text-content-soft">{label}</p>
            <p className="text-2xl font-bold text-content mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="bg-surface rounded-xl shadow-md border border-border p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-content-muted" />
            <input
              type="text"
              placeholder="Cari tag berdasarkan nama atau slug..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-surface-muted border-2 border-border rounded-xl text-sm pl-10 pr-10 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-surface transition-all duration-200"
            />
            {search && <button onClick={() => setSearch("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-content-muted hover:text-content-soft transition-colors"><X size={14} /></button>}
          </div>
          <div className="flex gap-2">
            {[
              { val: sortBy, set: setSortBy, opts: [["newest","Terbaru"],["oldest","Terlama"],["name_asc","A-Z"],["name_desc","Z-A"]] },
              { val: perPage, set: v => { setPerPage(Number(v)); setPage(1); }, opts: [[10,"10 per halaman"],[25,"25 per halaman"],[50,"50 per halaman"]] },
            ].map((s, i) => (
              <div key={i} className="relative">
                <select value={s.val} onChange={e => s.set(e.target.value)}
                  className="bg-surface-muted border-2 border-border rounded-xl text-sm pl-3 pr-8 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer text-content-soft font-medium hover:border-border transition-all duration-200">
                  {s.opts.map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-content-muted pointer-events-none" />
              </div>
            ))}
            {(search || sortBy !== "newest") && (
              <button onClick={() => { setSearch(""); setSortBy("newest"); setPage(1); }}
                className="px-4 py-2.5 border-2 border-border rounded-xl text-sm font-semibold text-content-soft hover:bg-surface-muted hover:border-border transition-all duration-200 flex items-center gap-2">
                <RefreshCw size={14} /> Reset Filter
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main List */}
      <div className="bg-surface rounded-xl shadow-md border border-border overflow-hidden">
        <div className="px-5 py-4 border-b-2 border-border flex items-center justify-between bg-gradient-to-r from-surface-muted to-surface">
          <p className="text-sm font-bold text-content-soft">Daftar Tag</p>
          <p className="text-xs font-semibold text-content-muted bg-surface-muted px-2 py-1 rounded-lg">{filtered.length} ditemukan</p>
        </div>

        {loading ? (
          <div className="divide-y divide-border">
            {[1,2,3,4].map(i => (
              <div key={i} className="flex items-center gap-4 px-5 py-4 animate-pulse">
                <div className="w-10 h-10 bg-gray-200 dark:bg-white/10 rounded-xl flex-shrink-0" />
                <div className="flex-1"><div className="w-32 h-3 bg-gray-200 dark:bg-white/10 rounded mb-2"/><div className="w-24 h-2 bg-gray-200 dark:bg-white/10 rounded"/></div>
                <div className="w-16 h-2 bg-gray-200 dark:bg-white/10 rounded" />
              </div>
            ))}
          </div>
        ) : paginated.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-20 h-20 mx-auto bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-500/15 dark:to-blue-500/15 rounded-full flex items-center justify-center mb-4">
              <Tag size={32} className="text-blue-400 dark:text-blue-300" />
            </div>
            <p className="text-base font-semibold text-content-muted">{search ? "Tag tidak ditemukan" : "Belum ada tag"}</p>
            <p className="text-sm text-content-muted mt-1">{search ? "Coba dengan kata kunci lain" : "Klik tombol Tambah Tag untuk memulai"}</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {paginated.map(tag => {
              const c = getColorStyle(tag.color);
              return (
                <div key={tag.id} className="flex items-center gap-4 px-5 py-4 hover:bg-surface-muted/50 transition-all duration-200 group">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md bg-gradient-to-br ${c.bg}`}>
                    <Tag size={16} className={c.text} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`inline-block px-3 py-1 rounded-lg text-sm font-semibold shadow-sm bg-gradient-to-r ${c.bg} ${c.text}`}>
                        {tag.name}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${c.lightBg} ${c.text}`}>
                        {tag.color}
                      </span>
                    </div>
                    <p className="text-xs text-content-muted font-mono">/{tag.slug}</p>
                  </div>
                  {tag.created_at && (
                    <p className="text-xs text-content-muted hidden md:block flex-shrink-0">
                      <CalendarDays className="w-3.5 h-3.5 inline" aria-hidden="true" /> {new Date(tag.created_at).toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  )}
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={() => { setSelected(tag); setEditOpen(true); }}
                      className="p-2 text-content-muted hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-all duration-200">
                      <Edit size={14} />
                    </button>
                    <button onClick={() => { setSelected(tag); setDeleteOpen(true); }} disabled={deletingId === tag.id}
                      className="p-2 text-content-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-all duration-200 disabled:opacity-40">
                      {deletingId === tag.id
                        ? <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                        : <Trash2 size={14} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {filtered.length > perPage && (
          <div className="px-5 py-4 border-t-2 border-border bg-surface-muted flex items-center justify-between">
            <p className="text-xs font-medium text-content-soft">
              Menampilkan {(page-1)*perPage+1}–{Math.min(page*perPage, filtered.length)} dari {filtered.length} tag
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(p-1,1))} disabled={page===1}
                className="p-2 rounded-lg border-2 border-border bg-surface text-content-soft hover:bg-surface-muted transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed hover:border-border">
                <ChevronLeft size={14} />
              </button>
              <div className="flex gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let n = totalPages <= 5 ? i+1 : page <= 3 ? i+1 : page >= totalPages-2 ? totalPages-4+i : page-2+i;
                  return (
                    <button key={n} onClick={() => setPage(n)}
                      className={`min-w-[32px] h-8 rounded-lg text-sm font-semibold transition-all duration-200
                        ${page===n
                          ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md"
                          : "text-content-soft hover:bg-surface-muted border-2 border-transparent hover:border-border"}`}>
                      {n}
                    </button>
                  );
                })}
              </div>
              <button onClick={() => setPage(p => Math.min(p+1,totalPages))} disabled={page===totalPages}
                className="p-2 rounded-lg border-2 border-border bg-surface text-content-soft hover:bg-surface-muted transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed hover:border-border">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}