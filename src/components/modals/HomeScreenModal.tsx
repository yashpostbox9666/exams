import { Camera, Download, Smartphone, X } from 'lucide-react';

interface HomeScreenModalProps {
  isOpen: boolean;
  iconSrc: string;
  canInstallPWA: boolean;
  onInstallPWA: () => void;
  onDownloadStandalone: () => void;
  onChangePhoto: () => void;
  onResetPhoto: () => void;
  onClose: () => void;
}

export function HomeScreenModal({
  isOpen,
  iconSrc,
  canInstallPWA,
  onInstallPWA,
  onDownloadStandalone,
  onChangePhoto,
  onResetPhoto,
  onClose
}: HomeScreenModalProps) {
  if (!isOpen) return null;

  return (
    <div
      id="homeScreenModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="homeScreenModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4"
    >
      <div className="bg-white/90 backdrop-blur-3xl border border-white/90 shadow-2xl rounded-2xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/85 flex items-center justify-between bg-white/65">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-orange-600" />
            <h3 id="homeScreenModalTitle" className="font-display text-base font-bold text-slate-900">
              Add to Phone Home Screen
            </h3>
          </div>
          <button
            id="btnCloseHomeScreen"
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white/45 rounded-lg cursor-pointer"
            aria-label="Close home screen guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-3.5 bg-white/75 border border-slate-200/85 rounded-xl p-3.5">
            <img
              id="homeIconPreview"
              src={iconSrc}
              alt="App Icon Preview"
              className="w-14 h-14 rounded-2xl shadow-lg border border-orange-400/45 shrink-0 object-cover"
            />
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-slate-900">Exam Center</div>
              <p className="text-xs text-slate-600 mt-0.5">
                Installable PWA with offline Service Worker &amp; full-screen launch.
              </p>
            </div>
          </div>

          {canInstallPWA && (
            <button
              type="button"
              onClick={onInstallPWA}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold royal-btn-primary rounded-xl shadow-md cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>Install Exam Center App Now</span>
            </button>
          )}

          <button
            id="btnDownloadStandalone"
            type="button"
            onClick={onDownloadStandalone}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 rounded-xl shadow-md transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Portable App (exam_tracker.html)</span>
          </button>

          <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
            <div className="glass-chip border-amber-400/45 rounded-xl p-3">
              <div className="font-semibold text-blue-700 mb-1">1. Host free in 10 seconds (for a phone icon)</div>
              <p className="text-slate-600">
                Deploy the built <span className="font-mono-code text-slate-800">dist/</span> folder or drop{' '}
                <span className="font-mono-code text-slate-800">exam_tracker.html</span> onto{' '}
                <span className="text-slate-900 font-medium">app.netlify.com/drop</span> or{' '}
                <span className="text-slate-900 font-medium">vercel.com</span> for your own private HTTPS link.
              </p>
            </div>
            <div className="glass-chip border-amber-400/45 rounded-xl p-3">
              <div className="font-semibold text-emerald-700 mb-1">2. Tap &ldquo;Add to Home screen&rdquo;</div>
              <p className="text-slate-600">
                <strong className="text-slate-800">Android (Chrome):</strong> Open your link &rarr; tap{' '}
                <strong className="text-slate-800">&#8942; Menu</strong> &rarr;{' '}
                <strong className="text-slate-800">Install App / Add to Home screen</strong>.
                <br />
                <strong className="text-slate-800">iPhone (Safari):</strong> Open your link &rarr; tap{' '}
                <strong className="text-slate-800">Share</strong> &rarr;{' '}
                <strong className="text-slate-800">Add to Home Screen</strong>.
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200/85 flex items-center justify-between gap-2">
            <button
              id="btnChangePhotoModal"
              type="button"
              onClick={onChangePhoto}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-500/12 hover:bg-indigo-500/25 border border-blue-400/35 rounded-lg cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Change My Picture</span>
            </button>
            <button
              id="btnResetPhoto"
              type="button"
              onClick={onResetPhoto}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-white/45 rounded-lg cursor-pointer"
            >
              Reset to Drive Photo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
