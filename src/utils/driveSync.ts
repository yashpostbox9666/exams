import { DRIVE_FOLDERS } from '../data/exams';
import type {
  DriveKnownFileRecord,
  DriveRemoteFile,
  DriveSyncConfig,
  DriveSyncLogEntry,
  Exam,
  ParsedExamExtraction,
  TrackedDriveFolder
} from '../types/exam';
import { isSafeUrl } from './examHelpers';
import { mergeOrAddParsedExam, parseExamFile } from './examDocumentParser';

export const DRIVE_SYNC_STORAGE_KEY = 'yashwanth_exam_drive_sync_v1';

export interface FileSystemDirectoryHandleLike {
  kind: 'directory';
  name: string;
  values?: () => AsyncIterable<FileSystemHandleLike>;
  queryPermission?: (desc?: { mode?: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (desc?: { mode?: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
}

export interface FileSystemHandleLike {
  kind: 'file' | 'directory';
  name: string;
  getFile?: () => Promise<File>;
  values?: () => AsyncIterable<FileSystemHandleLike>;
}

const DEFAULT_TRACKED_FOLDERS: TrackedDriveFolder[] = [
  {
    id: '1MFOIx2Dl4xpmWhkc98waOebNYBykl1TY',
    label: 'APPLICATIONS Folder',
    kindHint: 'application',
    enabled: true
  },
  {
    id: '1YEe6ZTl6fdNuPmd9kjDBiY5-0KVElfeu',
    label: 'CALL LETTERS Folder',
    kindHint: 'call_letter',
    enabled: true
  },
  {
    id: '1Tp7EQ25pLlgpxhOnSJgcU0ryo5sowBhF',
    label: 'COMPLETED Folder',
    kindHint: 'completed',
    enabled: true
  },
  {
    id: '1DyKGoICVAVO_4--t6wUIplbct7W1OU2a',
    label: 'yashwanth (Main Shared Folder)',
    kindHint: 'auto',
    enabled: false
  }
];

export const APPS_SCRIPT_BRIDGE_CODE = `// Google Apps Script Bridge for Exam Command Center
// 1. Go to https://script.google.com -> New Project -> Paste this code
// 2. Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone
// 3. Copy the Web App URL and paste it in Exam Command Center -> Drive Auto-Sync

const SECRET_TOKEN = ''; // Optional: set a secret string & enter the same in the website

function doGet(e) {
  const params = e && e.parameter ? e.parameter : {};
  if (SECRET_TOKEN && params.secret !== SECRET_TOKEN) {
    return jsonResponse({ ok: false, error: 'Invalid sync secret token' });
  }

  const action = params.action || 'list';
  try {
    if (action === 'ping') {
      return jsonResponse({ ok: true, message: 'Exam Command Center Bridge active' });
    }
    if (action === 'download' && params.fileId) {
      const file = DriveApp.getFileById(params.fileId);
      const bytes = file.getBlob().getBytes();
      return jsonResponse({
        ok: true,
        id: file.getId(),
        name: file.getName(),
        mimeType: file.getMimeType(),
        modifiedTime: file.getLastUpdated().toISOString(),
        webViewLink: file.getUrl(),
        contentBase64: Utilities.base64Encode(bytes)
      });
    }

    const folderIds = String(params.folders || '')
      .split(',')
      .map(function (s) { return s.trim(); })
      .filter(Boolean);

    const files = [];
    const supported = /pdf|image\\/|text\\/plain|text\\/html/i;

    folderIds.forEach(function (fid) {
      const folder = DriveApp.getFolderById(fid);
      const it = folder.getFiles();
      while (it.hasNext()) {
        const f = it.next();
        const mime = f.getMimeType();
        if (!supported.test(mime)) continue;
        files.push({
          id: f.getId(),
          name: f.getName(),
          mimeType: mime,
          modifiedTime: f.getLastUpdated().toISOString(),
          size: f.getSize(),
          folderId: fid,
          folderLabel: folder.getName(),
          webViewLink: 'https://drive.google.com/file/d/' + f.getId() + '/view?usp=drivesdk'
        });
      }
    });

    return jsonResponse({ ok: true, files: files });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}`;

export function extractDriveFileIdFromUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const fileMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  if (fileMatch) return fileMatch[1];
  const openMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (openMatch) return openMatch[1];
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (folderMatch) return folderMatch[1];
  return null;
}

export function seedKnownDriveFilesFromExams(
  exams: Exam[],
  existingKnown: Record<string, DriveKnownFileRecord> = {}
): Record<string, DriveKnownFileRecord> {
  const next: Record<string, DriveKnownFileRecord> = { ...existingKnown };
  const nowIso = new Date().toISOString();

  for (const ex of exams) {
    const appId = extractDriveFileIdFromUrl(ex.applicationUrl);
    if (appId && !next[appId]) {
      next[appId] = {
        fileId: appId,
        name: `${ex.name} — Application PDF`,
        examId: ex.id,
        importedAt: nowIso,
        source: 'seed'
      };
    }
    const clId = extractDriveFileIdFromUrl(ex.callLetterUrl);
    if (clId && !next[clId]) {
      next[clId] = {
        fileId: clId,
        name: `${ex.name} — Call Letter PDF`,
        examId: ex.id,
        importedAt: nowIso,
        source: 'seed'
      };
    }
  }

  for (const folder of DRIVE_FOLDERS) {
    const fId = extractDriveFileIdFromUrl(folder.url);
    if (fId && !folder.url.includes('/folders/') && !next[fId]) {
      next[fId] = {
        fileId: fId,
        name: folder.title,
        importedAt: nowIso,
        source: 'seed'
      };
    }
  }

  return next;
}

export function createDefaultDriveSyncConfig(exams: Exam[]): DriveSyncConfig {
  return {
    enabled: true,
    intervalMinutes: 60,
    notifyOnNewFiles: false,
    mode: 'apps_script',
    appsScriptUrl: '',
    appsScriptSecret: '',
    apiKey: '',
    oauthClientId: '',
    oauthAccessToken: '',
    oauthExpiresAt: 0,
    geminiApiKey: '',
    trackedFolders: structuredClone(DEFAULT_TRACKED_FOLDERS),
    lastCheckedAt: null,
    nextCheckAt: null,
    lastStatus: 'needs_setup',
    lastError: null,
    knownFiles: seedKnownDriveFilesFromExams(exams),
    logs: []
  };
}

export function loadDriveSyncConfig(exams: Exam[]): DriveSyncConfig {
  const fallback = createDefaultDriveSyncConfig(exams);
  try {
    const raw = localStorage.getItem(DRIVE_SYNC_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<DriveSyncConfig>;
    return {
      ...fallback,
      ...parsed,
      trackedFolders:
        Array.isArray(parsed.trackedFolders) && parsed.trackedFolders.length > 0
          ? parsed.trackedFolders
          : fallback.trackedFolders,
      knownFiles: seedKnownDriveFilesFromExams(exams, parsed.knownFiles ?? {}),
      logs: Array.isArray(parsed.logs) ? parsed.logs.slice(0, 30) : []
    };
  } catch {
    return fallback;
  }
}

export function saveDriveSyncConfig(config: DriveSyncConfig): void {
  try {
    // Strip transient large tokens only if desired; here keep config persisted locally
    localStorage.setItem(DRIVE_SYNC_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore quota errors
  }
}

export function isDriveSourceConfigured(
  config: DriveSyncConfig,
  localDirHandle?: FileSystemDirectoryHandleLike | null
): boolean {
  if (config.mode === 'apps_script') return isSafeUrl(config.appsScriptUrl);
  if (config.mode === 'drive_api') return Boolean(config.apiKey.trim());
  if (config.mode === 'oauth') {
    return Boolean(config.oauthAccessToken && Date.now() < config.oauthExpiresAt - 15_000);
  }
  if (config.mode === 'local_folder') return Boolean(localDirHandle);
  return false;
}

export function isSyncDue(config: DriveSyncConfig, nowMs: number = Date.now()): boolean {
  if (!config.enabled) return false;
  if (!config.nextCheckAt) return true;
  const nextMs = Date.parse(config.nextCheckAt);
  if (Number.isNaN(nextMs)) return true;
  return nowMs >= nextMs;
}

export function formatCountdownToNextSync(
  nextCheckAt: string | null,
  nowMs: number = Date.now()
): string {
  if (!nextCheckAt) return 'Ready';
  const diffMs = Date.parse(nextCheckAt) - nowMs;
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'Due now';
  const totalMins = Math.ceil(diffMs / 60_000);
  if (totalMins >= 60) {
    const hrs = Math.floor(totalMins / 60);
    const rem = totalMins % 60;
    return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
  }
  return `${totalMins}m`;
}

export function base64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const clean = base64.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
  const bin = atob(clean);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function isSupportedExamMimeOrName(mimeType: string, name: string): boolean {
  if (/pdf|image\/|text\/plain|text\/html/i.test(mimeType)) return true;
  return /\.(pdf|png|jpe?g|webp|txt|html?)$/i.test(name);
}

async function listViaAppsScript(
  config: DriveSyncConfig,
  fetchFn: typeof fetch
): Promise<{ files: DriveRemoteFile[]; scannedFolders: number }> {
  const enabledFolders = config.trackedFolders.filter((f) => f.enabled && f.id.trim());
  const folderIds = enabledFolders.map((f) => f.id.trim());
  if (folderIds.length === 0) {
    return { files: [], scannedFolders: 0 };
  }

  const url = new URL(config.appsScriptUrl.trim());
  url.searchParams.set('action', 'list');
  url.searchParams.set('folders', folderIds.join(','));
  if (config.appsScriptSecret.trim()) {
    url.searchParams.set('secret', config.appsScriptSecret.trim());
  }

  const res = await fetchFn(url.toString(), { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Apps Script returned HTTP ${res.status}`);
  }
  const json = (await res.json()) as { ok: boolean; error?: string; files?: DriveRemoteFile[] };
  if (!json.ok) {
    throw new Error(json.error || 'Apps Script rejected list request');
  }

  const folderMap = new Map(enabledFolders.map((f) => [f.id.trim(), f]));
  const files = (json.files ?? [])
    .filter((f) => isSupportedExamMimeOrName(f.mimeType || '', f.name || ''))
    .map((f) => {
      const folderMeta = f.folderId ? folderMap.get(f.folderId) : undefined;
      return {
        ...f,
        kindHint: folderMeta?.kindHint ?? f.kindHint ?? 'auto',
        folderLabel: folderMeta?.label ?? f.folderLabel,
        webViewLink:
          f.webViewLink || `https://drive.google.com/file/d/${f.id}/view?usp=drivesdk`
      };
    });

  return { files, scannedFolders: enabledFolders.length };
}

async function downloadViaAppsScript(
  config: DriveSyncConfig,
  file: DriveRemoteFile,
  fetchFn: typeof fetch
): Promise<Uint8Array<ArrayBuffer>> {
  if (file.contentBase64) return base64ToUint8Array(file.contentBase64);
  const url = new URL(config.appsScriptUrl.trim());
  url.searchParams.set('action', 'download');
  url.searchParams.set('fileId', file.id);
  if (config.appsScriptSecret.trim()) {
    url.searchParams.set('secret', config.appsScriptSecret.trim());
  }
  const res = await fetchFn(url.toString(), { method: 'GET' });
  if (!res.ok) throw new Error(`Download failed (${res.status}) for ${file.name}`);
  const data = (await res.json()) as {
    ok: boolean;
    error?: string;
    contentBase64?: string;
  };
  if (!data.ok || !data.contentBase64) {
    throw new Error(data.error || `Missing file payload for ${file.name}`);
  }
  return base64ToUint8Array(data.contentBase64);
}

async function listViaGoogleDriveRestApi(
  config: DriveSyncConfig,
  fetchFn: typeof fetch
): Promise<{ files: DriveRemoteFile[]; scannedFolders: number }> {
  const enabledFolders = config.trackedFolders.filter((f) => f.enabled && f.id.trim());
  const allFiles: DriveRemoteFile[] = [];
  const headers: Record<string, string> = {};
  if (config.mode === 'oauth' && config.oauthAccessToken) {
    headers.Authorization = `Bearer ${config.oauthAccessToken}`;
  }

  for (const folder of enabledFolders) {
    const q = `'${folder.id.trim()}' in parents and trashed = false`;
    const apiUrl = new URL('https://www.googleapis.com/drive/v3/files');
    apiUrl.searchParams.set('q', q);
    apiUrl.searchParams.set('fields', 'files(id,name,mimeType,modifiedTime,webViewLink,size)');
    apiUrl.searchParams.set('pageSize', '100');
    apiUrl.searchParams.set('includeItemsFromAllDrives', 'true');
    apiUrl.searchParams.set('supportsAllDrives', 'true');
    if (config.mode === 'drive_api' && config.apiKey.trim()) {
      apiUrl.searchParams.set('key', config.apiKey.trim());
    }

    const res = await fetchFn(apiUrl.toString(), { headers });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Google Drive API (${folder.label}) HTTP ${res.status}: ${errBody.slice(0, 140)}`);
    }
    const payload = (await res.json()) as {
      files?: Array<{
        id: string;
        name: string;
        mimeType: string;
        modifiedTime?: string;
        webViewLink?: string;
        size?: string;
      }>;
    };

    for (const item of payload.files ?? []) {
      if (!isSupportedExamMimeOrName(item.mimeType || '', item.name || '')) continue;
      allFiles.push({
        id: item.id,
        name: item.name,
        mimeType: item.mimeType,
        modifiedTime: item.modifiedTime,
        webViewLink:
          item.webViewLink || `https://drive.google.com/file/d/${item.id}/view?usp=drivesdk`,
        folderId: folder.id,
        folderLabel: folder.label,
        kindHint: folder.kindHint,
        size: item.size ? Number(item.size) : undefined
      });
    }
  }

  return { files: allFiles, scannedFolders: enabledFolders.length };
}

async function downloadViaGoogleDriveRestApi(
  config: DriveSyncConfig,
  file: DriveRemoteFile,
  fetchFn: typeof fetch
): Promise<Uint8Array<ArrayBuffer>> {
  if (file.contentBase64) return base64ToUint8Array(file.contentBase64);
  const apiUrl = new URL(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}`);
  apiUrl.searchParams.set('alt', 'media');
  apiUrl.searchParams.set('supportsAllDrives', 'true');
  const headers: Record<string, string> = {};
  if (config.mode === 'oauth' && config.oauthAccessToken) {
    headers.Authorization = `Bearer ${config.oauthAccessToken}`;
  } else if (config.apiKey.trim()) {
    apiUrl.searchParams.set('key', config.apiKey.trim());
  }

  const res = await fetchFn(apiUrl.toString(), { headers });
  if (!res.ok) {
    throw new Error(`Drive file download HTTP ${res.status} for ${file.name}`);
  }
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

async function collectLocalFolderFiles(
  dirHandle: FileSystemDirectoryHandleLike,
  prefix = '',
  depth = 0
): Promise<Array<{ remote: DriveRemoteFile; fileObj: File }>> {
  if (!dirHandle.values || depth > 2) return [];
  const results: Array<{ remote: DriveRemoteFile; fileObj: File }> = [];
  for await (const entry of dirHandle.values()) {
    const relPath = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.kind === 'directory' && entry.values) {
      const sub = await collectLocalFolderFiles(entry as FileSystemDirectoryHandleLike, relPath, depth + 1);
      results.push(...sub);
    } else if (entry.kind === 'file' && entry.getFile) {
      const f = await entry.getFile();
      if (!isSupportedExamMimeOrName(f.type || '', f.name)) continue;
      const lowerPath = relPath.toLowerCase();
      let kindHint: DriveRemoteFile['kindHint'] = 'auto';
      if (lowerPath.includes('call letter') || lowerPath.includes('admit')) kindHint = 'call_letter';
      else if (lowerPath.includes('application')) kindHint = 'application';
      else if (lowerPath.includes('completed')) kindHint = 'completed';
      results.push({
        fileObj: f,
        remote: {
          id: `local:${relPath}`,
          name: f.name,
          mimeType: f.type || (f.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'text/plain'),
          modifiedTime: new Date(f.lastModified).toISOString(),
          folderLabel: dirHandle.name,
          kindHint
        }
      });
    }
  }
  return results;
}

export interface ImportedDriveFileEvent {
  file: DriveRemoteFile;
  action: 'updated' | 'added';
  exam: Exam;
  parsed: ParsedExamExtraction;
}

export interface DriveSyncRunResult {
  nextConfig: DriveSyncConfig;
  nextExams: Exam[];
  imported: ImportedDriveFileEvent[];
  verifiedExistingCount: number;
  totalScannedFiles: number;
  logEntry: DriveSyncLogEntry;
}

export async function runDriveVerificationCycle(params: {
  config: DriveSyncConfig;
  exams: Exam[];
  localDirHandle?: FileSystemDirectoryHandleLike | null;
  fetchFn?: typeof fetch;
  parseFileFn?: typeof parseExamFile;
  saveLocalAttachmentFn?: (bytes: Uint8Array, name: string, mimeType: string) => Promise<string>;
  nowMs?: number;
}): Promise<DriveSyncRunResult> {
  const {
    config,
    exams,
    localDirHandle,
    fetchFn = fetch,
    parseFileFn = parseExamFile,
    saveLocalAttachmentFn,
    nowMs = Date.now()
  } = params;

  const nowIso = new Date(nowMs).toISOString();
  const nextCheckIso = new Date(nowMs + Math.max(5, config.intervalMinutes) * 60_000).toISOString();
  const baseKnown = seedKnownDriveFilesFromExams(exams, config.knownFiles);

  if (!isDriveSourceConfigured(config, localDirHandle)) {
    const logEntry: DriveSyncLogEntry = {
      id: `log-${nowMs}`,
      timestamp: nowIso,
      summary: 'Waiting for Drive Sync connection setup',
      newFilesCount: 0,
      verifiedCount: Object.keys(baseKnown).length,
      scannedFolders: 0,
      status: 'needs_setup'
    };
    return {
      nextConfig: {
        ...config,
        knownFiles: baseKnown,
        lastCheckedAt: nowIso,
        nextCheckAt: nextCheckIso,
        lastStatus: 'needs_setup',
        lastError: null,
        logs: [logEntry, ...config.logs].slice(0, 30)
      },
      nextExams: exams,
      imported: [],
      verifiedExistingCount: Object.keys(baseKnown).length,
      totalScannedFiles: 0,
      logEntry
    };
  }

  let remoteFiles: DriveRemoteFile[] = [];
  let scannedFolders = 0;
  const localFileMap = new Map<string, File>();

  try {
    if (config.mode === 'apps_script') {
      const listed = await listViaAppsScript(config, fetchFn);
      remoteFiles = listed.files;
      scannedFolders = listed.scannedFolders;
    } else if (config.mode === 'drive_api' || config.mode === 'oauth') {
      const listed = await listViaGoogleDriveRestApi(config, fetchFn);
      remoteFiles = listed.files;
      scannedFolders = listed.scannedFolders;
    } else if (config.mode === 'local_folder' && localDirHandle) {
      const collected = await collectLocalFolderFiles(localDirHandle);
      remoteFiles = collected.map((c) => c.remote);
      scannedFolders = 1;
      for (const item of collected) {
        localFileMap.set(item.remote.id, item.fileObj);
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to check Google Drive';
    const logEntry: DriveSyncLogEntry = {
      id: `log-${nowMs}`,
      timestamp: nowIso,
      summary: `Drive check failed: ${message}`,
      newFilesCount: 0,
      verifiedCount: Object.keys(baseKnown).length,
      scannedFolders,
      status: 'error'
    };
    return {
      nextConfig: {
        ...config,
        knownFiles: baseKnown,
        lastCheckedAt: nowIso,
        nextCheckAt: nextCheckIso,
        lastStatus: 'error',
        lastError: message,
        logs: [logEntry, ...config.logs].slice(0, 30)
      },
      nextExams: exams,
      imported: [],
      verifiedExistingCount: Object.keys(baseKnown).length,
      totalScannedFiles: 0,
      logEntry
    };
  }

  // Filter strictly new OR modified files compared against what's already verified on the site
  const newOrUpdated = remoteFiles.filter((file) => {
    const seen = baseKnown[file.id];
    if (!seen) return true;
    if (file.modifiedTime && seen.modifiedTime && file.modifiedTime > seen.modifiedTime) {
      return true;
    }
    return false;
  });

  const verifiedExistingCount = remoteFiles.length - newOrUpdated.length;
  let workingExams = exams;
  const nextKnown = { ...baseKnown };
  const imported: ImportedDriveFileEvent[] = [];
  const detailLines: string[] = [];

  for (const file of newOrUpdated) {
    let bytes: Uint8Array<ArrayBuffer> = new Uint8Array(0);
    if (file.contentBase64) {
      bytes = base64ToUint8Array(file.contentBase64);
    } else if (config.mode === 'apps_script') {
      bytes = await downloadViaAppsScript(config, file, fetchFn);
    } else if (config.mode === 'drive_api' || config.mode === 'oauth') {
      bytes = await downloadViaGoogleDriveRestApi(config, file, fetchFn);
    } else if (config.mode === 'local_folder') {
      const f = localFileMap.get(file.id);
      if (f) {
        bytes = new Uint8Array(await f.arrayBuffer());
      }
    }

    const parsed = await parseFileFn({
      bytes,
      fileName: file.name,
      mimeType: file.mimeType,
      folderHint: file.kindHint,
      driveUrl: file.webViewLink,
      preExtractedText: file.extractedText,
      geminiApiKey: config.geminiApiKey
    });

    let localFileId: string | undefined;
    if (!file.webViewLink && saveLocalAttachmentFn && bytes.byteLength > 0) {
      localFileId = await saveLocalAttachmentFn(bytes, file.name, file.mimeType);
    }

    const merged = mergeOrAddParsedExam(workingExams, parsed, {
      localFileId,
      localFileName: localFileId ? file.name : undefined,
      sourceLabel: `Drive Hourly Sync (${file.folderLabel || file.name})`
    });

    workingExams = merged.exams;
    nextKnown[file.id] = {
      fileId: file.id,
      name: file.name,
      modifiedTime: file.modifiedTime,
      examId: merged.exam.id,
      importedAt: nowIso,
      source: 'sync'
    };
    imported.push({ file, action: merged.action, exam: merged.exam, parsed });
    detailLines.push(
      `${merged.action === 'updated' ? 'Updated' : 'Added'} "${merged.exam.name}" from ${file.name}`
    );
  }

  const summary =
    imported.length > 0
      ? `Checked ${scannedFolders} folder(s): auto-${imported.length === 1 ? imported[0].action : 'imported'} ${imported.length} new file(s)`
      : `Checked ${scannedFolders} folder(s): ${remoteFiles.length} file(s) verified, 0 new`;

  const logEntry: DriveSyncLogEntry = {
    id: `log-${nowMs}`,
    timestamp: nowIso,
    summary,
    newFilesCount: imported.length,
    verifiedCount: remoteFiles.length,
    scannedFolders,
    status: 'ok',
    details: detailLines.length > 0 ? detailLines : undefined
  };

  return {
    nextConfig: {
      ...config,
      knownFiles: nextKnown,
      lastCheckedAt: nowIso,
      nextCheckAt: nextCheckIso,
      lastStatus: 'ok',
      lastError: null,
      logs: [logEntry, ...config.logs].slice(0, 30)
    },
    nextExams: workingExams,
    imported,
    verifiedExistingCount,
    totalScannedFiles: remoteFiles.length,
    logEntry
  };
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  return await Notification.requestPermission();
}

export function sendDriveSyncBrowserNotification(title: string, body: string): void {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: './icon.png'
    });
  } catch {
    // Ignore notification restrictions in unsupported standalone contexts
  }
}
