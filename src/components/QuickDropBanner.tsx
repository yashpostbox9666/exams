import { useRef, useState } from 'react';
import { FileUp, HardDrive, Loader2, RefreshCw, Sparkles, Upload } from 'lucide-react';
import type { DriveSyncConfig } from '../types/exam';
import { formatCountdownToNextSync, isDriveSourceConfigured } from '../utils/driveSync';
import type { FileSystemDirectoryHandleLike } from '../utils/driveSync';

interface QuickDropBannerProps {
  isParsingDrop: boolean;
  parsingStatusText: string;
  onDropFiles: (files: File[]) => void;
  driveConfig: DriveSyncConfig;
  localDirHandle: FileSystemDirectoryHandleLike | null;
  isCheckingDrive: boolean;
  onCheckDriveNow: () => void;
  onOpenDriveSyncModal: () => void;
}

export function QuickDropBanner({
  isParsingDrop,
  parsingStatusText,
  onDropFiles,
  driveConfig,
  localDirHandle,
  isCheckingDrive,
  onCheckDriveNow,
  onOpenDriveSyncModal
}: QuickDropBannerProps) {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const sourceReady = isDriveSourceConfigured(driveConfig, localDirHandle);
  const verifiedCount = Object.keys(driveConfig.knownFiles).length;
  const countdown = formatCountdownToNextSync(driveConfig.nextCheckAt);

  return (
    <section
      id="quickDropAndSyncBar"
      aria-label="Zero-form document auto-detector and Drive hourly monitor"
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragOver(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragOver(false);
        const files = Array.from(e.dataTransfer.files || []);
        if (files.length > 0) onDropFiles(files);
      }}
      className={`glass-panel rounded-2xl p-3.5 sm:p-4 transition-all ${
        dragOver
          ? 'ring-2 ring-amber-400 border-amber-400 bg-amber-50/70 scale-[1.005]'
          : ''
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        {/* Zero-form Drag & Drop Zone */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0 flex-1">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-amber-400/25 to-blue-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
              {isParsingDrop ? (
                <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 text-orange-700 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-orange-700" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="font-display text-sm font-bold text-slate-900 leading-snug">
                  {isParsingDrop
                    ? parsingStatusText || 'Auto-detecting exam details...'
                    : 'Drop Exam PDF or Screenshot — Auto-Adds'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/12 text-emerald-700 border border-emerald-500/30 whitespace-nowrap">
                  No Form Typing
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 line-clamp-2 sm:truncate mt-0.5">
                Auto-detects Exam Name, Date, Shift, Venue, Reg &amp; Roll No.
              </p>
            </div>
          </div>
          <button
            id="btnQuickChooseExamFile"
            type="button"
            disabled={isParsingDrop}
            onClick={() => inputRef.current?.click()}
            className="royal-btn-primary inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl w-full sm:w-auto shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isParsingDrop ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>{isParsingDrop ? 'Detecting...' : 'Drop / Select File'}</span>
          </button>
          <input
            ref={inputRef}
            id="quickExamFileInput"
            type="file"
            multiple
            accept=".pdf,application/pdf,image/*,.txt,.html,.htm"
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              if (files.length > 0) {
                onDropFiles(files);
                e.target.value = '';
              }
            }}
          />
        </div>

        {/* Hourly Drive Monitor Strip */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-2.5 lg:pt-0 lg:pl-4 border-t lg:border-t-0 lg:border-l border-slate-200/85 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isCheckingDrive
                  ? 'bg-blue-500 animate-ping'
                  : sourceReady
                  ? 'bg-emerald-500 pulse-dot'
                  : 'bg-amber-500'
              }`}
            />
            <div className="text-xs leading-tight">
              <div className="font-semibold text-slate-900 flex items-center gap-1">
                <HardDrive className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                <span>
                  {isCheckingDrive
                    ? 'Verifying Drive...'
                    : sourceReady
                    ? `Drive Auto-Check (${driveConfig.intervalMinutes}m)`
                    : 'Hourly Drive Verification'}
                </span>
              </div>
              <div className="text-[11px] text-slate-600">
                {sourceReady
                  ? `${verifiedCount} files tracked • Next: ${countdown}`
                  : `${verifiedCount} Drive links tracked • Connect source`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            <button
              id="btnVerifyDriveNow"
              type="button"
              disabled={isCheckingDrive}
              onClick={sourceReady ? onCheckDriveNow : onOpenDriveSyncModal}
              className="glass-chip inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-800 hover:border-blue-400/70 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCheckingDrive ? 'animate-spin' : ''}`} />
              <span>{sourceReady ? 'Verify Now' : 'Connect Drive'}</span>
            </button>
            <button
              id="btnOpenDriveSyncSettings"
              type="button"
              onClick={onOpenDriveSyncModal}
              title="Drive hourly sync schedule & logs"
              className="glass-chip inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-700 cursor-pointer"
            >
              <FileUp className="w-3.5 h-3.5 text-orange-600" />
              <span>Logs / Setup</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
