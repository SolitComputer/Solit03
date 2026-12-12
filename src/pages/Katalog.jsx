import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { supabase } from "../services/supabase";
import { isNewProduct } from "../utils/dateUtils";
import {
  Laptop, ChevronRight, Filter, X, Star, ShoppingBag,
  ChevronLeft, Cpu, MemoryStick, HardDrive,
  Tag, ArrowRight, Search, SlidersHorizontal, RotateCcw,
  Package, Zap, Monitor, BookOpen, Gamepad2, Briefcase,
  ChevronDown, Heart, Eye, Check, Sparkles, Loader2,
  TrendingUp, Flame, Gift, Award
} from "lucide-react";
import { Helmet } from "react-helmet-async";

const CATEGORY_ICONS = {
  gaming: <Gamepad2 size={20} />,
  bisnis: <Briefcase size={20} />,
  pelajar: <BookOpen size={20} />,
  desain: <Monitor size={20} />,
  ultrabook: <Zap size={20} />,
  default: <Laptop size={20} />,
};

function getCategoryIcon(name = "") {
  const key = name.toLowerCase();
  for (const k of Object.keys(CATEGORY_ICONS)) {
    if (key.includes(k)) return CATEGORY_ICONS[k];
  }
  return CATEGORY_ICONS.default;
}

const fmt = (n) => `Rp ${(n || 0).toLocaleString("id-ID")}`;

function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

// Responsive hook untuk deteksi ukuran layar
function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);
  
  useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) {
      setMatches(media.matches);
    }
    const listener = () => setMatches(media.matches);
    window.addEventListener('resize', listener);
    return () => window.removeEventListener('resize', listener);
  }, [matches, query]);
  
  return matches;
}

// Fungsi untuk mendapatkan style warna dari nama warna
function getTagColorStyle(colorName) {
  const colorMap = {
    blue: "bg-blue-100 text-blue-700 border-blue-200",
    green: "bg-green-100 text-green-700 border-green-200",
    purple: "bg-purple-100 text-purple-700 border-purple-200",
    pink: "bg-pink-100 text-pink-700 border-pink-200",
    yellow: "bg-yellow-100 text-yellow-700 border-yellow-200",
    red: "bg-red-100 text-red-700 border-red-200",
    indigo: "bg-indigo-100 text-indigo-700 border-indigo-200",
    teal: "bg-teal-100 text-teal-700 border-teal-200",
    orange: "bg-orange-100 text-orange-700 border-orange-200",
    cyan: "bg-cyan-100 text-cyan-700 border-cyan-200",
  };
  return colorMap[colorName] || colorMap.blue;
}

function getTagBadgeColor(colorName) {
  const colorMap = {
    blue: "bg-blue-500",
    green: "bg-green-500",
    purple: "bg-purple-500",
    pink: "bg-pink-500",
    yellow: "bg-yellow-500",
    red: "bg-red-500",
    indigo: "bg-indigo-500",
    teal: "bg-teal-500",
    orange: "bg-orange-500",
    cyan: "bg-cyan-500",
  };
  return colorMap[colorName] || "bg-blue-500";
}

function SearchLoadingIndicator() {
  return (
    <div className="absolute right-3 top-1/2 -translate-y-1/2">
      <Loader2 size={14} className="text-[#2391FF] animate-spin" />
    </div>
  );
}

const NEW_TAG_NAMES = ['new', 'baru', 'stok terbaru', 'stok baru', 'new stock', 'new-stock'];

function ProductTagBadge({ productTags, allTags, createdAt }) {
  if (!productTags || productTags.length === 0) return null;

  const tagsToShow = productTags.slice(0, 2).map(pt => {
    const tagInfo = allTags.find(t => t.id === pt.tag_id);
    if (!tagInfo) return null;

    const isNewTag = NEW_TAG_NAMES.includes(tagInfo.name?.toLowerCase()?.trim());
    if (isNewTag) {
      const tagDate = pt.created_at || createdAt;
      if (tagDate && !isNewProduct(tagDate, 3)) {
        return null;
      }
    }
    return tagInfo;
  }).filter(Boolean);

  if (tagsToShow.length === 0) return null;

  return (
    <div className="absolute top-1.5 left-1.5 flex gap-1 z-10">
      {tagsToShow.map((tag, idx) => (
        <span
          key={idx}
          className={`${getTagBadgeColor(tag.color)} text-white text-[8px] sm:text-[9px] md:text-[10px] font-semibold px-1 sm:px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-soft-sm`}
        >
          {tag.name.length > (window.innerWidth < 640 ? 8 : 10) ? tag.name.slice(0, window.innerWidth < 640 ? 6 : 8) + '...' : tag.name}
        </span>
      ))}
    </div>
  );
}

