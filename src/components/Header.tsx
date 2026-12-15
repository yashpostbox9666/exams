import { Camera, Download, FolderOpen, Plus, RefreshCw, Smartphone } from 'lucide-react';
import { QUICK_LINKS } from '../data/exams';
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
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center justify-between gap-2.5 min-w-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              id="btnChangePhotoHeader"
              type="button"
              onClick={onChangePhoto}
              title="Click to change your profile picture"
              className="relative group w-9 h-9 sm:w-11 sm:h-11 rounded-full royal-gold-ring p-[2px] sm:p-[2.5px] shrink-0 shadow-lg shadow-indigo-500/25 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
            >
              <img
                id="headerAvatarImg"
                src={profilePhoto}
                alt="Yashwanth M"
                className="w-full h-full rounded-full object-cover bg-white/40 backdrop-blur-md"
              />
              <span className="absolute inset-0 rounded-full bg-slate-900/55 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="font-display text-sm sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                  EXAM COMMAND CENTER
                </h1>
                <button
                  id="btnHeaderDriveSyncStatus"
                  type="button"
                  onClick={onOpenDriveSync}
                  title="Hourly Google Drive Sync & Verification Logs"
                  className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border cursor-pointer transition-colors shrink-0 ${
                    isCheckingDrive
                      ? 'bg-blue-500/15 text-blue-800 border-blue-400/70'
                      : driveConfigured
                      ? 'bg-emerald-500/12 text-emerald-800 border-emerald-400/50 hover:bg-emerald-500/20'
                      : 'bg-blue-500/12 text-blue-700 border-blue-300/60 hover:bg-blue-500/20'
                  }`}
                >
                  {isCheckingDrive ? (
                    <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                  ) : (
                    <span
                      className={`w-1.5 h-1.5 rounded-full pulse-dot ${
                        driveConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                  )}
                  <span>
                    {isCheckingDrive
                      ? 'Checking Drive'
                      : driveConfigured
                      ? `Drive 1h • ${countdown}`
                      : 'Drive Setup'}
                  </span>
                </button>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 truncate">
                Yashwanth M &bull; 2026–2027 Mission Dossier
              </p>
            </div>
          </div>

          {/* Mobile compact Drive status badge on top right */}
          <button
            type="button"
            onClick={onOpenDriveSync}
            aria-label="Google Drive Sync Status"
            className={`md:hidden inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide border shrink-0 cursor-pointer ${
              isCheckingDrive
                ? 'bg-blue-500/15 text-blue-800 border-blue-400/70'
                : driveConfigured
                ? 'bg-emerald-500/12 text-emerald-800 border-emerald-400/50'
                : 'bg-blue-500/12 text-blue-700 border-blue-300/60'
            }`}
          >
            {isCheckingDrive ? (
              <RefreshCw className="w-2.5 h-2.5 animate-spin" />
            ) : (
              <span
                className={`w-1.5 h-1.5 rounded-full pulse-dot ${
                  driveConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
            )}
            <span>{driveConfigured ? countdown : 'Drive'}</span>
          </button>
        </div>

        <div className="flex items-center justify-end gap-1.5 sm:gap-2 w-full sm:w-auto">
          <button
            id="btnOpenHomeScreen"
            type="button"
            onClick={onOpenHomeScreen}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-orange-700 bg-orange-50/90 hover:bg-amber-500/20 border border-orange-400/35 rounded-lg transition-colors cursor-pointer"
            title="Install on phone home screen"
          >
            <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden md:inline">Home Screen</span>
            <span className="md:hidden">App</span>
          </button>
          <a
            href={QUICK_LINKS.applications}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white/75 hover:bg-white/45 backdrop-blur-md border border-slate-300/80 hover:border-slate-300 rounded-lg transition-colors"
          >
            <FolderOpen className="w-3.5 h-3.5 text-orange-600" />
            <span>Drive Folder</span>
          </a>
          <button
            id="btnOpenBackup"
            type="button"
            onClick={onOpenBackup}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-slate-800 bg-white/80 hover:bg-slate-200/80 border border-slate-300/85 rounded-lg transition-colors cursor-pointer"
            title="Import / Export backup"
          >
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-600" />
            <span className="hidden sm:inline">Import / Export</span>
            <span className="sm:hidden">Backup</span>
          </button>
          <button
            id="btnAddExam"
            type="button"
            onClick={onAddExam}
            className="royal-btn-primary inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer flex-1 sm:flex-none"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Add Exam</span>
          </button>
        </div>
      </div>
    </header>
  );
}
