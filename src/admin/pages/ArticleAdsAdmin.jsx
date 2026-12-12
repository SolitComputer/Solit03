import { useEffect, useState, useCallback } from "react";
import { Plus, Trash2, Save, Loader2, Eye, EyeOff, Megaphone, AlertTriangle, ImageIcon, Link2, Tag } from "lucide-react";
import {
  getAllArticleAds, createArticleAd, updateArticleAd, deleteArticleAd, uploadSiteContentFile,
} from "../services/AdminSiteContent";
import { useToast } from "../context/ToastContext";
import { AD_BANNER_SIZES, AD_PLACEMENT_LABELS, formatMaxSize, detectBannerSize } from "../../utils/adBannerSizes";

const inputCls = "bg-surface-muted border-2 border-border rounded-xl text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-surface transition-all";

function isAllowedImage(file) {
  return !!file && file.type.startsWith("image/");
}
const ALLOWED_IMAGE_LABEL = "semua jenis gambar (PNG, JPG, WEBP, GIF, dll)";

const EMPTY_NEW = {
  banner_size: "",
  cta_label: "Lihat Promo",
  cta_url: "",
  custom_width: "",
  custom_height: "",
};

export default function ArticleAdsAdmin() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [newAd, setNewAd] = useState(EMPTY_NEW);
  const [newFile, setNewFile] = useState(null);
  const [detectedDims, setDetectedDims] = useState(null);
  const [sizeMismatch, setSizeMismatch] = useState(false);
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try { setItems(await getAllArticleAds()); }
    catch (error) { showToast(error.message || "Gagal memuat iklan", "error"); }
    finally { setLoading(false); }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  function updateLocal(id, field, value) {
    setItems((list) => list.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  }

  async function handleSaveRow(item) {
    setSavingId(item.id);
    try {
      const spec = AD_BANNER_SIZES[item.banner_size];
      const payload = {
        cta_label: item.cta_label,
        cta_url: item.cta_url,
        order_index: item.order_index,
        is_active: item.is_active,
      };
      if (spec?.customSize) {
        const w = Number(item.custom_width);
        const h = Number(item.custom_height);
        if (!w || !h) return showToast("Isi lebar & tinggi gambar untuk Iklan Kanan-Kiri", "error");
        if (w > spec.maxWidth || h > spec.maxHeight) {
          return showToast(`Ukuran maksimal untuk Iklan Kanan-Kiri adalah ${spec.maxWidth}×${spec.maxHeight}px`, "error");
        }
        payload.custom_width = w;
        payload.custom_height = h;
      }
      await updateArticleAd(item.id, payload);
      showToast("Iklan diperbarui", "success");
    } catch (error) {
      showToast(error.message || "Gagal menyimpan", "error");
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Hapus iklan ini?")) return;
    try { await deleteArticleAd(id); showToast("Iklan dihapus", "success"); load(); }
    catch (error) { showToast(error.message || "Gagal menghapus", "error"); }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0] || null;
    setNewFile(null);
    setDetectedDims(null);
    setSizeMismatch(false);

    if (!file) return;

    if (!isAllowedImage(file)) {
      e.target.value = "";
      return showToast(`Format file tidak didukung. Gunakan ${ALLOWED_IMAGE_LABEL}.`, "error");
    }

    setNewFile(file);

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setDetectedDims({ width: img.naturalWidth, height: img.naturalHeight });
      const match = detectBannerSize(img.naturalWidth, img.naturalHeight);
      if (match) {
        setNewAd((a) => ({ ...a, banner_size: match }));
        setSizeMismatch(false);
      } else {
        setNewAd((a) => ({ ...a, banner_size: "" }));
        setSizeMismatch(true);
      }
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  }

  async function handleCreate() {
    if (!newAd.cta_url.trim()) return showToast("Link tujuan (CTA URL) harus diisi", "error");
    if (!newFile) return showToast("Upload gambar banner dulu", "error");
    if (!isAllowedImage(newFile)) return showToast(`Format file tidak didukung. Gunakan ${ALLOWED_IMAGE_LABEL}.`, "error");
    if (!newAd.banner_size) return showToast("Pilih ukuran banner dulu (rasio gambar tidak terdeteksi otomatis)", "error");

    const spec = AD_BANNER_SIZES[newAd.banner_size];
    if (newFile.size > spec.maxBytes) {
      return showToast(
        `File terlalu besar (${formatMaxSize(newFile.size)}). Maksimal ${formatMaxSize(spec.maxBytes)}.`,
        "error"
      );
    }

    let custom_width = null;
    let custom_height = null;
    if (spec.customSize) {
      const w = Number(newAd.custom_width);
      const h = Number(newAd.custom_height);
      if (!w || !h) return showToast("Isi lebar & tinggi gambar untuk Iklan Kanan-Kiri", "error");
      if (w > spec.maxWidth || h > spec.maxHeight) {
        return showToast(`Ukuran maksimal untuk Iklan Kanan-Kiri adalah ${spec.maxWidth}×${spec.maxHeight}px`, "error");
      }
      custom_width = w;
      custom_height = h;
    }

    setCreating(true);
    try {
      const url = await uploadSiteContentFile(newFile, "article-ads");
      await createArticleAd({
        banner_size: newAd.banner_size,
        cta_label: newAd.cta_label,
        cta_url: newAd.cta_url,
        custom_width,
        custom_height,
        image_url: url,
        order_index: items.length + 1,
      });
      setNewAd(EMPTY_NEW);
      setNewFile(null);
      setDetectedDims(null);
      setSizeMismatch(false);
      showToast("Iklan ditambahkan", "success");
      load();
    } catch (error) {
      showToast(error.message || "Gagal menambahkan iklan", "error");
    } finally {
      setCreating(false);
    }
  }

  const newSpec = newAd.banner_size ? AD_BANNER_SIZES[newAd.banner_size] : null;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white items-center justify-center shadow-lg shadow-blue-500/20 shrink-0">
            <Megaphone size={22} strokeWidth={1.5} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
              Iklan Artikel
            </h1>
            <p className="text-xs sm:text-sm text-content-muted mt-0.5 sm:mt-1">
              Kelola banner iklan laptop yang diselipkan di antara berita
            </p>
          </div>
        </div>
        {!loading && (
          <span className="shrink-0 text-[10px] sm:text-xs font-semibold text-content-muted bg-surface border border-border px-2 py-1 rounded-lg">
            {items.length} iklan
          </span>
        )}
      </div>

      {/* Add new */}
      <div className="bg-surface border border-border rounded-2xl shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-border">
          <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
            <Plus size={14} strokeWidth={2.5} />
          </div>
          <p className="text-sm font-bold text-content">Tambah Iklan Baru</p>
        </div>
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-content-soft mb-1.5">
            <ImageIcon size={12} />
            Gambar Banner
          </label>
          <label
            htmlFor="banner-file-upload"
            className={`
              flex flex-col items-center justify-center w-full
              border-2 border-dashed rounded-xl cursor-pointer
              transition-all px-4 py-5
              ${newFile
                ? "border-blue-400 bg-blue-500/5"
                : "border-border bg-surface-muted/30 hover:border-blue-400 hover:bg-blue-500/5"
              }
            `}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${newFile ? "bg-blue-500/15 text-blue-600" : "bg-surface-muted text-content-muted"}`}>
              <ImageIcon size={18} strokeWidth={1.5} />
            </div>
            {newFile && detectedDims ? (
              <>
                <p className="text-xs font-semibold text-content text-center truncate max-w-full">{newFile.name}</p>
                <p className="text-[11px] text-content-muted mt-0.5">
                  {(newFile.size / 1024).toFixed(0)} KB · {detectedDims.width}×{detectedDims.height}px
                </p>
                <p className="text-[10px] text-blue-600 font-medium mt-1">Ganti gambar</p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-content">Klik untuk upload banner</p>
                <p className="text-[10px] text-content-muted mt-0.5 text-center">{ALLOWED_IMAGE_LABEL}</p>
              </>
            )}
            <input
              id="banner-file-upload"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-content-soft mb-1.5 flex-wrap">
            <Tag size={12} />
            Ukuran Banner
            {newFile && <span className="text-[10px] text-content-muted font-normal">(auto-terdeteksi, bisa diubah manual)</span>}
          </label>
          <select
            value={newAd.banner_size}
            onChange={(e) => {
              const key = e.target.value;
              const spec = AD_BANNER_SIZES[key];
              setNewAd({
                ...newAd,
                banner_size: key,
                custom_width: spec?.customSize ? String(spec.width) : "",
                custom_height: spec?.customSize ? String(spec.height) : "",
              });
              setSizeMismatch(false);
            }}
            className={`${inputCls} w-full mt-1.5`}
          >
            <option value="" disabled>-- Pilih ukuran --</option>
            {Object.entries(AD_BANNER_SIZES).map(([key, spec]) => (
              <option key={key} value={key}>{spec.label}</option>
            ))}

          </select>
          {newSpec && !newSpec.customSize && (
            <div className="mt-2 flex items-start gap-2 text-[11px] bg-blue-500/8 border border-blue-500/20 rounded-lg px-3 py-2">
              <div className="w-1 h-1 rounded-full bg-blue-500 mt-1.5 shrink-0" />
              <p className="text-blue-700 dark:text-blue-400 font-medium leading-relaxed">
                Dimensi <span className="font-bold">{newSpec.width}×{newSpec.height}px</span>, maks {formatMaxSize(newSpec.maxBytes)}
                <br />
                Tampil di: <span className="font-bold">{AD_PLACEMENT_LABELS[newAd.banner_size]}</span>
              </p>
            </div>
          )}

          {newSpec && newSpec.customSize && (
            <div className="mt-2 space-y-2">
              <div className="flex items-start gap-2 text-[11px] bg-blue-500/8 border border-blue-500/20 rounded-lg px-3 py-2">
                <div className="w-1 h-1 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                <p className="text-blue-700 dark:text-blue-400 font-medium leading-relaxed">
                  Atur ukuran sendiri (maks <span className="font-bold">{newSpec.maxWidth}×{newSpec.maxHeight}px</span>, file {formatMaxSize(newSpec.maxBytes)})
                  <br />
                  Tampil di: <span className="font-bold">{AD_PLACEMENT_LABELS[newAd.banner_size]}</span>
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={1}
                  max={newSpec.maxWidth}
                  placeholder="Lebar (px)"
                  value={newAd.custom_width}
                  onChange={(e) => setNewAd({ ...newAd, custom_width: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="number"
                  min={1}
                  max={newSpec.maxHeight}
                  placeholder="Tinggi (px)"
                  value={newAd.custom_height}
                  onChange={(e) => setNewAd({ ...newAd, custom_height: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {sizeMismatch && (
            <div className="mt-2 flex items-start gap-2 text-[11px] bg-red-500/8 border border-red-500/20 rounded-lg px-3 py-2">
              <AlertTriangle size={13} className="text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-red-600 dark:text-red-400 font-medium leading-relaxed">
                Rasio gambar tidak cocok dengan ukuran manapun (toleransi ±10%). Pilih ukuran manual di atas, atau ganti gambar dengan rasio yang sesuai.
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-content-soft mb-1.5">
              <Tag size={12} />
              Label Tombol
            </label>
            <input
              placeholder="Lihat Promo"
              value={newAd.cta_label}
              onChange={(e) => setNewAd({ ...newAd, cta_label: e.target.value })}
              className={`${inputCls} w-full`}
            />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-content-soft mb-1.5">
              <Link2 size={12} />
              Link Tujuan
            </label>
            <input
              placeholder="https://... atau /katalog-laptop"
              value={newAd.cta_url}
              onChange={(e) => setNewAd({ ...newAd, cta_url: e.target.value })}
              className={`${inputCls} w-full`}
            />
          </div>
        </div>

        <button
          onClick={handleCreate}
          disabled={creating}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 active:scale-[0.98] text-white text-sm font-semibold rounded-xl shadow-md shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/30 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          {creating ? "Menambahkan..." : "Tambah Iklan"}
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="bg-surface border border-border rounded-2xl shadow-sm py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 size={28} className="animate-spin text-blue-500" />
          <p className="text-xs text-content-muted">Memuat iklan...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl shadow-sm py-16 sm:py-20 text-center px-4">
          <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto mb-4">
            <Megaphone size={28} className="text-blue-600" strokeWidth={1.5} />
          </div>
          <p className="text-sm font-semibold text-content">Belum ada iklan</p>
          <p className="text-xs text-content-muted mt-1">Tambahkan iklan baru lewat form di atas</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {items.map((item) => {
            const spec = AD_BANNER_SIZES[item.banner_size] || AD_BANNER_SIZES.billboard;
            const dispWidth = spec.customSize ? item.custom_width || spec.width : spec.width;
            const dispHeight = spec.customSize ? item.custom_height || spec.height : spec.height;
            return (
              <div
                key={item.id}
                className="group bg-surface border border-border rounded-2xl shadow-sm overflow-hidden flex flex-col hover:shadow-lg hover:border-blue-500/30 transition-all duration-300"
              >
                <div className="relative bg-gradient-to-br from-slate-900 to-slate-950 h-44 sm:h-48 flex items-center justify-center p-3 overflow-hidden">
                  {/* Decorative grid pattern */}
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      backgroundImage: "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
                      backgroundSize: "20px 20px",
                    }}
                  />
                  <img
                    src={item.image_url}
                    alt=""
                    style={{ aspectRatio: `${dispWidth} / ${dispHeight}` }}
                    className={`relative max-h-full max-w-full object-contain rounded-md shadow-xl transition-all duration-300 group-hover:scale-105 ${!item.is_active ? "opacity-30 grayscale" : ""}`}
                  />
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-slate-900/90 text-white text-[10px] font-bold rounded-md border border-slate-700/80 backdrop-blur-sm">
                    {dispWidth}×{dispHeight}
                  </span>
                  {!item.is_active && (
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 bg-red-500/90 text-white text-[10px] font-bold rounded-md backdrop-blur-sm flex items-center gap-1">
                      <EyeOff size={10} />
                      Nonaktif
                    </span>
                  )}
                </div>
                 <div className="p-3 sm:p-4 space-y-2.5 flex-1 flex flex-col">
                  {spec.customSize && (
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={1}
                        max={spec.maxWidth}
                        placeholder="Lebar (px)"
                        value={item.custom_width || ""}
                        onChange={(e) => updateLocal(item.id, "custom_width", e.target.value)}
                        className={`${inputCls} w-full`}
                      />
                      <input
                        type="number"
                        min={1}
                        max={spec.maxHeight}
                        placeholder="Tinggi (px)"
                        value={item.custom_height || ""}
                        onChange={(e) => updateLocal(item.id, "custom_height", e.target.value)}
                        className={`${inputCls} w-full`}
                      />
                    </div>
                  )}
                  <div className="relative">
                    <Tag size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-content-muted pointer-events-none" />
                    <input
                      value={item.cta_label}
                      onChange={(e) => updateLocal(item.id, "cta_label", e.target.value)}
                      placeholder="Label tombol"
                      className={`${inputCls} w-full pl-8`}
                    />
                  </div>
                  <div className="relative">
                    <Link2 size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-content-muted pointer-events-none" />
                    <input
                      value={item.cta_url}
                      onChange={(e) => updateLocal(item.id, "cta_url", e.target.value)}
                      placeholder="Link tujuan"
                      className={`${inputCls} w-full pl-8`}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2 mt-auto border-t border-border/60">
                    {/* Toggle switch */}
                    <button
                      onClick={() => updateLocal(item.id, "is_active", !item.is_active)}
                      className="flex items-center gap-2 group/toggle"
                      aria-label={item.is_active ? "Nonaktifkan" : "Aktifkan"}
                    >
                      <span
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                          item.is_active ? "bg-emerald-500" : "bg-gray-300 dark:bg-gray-600"
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                            item.is_active ? "translate-x-5" : "translate-x-1"
                          }`}
                        />
                      </span>
                      <span className={`text-[11px] font-semibold ${item.is_active ? "text-emerald-600" : "text-content-muted"}`}>
                        {item.is_active ? "Aktif" : "Tersembunyi"}
                      </span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleSaveRow(item)}
                        disabled={savingId === item.id}
                        className="p-2 text-blue-600 hover:bg-blue-500/10 rounded-lg transition active:scale-90 disabled:opacity-50"
                        aria-label="Simpan"
                      >
                        {savingId === item.id ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition active:scale-90"
                        aria-label="Hapus"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