function AnimatedProductCard({ product, onClick, index, allTags }) {
  const [imgError, setImgError] = useState(false);
  const isMobile = useMediaQuery('(max-width: 640px)');
  const specs = product.product_specs?.[0] || {};
  const outOfStock = product.stock <= 0;
  const hasDiscount = product.discount_percent > 0;
  const finalPrice = hasDiscount
    ? product.price * (1 - product.discount_percent / 100)
    : product.price;

  const card = (
    <div
      onClick={onClick}
      className="group card-3d overflow-hidden cursor-pointer animate-fadeInUp h-full"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {/* Container gambar dengan aspect ratio video (16:9) */}
      <div className="relative aspect-video bg-gradient-to-br from-surface-muted to-surface overflow-hidden">
        {product.thumbnail && !imgError ? (
          <img
            src={product.thumbnail}
            alt={product.name}
            className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-500 ease-out"
            onError={() => setImgError(true)}
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Laptop size={48} className="text-slate-300" />
          </div>
        )}

        {/* Product Tag Badge */}
        <ProductTagBadge productTags={product.product_tags} allTags={allTags} createdAt={product.created_at} />

        {/* Out of Stock Badge */}
        {outOfStock && (
          <div className="absolute top-2 right-2 px-1.5 sm:px-2 py-0.5 bg-red-500/90 backdrop-blur-sm text-white text-[9px] sm:text-[10px] font-semibold rounded-full z-10 shadow-soft-sm">
            Habis
          </div>
        )}

        {/* Discount Badge */}
        {hasDiscount && !outOfStock && (
          <div className="absolute top-2 right-2 flex items-center gap-0.5 px-1.5 sm:px-2 py-0.5 bg-gradient-to-r from-red-500 to-orange-500 text-white text-[9px] sm:text-[10px] font-bold rounded-full z-10 shadow-soft-sm animate-fadeIn">
            <Flame size={10} />
            -{product.discount_percent}%
          </div>
        )}
        {/* Gradient overlay + Lihat Detail on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-3 pointer-events-none">
          <span className="flex items-center gap-1 px-2.5 py-1 bg-white/95 backdrop-blur-sm text-[#2391FF] text-[10px] font-semibold rounded-full shadow-soft-sm translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
            <Eye size={11} />
            Lihat Detail
          </span>
        </div>
      </div>

      {/* Informasi produk */}
      <div className="p-2 sm:p-3">
        {/* Brand */}
        <p className="text-[10px] sm:text-[11px] text-content-muted font-medium mb-0.5 truncate">
          {product.brands?.name || "Umum"}
        </p>

        {/* Nama produk */}
        <h3 className="font-bold text-content text-xs sm:text-sm leading-tight line-clamp-2 group-hover:text-[#2391FF] transition-colors">
          {product.name}
        </h3>

        {/* Spesifikasi ringkas (processor & ram) dalam satu baris */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mt-1.5 mb-2">
          {specs.processor && (
            <span className="inline-flex items-center gap-0.5 px-1 sm:px-1.5 py-0.5 bg-surface-muted text-content-soft rounded-full text-[8px] sm:text-[9px] md:text-[10px] font-medium border border-border">
              <Cpu size={9} />
              <span className="hidden sm:inline">{specs.processor.split(" ").slice(0, 2).join(" ")}</span>
              <span className="sm:hidden">{specs.processor.split(" ")[0]}</span>
            </span>
          )}
          {specs.ram && (
            <span className="inline-flex items-center gap-0.5 px-1 sm:px-1.5 py-0.5 bg-surface-muted text-content-soft rounded-full text-[8px] sm:text-[9px] md:text-[10px] font-medium border border-border">
              <MemoryStick size={9} />
              {specs.ram}
            </span>
          )}
        </div>

        {/* Harga */}
        <div className="pt-2 border-t border-border">
          {hasDiscount ? (
            <>
              <p className="text-sm sm:text-base font-black text-red-600 leading-tight truncate">
                {fmt(finalPrice)}
              </p>
              <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                <p className="text-[9px] sm:text-[10px] text-content-muted line-through truncate">
                  {fmt(product.normal_price)}
                </p>
                <span className="text-[8px] sm:text-[9px] font-bold text-red-600 bg-red-50 px-1 py-px rounded whitespace-nowrap">
                  -{product.discount_percent}%
                </span>
              </div>
            </>
          ) : (
            <p className="text-sm sm:text-base font-black text-content leading-tight truncate">
              {fmt(product.price)}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  return card;
}

// Animated Search Bar
function AnimatedSearchBar({ value, onChange, isLoading, onFocus, onBlur }) {
  const [isFocused, setIsFocused] = useState(false);
  const isMobile = useMediaQuery('(max-width: 640px)');

  return (
    <div className={`relative transition-all duration-300 ${isFocused ? 'scale-[1.02]' : 'scale-100'}`}>
      <div
        className={`absolute inset-0 bg-[#2391FF] rounded-lg blur-lg transition-opacity duration-300 ${isFocused ? 'opacity-20' : 'opacity-0'
          }`}
      />

            <div className="relative">
        <span className="absolute left-2.5 inset-y-0 flex items-center pointer-events-none">
          <Search
            size={isMobile ? 14 : 16}
            className="text-content-muted transition-transform duration-300"
            style={{
              transform: isFocused ? 'scale(1.1)' : 'scale(1)',
            }}
          />
        </span>

        <input
          type="text"
          placeholder={isMobile ? "Cari produk..." : "Cari produk, brand, atau kategori..."}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => {
            setIsFocused(true);
            if (onFocus) onFocus();
          }}
          onBlur={() => {
            setIsFocused(false);
            onBlur?.();
          }}
          className="w-full pl-8 pr-8 py-1.5 text-xs sm:text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2391FF] focus:border-transparent bg-surface-muted transition-all duration-300"
        />

        {isLoading && <SearchLoadingIndicator />}

        {value && !isLoading && (
          <button
            onClick={() => onChange("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-content-muted hover:text-content-soft transition-colors"
          >
            <X size={isMobile ? 12 : 14} />
          </button>
        )}
      </div>
    </div>
  );
}

// Empty State with Animation
function EmptyStateWithAnimation({ onReset, hasFilter, searchTerm }) {
  const [showAnimation, setShowAnimation] = useState(false);

  useEffect(() => {
    setShowAnimation(true);
  }, []);

  return (
    <div className={`flex flex-col items-center justify-center py-8 sm:py-12 text-center transition-all duration-500 ${showAnimation ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
      <div className="w-12 h-12 sm:w-14 sm:h-14 bg-slate-100 rounded-full flex items-center justify-center mb-3 animate-bounce">
        {searchTerm ? (
          <Search size={20} className="text-content-muted" />
        ) : (
          <ShoppingBag size={20} className="text-slate-300" />
        )}
      </div>
      <h3 className="text-sm sm:text-base font-bold text-content-soft mb-1">
        {searchTerm ? "Produk tidak ditemukan" : "Belum ada produk"}
      </h3>
      <p className="text-content-muted text-[11px] sm:text-xs mb-4 px-4">
        {searchTerm
          ? `Tidak ada produk yang cocok dengan "${searchTerm}"`
          : hasFilter ? "Coba ubah filter pencarian" : "Belum ada produk tersedia"}
      </p>
      {searchTerm && (
        <button
          onClick={() => onReset()}
          className="px-3 sm:px-4 py-1.5 bg-[#2391FF] text-white rounded-lg text-[11px] sm:text-xs font-semibold hover:bg-[#2391FF]/90 transition-all hover:scale-105"
        >
          Bersihkan Pencarian
        </button>
      )}
      {hasFilter && !searchTerm && (
        <button onClick={onReset} className="px-3 sm:px-4 py-1.5 bg-[#2391FF] text-white rounded-lg text-[11px] sm:text-xs font-semibold hover:bg-[#2391FF]/90 transition-all hover:scale-105">
          Reset Filter
        </button>
      )}
    </div>
  );
}

// Result Count with Animation
function ResultCountWithAnimation({ count, isSearching }) {
  const [displayCount, setDisplayCount] = useState(count);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (count !== displayCount) {
      setIsAnimating(true);
      const timer = setTimeout(() => {
        setDisplayCount(count);
        setIsAnimating(false);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [count, displayCount]);

  return (
    <div className="flex items-center gap-1.5">
      {isSearching ? (
        <Loader2 size={10} className="text-[#2391FF] animate-spin" />
      ) : (
        <div className={`w-1.5 h-1.5 rounded-full bg-green-500 transition-all duration-300 ${isAnimating ? 'scale-150' : 'scale-100'}`} />
      )}
      <p className="text-[11px] sm:text-xs text-content-muted">
        <span className={`font-semibold text-content transition-all duration-300 ${isAnimating ? 'text-[#2391FF]' : ''}`}>
          {displayCount}
        </span> produk ditemukan
      </p>
    </div>
  );
}

function DynamicTagFilter({ tags, selectedTagId, onTagChange, onClear, isLoading }) {
  const [isExpanded, setIsExpanded] = useState(true);

  if (isLoading) {
    return (
      <div className="border-b border-border pb-3 mb-3">
        <div className="flex items-center justify-between w-full mb-2">
          <div className="h-4 bg-slate-200 rounded w-20 animate-pulse"></div>
        </div>
        <div className="space-y-2">
          <div className="h-6 bg-slate-200 rounded w-full animate-pulse"></div>
          <div className="h-6 bg-slate-200 rounded w-full animate-pulse"></div>
          <div className="h-6 bg-slate-200 rounded w-full animate-pulse"></div>
        </div>
      </div>
    );
  }

  if (tags.length === 0) return null;

  return (
    <div className="border-b border-border pb-3 mb-3">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between w-full text-left mb-2"
      >
        <h3 className="text-xs font-semibold text-content-soft flex items-center gap-1.5">
          <Tag size={12} />
          Filter Tag
        </h3>
        <ChevronDown
          size={12}
          className={`text-content-muted transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
        />
      </button>

      {isExpanded && (
        <div className="space-y-1.5 animate-slideDown">
          <label className="flex items-center gap-1.5 cursor-pointer text-xs">
            <input
              type="radio"
              name="productTag"
              checked={!selectedTagId}
              onChange={onClear}
              className="w-3 h-3 text-[#2391FF] accent-[#2391FF]"
            />
            <span className="text-content-soft">Semua Produk</span>
          </label>

          <div className="grid grid-cols-2 gap-1.5">
            {tags.map((tag) => (
              <label key={tag.id} className="flex items-center gap-1.5 cursor-pointer text-xs group">
                <input
                  type="radio"
                  name="productTag"
                  checked={selectedTagId === tag.id}
                  onChange={() => onTagChange(tag.id)}
                  className="w-3 h-3 text-[#2391FF] accent-[#2391FF] flex-shrink-0"
                />
                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full ${getTagColorStyle(tag.color)} transition-all group-hover:scale-105 truncate`}>
                  <Tag size={10} className="flex-shrink-0" />
                  <span className="truncate">{tag.name}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SkeletonProductCard() {
  return (
    <div className="bg-surface rounded-xl border border-border overflow-hidden animate-pulse">
      <div className="aspect-video bg-slate-200" />
      <div className="p-2 sm:p-3">
        <div className="h-2 bg-slate-200 rounded w-16 sm:w-20 mb-2" />
        <div className="h-3 bg-slate-200 rounded w-3/4 mb-2" />
        <div className="flex gap-1 mb-3">
          <div className="h-3 sm:h-4 bg-slate-200 rounded w-12 sm:w-16" />
          <div className="h-3 sm:h-4 bg-slate-200 rounded w-10 sm:w-14" />
        </div>
        <div className="flex justify-between items-center">
          <div className="h-4 sm:h-5 bg-slate-200 rounded w-16 sm:w-20" />
          <div className="h-6 sm:h-7 bg-slate-200 rounded w-12 sm:w-16" />
        </div>
      </div>
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
      {Array.from({ length: 8 }).map((_, i) => (
        <SkeletonProductCard key={i} />
      ))}
    </div>
  );
}

// Welcome Screen
function WelcomeScreen({ onStart }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-br from-[#0A1628] via-[#0F2341] to-[#0A1628] px-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_30%,rgba(35,145,255,0.08),transparent)] pointer-events-none" />
      <div className="relative z-10 text-center px-4 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full bg-[#2391FF]/10 border border-[#2391FF]/20 text-[#2391FF] text-[11px] sm:text-xs font-semibold mb-5 sm:mb-7 backdrop-blur-sm">
          <Zap size={12} />
          <span>Temukan laptop impianmu</span>
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-6xl font-black text-white mb-4 sm:mb-5 leading-tight tracking-tight">
          Katalog<br />
          <span className="text-shimmer">
            Laptop
          </span>
        </h1>
        <p className="text-slate-400 text-sm sm:text-base md:text-lg mb-7 sm:mb-9 leading-relaxed max-w-lg mx-auto px-2">
          Jelajahi koleksi laptop pilihan dari brand‑brand ternama. Temukan yang paling pas untuk kebutuhanmu.
        </p>
        <button
          onClick={onStart}
          className="group btn btn-primary px-5 sm:px-7 py-2.5 sm:py-3 text-sm sm:text-base active:scale-95 shadow-lg shadow-[#2391FF]/20"
        >
          Mulai Pilih
          <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
        </button>
        <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-8 mt-10 sm:mt-12 text-slate-500 text-xs sm:text-sm">
          {[
            { icon: <Package size={14} />, label: "Produk Lengkap" },
            { icon: <Tag size={14} />, label: "Harga Terbaik" },
            { icon: <Star size={14} />, label: "Brand Terpercaya" },
          ].map((s) => (
            <div key={s.label} className="flex items-center gap-2">
              <span className="text-[#2391FF]/60">{s.icon}</span>
              {s.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Category Screen
function CategoryScreen({ categories, onSelect, onSkip }) {
  const COLORS = [
    "from-[#2391FF] to-[#1a6fcc]",
    "from-[#1e82e0] to-[#0F2341]",
    "from-[#2391FF] to-[#0A1628]",
    "from-[#1a7ae0] to-[#1560b8]",
    "from-[#2391FF] to-[#1976d2]",
    "from-[#1560b8] to-[#0A1628]",
  ];

  return (
    <div className="min-h-screen bg-surface-muted">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-8">
        <div className="text-center mb-6 sm:mb-8">
          <span className="eyebrow">
            <Sparkles size={12} />
            Katalog Laptop
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-content mb-2 mt-3">
            Pilih <span className="text-shimmer">Kategori</span>
          </h2>
          <p className="text-content-muted text-xs sm:text-sm">Laptop apa yang kamu cari hari ini?</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 max-w-5xl mx-auto">
          {categories.slice(0, 6).map((cat, idx) => (
            <button
              key={cat.id}
              onClick={() => onSelect(cat)}
              className="group relative rounded-2xl overflow-hidden text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-soft-lg active:scale-95"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${COLORS[idx % COLORS.length]}`} />
              {/* Glow dekoratif */}
              <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-white/10 blur-xl group-hover:bg-white/20 transition-colors duration-300" />
              <div className="relative p-4 sm:p-5">
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center mb-3 text-white group-hover:scale-110 group-hover:bg-white/25 transition-all duration-300">
                  {getCategoryIcon(cat.name)}
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white mb-0.5 truncate">{cat.name}</h3>
                <div className="flex items-center gap-1 mt-1.5 text-white/80 text-[10px] sm:text-xs font-medium group-hover:text-white transition-colors">
                  Lihat produk
                  <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </button>
          ))}
          <button
            onClick={onSkip}
            className="group relative rounded-2xl overflow-hidden text-left border border-dashed border-border hover:border-[#2391FF] transition-all duration-300 hover:-translate-y-1 hover:shadow-soft-lg active:scale-95 bg-surface"
          >
            <div className="p-4 sm:p-5">
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-surface-muted flex items-center justify-center mb-3 text-content-muted group-hover:bg-[#2391FF]/10 group-hover:text-[#2391FF] group-hover:scale-110 transition-all duration-300">
                <ShoppingBag size={18} />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-content-soft mb-0.5 group-hover:text-content transition-colors">Semua Produk</h3>
              <p className="text-content-muted text-[10px] sm:text-xs">Jelajahi semua laptop</p>
              <div className="flex items-center gap-1 mt-1.5 text-[#2391FF] text-[10px] sm:text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Lihat semua
                <ArrowRight size={12} />
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

// Chip Component
function Chip({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-0.5 px-1.5 sm:px-2 py-0.5 bg-[#2391FF]/10 text-[#2391FF] rounded-full text-[9px] sm:text-[10px] font-medium">
      <span className="truncate max-w-[100px] sm:max-w-none">{label}</span>
      <button onClick={onRemove} className="hover:text-[#2391FF]/70 flex-shrink-0">
        <X size={8} />
      </button>
    </span>
  );
}

// Page Button Component
function PageBtn({ children, active, disabled, onClick }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center justify-center transition-all ${active ? "bg-[#2391FF] text-white shadow-soft-sm" : disabled ? "text-slate-300 cursor-not-allowed" : "text-content-soft hover:bg-slate-200"
        }`}
    >
      {children}
    </button>
  );
}

// Custom Sort Dropdown (ganti native <select> agar tampilan open-state bisa dikontrol penuh)
function SortDropdown({ value, onChange, options }) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedLabel = options.find((opt) => opt.value === value)?.label || "";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-1.5 pl-3 pr-2 sm:pl-4 py-1.5 text-[10px] sm:text-xs bg-surface-muted text-content rounded-lg focus:outline-none focus:ring-1 focus:ring-[#2391FF] cursor-pointer transition-all hover:bg-slate-200/50"
      >
        <span>{selectedLabel}</span>
        <ChevronDown
          size={12}
          className={`text-content-muted transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1 w-36 bg-surface border border-border rounded-lg shadow-soft-lg overflow-hidden z-20 animate-slideDown">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setIsOpen(false);
              }}
              className={`w-full text-left px-3 py-1.5 text-[11px] sm:text-xs transition-colors ${
                opt.value === value
                  ? "bg-[#2391FF]/15 text-[#2391FF] font-semibold"
                  : "text-content-soft hover:bg-white/5"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Product Modal
// Product Modal
function ProductModal({ product, onClose, allTags }) {
  const [imgIdx, setImgIdx] = useState(0);
  const [allImages, setAllImages] = useState([]);
  const specs = product.product_specs?.[0] || {};

  useEffect(() => {
    const images = [];
    if (product.thumbnail && product.thumbnail.trim() !== "") images.push(product.thumbnail);
    if (product.product_images && product.product_images.length > 0) {
      product.product_images.forEach(img => {
        if (img.image_url && img.image_url.trim() !== "") images.push(img.image_url);
      });
    }
    setAllImages([...new Map(images.map(img => [img, img])).values()]);
    setImgIdx(0);
  }, [product]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  // Dapatkan tag produk yang terkait
  const productTags = product.product_tags || [];
  const tagNames = productTags.map(pt => {
    const tagInfo = allTags.find(t => t.id === pt.tag_id);
    return tagInfo;
  }).filter(t => t);

  const SPEC_ROWS = [
    { icon: <Cpu size={14} />, label: "Processor", value: specs.processor },
    { icon: <MemoryStick size={14} />, label: "RAM", value: specs.ram },
    { icon: <HardDrive size={14} />, label: "Storage", value: specs.storage },
    { icon: <Monitor size={14} />, label: "Display", value: specs.display },
    { icon: <Package size={14} />, label: "GPU", value: specs.gpu },
    { icon: <Tag size={14} />, label: "OS", value: specs.system_os },
  ].filter(r => r.value && r.value.trim());

  const prevImage = () => setImgIdx(prev => prev > 0 ? prev - 1 : allImages.length - 1);
  const nextImage = () => setImgIdx(prev => prev < allImages.length - 1 ? prev + 1 : 0);

  const hasDiscount = product.discount_percent > 0;
  const finalPrice = hasDiscount
    ? product.price * (1 - product.discount_percent / 100)
    : product.price;
  const originalPrice = product.normal_price || product.price;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3"
      style={{ backgroundColor: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)" }}
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-soft-lg mx-2 sm:mx-0"
        onClick={e => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-surface/95 backdrop-blur-sm border-b border-border px-3 sm:px-4 py-2 flex sm:py-2.5 items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs">
            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-[#2391FF]/10 flex items-center justify-center">
              <Laptop size={14} className="text-[#2391FF]" />
            </div>
            <div className="flex items-center gap-1 text-content-muted truncate">
              <span className="hidden sm:inline">Detail Produk</span>
              {product.brands?.name && (
                <>
                  <ChevronRight size={12} className="text-slate-300 flex-shrink-0" />
                  <span className="text-content-soft font-medium truncate">{product.brands.name}</span>
                </>
              )}
            </div>
          </div>
          <button onClick={onClose} className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-all flex-shrink-0">
            <X size={12} className="text-content-muted" />
          </button>
        </div>

        <div className="overflow-y-auto max-h-[calc(90vh-52px)]">
          <div className="grid lg:grid-cols-2 gap-0">
            <div className="bg-gradient-to-br from-surface-muted to-surface p-3 sm:p-4">
              <div className="relative aspect-square bg-surface rounded-xl overflow-hidden shadow-soft-sm border border-border group">
                {allImages[imgIdx] ? (
                  <>
                    <img src={allImages[imgIdx]} alt={product.name} className="w-full h-full object-contain p-3 sm:p-4" />
                    {allImages.length > 1 && (
                      <>
                        <button onClick={prevImage} className="absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 bg-black/60 hover:bg-black/80 rounded-full text-white opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
                          <ChevronLeft size={14} />
                        </button>
                        <button onClick={nextImage} className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 bg-black/60 hover:bg-black/80 rounded-full text-white opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
                          <ChevronRight size={14} />
                        </button>
                      </>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Laptop size={48} className="text-slate-300" />
                  </div>
                )}
              </div>
              {allImages.length > 1 && (
                <div className="mt-3">
                  <div className="flex gap-1 sm:gap-1.5 overflow-x-auto pb-1 justify-center">
                    {allImages.map((img, i) => (
                      <button
                        key={i}
                        onClick={() => setImgIdx(i)}
                        className={`flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden border-2 transition-all ${i === imgIdx ? "border-[#2391FF] ring-1 ring-[#2391FF]/30" : "border-border"}`}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                  <p className="text-center text-[9px] sm:text-[10px] text-content-muted mt-1">{imgIdx + 1} / {allImages.length}</p>
                </div>
              )}
            </div>

            <div className="p-3 sm:p-4 lg:p-5">
              {/* Tags Produk */}
              {tagNames.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {tagNames.map((tag, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-semibold ${getTagColorStyle(tag.color)}`}
                    >
                      <Tag size={10} />
                      {tag.name}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 mb-3">
                {product.brands?.name && (
                  <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 bg-[#2391FF]/5 text-[#2391FF] text-[9px] sm:text-[10px] font-semibold rounded-full">
                    <Tag size={10} /> {product.brands.name}
                  </span>
                )}
                {product.categories?.name && (
                  <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 bg-surface-muted text-content-soft text-[9px] sm:text-[10px] font-semibold rounded-full border border-border">
                    <Laptop size={10} /> {product.categories.name}
                  </span>
                )}
              </div>

              <h1 className="text-base sm:text-lg lg:text-xl font-bold text-content mb-2 leading-tight">
                {product.name}
              </h1>

              <div className="mb-3 pb-3 border-b border-border">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  {hasDiscount ? (
                    <>
                      <p className="text-xl sm:text-2xl lg:text-3xl font-black text-red-600">{fmt(finalPrice)}</p>
                      <p className="text-[10px] sm:text-xs text-content-muted line-through">{fmt(originalPrice)}</p>
                      <span className="px-1.5 py-0.5 bg-red-100 text-red-700 text-[9px] font-bold rounded-full">
                        -{product.discount_percent}%
                      </span>
                    </>
                  ) : (
                    <p className="text-xl sm:text-2xl lg:text-3xl font-black text-[#2391FF]">{fmt(originalPrice)}</p>
                  )}
                </div>
                {hasDiscount && (
                  <p className="mt-1 text-[10px] sm:text-xs font-semibold text-green-600 flex items-center gap-1">
                    <Tag size={11} />
                    Hemat {fmt(originalPrice - finalPrice)}
                  </p>
                )}
              </div>

              <div className={`mb-3 p-2 rounded-lg flex items-center gap-2 text-[10px] sm:text-xs ${product.stock > 0
                ? (product.stock < 5 ? "bg-amber-50 border border-amber-100" : "bg-green-50 border border-green-100")
                : "bg-red-50 border border-red-100"
                }`}>
                <div className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${product.stock > 0
                  ? (product.stock < 5 ? "bg-amber-500 animate-pulse" : "bg-green-500")
                  : "bg-red-500"
                  }`} />
                <p className={`font-medium text-[9px] sm:text-[10px] ${product.stock > 0
                  ? (product.stock < 5 ? "text-amber-700" : "text-green-700")
                  : "text-red-700"
                  }`}>
                  {product.stock > 0
                    ? (product.stock < 5
                      ? `Stok ${product.stock}`
                      : `Tersedia (${product.stock})`)
                    : "Stok habis"}
                </p>
              </div>

              {SPEC_ROWS.length > 0 && (
                <div className="bg-surface-muted rounded-xl p-3 mb-3 border border-border">
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <div className="w-5 h-5 rounded-lg bg-[#2391FF]/10 flex items-center justify-center">
                      <Cpu size={12} className="text-[#2391FF]" />
                    </div>
                    <p className="text-[9px] sm:text-[10px] font-semibold text-content-muted uppercase tracking-wide">Spesifikasi</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px] sm:text-xs">
                    {SPEC_ROWS.map(row => (
                      <div key={row.label} className="flex items-center gap-2 bg-surface rounded-lg px-2 py-1.5 border border-border">
                        <span className="w-6 h-6 rounded-md bg-[#2391FF]/10 text-[#2391FF] flex items-center justify-center flex-shrink-0">{row.icon}</span>
                        <div className="min-w-0 flex-1">
                          <p className="text-content-muted text-[8px] sm:text-[9px] uppercase tracking-wide">{row.label}</p>
                          <p className="text-content font-semibold text-[10px] sm:text-[11px] break-words leading-tight">{row.value}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(product.short_description || product.description) && (
                <div className="space-y-3">
                  {product.short_description && (
                    <div>
                      <p className="text-[9px] sm:text-[10px] font-semibold text-content-muted uppercase mb-1">Deskripsi</p>
                      <p className="text-[11px] sm:text-xs text-content-soft leading-relaxed">{product.short_description}</p>
                    </div>
                  )}
                  {product.description && (
                    <div>
                      <p className="text-[9px] sm:text-[10px] font-semibold text-content-muted uppercase mb-1">Informasi Lengkap</p>
                      <p className="text-[11px] sm:text-xs text-content-muted leading-relaxed whitespace-pre-line">{product.description}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Main Product Screen Component
function ProductScreen({
  products, categories, brands, allTags,
  selectedCategory, setSelectedCategory,
  selectedBrand, setSelectedBrand,
  sortBy, setSortBy,
  onBack, onOpenModal,
}) {
  const [searchInput, setSearchInput] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [priceRange, setPriceRange] = useState({ min: "", max: "" });
  const [stockFilter, setStockFilter] = useState("all");
  const [selectedTagId, setSelectedTagId] = useState(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [isLoadingTags, setIsLoadingTags] = useState(false);
  const PER_PAGE = 12;

  // Responsive per page
  const isMobile = useMediaQuery('(max-width: 640px)');
  const responsivePerPage = isMobile ? 8 : 12;
  const actualPerPage = responsivePerPage;

  const debouncedSearch = useDebounce(searchInput, 400);

  useEffect(() => {
    if (searchInput !== debouncedSearch) {
      setIsSearching(true);
    } else {
      setIsSearching(false);
    }
  }, [searchInput, debouncedSearch]);

  const filtered = useMemo(() => {
    let result = [...products];

    if (selectedCategory) {
      result = result.filter(p =>
        Array.isArray(p.category_ids)
          ? p.category_ids.includes(selectedCategory.id)
          : p.category_id === selectedCategory.id
      );
    }
    if (selectedBrand) {
      result = result.filter(p => p.brand_id === selectedBrand.id);
    }

    // Filter berdasarkan tag (dinamis dari database)
    if (selectedTagId) {
      result = result.filter(p => {
        const productTags = p.product_tags || [];
        return productTags.some(pt => pt.tag_id === selectedTagId);
      });
    }

    if (debouncedSearch) {
      const searchLower = debouncedSearch.toLowerCase();
      result = result.filter(p => {
        const matchesName = p.name?.toLowerCase().includes(searchLower);
        const matchesBrand = p.brands?.name?.toLowerCase().includes(searchLower);
        const matchesCategory = p.categories?.name?.toLowerCase().includes(searchLower);
        return matchesName || matchesBrand || matchesCategory;
      });
    }
    if (priceRange.min) {
      result = result.filter(p => p.price >= parseInt(priceRange.min));
    }
    if (priceRange.max) {
      result = result.filter(p => p.price <= parseInt(priceRange.max));
    }
    if (stockFilter === "inStock") {
      result = result.filter(p => p.stock > 0);
    } else if (stockFilter === "outOfStock") {
      result = result.filter(p => p.stock <= 0);
    }

    result.sort((a, b) => {
      if (sortBy === "price_high") return (b.price || 0) - (a.price || 0);
      if (sortBy === "price_low") return (a.price || 0) - (b.price || 0);
      if (sortBy === "name_asc") return (a.name || "").localeCompare(b.name || "");
      return new Date(b.created_at) - new Date(a.created_at);
    });

    return result;
  }, [products, selectedCategory, selectedBrand, selectedTagId, debouncedSearch, priceRange.min, priceRange.max, stockFilter, sortBy]);

  const totalPages = Math.ceil(filtered.length / actualPerPage);
  const paged = filtered.slice((page - 1) * actualPerPage, page * actualPerPage);
  const hasFilter = selectedCategory || selectedBrand || selectedTagId || debouncedSearch || priceRange.min || priceRange.max || stockFilter !== "all";

  const resetAllFilters = () => {
    setSelectedCategory(null);
    setSelectedBrand(null);
    setSelectedTagId(null);
    setSearchInput("");
    setPriceRange({ min: "", max: "" });
    setStockFilter("all");
    setPage(1);
  };

  const clearSearch = () => {
    setSearchInput("");
  };

  const handleTagChange = (tagId) => {
    setSelectedTagId(tagId);
    setPage(1);
  };

  const clearTagFilter = () => {
    setSelectedTagId(null);
    setPage(1);
  };

  useEffect(() => {
    setPage(1);
  }, [selectedCategory, selectedBrand, selectedTagId, debouncedSearch, priceRange, stockFilter, sortBy]);

  const FilterSidebar = () => (
    <div className="space-y-4">
      <DynamicTagFilter
        tags={allTags}
        selectedTagId={selectedTagId}
        onTagChange={handleTagChange}
        onClear={clearTagFilter}
        isLoading={isLoadingTags}
      />

      <div>
        <h3 className="text-xs font-semibold text-content-soft mb-2">Kategori</h3>
        <div className="space-y-1.5 max-h-36 overflow-y-auto">
          <label className="flex items-center gap-1.5 cursor-pointer text-xs">
            <input
              type="radio"
              name="category"
              checked={!selectedCategory}
              onChange={() => setSelectedCategory(null)}
              className="w-3 h-3 text-[#2391FF] accent-[#2391FF]"
            />
            <span className="text-content-soft">Semua Kategori</span>
          </label>
          {categories.map((cat) => (
            <label key={cat.id} className="flex items-center gap-1.5 cursor-pointer text-xs">
              <input
                type="radio"
                name="category"
                checked={selectedCategory?.id === cat.id}
                onChange={() => setSelectedCategory(cat)}
                className="w-3 h-3 text-[#2391FF] accent-[#2391FF]"
              />
              <span className="text-content-soft flex items-center gap-1">
                <span className="text-sm">{getCategoryIcon(cat.name)}</span>
                <span className="truncate">{cat.name}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-content-soft mb-2">Brand</h3>
        <div className="space-y-1.5 max-h-36 overflow-y-auto">
          <label className="flex items-center gap-1.5 cursor-pointer text-xs">
            <input
              type="radio"
              name="brand"
              checked={!selectedBrand}
              onChange={() => setSelectedBrand(null)}
              className="w-3 h-3 text-[#2391FF] accent-[#2391FF]"
            />
            <span className="text-content-soft">Semua Brand</span>
          </label>
          {brands.map((brand) => (
            <label key={brand.id} className="flex items-center gap-1.5 cursor-pointer text-xs">
              <input
                type="radio"
                name="brand"
                checked={selectedBrand?.id === brand.id}
                onChange={() => setSelectedBrand(brand)}
                className="w-3 h-3 text-[#2391FF] accent-[#2391FF]"
              />
              <span className="text-content-soft truncate">{brand.name}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-content-soft mb-2">Rentang Harga</h3>
        <div className="flex gap-1.5">
          <input
            type="number"
            placeholder="Min"
            value={priceRange.min}
            onChange={(e) => setPriceRange({ ...priceRange, min: e.target.value })}
            className="w-1/2 px-2 py-1.5 text-xs border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#2391FF]"
          />
          <input
            type="number"
            placeholder="Max"
            value={priceRange.max}
            onChange={(e) => setPriceRange({ ...priceRange, max: e.target.value })}
            className="w-1/2 px-2 py-1.5 text-xs border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#2391FF]"
          />
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-content-soft mb-2">Ketersediaan</h3>
        <div className="space-y-1.5">
          {["all", "inStock", "outOfStock"].map((opt) => (
            <label key={opt} className="flex items-center gap-1.5 cursor-pointer text-xs">
              <input
                type="radio"
                name="stock"
                checked={stockFilter === opt}
                onChange={() => setStockFilter(opt)}
                className="w-3 h-3 text-[#2391FF] accent-[#2391FF]"
              />
              <span className="text-content-soft">
                {opt === "all" ? "Semua" : opt === "inStock" ? "Tersedia" : "Habis"}
              </span>
            </label>
          ))}
        </div>
      </div>

      {hasFilter && (
        <button
          onClick={resetAllFilters}
          className="w-full py-1.5 text-xs font-medium text-red-600 hover:text-red-700 border border-red-200 rounded-lg hover:bg-red-50 transition-colors flex items-center justify-center gap-1.5"
        >
          <RotateCcw size={10} />
          Reset Filter
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-surface-muted min-h-screen">
      <style>{`
          @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes slideDown {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          @keyframes slideInRight {
            from { opacity: 0; transform: translateX(100%); }
            to { opacity: 1; transform: translateX(0); }
          }
          .animate-fadeInUp {
            animation: fadeInUp 0.4s cubic-bezier(0.2, 0.9, 0.4, 1.1) forwards;
            opacity: 0;
          }
          .animate-slideDown {
            animation: slideDown 0.3s ease-out forwards;
          }
          .animate-fadeIn {
            animation: fadeIn 0.3s ease-out forwards;
          }
          .animate-slideInRight {
            animation: slideInRight 0.3s ease-out forwards;
          }
          .shimmer-text {
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            animation: shimmer 1.5s infinite;
          }
          @keyframes shimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
          }
          
          /* Responsive utilities */
          @media (max-width: 640px) {
            .line-clamp-2 {
              display: -webkit-box;
              -webkit-line-clamp: 2;
              -webkit-box-orient: vertical;
              overflow: hidden;
            }
          }
        `}</style>

      <div className="w-full px-2 sm:px-3 pt-4 sm:pt-6">
        <div className="bg-surface rounded-xl border border-border shadow-soft-sm px-2 sm:px-3 py-2">
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div className="flex items-center justify-between gap-2 w-full sm:w-auto sm:contents">
              <button
                onClick={onBack}
                className="flex items-center gap-1 text-content-muted hover:text-content transition-colors text-[11px] sm:text-xs flex-shrink-0 sm:order-1"
              >
                <ChevronLeft size={14} />
                <span className="hidden sm:inline">Kembali</span>
              </button>

              <div className="flex items-center gap-1 sm:gap-1.5 sm:order-3">
                               <SortDropdown
                  value={sortBy}
                  onChange={setSortBy}
                  options={[
                    { value: "newest", label: "Terbaru" },
                    { value: "price_high", label: "Harga Tertinggi" },
                    { value: "price_low", label: "Harga Terendah" },
                    { value: "name_asc", label: "Nama A-Z" },
                  ]}
                />

                <button
                  onClick={() => setShowMobileFilters(!showMobileFilters)}
                  className="lg:hidden flex items-center gap-1 px-1.5 sm:px-2 py-1.5 text-[10px] sm:text-xs bg-surface-muted text-content rounded-lg transition-all hover:bg-slate-200/50 flex-shrink-0"
                >
                  <Filter size={12} />
                  <span className="hidden xs:inline">Filter</span>
                  {hasFilter && <span className="w-1.5 h-1.5 bg-[#2391FF] rounded-full animate-pulse" />}
                </button>
              </div>
            </div>

            <div className="w-full sm:flex-1 sm:max-w-xs sm:order-2">
              <AnimatedSearchBar
                value={searchInput}
                onChange={setSearchInput}
                isLoading={isSearching}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="w-full px-2 sm:px-3 py-6 sm:py-10">
        <div className="flex gap-4">
          <div className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-16 bg-surface rounded-2xl border border-border shadow-soft-sm p-3">
              <FilterSidebar />
            </div>
          </div>

          {showMobileFilters && (
            <div className="fixed inset-0 z-50 lg:hidden animate-fadeIn">
              <div
                className="absolute inset-0 top-14 bg-black/50"
                onClick={() => setShowMobileFilters(false)}
              />

              <div className="absolute right-0 top-14 bottom-0 w-80 max-w-[85vw] bg-surface shadow-soft-lg overflow-y-auto animate-slideInRight rounded-tl-2xl">
                <div className="p-3 border-b border-border flex items-center justify-between sticky top-0 bg-surface z-10">
                  <h3 className="font-bold text-content text-sm">
                    Filter
                  </h3>

                  <button
                    onClick={() => setShowMobileFilters(false)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>

                <div className="p-3">
                  <FilterSidebar />
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <ResultCountWithAnimation count={filtered.length} isSearching={isSearching} />

              {hasFilter && (
                <div className="flex flex-wrap gap-1.5 animate-slideDown max-w-full">
                  {selectedCategory && (
                    <Chip label={selectedCategory.name} onRemove={() => setSelectedCategory(null)} />
                  )}
                  {selectedBrand && (
                    <Chip label={selectedBrand.name} onRemove={() => setSelectedBrand(null)} />
                  )}
                  {selectedTagId && (
                    <Chip
                      label={allTags.find(t => t.id === selectedTagId)?.name || "Tag"}
                      onRemove={clearTagFilter}
                    />
                  )}
                  {debouncedSearch && (
                    <Chip label={`"${debouncedSearch}"`} onRemove={clearSearch} />
                  )}
                  {(priceRange.min || priceRange.max) && (
                    <Chip
                      label={`Harga: ${priceRange.min || "0"} - ${priceRange.max || "∞"}`}
                      onRemove={() => setPriceRange({ min: "", max: "" })}
                    />
                  )}
                  {stockFilter !== "all" && (
                    <Chip
                      label={stockFilter === "inStock" ? "Tersedia" : "Habis"}
                      onRemove={() => setStockFilter("all")}
                    />
                  )}
                </div>
              )}
            </div>

            {isSearching ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-2.5">
                {Array.from({ length: actualPerPage }).map((_, i) => (
                  <div key={i} className="bg-surface rounded-xl border border-border overflow-hidden animate-pulse">
                    <div className="h-32 bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 shimmer-text" />
                    <div className="p-2 sm:p-2.5">
                      <div className="h-2 bg-slate-200 rounded w-16 mb-1.5" />
                      <div className="h-3 bg-slate-200 rounded w-3/4 mb-2" />
                      <div className="flex gap-1 mb-2">
                        <div className="h-3 bg-slate-200 rounded w-12" />
                        <div className="h-3 bg-slate-200 rounded w-12" />
                      </div>
                      <div className="flex justify-between pt-1.5">
                        <div className="h-4 bg-slate-200 rounded w-20" />
                        <div className="h-6 bg-slate-200 rounded w-14" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : paged.length === 0 ? (
              <EmptyStateWithAnimation
                onReset={resetAllFilters}
                hasFilter={hasFilter}
                searchTerm={debouncedSearch}
              />
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-2.5">
                  {paged.map((product, idx) => (
                    <AnimatedProductCard
                      key={product.id}
                      product={product}
                      onClick={() => onOpenModal(product)}
                      index={idx}
                      allTags={allTags}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex justify-center mt-6 gap-1 animate-fadeInUp flex-wrap">
                    <PageBtn onClick={() => setPage(p => Math.max(p - 1, 1))} disabled={page === 1}>
                      <ChevronLeft size={12} />
                    </PageBtn>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let n;
                      if (totalPages <= 5) n = i + 1;
                      else if (page <= 3) n = i + 1;
                      else if (page >= totalPages - 2) n = totalPages - 4 + i;
                      else n = page - 2 + i;
                      return (
                        <PageBtn key={n} active={page === n} onClick={() => setPage(n)}>
                          {n}
                        </PageBtn>
                      );
                    })}
                    <PageBtn onClick={() => setPage(p => Math.min(p + 1, totalPages))} disabled={page === totalPages}>
                      <ChevronRight size={12} />
                    </PageBtn>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Katalog() {
  const [step, setStep] = useState(() => {
    const saved = localStorage.getItem("katalog_step");
    if (saved === "products" || saved === "category") return saved;
    return "category";
  });
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(() => {
    const saved = localStorage.getItem("katalog_category");
    return saved ? JSON.parse(saved) : null;
  });

  const [selectedBrand, setSelectedBrand] = useState(() => {
    const saved = localStorage.getItem("katalog_brand");
    return saved ? JSON.parse(saved) : null;
  });

  const [sortBy, setSortBy] = useState(
    localStorage.getItem("katalog_sort") || "newest"
  );
  const [modalProduct, setModalProduct] = useState(null);

  useEffect(() => {
    localStorage.setItem("katalog_step", step);
  }, [step]);

  useEffect(() => {
    localStorage.setItem("katalog_category", JSON.stringify(selectedCategory));
  }, [selectedCategory]);

  useEffect(() => {
    localStorage.setItem("katalog_brand", JSON.stringify(selectedBrand));
  }, [selectedBrand]);

  useEffect(() => {
    localStorage.setItem("katalog_sort", sortBy);
  }, [sortBy]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [categoriesRes, brandsRes, productsRes] = await Promise.all([
        supabase.from("categories").select("*").order("name"),
        supabase.from("brands").select("*").order("name"),
        supabase.from("products").select("*").order("created_at", { ascending: false }),
      ]);

      if (categoriesRes.error) throw categoriesRes.error;
      if (brandsRes.error) throw brandsRes.error;
      if (productsRes.error) throw productsRes.error;

      let tagsData = [];
      let productTagsData = [];
      try {
        const [tagsRes, productTagsRes] = await Promise.all([
          supabase.from("tags").select("*").order("name"),
          supabase.from("product_tags").select("*"),
        ]);
        if (!tagsRes.error) tagsData = tagsRes.data || [];
        if (!productTagsRes.error) productTagsData = productTagsRes.data || [];
      } catch (_) {
        // Tags tidak tersedia, lanjut tanpa tags
      }

      const productIds = productsRes.data.map(p => p.id);
      let specs = [], images = [], productCats = [];

      if (productIds.length) {
        const [specsRes, imagesRes, pcRes] = await Promise.all([
          supabase.from("product_specs").select("*").in("product_id", productIds),
          supabase.from("product_images").select("*").in("product_id", productIds),
          supabase.from("product_categories").select("*").in("product_id", productIds),
        ]);
        if (!specsRes.error) specs = specsRes.data || [];
        if (!imagesRes.error) images = imagesRes.data || [];
        if (!pcRes.error) productCats = pcRes.data || [];
      }

      const productTagsMap = {};
      productTagsData.forEach(pt => {
        if (!productTagsMap[pt.product_id]) productTagsMap[pt.product_id] = [];
        productTagsMap[pt.product_id].push(pt);
      });

      const enriched = productsRes.data.map(p => {
        const extraCatIds = productCats.filter(pc => pc.product_id === p.id).map(pc => pc.category_id);
        const category_ids = [...new Set([p.category_id, ...extraCatIds].filter(v => v != null))];
        return {
          ...p,
          brands: brandsRes.data.find(b => b.id === p.brand_id) || null,
          categories: categoriesRes.data.find(c => c.id === p.category_id) || null,
          category_ids,
          product_specs: specs.filter(s => s.product_id === p.id),
          product_images: images.filter(i => i.product_id === p.id),
          product_tags: productTagsMap[p.id] || [],
        };
      });

      setCategories(categoriesRes.data || []);
      setBrands(brandsRes.data || []);
      setAllTags(tagsData);
      setProducts(enriched);
    } catch (err) {
      console.error("loadData error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!modalProduct) return;
    const updated = products.find((p) => p.id === modalProduct.id);
    if (updated && updated !== modalProduct) setModalProduct(updated);
  }, [products]);

  useEffect(() => {
    const channel = supabase
      .channel("katalog-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "product_specs" }, () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "product_images" }, () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "brands" }, () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "tags" }, () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "product_tags" }, () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "product_categories" }, () => loadData())
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [loadData]);

  if (loading && products.length === 0) {
    return (
      <div className="min-h-screen bg-surface-muted pt-12 px-2 sm:px-3">
        <div className="max-w-7xl mx-auto">
          <SkeletonGrid />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-muted px-4">
        <div className="text-center">
          <p className="text-red-500 text-xs sm:text-sm mb-2">Gagal memuat data</p>
          <button onClick={loadData} className="px-3 sm:px-3.5 py-1.5 bg-[#2391FF] text-white text-xs sm:text-sm rounded-lg hover:bg-[#2391FF]/90 transition-colors">Coba Lagi</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>
          Daftar Harga Laptop Second Update Setiap Hari | Solit 03
        </title>

        <meta
          name="description"
          content="Cari laptop second bergaransi? Lihat katalog laptop Solit 03 dengan harga update setiap hari. Cocok untuk kuliah, kerja, coding, desain hingga gaming."
        />

        <meta
          name="keywords"
          content="katalog laptop second, harga laptop second, laptop murah depok, laptop bekas bergaransi"
        />

        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes" />

        <link
          rel="canonical"
          href="https://solit03.com/katalog"
        />
      </Helmet>

      {step === "welcome" && <WelcomeScreen onStart={() => setStep("category")} />}
      {step === "category" && (
        <CategoryScreen
          categories={categories}
          onSelect={cat => { setSelectedCategory(cat); setStep("products"); }}
          onSkip={() => { setSelectedCategory(null); setStep("products"); }}
        />
      )}
      {step === "products" && (
        <ProductScreen
          products={products} categories={categories} brands={brands} allTags={allTags}
          selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory}
          selectedBrand={selectedBrand} setSelectedBrand={setSelectedBrand}
          sortBy={sortBy} setSortBy={setSortBy}
          onBack={() => setStep("category")}
          onOpenModal={setModalProduct}
        />
      )}
      {modalProduct && <ProductModal product={modalProduct} onClose={() => setModalProduct(null)} allTags={allTags} />}
    </>
  );
}