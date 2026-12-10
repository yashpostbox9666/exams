import { useState } from 'react';
import { FileJson, FileSpreadsheet, X } from 'lucide-react';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onImportJSONFile: (file: File) => void;
  onResetDefaults: () => void;
}

export function BackupModal({
  isOpen,
  onClose,
  onExportCSV,
  onExportJSON,
  onImportJSONFile,
  onResetDefaults
}: BackupModalProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setConfirmingReset(false);
    onClose();
  };

  return (
    <div
      id="backupModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backupModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4"
    >
      <div className="bg-white/90 backdrop-blur-3xl border border-white/90 shadow-2xl rounded-2xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/85 flex items-center justify-between bg-white/65">
          <h3 id="backupModalTitle" className="font-display text-base font-bold text-slate-900">
            Import, Export &amp; Backup
          </h3>
          <button
            id="btnCloseBackup"
            type="button"
            onClick={handleClose}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white/45 rounded-lg cursor-pointer"
            aria-label="Close backup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            All edits save automatically in your browser. Export a CSV with Drive links for Google Sheets, or
            download a JSON backup to restore anytime.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              id="btnExportCSV"
              type="button"
              onClick={onExportCSV}
              className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-emerald-700 bg-emerald-500/12 hover:bg-emerald-500/25 border border-emerald-500/30 rounded-xl transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              id="btnExportJSON"
              type="button"
              onClick={onExportJSON}
              className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-blue-700 bg-blue-500/12 hover:bg-indigo-500/25 border border-blue-300/70 rounded-xl transition-colors cursor-pointer"
            >
              <FileJson className="w-4 h-4" />
              <span>Export JSON</span>
            </button>
          </div>

          <div className="pt-3 border-t border-slate-200/85 space-y-2">
            <label htmlFor="importFileInput" className="block text-xs font-semibold text-slate-700">
              Restore from JSON Backup
            </label>
            <input
              id="importFileInput"
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJSONFile(file);
                  e.target.value = '';
                }
              }}
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-800 hover:file:bg-slate-200 cursor-pointer"
            />
          </div>

          <div className="pt-3 border-t border-slate-200/85 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-600">Reset to synced Drive dossier (23 exams)?</span>
            <button
              id="btnResetDefaults"
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/12 border border-rose-300/80 rounded-lg transition-colors cursor-pointer"
            >
              Reset Defaults
            </button>
          </div>

          {confirmingReset && (
            <div
              id="resetConfirmBox"
              className="bg-rose-50/90 border border-rose-300/80 rounded-xl p-3 flex items-center justify-between gap-2"
            >
              <span className="text-xs font-medium text-rose-800">Overwrite current edits?</span>
              <div className="flex items-center gap-1.5">
                <button
                  id="btnCancelReset"
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300/85 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btnConfirmReset"
                  type="button"
                  onClick={() => {
                    setConfirmingReset(false);
                    onResetDefaults();
                  }}
                  className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 rounded-md cursor-pointer"
                >
                  Yes, Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
