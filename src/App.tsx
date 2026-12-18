import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Upload } from 'lucide-react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User
} from 'firebase/auth';
import { CalendarView } from './components/CalendarView';
import { CardsView } from './components/CardsView';
import { CommandBar } from './components/CommandBar';
import { Header, type CloudSyncStatus } from './components/Header';
import { KpiGrid } from './components/KpiGrid';
import { QuickDropBanner } from './components/QuickDropBanner';
import { QuickLinksHub } from './components/QuickLinksHub';
import { SpotlightHero } from './components/SpotlightHero';
import { TableView } from './components/TableView';
import { TimelineView } from './components/TimelineView';
import { VaultView } from './components/VaultView';
import { BackupModal } from './components/modals/BackupModal';
import { DeleteModal } from './components/modals/DeleteModal';
import { DriveSyncModal } from './components/modals/DriveSyncModal';
import { ExamModal } from './components/modals/ExamModal';
import { HomeScreenModal } from './components/modals/HomeScreenModal';
import {
  DATA_REVISION,
  DATA_REVISION_KEY,
  DEFAULT_AVATAR_PATH,
  DEFAULT_BACKDROP_PATH,
  DEFAULT_ICON_PATH,
  INITIAL_EXAMS,
  KNOWN_SEEDED_EXAM_IDS,
  PHOTO_STORAGE_KEY,
  STORAGE_KEY
} from './data/exams';
import type {
  DriveSyncConfig,
  Exam,
  ExamCategory,
  ExamStatus,
  ParsedExamExtraction,
  ResultStatus,
  SortOption,
  StatusFilter,
  ToastItem,
  ViewMode
} from './types/exam';
import {
  isDriveSourceConfigured,
  isSyncDue,
  loadDriveSyncConfig,
  runDriveVerificationCycle,
  saveDriveSyncConfig,
  seedKnownDriveFilesFromExams,
  sendDriveSyncBrowserNotification,
  type FileSystemDirectoryHandleLike
} from './utils/driveSync';
import { mergeOrAddParsedExam, parseExamFile } from './utils/examDocumentParser';
import {
  buildExamsCSV,
  filterAndSortExams,
  getInitialCalendarState,
  getNextSpotlightExam,
  getTodayISO,
  parseImportedExamsJson
} from './utils/examHelpers';
import {
  getFirebaseAuth,
  googleProvider,
  isCloudSyncEnabled,
  isOwnerUser,
  OWNER_EMAIL
} from './lib/firebase';
import {
  deleteCloudExam,
  subscribeToCloudExams,
  syncFullExamListToCloud,
  upsertCloudExam
} from './utils/cloudSync';
import { saveLocalAttachment } from './utils/localFileStore';
import { buildStandaloneHtml, fetchAssetAsDataUrl } from './utils/standaloneExport';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function loadSavedExams(): Exam[] {
  try {
    const savedRevision = localStorage.getItem(DATA_REVISION_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (savedRevision === DATA_REVISION) {
          return parsed as Exam[];
        }
        // Refresh seeded exams when a newer DATA_REVISION is deployed on GitHub/Vercel,
        // while preserving any custom exams added directly on this device.
        const customExams = (parsed as Exam[]).filter(
          (ex) => ex && typeof ex.id === 'string' && !KNOWN_SEEDED_EXAM_IDS.has(ex.id)
        );
        const migrated = [...structuredClone(INITIAL_EXAMS), ...customExams];
        localStorage.setItem(DATA_REVISION_KEY, DATA_REVISION);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
    localStorage.setItem(DATA_REVISION_KEY, DATA_REVISION);
  } catch {
    // Ignore storage read errors
  }
  return structuredClone(INITIAL_EXAMS);
}

function loadSavedPhoto(): string | null {
  try {
    const saved = localStorage.getItem(PHOTO_STORAGE_KEY);
    if (saved && saved.startsWith('data:image/')) {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function App() {
  const [exams, setExams] = useState<Exam[]>(loadSavedExams);
  const [customPhoto, setCustomPhoto] = useState<string | null>(loadSavedPhoto);
  const [driveConfig, setDriveConfig] = useState<DriveSyncConfig>(() =>
    loadDriveSyncConfig(loadSavedExams())
  );
  const [localDirHandle, setLocalDirHandle] = useState<FileSystemDirectoryHandleLike | null>(null);
  const [isCheckingDrive, setIsCheckingDrive] = useState(false);
  const [, setClockTick] = useState(0);

  const [view, setView] = useState<ViewMode>('cards');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Upcoming');
  const [categoryFilter, setCategoryFilter] = useState<ExamCategory | 'All'>('All');
  const [sort, setSort] = useState<SortOption>('dateAsc');

  const [calendarYear, setCalendarYear] = useState(() => getInitialCalendarState(exams).year);
  const [calendarMonth, setCalendarMonth] = useState(() => getInitialCalendarState(exams).month);
  const [selectedCalDate, setSelectedCalDate] = useState(() => getInitialCalendarState(exams).selectedDate);

  // Drag & Drop auto-detection state
  const [globalDragActive, setGlobalDragActive] = useState(false);
  const [isParsingDrop, setIsParsingDrop] = useState(false);
  const [parsingStatusText, setParsingStatusText] = useState('');
  const dragDepthRef = useRef(0);

  // Modals
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [modalInitialDate, setModalInitialDate] = useState<string | undefined>(undefined);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [homeScreenOpen, setHomeScreenOpen] = useState(false);
  const [driveSyncOpen, setDriveSyncOpen] = useState(false);

  // PWA install prompt
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Cloud real-time sync & Auth
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>(() =>
    isCloudSyncEnabled() ? 'connecting' : 'disabled'
  );
  const isOwner = isOwnerUser(authUser);
  const isOwnerRef = useRef(isOwner);
  const cloudSeededRef = useRef(false);
  const cloudEmptyConfirmedRef = useRef(false);
  const belPatchAttemptedRef = useRef(false);
  isOwnerRef.current = isOwner;

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Refs synced with latest state for background hourly Drive checks
  const examsRef = useRef(exams);
  examsRef.current = exams;
  const driveConfigRef = useRef(driveConfig);
  driveConfigRef.current = driveConfig;
  const localDirHandleRef = useRef(localDirHandle);
  localDirHandleRef.current = localDirHandle;
  const checkingDriveRef = useRef(false);

  const addToast = useCallback(
    (
      message: string,
      options?: {
        duration?: number;
        undoLabel?: string;
        onUndo?: () => void;
        actionLabel?: string;
        onAction?: () => void;
      }
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [
        ...prev,
        {
          id,
          message,
          undoLabel: options?.undoLabel,
          onUndo: options?.onUndo,
          actionLabel: options?.actionLabel,
          onAction: options?.onAction
        }
      ]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, options?.duration ?? 4500);
    },
    []
  );

  // Persist exams + keep Drive known-file seed synced
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(exams));
    } catch {
      // Ignore storage write errors
    }
    setDriveConfig((prev) => {
      const nextKnown = seedKnownDriveFilesFromExams(exams, prev.knownFiles);
      if (Object.keys(nextKnown).length === Object.keys(prev.knownFiles).length) return prev;
      return { ...prev, knownFiles: nextKnown };
    });
  }, [exams]);

  const handleGoogleSignIn = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (!auth) {
      addToast('Cloud sync is not configured.');
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, googleProvider);
      } else if (code === 'auth/unauthorized-domain') {
        addToast('Add this domain in Firebase Auth → Settings → Authorized domains.');
      } else if (code === 'auth/operation-not-allowed') {
        addToast('Enable Google Sign-In in Firebase Console → Authentication → Sign-in method.');
      } else if (code !== 'auth/popup-closed-by-user') {
        addToast('Google sign-in failed. Please try again.');
      }
    }
  }, [addToast]);

  const handleGoogleSignOut = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    await signOut(auth);
    addToast('Signed out (viewing live exams in read-only mode).');
  }, [addToast]);

  const ensureCanEdit = useCallback((): boolean => {
    if (!isCloudSyncEnabled()) return true;
    if (isOwnerRef.current) return true;
    addToast(
      authUser
        ? `View-only account. Sign in with ${OWNER_EMAIL} to edit & sync live.`
        : 'Sign in with Google to save & sync edits across all devices.',
      {
        duration: 6000,
        actionLabel: 'Sign in',
        onAction: () => {
          void handleGoogleSignIn();
        }
      }
    );
    return false;
  }, [addToast, authUser, handleGoogleSignIn]);

  // Listen to Firebase Auth state & redirect results
  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) return;

    void getRedirectResult(auth).catch(() => {
      // Ignore empty redirect results
    });

    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      if (user && isOwnerUser(user)) {
        addToast('Live cloud sync enabled — edits sync to all devices instantly.', {
          duration: 3500
        });
      } else if (user && user.email) {
        addToast(`Signed in as ${user.email} (view-only mode).`);
      }
    });
    return () => unsub();
  }, [addToast]);

  // Real-time Cloud Firestore listener (sub-second sync across all devices)
  useEffect(() => {
    if (!isCloudSyncEnabled()) return;

    const unsub = subscribeToCloudExams(
      (cloudExams, meta) => {
        setCloudStatus('live');
        if (meta.empty) {
          if (!meta.fromCache) {
            cloudEmptyConfirmedRef.current = true;
            if (isOwnerRef.current && !cloudSeededRef.current) {
              cloudSeededRef.current = true;
              void syncFullExamListToCloud(examsRef.current).catch(() => {
                cloudSeededRef.current = false;
                addToast('Could not upload initial exams to cloud database.');
              });
            }
          }
          return;
        }
        cloudEmptyConfirmedRef.current = false;
        cloudSeededRef.current = true;
        examsRef.current = cloudExams;
        setExams(cloudExams);
        try {
          localStorage.setItem(DATA_REVISION_KEY, DATA_REVISION);
        } catch {
          // Ignore storage write errors
        }
      },
      () => {
        setCloudStatus('error');
      }
    );
    return () => {
      if (unsub) unsub();
    };
  }, [addToast]);

  // Auto-seed brand-new empty Firestore DB as soon as owner signs in
  useEffect(() => {
    if (
      !isCloudSyncEnabled() ||
      !isOwner ||
      cloudSeededRef.current ||
      !cloudEmptyConfirmedRef.current ||
      cloudStatus !== 'live'
    ) {
      return;
    }
    cloudSeededRef.current = true;
    void syncFullExamListToCloud(examsRef.current).catch(() => {
      cloudSeededRef.current = false;
    });
  }, [isOwner, cloudStatus]);

  // One-time surgical Firestore sync for BEL (ex-16) admit card without overwriting any other live edits
  useEffect(() => {
    if (!isCloudSyncEnabled() || !isOwner || cloudStatus !== 'live' || cloudEmptyConfirmedRef.current) {
      return;
    }
    const belCloud = exams.find((e) => e.id === 'ex-16');
    const belSeed = INITIAL_EXAMS.find((e) => e.id === 'ex-16');
    if (!belCloud || !belSeed || belCloud.callLetterUrl || belPatchAttemptedRef.current) return;
    belPatchAttemptedRef.current = true;
    const patched: Exam = {
      ...belCloud,
      stage: belSeed.stage,
      examDateText: belSeed.examDateText,
      startDate: belSeed.startDate,
      shiftTime: belSeed.shiftTime,
      centre: belSeed.centre,
      rollNumber: belSeed.rollNumber,
      admitCard: belSeed.admitCard,
      callLetterUrl: belSeed.callLetterUrl,
      notes: belSeed.notes
    };
    void upsertCloudExam(patched)
      .then(() => addToast('Synced BEL Probationary Engineer E-Admit Card to all devices!'))
      .catch(() => {
        belPatchAttemptedRef.current = false;
      });
  }, [isOwner, cloudStatus, exams, addToast]);

  // Persist Drive sync configuration
  useEffect(() => {
    saveDriveSyncConfig(driveConfig);
  }, [driveConfig]);

  // Update page icons when custom profile photo changes
  useEffect(() => {
    const iconHref = customPhoto || DEFAULT_ICON_PATH;
    const fav = document.getElementById('faviconLink') as HTMLLinkElement | null;
    const apple = document.getElementById('appleTouchIconLink') as HTMLLinkElement | null;
    if (fav) fav.href = iconHref;
    if (apple) apple.href = iconHref;
  }, [customPhoto]);

  // Listen for beforeinstallprompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Unified Escape key handler for all modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setExamModalOpen(false);
      setDeleteTargetId(null);
      setBackupOpen(false);
      setHomeScreenOpen(false);
      setDriveSyncOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const focusCalendarOnExam = useCallback((exam: Exam) => {
    if (exam.startDate && /^\d{4}-\d{2}-\d{2}$/.test(exam.startDate)) {
      const [y, m] = exam.startDate.split('-').map(Number);
      setCalendarYear(y);
      setCalendarMonth(m - 1);
      setSelectedCalDate(exam.startDate);
    }
  }, []);

  // Hourly / Manual Google Drive verification cycle
  const handleRunDriveCheck = useCallback(
    async (manual = false) => {
      if (checkingDriveRef.current) return;
      const cfg = driveConfigRef.current;
      const dir = localDirHandleRef.current;

      if (!manual && (!cfg.enabled || !isDriveSourceConfigured(cfg, dir))) {
        return;
      }

      checkingDriveRef.current = true;
      setIsCheckingDrive(true);
      try {
        const result = await runDriveVerificationCycle({
          config: cfg,
          exams: examsRef.current,
          localDirHandle: dir,
          saveLocalAttachmentFn: saveLocalAttachment
        });
        setDriveConfig(result.nextConfig);
        if (result.imported.length > 0) {
          const prevSnapshot = examsRef.current;
          setExams(result.nextExams);
          if (isCloudSyncEnabled() && isOwnerRef.current) {
            void syncFullExamListToCloud(result.nextExams, prevSnapshot).catch(() => {
              addToast('Drive update saved locally — cloud sync failed.');
            });
          }
          focusCalendarOnExam(result.imported[0].exam);
          const names = result.imported.map((item) => item.exam.name).join(', ');
          addToast(`Drive Sync: ${result.imported.length} new file(s) auto-added (${names})`, {
            duration: 6500
          });
          if (result.nextConfig.notifyOnNewFiles) {
            sendDriveSyncBrowserNotification(
              'Exam Command Center — New Drive File Added',
              `${result.imported.length} exam updated/added: ${names}`
            );
          }
        } else if (manual) {
          addToast(result.logEntry.summary);
        }
      } finally {
        checkingDriveRef.current = false;
        setIsCheckingDrive(false);
      }
    },
    [addToast, focusCalendarOnExam]
  );

  // Schedule 1-hour polling interval & tab wake-up verification
  useEffect(() => {
    const startupTimer = setTimeout(() => {
      if (isSyncDue(driveConfigRef.current)) {
        void handleRunDriveCheck(false);
      }
    }, 1500);

    const intervalId = setInterval(() => {
      setClockTick((t) => t + 1);
      if (isSyncDue(driveConfigRef.current)) {
        void handleRunDriveCheck(false);
      }
    }, 60_000);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isSyncDue(driveConfigRef.current)) {
        void handleRunDriveCheck(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearTimeout(startupTimer);
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [handleRunDriveCheck]);

  // Process dropped local files (PDF, Image, Text, HTML, JSON) with zero-form auto-detect & save
  const processDroppedExamFiles = useCallback(
    async (
      files: File[],
      autoSave = true
    ): Promise<ParsedExamExtraction | null> => {
      if (files.length === 0) return null;
      setIsParsingDrop(true);
      setParsingStatusText(`Reading ${files[0].name}...`);
      let lastParsed: ParsedExamExtraction | null = null;

      try {
        for (const file of files) {
          if (file.name.toLowerCase().endsWith('.json')) {
            const rawText = await file.text();
            try {
              if (!ensureCanEdit()) return null;
              const prevSnapshot = examsRef.current;
              const imported = parseImportedExamsJson(rawText);
              setExams(imported);
              if (isCloudSyncEnabled() && isOwnerRef.current) {
                void syncFullExamListToCloud(imported, prevSnapshot).catch(() => {
                  addToast('Imported locally — cloud sync failed.');
                });
              }
              addToast(`Imported ${imported.length} exams from ${file.name}`);
            } catch {
              addToast(`Could not parse JSON in ${file.name}`);
            }
            continue;
          }

          const buffer = await file.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          const parsed = await parseExamFile({
            bytes,
            fileName: file.name,
            mimeType: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : ''),
            geminiApiKey: driveConfigRef.current.geminiApiKey,
            onProgress: (msg) => setParsingStatusText(`${file.name}: ${msg}`)
          });
          lastParsed = parsed;

          const attachmentId = await saveLocalAttachment(
            bytes,
            file.name,
            file.type || 'application/octet-stream'
          );

          if (autoSave) {
            if (!ensureCanEdit()) return parsed;
            const previousSnapshot = examsRef.current;
            const merged = mergeOrAddParsedExam(previousSnapshot, parsed, {
              localFileId: attachmentId,
              localFileName: file.name,
              sourceLabel: `Dropped File: ${file.name}`
            });
            examsRef.current = merged.exams;
            setExams(merged.exams);
            if (isCloudSyncEnabled() && isOwnerRef.current) {
              void upsertCloudExam(merged.exam).catch(() => {
                addToast('Saved locally — cloud sync failed.');
              });
            }
            focusCalendarOnExam(merged.exam);

            const fieldSummary =
              parsed.detectedFields.length > 0
                ? `${parsed.detectedFields.length} fields (${parsed.detectedFields.slice(0, 4).join(', ')})`
                : 'basic details';

            addToast(
              `Auto-${merged.action === 'updated' ? 'updated' : 'added'} "${merged.exam.name}" — ${fieldSummary}`,
              {
                duration: 6500,
                undoLabel: 'Undo',
                onUndo: () => {
                  const currentSnapshot = examsRef.current;
                  setExams(previousSnapshot);
                  if (isCloudSyncEnabled() && isOwnerRef.current) {
                    void syncFullExamListToCloud(previousSnapshot, currentSnapshot).catch(() => {
                      addToast('Could not revert in cloud.');
                    });
                  }
                  addToast(`Reverted auto-import of "${merged.exam.name}"`);
                },
                actionLabel: 'Review',
                onAction: () => {
                  setEditingExamId(merged.exam.id);
                  setModalInitialDate(undefined);
                  setExamModalOpen(true);
                }
              }
            );
          }
        }
      } finally {
        setIsParsingDrop(false);
        setParsingStatusText('');
      }

      return lastParsed;
    },
    [addToast, focusCalendarOnExam]
  );

  // Global window drag & drop overlay listeners
  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Array.from(e.dataTransfer?.types ?? []).includes('Files');

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e) || examModalOpen || backupOpen || driveSyncOpen) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setGlobalDragActive(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e) || examModalOpen || backupOpen || driveSyncOpen) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setGlobalDragActive(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      dragDepthRef.current = 0;
      setGlobalDragActive(false);
      if (e.defaultPrevented || examModalOpen || backupOpen || driveSyncOpen) return;
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length === 0) return;
      e.preventDefault();
      void processDroppedExamFiles(files, true);
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [examModalOpen, backupOpen, driveSyncOpen, processDroppedExamFiles]);

  const filteredExams = useMemo(
    () => filterAndSortExams(exams, { search, statusFilter, categoryFilter, sort }),
    [exams, search, statusFilter, categoryFilter, sort]
  );

  const nextExam = useMemo(() => getNextSpotlightExam(exams), [exams]);
  const editingExam = useMemo(
    () => (editingExamId ? exams.find((e) => e.id === editingExamId) ?? null : null),
    [exams, editingExamId]
  );
  const deleteTargetExam = useMemo(
    () => (deleteTargetId ? exams.find((e) => e.id === deleteTargetId) ?? null : null),
    [exams, deleteTargetId]
  );

  const profilePhoto = customPhoto || DEFAULT_AVATAR_PATH;
  const appIconSrc = customPhoto || DEFAULT_ICON_PATH;

  const handleCopyText = useCallback(
    async (text: string) => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          addToast(`Copied: ${text}`);
          return;
        }
      } catch {
        // Fallback below
      }
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        addToast(`Copied: ${text}`);
      } catch {
        addToast('Could not copy automatically.');
      } finally {
        document.body.removeChild(ta);
      }
    },
    [addToast]
  );

  const handleInlineUpdate = (
    id: string,
    field: 'status' | 'result',
    value: ExamStatus | ResultStatus
  ) => {
    if (!ensureCanEdit()) return;
    const target = exams.find((e) => e.id === id);
    if (!target) return;
    const updated: Exam = { ...target, [field]: value };
    setExams((prev) => prev.map((item) => (item.id === id ? updated : item)));
    if (isCloudSyncEnabled() && isOwnerRef.current) {
      void upsertCloudExam(updated).catch(() => {
        addToast(`Failed to sync ${target.name} to cloud.`);
      });
    }
    addToast(`Synced ${target.name}`);
  };

  const handleSaveExam = (saved: Exam) => {
    if (!ensureCanEdit()) return;
    setExams((prev) => {
      const exists = prev.some((item) => item.id === saved.id);
      if (exists) {
        return prev.map((item) => (item.id === saved.id ? saved : item));
      }
      return [...prev, saved];
    });
    if (isCloudSyncEnabled() && isOwnerRef.current) {
      void upsertCloudExam(saved).catch(() => {
        addToast(`Failed to sync "${saved.name}" to cloud.`);
      });
    }
    focusCalendarOnExam(saved);
    setExamModalOpen(false);
    addToast(editingExamId ? `Updated "${saved.name}"` : `Added "${saved.name}"`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTargetId) return;
    if (!ensureCanEdit()) {
      setDeleteTargetId(null);
      return;
    }
    const idx = exams.findIndex((e) => e.id === deleteTargetId);
    if (idx === -1) {
      setDeleteTargetId(null);
      return;
    }
    const removed = exams[idx];
    setExams((prev) => prev.filter((e) => e.id !== deleteTargetId));
    setDeleteTargetId(null);
    if (isCloudSyncEnabled() && isOwnerRef.current) {
      void deleteCloudExam(removed.id).catch(() => {
        addToast(`Failed to delete "${removed.name}" in cloud.`);
      });
    }
    addToast(`Deleted "${removed.name}"`, {
      duration: 5000,
      undoLabel: 'Undo',
      onUndo: () => {
        setExams((prev) => {
          const copy = [...prev];
          copy.splice(Math.min(idx, copy.length), 0, removed);
          return copy;
        });
        if (isCloudSyncEnabled() && isOwnerRef.current) {
          void upsertCloudExam(removed).catch(() => {
            addToast(`Failed to restore "${removed.name}" in cloud.`);
          });
        }
        addToast(`Restored "${removed.name}"`);
      }
    });
  };

  const handlePickLocalDirectory = async () => {
    const picker = (window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandleLike>;
    }).showDirectoryPicker;
    if (!picker) {
      addToast('Local folder picker requires Chrome or Edge on desktop.');
      return;
    }
    try {
      const handle = await picker({ mode: 'read' });
      setLocalDirHandle(handle);
      localDirHandleRef.current = handle;
      setDriveConfig((prev) => ({ ...prev, mode: 'local_folder', lastError: null }));
      addToast(`Linked folder "${handle.name}" — verifying files...`);
      setTimeout(() => void handleRunDriveCheck(true), 120);
    } catch {
      // Cancelled by user
    }
  };

  const handleAuthorizeGoogleOAuth = (clientId: string) => {
    const trimmed = clientId.trim();
    if (!trimmed) {
      addToast('Enter your Google OAuth Client ID first.');
      return;
    }

    const triggerTokenClient = () => {
      const googleObj = (window as unknown as {
        google?: {
          accounts?: {
            oauth2?: {
              initTokenClient: (cfg: {
                client_id: string;
                scope: string;
                callback: (resp: { access_token?: string; expires_in?: number; error?: string }) => void;
              }) => { requestAccessToken: () => void };
            };
          };
        };
      }).google;

      const initTokenClient = googleObj?.accounts?.oauth2?.initTokenClient;
      if (!initTokenClient) {
        addToast('Google Identity library did not initialize.');
        return;
      }

      const client = initTokenClient({
        client_id: trimmed,
        scope: 'https://www.googleapis.com/auth/drive.readonly',
        callback: (resp) => {
          if (resp.error || !resp.access_token) {
            addToast(`Google Sign-In error: ${resp.error || 'Cancelled'}`);
            return;
          }
          const expiresInSec = Number(resp.expires_in || 3600);
          setDriveConfig((prev) => ({
            ...prev,
            mode: 'oauth',
            oauthClientId: trimmed,
            oauthAccessToken: resp.access_token || '',
            oauthExpiresAt: Date.now() + expiresInSec * 1000,
            lastError: null
          }));
          addToast('Google Drive connected! Checking folders now...');
          setTimeout(() => void handleRunDriveCheck(true), 120);
        }
      });
      client.requestAccessToken();
    };

    const existingScript = document.getElementById('google-gsi-client');
    if (existingScript) {
      triggerTokenClient();
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-client';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = triggerTokenClient;
    script.onerror = () => addToast('Could not load Google Sign-In script.');
    document.head.appendChild(script);
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setCategoryFilter('All');
  };

  const handlePhotoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressed = canvas.toDataURL('image/jpeg', 0.86);
        try {
          localStorage.setItem(PHOTO_STORAGE_KEY, compressed);
        } catch {
          // Ignore quota errors
        }
        setCustomPhoto(compressed);
        addToast('Profile picture & app icon updated!');
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleResetPhoto = () => {
    try {
      localStorage.removeItem(PHOTO_STORAGE_KEY);
    } catch {
      // Ignore errors
    }
    setCustomPhoto(null);
    addToast('Restored your Google Drive photo.');
  };

  const handleInstallPWA = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      addToast('Exam Center installed to your device!');
      setDeferredPrompt(null);
    }
  };

  const handleDownloadStandalone = async () => {
    const [avatarDataUrl, backdropDataUrl, iconDataUrl] = await Promise.all([
      fetchAssetAsDataUrl(profilePhoto),
      fetchAssetAsDataUrl(DEFAULT_BACKDROP_PATH),
      fetchAssetAsDataUrl(appIconSrc)
    ]);
    const html = buildStandaloneHtml({
      exams,
      avatarDataUrl,
      backdropDataUrl,
      iconDataUrl
    });
    downloadBlob(html, 'exam_tracker.html', 'text/html;charset=utf-8;');
    addToast('Downloaded exam_tracker.html with your latest edits.');
  };

  const handleExportCSV = () => {
    downloadBlob(buildExamsCSV(exams), 'yashwanth_exam_command_center.csv', 'text/csv;charset=utf-8;');
    addToast('Exported CSV with Drive links.');
  };

  const handleExportJSON = () => {
    downloadBlob(
      JSON.stringify(exams, null, 2),
      'yashwanth_exam_command_center_backup.json',
      'application/json'
    );
    addToast('Downloaded JSON backup.');
  };

  const handleImportJSONFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = ev.target?.result;
        if (typeof text !== 'string') throw new Error('Invalid file');
        if (!ensureCanEdit()) return;
        const prevSnapshot = examsRef.current;
        const imported = parseImportedExamsJson(text);
        setExams(imported);
        if (isCloudSyncEnabled() && isOwnerRef.current) {
          void syncFullExamListToCloud(imported, prevSnapshot).catch(() => {
            addToast('Imported locally — cloud sync failed.');
          });
        }
        setBackupOpen(false);
        addToast(`Imported ${imported.length} exams successfully.`);
      } catch {
        addToast('Invalid JSON file. Please select a valid backup.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetDefaults = () => {
    if (!ensureCanEdit()) return;
    const prevSnapshot = examsRef.current;
    const fresh = structuredClone(INITIAL_EXAMS);
    setExams(fresh);
    if (isCloudSyncEnabled() && isOwnerRef.current) {
      void syncFullExamListToCloud(fresh, prevSnapshot).catch(() => {
        addToast('Reset locally — cloud sync failed.');
      });
    }
    try {
      localStorage.setItem(DATA_REVISION_KEY, DATA_REVISION);
    } catch {
      // Ignore storage write errors
    }
    const cal = getInitialCalendarState(fresh);
    setCalendarYear(cal.year);
    setCalendarMonth(cal.month);
    setSelectedCalDate(cal.selectedDate);
    setBackupOpen(false);
    addToast(`Restored synced Drive dossier (${fresh.length} exams).`);
  };

  return (
    <>
      <div className="cinematic-backdrop" aria-hidden="true" />

      {/* Fullscreen Global Drag & Drop Overlay */}
      {globalDragActive && (
        <div
          id="globalDropOverlay"
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-md flex items-center justify-center p-6 pointer-events-none"
        >
          <div className="max-w-lg w-full rounded-3xl border-2 border-dashed border-amber-400 bg-white/95 shadow-2xl p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl royal-btn-primary flex items-center justify-center mx-auto">
              <Upload className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 flex items-center justify-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>Drop Exam Document Anywhere</span>
            </h2>
            <p className="text-sm text-slate-600">
              Release to auto-detect Exam Name, Stage, Date, Shift, Venue, Reg No. &amp; Roll No. — no form needed.
            </p>
          </div>
        </div>
      )}

      <Header
        profilePhoto={profilePhoto}
        driveConfig={driveConfig}
        localDirHandle={localDirHandle}
        isCheckingDrive={isCheckingDrive}
        cloudStatus={cloudStatus}
        authEmail={authUser?.email ?? null}
        isOwner={isOwner}
        onSignIn={() => void handleGoogleSignIn()}
        onSignOut={() => void handleGoogleSignOut()}
        onChangePhoto={() => photoInputRef.current?.click()}
        onOpenDriveSync={() => setDriveSyncOpen(true)}
        onOpenHomeScreen={() => setHomeScreenOpen(true)}
        onOpenBackup={() => setBackupOpen(true)}
        onAddExam={() => {
          setEditingExamId(null);
          setModalInitialDate(undefined);
          setExamModalOpen(true);
        }}
      />

      <main className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 py-3.5 sm:py-5 space-y-3.5 sm:space-y-4">
        <SpotlightHero
          nextExam={nextExam}
          profilePhoto={profilePhoto}
          onChangePhoto={() => photoInputRef.current?.click()}
          onEditExam={(id) => {
            setEditingExamId(id);
            setModalInitialDate(undefined);
            setExamModalOpen(true);
          }}
          onAddExam={() => {
            setEditingExamId(null);
            setModalInitialDate(undefined);
            setExamModalOpen(true);
          }}
        />

        <KpiGrid
          exams={exams}
          activeStatusFilter={statusFilter}
          onSelectFilter={setStatusFilter}
        />

        <CommandBar
          search={search}
          onSearchChange={setSearch}
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
          sort={sort}
          onSortChange={setSort}
          view={view}
          onViewChange={setView}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          filteredCount={filteredExams.length}
          totalCount={exams.length}
        />

        <div className="flex items-center justify-between gap-2 px-0.5 pt-1">
          <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
            {statusFilter === 'Upcoming'
              ? `Upcoming Exams (${filteredExams.length})`
              : statusFilter === 'All'
                ? `All Exams (${filteredExams.length})`
                : `${statusFilter === 'HasCallLetter' ? 'Has Call Letter' : statusFilter} (${filteredExams.length})`}
          </h2>
          {statusFilter === 'Upcoming' ? (
            <button
              type="button"
              onClick={() => setStatusFilter('All')}
              className="text-xs font-semibold text-blue-800 hover:text-blue-950 underline underline-offset-2 cursor-pointer"
            >
              Show all {exams.length} →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStatusFilter('Upcoming')}
              className="text-xs font-semibold text-orange-700 hover:text-orange-900 underline underline-offset-2 cursor-pointer"
            >
              ← Back to Upcoming
            </button>
          )}
        </div>

        <section id="mainContent" aria-live="polite">
          {view === 'calendar' && (
            <CalendarView
              exams={filteredExams}
              allExams={exams}
              year={calendarYear}
              month={calendarMonth}
              selectedDate={selectedCalDate}
              onSelectDate={setSelectedCalDate}
              onChangeMonth={(y, m, selectFirstExamDate) => {
                setCalendarYear(y);
                setCalendarMonth(m);
                if (selectFirstExamDate) {
                  const prefix = `${y}-${String(m + 1).padStart(2, '0')}`;
                  const first = filteredExams
                    .filter((ex) => ex.startDate && ex.startDate.startsWith(prefix))
                    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
                  if (first) setSelectedCalDate(first.startDate);
                }
              }}
              onJumpToNextExam={() => {
                const target = getNextSpotlightExam(exams);
                if (target) {
                  const [ny, nm] = target.startDate.split('-').map(Number);
                  setCalendarYear(ny);
                  setCalendarMonth(nm - 1);
                  setSelectedCalDate(target.startDate);
                } else {
                  const now = new Date();
                  setCalendarYear(now.getFullYear());
                  setCalendarMonth(now.getMonth());
                  setSelectedCalDate(getTodayISO(now));
                }
              }}
              onJumpToToday={() => {
                const now = new Date();
                setCalendarYear(now.getFullYear());
                setCalendarMonth(now.getMonth());
                setSelectedCalDate(getTodayISO(now));
              }}
              onEditExam={(id) => {
                setEditingExamId(id);
                setModalInitialDate(undefined);
                setExamModalOpen(true);
              }}
              onAddExamOnDate={(iso) => {
                setEditingExamId(null);
                setModalInitialDate(iso);
                setExamModalOpen(true);
              }}
              onCopyText={handleCopyText}
            />
          )}

          {view === 'cards' && (
            <CardsView
              exams={filteredExams}
              onInlineUpdate={handleInlineUpdate}
              onEditExam={(id) => {
                setEditingExamId(id);
                setModalInitialDate(undefined);
                setExamModalOpen(true);
              }}
              onDeleteExam={(id) => setDeleteTargetId(id)}
              onCopyText={handleCopyText}
              onResetFilters={handleResetFilters}
            />
          )}

          {view === 'table' && (
            <TableView
              exams={filteredExams}
              onInlineUpdate={handleInlineUpdate}
              onEditExam={(id) => {
                setEditingExamId(id);
                setModalInitialDate(undefined);
                setExamModalOpen(true);
              }}
              onDeleteExam={(id) => setDeleteTargetId(id)}
              onCopyText={handleCopyText}
              onResetFilters={handleResetFilters}
            />
          )}

          {view === 'timeline' && (
            <TimelineView
              exams={filteredExams}
              onEditExam={(id) => {
                setEditingExamId(id);
                setModalInitialDate(undefined);
                setExamModalOpen(true);
              }}
              onDeleteExam={(id) => setDeleteTargetId(id)}
              onResetFilters={handleResetFilters}
            />
          )}

          {view === 'vault' && <VaultView exams={filteredExams} onResetFilters={handleResetFilters} />}
        </section>

        <div className="pt-2 space-y-3">
          <div className="px-0.5 text-[11px] font-semibold uppercase tracking-widest text-slate-700">
            Tools, Auto-Detect Upload &amp; Drive Links
          </div>
          <QuickDropBanner
            isParsingDrop={isParsingDrop}
            parsingStatusText={parsingStatusText}
            onDropFiles={(files) => void processDroppedExamFiles(files, true)}
            driveConfig={driveConfig}
            localDirHandle={localDirHandle}
            isCheckingDrive={isCheckingDrive}
            onCheckDriveNow={() => void handleRunDriveCheck(true)}
            onOpenDriveSyncModal={() => setDriveSyncOpen(true)}
          />
          <QuickLinksHub />
        </div>
      </main>

      <ExamModal
        isOpen={examModalOpen}
        editingExam={editingExam}
        initialStartDate={modalInitialDate}
        onAutoDetectDropFile={async (file, autoSaveImmediately) => {
          const parsed = await processDroppedExamFiles([file], autoSaveImmediately);
          if (autoSaveImmediately) setExamModalOpen(false);
          return parsed;
        }}
        onClose={() => setExamModalOpen(false)}
        onSave={handleSaveExam}
      />

      <DeleteModal
        targetExam={deleteTargetExam}
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
      />

      <BackupModal
        isOpen={backupOpen}
        onClose={() => setBackupOpen(false)}
        onExportCSV={handleExportCSV}
        onExportJSON={handleExportJSON}
        onImportJSONFile={handleImportJSONFile}
        onResetDefaults={handleResetDefaults}
      />

      <HomeScreenModal
        isOpen={homeScreenOpen}
        iconSrc={appIconSrc}
        canInstallPWA={Boolean(deferredPrompt)}
        onInstallPWA={handleInstallPWA}
        onDownloadStandalone={handleDownloadStandalone}
        onChangePhoto={() => photoInputRef.current?.click()}
        onResetPhoto={handleResetPhoto}
        onClose={() => setHomeScreenOpen(false)}
      />

      <DriveSyncModal
        isOpen={driveSyncOpen}
        config={driveConfig}
        localDirHandle={localDirHandle}
        isChecking={isCheckingDrive}
        onUpdateConfig={(updater) => setDriveConfig((prev) => updater(prev))}
        onPickLocalDirectory={() => void handlePickLocalDirectory()}
        onAuthorizeGoogleOAuth={handleAuthorizeGoogleOAuth}
        onCheckNow={() => void handleRunDriveCheck(true)}
        onCopyText={handleCopyText}
        onClose={() => setDriveSyncOpen(false)}
      />

      <input
        ref={photoInputRef}
        id="profilePhotoInput"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            handlePhotoUpload(file);
            e.target.value = '';
          }
        }}
      />

      <div id="toastContainer" className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="bg-white/95 backdrop-blur-md text-slate-900 text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-2xl flex items-center justify-between gap-3 border border-blue-300/70"
          >
            <span>{toast.message}</span>
            <div className="flex items-center gap-2 shrink-0">
              {toast.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction?.();
                    setToasts((prev) => prev.filter((t) => t.id !== toast.id));
                  }}
                  className="font-semibold text-blue-700 hover:text-blue-800 underline cursor-pointer"
                >
                  {toast.actionLabel || 'Review'}
                </button>
              )}
              {toast.onUndo && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onUndo?.();
                    setToasts((prev) => prev.filter((t) => t.id !== toast.id));
                  }}
                  className="font-semibold text-orange-700 hover:text-orange-800 underline cursor-pointer"
                >
                  {toast.undoLabel || 'Undo'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default App;
