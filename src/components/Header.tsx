import { Camera, Download, Plus, RefreshCw, Smartphone } from 'lucide-react';
import type { DriveSyncConfig } from '../types/exam';
import { formatCountdownToNextSync, isDriveSourceConfigured } from '../utils/driveSync';
import type { FileSystemDirectoryHandleLike } from '../utils/driveSync';

interface HeaderProps {
  profilePhoto: string;
  driveConfig: DriveSyncConfig;
  localDirHandle: FileSystemDirectoryHandleLike | null;
  isCheckingDrive: boolean;
  onChangePhoto: () => void;
  onOpenDriveSync: () => void;
  onOpenHomeScreen: () => void;
  onOpenBackup: () => void;
  onAddExam: () => void;
}

export function Header({
  profilePhoto,
  driveConfig,
  localDirHandle,
  isCheckingDrive,
  onChangePhoto,
  onOpenDriveSync,
  onOpenHomeScreen,
  onOpenBackup,
  onAddExam
}: HeaderProps) {
  const driveConfigured = isDriveSourceConfigured(driveConfig, localDirHandle);
  const countdown = formatCountdownToNextSync(driveConfig.nextCheckAt);

  return (
    <header className="sticky top-0 z-30 royal-header">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            id="btnChangePhotoHeader"
            type="button"
            onClick={onChangePhoto}
            title="Click to change your profile picture"
            className="relative group w-9 h-9 sm:w-10 sm:h-10 rounded-full royal-gold-ring p-[2px] shrink-0 shadow-md shadow-indigo-500/20 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
          >
            <img
              id="headerAvatarImg"
              src={profilePhoto}
              alt="Yashwanth M"
              className="w-full h-full rounded-full object-cover bg-white/40 backdrop-blur-md"
            />
            <span className="absolute inset-0 rounded-full bg-slate-900/55 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
              <Camera className="w-3.5 h-3.5" />
            </span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-bold tracking-tight text-slate-900 truncate leading-tight">
              EXAM COMMAND CENTER
            </h1>
            <p className="hidden sm:block text-[11px] text-slate-600 truncate leading-tight">
              Yashwanth M &bull; 2026–2027
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            id="btnHeaderDriveSyncStatus"
            type="button"
            onClick={onOpenDriveSync}
            title="Hourly Google Drive Sync & Verification Logs"
            aria-label="Google Drive Sync Status"
            className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl text-[10px] sm:text-xs font-semibold border cursor-pointer transition-colors ${
              isCheckingDrive
                ? 'bg-blue-500/15 text-blue-800 border-blue-400/70'
                : driveConfigured
                ? 'bg-emerald-500/12 text-emerald-800 border-emerald-400/50 hover:bg-emerald-500/20'
                : 'bg-white/75 text-slate-700 border-slate-300/80 hover:bg-white'
            }`}
          >
            {isCheckingDrive ? (
              <RefreshCw className="w-3 h-3 animate-spin" />
            ) : (
              <span
                className={`w-1.5 h-1.5 rounded-full pulse-dot ${
                  driveConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
            )}
            <span className="hidden sm:inline">
              {isCheckingDrive ? 'Checking' : driveConfigured ? `Drive ${countdown}` : 'Drive'}
            </span>
          </button>

          <button
            id="btnOpenHomeScreen"
            type="button"
            onClick={onOpenHomeScreen}
            title="Install on phone home screen"
            aria-label="Install on phone home screen"
            className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 text-orange-700 bg-white/75 hover:bg-amber-500/15 border border-slate-300/75 rounded-xl transition-colors cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
          </button>

          <button
            id="btnOpenBackup"
            type="button"
            onClick={onOpenBackup}
            title="Import / Export backup"
            aria-label="Import or Export backup"
            className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 text-slate-700 bg-white/75 hover:bg-white border border-slate-300/75 rounded-xl transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            id="btnAddExam"
            type="button"
            onClick={onAddExam}
            className="royal-btn-primary inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
            <span className="hidden sm:inline">Exam</span>
          </button>
        </div>
      </div>
    </header>
  );
}
