import { useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FolderCheck,
  FolderOpen,
  HardDrive,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import type { DriveSyncConfig, DriveSyncMode, TrackedDriveFolder } from '../../types/exam';
import {
  APPS_SCRIPT_BRIDGE_CODE,
  extractDriveFileIdFromUrl,
  formatCountdownToNextSync,
  isDriveSourceConfigured,
  requestBrowserNotificationPermission
} from '../../utils/driveSync';
import type { FileSystemDirectoryHandleLike } from '../../utils/driveSync';

interface DriveSyncModalProps {
  isOpen: boolean;
  config: DriveSyncConfig;
  localDirHandle: FileSystemDirectoryHandleLike | null;
  isChecking: boolean;
  onUpdateConfig: (updater: (prev: DriveSyncConfig) => DriveSyncConfig) => void;
  onPickLocalDirectory: () => void;
  onAuthorizeGoogleOAuth: (clientId: string) => void;
  onCheckNow: () => void;
  onCopyText: (text: string) => void;
  onClose: () => void;
}

export function DriveSyncModal({
  isOpen,
  config,
  localDirHandle,
  isChecking,
  onUpdateConfig,
  onPickLocalDirectory,
  onAuthorizeGoogleOAuth,
  onCheckNow,
  onCopyText,
  onClose
}: DriveSyncModalProps) {
  const [newFolderInput, setNewFolderInput] = useState('');
  const [newFolderLabel, setNewFolderLabel] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  if (!isOpen) return null;

  const sourceReady = isDriveSourceConfigured(config, localDirHandle);
  const verifiedTotal = Object.keys(config.knownFiles).length;
  const countdown = formatCountdownToNextSync(config.nextCheckAt);

  const handleToggleNotify = async () => {
    if (!config.notifyOnNewFiles) {
      await requestBrowserNotificationPermission();
    }
    onUpdateConfig((prev) => ({
      ...prev,
      notifyOnNewFiles: !prev.notifyOnNewFiles
    }));
  };

  const handleAddFolder = () => {
    const id = extractDriveFileIdFromUrl(newFolderInput) || newFolderInput.trim();
    if (!id || id.length < 8) return;
    const item: TrackedDriveFolder = {
      id,
      label: newFolderLabel.trim() || `Drive Folder (${id.slice(0, 6)}...)`,
      kindHint: 'auto',
      enabled: true
    };
    onUpdateConfig((prev) => {
      if (prev.trackedFolders.some((f) => f.id === id)) return prev;
      return { ...prev, trackedFolders: [...prev.trackedFolders, item] };
    });
    setNewFolderInput('');
    setNewFolderLabel('');
  };

  const handleCopyScript = () => {
    onCopyText(APPS_SCRIPT_BRIDGE_CODE);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const modeTabs: Array<{ id: DriveSyncMode; label: string }> = [
    { id: 'apps_script', label: 'Apps Script Bridge (Recommended)' },
    { id: 'drive_api', label: 'Drive API Key' },
    { id: 'oauth', label: 'Google Sign-In OAuth' },
    { id: 'local_folder', label: 'Local Drive Folder' }
  ];

  return (
    <div
      id="driveSyncModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="driveSyncTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
    >
      <div className="bg-white/95 backdrop-blur-3xl border border-white/90 shadow-2xl rounded-2xl w-full max-w-2xl max-h-[94dvh] sm:max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200/85 flex items-center justify-between gap-2 bg-white/75">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-500/12 border border-blue-400/40 flex items-center justify-center shrink-0">
              <HardDrive className="w-5 h-5 text-blue-700" />
            </div>
            <div className="min-w-0">
              <h2 id="driveSyncTitle" className="font-display text-base sm:text-lg font-bold text-slate-900">
                Hourly Google Drive Verification &amp; Auto-Import
              </h2>
              <p className="text-xs text-slate-600">
                Automatically checks Drive every {config.intervalMinutes} min, detects new exam PDFs/images, and adds every field.
              </p>
            </div>
          </div>
          <button
            id="btnCloseDriveSyncModal"
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
            aria-label="Close Drive sync modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 text-sm">
          {/* Status & Schedule Bar */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                {sourceReady ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Clock className="w-4 h-4 text-amber-600" />
                )}
                <span>
                  {sourceReady
                    ? `Active • Next automatic scan in ${countdown}`
                    : 'Not Connected Yet — Choose a Drive connection method below'}
                </span>
              </div>
              <div className="text-[11px] text-slate-600">
                {verifiedTotal} Drive file IDs already verified on site
                {config.lastCheckedAt
                  ? ` • Last verified: ${new Date(config.lastCheckedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}`
                  : ''}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.enabled}
                  onChange={(e) =>
                    onUpdateConfig((prev) => ({ ...prev, enabled: e.target.checked }))
                  }
                  className="accent-indigo-600"
                />
                <span>Hourly Check</span>
              </label>

              <select
                aria-label="Sync check interval"
                value={config.intervalMinutes}
                onChange={(e) =>
                  onUpdateConfig((prev) => ({
                    ...prev,
                    intervalMinutes: Number(e.target.value),
                    nextCheckAt: new Date(Date.now() + Number(e.target.value) * 60_000).toISOString()
                  }))
                }
                className="text-xs font-semibold bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-slate-800"
              >
                <option value={15}>Every 15 min</option>
                <option value={30}>Every 30 min</option>
                <option value={60}>Every 1 hour</option>
                <option value={120}>Every 2 hours</option>
              </select>

              <button
                type="button"
                onClick={handleToggleNotify}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  config.notifyOnNewFiles
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{config.notifyOnNewFiles ? 'Alerts On' : 'Alerts Off'}</span>
              </button>
            </div>
          </div>

          {config.lastError && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              Last check issue: {config.lastError}
            </div>
          )}

          {/* Mode Tabs */}
          <div className="space-y-3">
            <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5 pb-1">
              {modeTabs.map((tab) => {
                const active = config.mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() =>
                      onUpdateConfig((prev) => ({ ...prev, mode: tab.id, lastError: null }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                      active
                        ? 'royal-btn-primary'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {config.mode === 'apps_script' && (
              <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/45 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-indigo-700" />
                      <span>Works With Private Drive Folders (No Hourly Token Expiry)</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Deploy a private Web App in <strong>script.google.com</strong> (Execute as: Me, Access: Anyone) and paste the Web App URL below.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-indigo-300 text-indigo-700 hover:bg-indigo-50 rounded-lg shrink-0 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? 'Copied Script!' : 'Copy Apps Script'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label htmlFor="fieldAppsScriptUrl" className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Google Apps Script Web App URL
                    </label>
                    <input
                      id="fieldAppsScriptUrl"
                      type="url"
                      value={config.appsScriptUrl}
                      onChange={(e) =>
                        onUpdateConfig((prev) => ({ ...prev, appsScriptUrl: e.target.value }))
                      }
                      placeholder="https://script.google.com/macros/s/.../exec"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="fieldAppsScriptSecret" className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Optional Secret Token
                    </label>
                    <input
                      id="fieldAppsScriptSecret"
                      type="password"
                      value={config.appsScriptSecret}
                      onChange={(e) =>
                        onUpdateConfig((prev) => ({ ...prev, appsScriptSecret: e.target.value }))
                      }
                      placeholder="Optional"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {config.mode === 'drive_api' && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-4 space-y-2.5">
                <div className="text-xs font-bold text-slate-900">
                  Direct Google Drive v3 API Key (For &ldquo;Anyone with the link&rdquo; Shared Folders)
                </div>
                <input
                  id="fieldDriveApiKey"
                  type="password"
                  value={config.apiKey}
                  onChange={(e) =>
                    onUpdateConfig((prev) => ({ ...prev, apiKey: e.target.value }))
                  }
                  placeholder="AIzaSy... (Google Cloud Drive API Key)"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[11px] text-slate-600">
                  Make sure the Google Drive folders below are set to &ldquo;Anyone with the link can view&rdquo;.
                </p>
              </div>
            )}

            {config.mode === 'oauth' && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/45 p-4 space-y-3">
                <div className="text-xs font-bold text-slate-900">
                  Direct Google Sign-In OAuth (`drive.readonly`)
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="fieldOAuthClientId"
                    type="text"
                    value={config.oauthClientId}
                    onChange={(e) =>
                      onUpdateConfig((prev) => ({ ...prev, oauthClientId: e.target.value }))
                    }
                    placeholder="1234567890-xxx.apps.googleusercontent.com"
                    className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => onAuthorizeGoogleOAuth(config.oauthClientId)}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 cursor-pointer"
                  >
                    Connect Google Account
                  </button>
                </div>
              </div>
            )}

            {config.mode === 'local_folder' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/55 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <FolderOpen className="w-4 h-4 text-amber-700" />
                    <span>
                      {localDirHandle
                        ? `Linked Local Synced Folder: "${localDirHandle.name}"`
                        : 'Link Your Desktop Google Drive Synced Folder (e.g., G:\\My Drive)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Works inside Chrome/Edge with zero API keys when Google Drive for Desktop is installed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onPickLocalDirectory}
                  className="royal-btn-primary px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
                >
                  {localDirHandle ? 'Change Folder' : 'Choose Drive Folder'}
                </button>
              </div>
            )}
          </div>

          {/* Tracked Folders */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <FolderCheck className="w-3.5 h-3.5 text-orange-600" />
                <span>Monitored Google Drive Folders</span>
              </h3>
            </div>
            <div className="space-y-1.5">
              {config.trackedFolders.map((folder) => (
                <div
                  key={folder.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                >
                  <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      checked={folder.enabled}
                      onChange={(e) =>
                        onUpdateConfig((prev) => ({
                          ...prev,
                          trackedFolders: prev.trackedFolders.map((f) =>
                            f.id === folder.id ? { ...f, enabled: e.target.checked } : f
                          )
                        }))
                      }
                      className="accent-indigo-600"
                    />
                    <span className="font-semibold text-slate-800 truncate">{folder.label}</span>
                    <span className="font-mono-code text-[10px] text-slate-500 truncate hidden sm:inline">
                      {folder.id}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateConfig((prev) => ({
                        ...prev,
                        trackedFolders: prev.trackedFolders.filter((f) => f.id !== folder.id)
                      }))
                    }
                    className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                    aria-label={`Remove ${folder.label}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newFolderLabel}
                onChange={(e) => setNewFolderLabel(e.target.value)}
                placeholder="Folder name (e.g., 2027 Results)"
                className="sm:w-44 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={newFolderInput}
                onChange={(e) => setNewFolderInput(e.target.value)}
                placeholder="Paste Drive Folder URL or Folder ID..."
                className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={handleAddFolder}
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-amber-200 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Optional Gemini AI Booster */}
          <div className="rounded-xl border border-violet-200/80 bg-violet-50/40 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-violet-700" />
                <span>Optional Gemini AI Boost (For Complex Scanned Images/PDFs)</span>
              </div>
              <KeyRound className="w-3.5 h-3.5 text-violet-600 shrink-0" />
            </div>
            <input
              id="fieldGeminiApiKey"
              type="password"
              value={config.geminiApiKey}
              onChange={(e) =>
                onUpdateConfig((prev) => ({ ...prev, geminiApiKey: e.target.value }))
              }
              placeholder="Optional AIza... key — built-in offline PDF.js & Tesseract OCR work automatically without any key"
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          {/* Verification Activity Log */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Recent Hourly Verification Logs
            </h3>
            {config.logs.length === 0 ? (
              <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
                No checks run yet in this session. Connect a source above or click &ldquo;Verify Drive Now&rdquo;.
              </div>
            ) : (
              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                {config.logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-semibold ${
                          entry.status === 'error'
                            ? 'text-rose-700'
                            : entry.newFilesCount > 0
                            ? 'text-emerald-700'
                            : 'text-slate-800'
                        }`}
                      >
                        {entry.summary}
                      </span>
                      <span className="font-mono-code text-[10px] text-slate-500 shrink-0">
                        {new Date(entry.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    {entry.details && entry.details.length > 0 && (
                      <ul className="text-[11px] text-slate-600 list-disc pl-4">
                        {entry.details.map((d, idx) => (
                          <li key={idx}>{d}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200/85 bg-white/80 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
          >
            Close
          </button>
          <button
            id="btnModalVerifyDriveNow"
            type="button"
            disabled={isChecking || !sourceReady}
            onClick={onCheckNow}
            className="royal-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />
            <span>{isChecking ? 'Verifying Drive...' : 'Verify Drive Now'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
