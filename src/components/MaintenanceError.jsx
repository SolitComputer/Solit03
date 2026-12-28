import { MessageCircle, RotateCcw, Wrench } from "lucide-react";

const WHATSAPP_URL =
  "https://wa.me/6285210647047?text=Halo%20Solit%2003%2C%20saya%20mau%20tanya%20stok%20laptop";

export default function MaintenanceError({ onRetry }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-muted px-4">
      <div className="max-w-md w-full text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#2391FF]/10 text-[#2391FF] mb-4">
          <Wrench className="w-7 h-7" aria-hidden="true" />
        </div>

        <h2 className="text-lg sm:text-xl font-semibold text-content mb-2">
          Katalog sedang dalam pemeliharaan
        </h2>

        <p className="text-sm text-content-muted mb-5">
          Kami sedang melakukan perbaikan sistem. Untuk info stok dan harga
          laptop, silakan hubungi kami langsung via WhatsApp.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2 bg-[#25D366] text-white text-sm font-medium rounded-lg hover:bg-[#1FBF5B] transition-colors"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            Chat WhatsApp
          </a>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2 bg-surface text-content text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-surface-muted transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Coba Lagi
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
