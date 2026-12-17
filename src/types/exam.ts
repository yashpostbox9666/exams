export type ExamCategory =
  | 'Banking & Insurance'
  | 'Engineering / PSU'
  | 'SSC & Railways'
  | 'UPSC & Central'
  | 'Other';

export type ExamStatus = 'Upcoming' | 'Applied' | 'Completed' | 'Skipped';

export type AdmitCardStatus = 'Not Released' | 'Available' | 'Downloaded' | 'N/A';

export type ResultStatus = 'Pending' | 'Awaited' | 'Qualified' | 'Selected' | 'Not Qualified';

export type ViewMode = 'cards' | 'calendar' | 'table' | 'timeline' | 'vault';

export type StatusFilter =
  | 'All'
  | 'Upcoming'
  | 'Completed'
  | 'Awaited'
  | 'HasCallLetter'
  | 'Qualified'
  | 'Not Qualified';

export type SortOption = 'dateAsc' | 'dateDesc' | 'nameAsc' | 'status';

export interface Exam {
  id: string;
  name: string;
  category: ExamCategory;
  stage: string;
  examDateText: string;
  startDate: string;
  shiftTime: string;
  centre: string;
  regNumber: string;
  rollNumber: string;
  admitCard: AdmitCardStatus;
  status: ExamStatus;
  expectedResultDate: string;
  result: ResultStatus;
  applicationUrl: string;
  callLetterUrl: string;
  admitCardPortalUrl?: string;
  admitCardPortalLabel?: string;
  notes: string;
  localAppFileId?: string;
  localAppFileName?: string;
  localCallLetterFileId?: string;
  localCallLetterFileName?: string;
  autoDetectedSource?: string;
}

export interface DriveFolder {
  title: string;
  subtitle: string;
  url: string;
  icon: 'palette' | 'folder-heart' | 'file-text' | 'ticket' | 'archive' | 'table-2' | 'badge-check';
  accent: 'amber' | 'indigo' | 'emerald' | 'violet' | 'cyan' | 'rose';
}

export interface ToastItem {
  id: string;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
  actionLabel?: string;
  onAction?: () => void;
}

export type DetectedDocKind = 'call_letter' | 'application' | 'result' | 'notification' | 'unknown';

export interface ParsedExamExtraction {
  draft: {
    name: string;
    category: ExamCategory;
    stage: string;
    examDateText: string;
    startDate: string;
    shiftTime: string;
    expectedResultDate: string;
    centre: string;
    regNumber: string;
    rollNumber: string;
    admitCard: AdmitCardStatus;
    status: ExamStatus;
    result: ResultStatus;
    applicationUrl: string;
    callLetterUrl: string;
    notes: string;
  };
  docKind: DetectedDocKind;
  confidence: 'high' | 'medium' | 'low';
  detectedFields: string[];
  rawTextPreview: string;
  extractionMethod: 'pdf-text' | 'ocr' | 'text' | 'gemini' | 'filename-fallback';
}

export type DriveSyncMode = 'apps_script' | 'drive_api' | 'oauth' | 'local_folder';

export interface TrackedDriveFolder {
  id: string;
  label: string;
  kindHint: 'application' | 'call_letter' | 'completed' | 'auto';
  enabled: boolean;
}

export interface DriveRemoteFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  folderId?: string;
  folderLabel?: string;
  kindHint?: 'application' | 'call_letter' | 'completed' | 'auto';
  size?: number;
  contentBase64?: string;
  extractedText?: string;
}

export interface DriveKnownFileRecord {
  fileId: string;
  name: string;
  modifiedTime?: string;
  examId?: string;
  importedAt: string;
  source: 'seed' | 'sync';
}

export interface DriveSyncLogEntry {
  id: string;
  timestamp: string;
  summary: string;
  newFilesCount: number;
  verifiedCount: number;
  scannedFolders: number;
  status: 'ok' | 'error' | 'needs_setup';
  details?: string[];
}

export interface DriveSyncConfig {
  enabled: boolean;
  intervalMinutes: number;
  notifyOnNewFiles: boolean;
  mode: DriveSyncMode;
  appsScriptUrl: string;
  appsScriptSecret: string;
  apiKey: string;
  oauthClientId: string;
  oauthAccessToken: string;
  oauthExpiresAt: number;
  geminiApiKey: string;
  trackedFolders: TrackedDriveFolder[];
  lastCheckedAt: string | null;
  nextCheckAt: string | null;
  lastStatus: 'idle' | 'checking' | 'ok' | 'error' | 'needs_setup';
  lastError: string | null;
  knownFiles: Record<string, DriveKnownFileRecord>;
  logs: DriveSyncLogEntry[];
}
