import { useEffect, useState, useCallback } from "react";
import { Plus, Trash2, Save, Loader2, Tag as TagIcon, Search, X } from "lucide-react";
import {
  getArticleTags, createArticleTag, updateArticleTag, deleteArticleTag,
} from "../services/AdminArticleTags";
import { useToast } from "../context/ToastContext";

const inputCls = "bg-surface-muted border-2 border-border rounded-xl text-sm px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-surface transition-all";

export default function ArticleTags() {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try { setTags(await getArticleTags()); }
    catch { showToast("Gagal memuat tag", "error"); }
    finally { setLoading(false); }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  async function handleCreate() {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await createArticleTag(newName);
      setNewName("");
      showToast("Tag ditambahkan", "success");
      load();
    } catch (error) {
      showToast(error.message?.includes("duplicate") ? "Tag ini sudah ada" : (error.message || "Gagal menambahkan tag"), "error");
    } finally {
      setCreating(false);
    }
  }

  function startEdit(tag) {
    setEditingId(tag.id);
    setEditingName(tag.name);
  }

  async function saveEdit(id) {
    if (!editingName.trim()) return;
    setSavingId(id);
    try {
      await updateArticleTag(id, editingName);
      setEditingId(null);
      showToast("Tag diperbarui", "success");
      load();
    } catch (error) {
      showToast(error.message || "Gagal menyimpan tag", "error");
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(id, name) {
    if (!window.confirm(`Hapus tag "${name}"? Artikel yang memakai tag ini tidak akan terhapus.`)) return;
    try { await deleteArticleTag(id); showToast("Tag dihapus", "success"); load(); }
    catch (error) { showToast(error.message || "Gagal menghapus tag", "error"); }
  }

  const filtered = tags.filter((t) => t.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
          Tag Artikel
        </h1>
        <p className="text-sm text-content-muted mt-1">Kelola tag supaya bisa dipilih langsung saat menulis artikel, tanpa ketik ulang</p>
      </div>

      {/* Add new */}
      <div className="bg-surface border border-border rounded-2xl shadow-sm p-5">
        <p className="text-xs font-semibold text-content-soft mb-3">Tambah Tag Baru</p>
        <div className="flex items-center gap-2">
          <input
            placeholder="Nama tag, mis. Promo, Tips, Gaming"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleCreate(); } }}
            className={`${inputCls} flex-1`}
          />
          <button
            onClick={handleCreate}
            disabled={creating}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-sm font-semibold rounded-xl shadow-md hover:shadow-lg transition disabled:opacity-60"
          >
            {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            Tambah
          </button>
        </div>
      </div>

      {/* List */}
      <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-border bg-surface-muted/50">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <TagIcon size={14} strokeWidth={1.5} />
              </div>
              <p className="text-xs sm:text-sm font-bold text-content-soft">Daftar Tag</p>
            </div>
            <span className="text-[10px] sm:text-xs font-semibold text-content-muted bg-surface px-2 py-1 rounded-lg border border-border">
              {filtered.length} / {tags.length}
            </span>
          </div>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-content-muted pointer-events-none" />
            <input
              placeholder="Cari tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inputCls} w-full pl-9 pr-9 py-2`}
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-content-muted hover:text-content-soft p-0.5 rounded"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Loader2 size={28} className="animate-spin text-blue-500" />
            <p className="text-xs text-content-muted">Memuat tag...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 sm:py-16 text-center px-4">
            <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto mb-4">
              <TagIcon size={28} className="text-blue-600" strokeWidth={1.5} />
            </div>
            <p className="text-sm font-semibold text-content">
              {search ? "Tag tidak ditemukan" : "Belum ada tag"}
            </p>
            <p className="text-xs text-content-muted mt-1">
              {search
                ? `Tidak ada tag yang cocok dengan "${search}"`
                : "Tambahkan tag baru lewat form di atas"}
            </p>
            {search && (
              <button
                onClick={() => setSearch("")}
                className="mt-4 text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
              >
                <X size={12} />
                Reset pencarian
              </button>
            )}
          </div>
        ) : (
          <div className="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
            {filtered.map((tag) => {
              const isEditing = editingId === tag.id;
              return (
                <div
                  key={tag.id}
                  className={`group relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-all ${
                    isEditing
                      ? "border-blue-500/50 bg-blue-500/5 ring-2 ring-blue-500/20"
                      : "border-border bg-surface-muted/30 hover:border-blue-500/30 hover:bg-blue-500/5"
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                    <TagIcon size={14} className="text-blue-600" />
                  </div>

                  {isEditing ? (
                    <input
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEdit(tag.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      className="flex-1 min-w-0 bg-surface border border-border rounded-lg text-sm px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  ) : (
                    <button
                      onClick={() => startEdit(tag)}
                      className="flex-1 min-w-0 text-left"
                      title="Klik untuk edit"
                    >
                      <p className="text-sm font-semibold text-content truncate">{tag.name}</p>
                      <p className="text-[10px] text-content-muted font-mono truncate">/{tag.slug}</p>
                    </button>
                  )}

                  <div className="flex items-center gap-0.5 flex-shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          onClick={() => saveEdit(tag.id)}
                          disabled={savingId === tag.id}
                          className="p-1.5 text-emerald-600 hover:bg-emerald-500/10 rounded-lg transition active:scale-90 disabled:opacity-50"
                          aria-label="Simpan"
                        >
                          {savingId === tag.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Check size={14} />
                          )}
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="p-1.5 text-content-muted hover:bg-surface-muted rounded-lg transition active:scale-90"
                          aria-label="Batal"
                        >
                          <X size={14} />
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => handleDelete(tag.id, tag.name)}
                        className="p-1.5 text-content-muted hover:text-red-600 hover:bg-red-500/10 rounded-lg transition active:scale-90 opacity-60 group-hover:opacity-100"
                        aria-label="Hapus"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
