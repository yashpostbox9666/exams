import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Unsubscribe
} from 'firebase/firestore';
import type { AdmitCardStatus, Exam, ExamCategory, ExamStatus, ResultStatus } from '../types/exam';
import { getFirebaseDb } from '../lib/firebase';
import { isSafeUrl } from './examHelpers';

const VALID_CATEGORIES: ExamCategory[] = [
  'Banking & Insurance',
  'Engineering / PSU',
  'SSC & Railways',
  'UPSC & Central',
  'Other'
];

const VALID_ADMIT: AdmitCardStatus[] = ['Not Released', 'Available', 'Downloaded', 'N/A'];
const VALID_STATUS: ExamStatus[] = ['Upcoming', 'Applied', 'Completed', 'Skipped'];
const VALID_RESULT: ResultStatus[] = ['Pending', 'Awaited', 'Qualified', 'Selected', 'Not Qualified'];

const clampStr = (val: unknown, max: number): string => {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, max);
};

const safeCloudUrl = (val: unknown): string => {
  const s = clampStr(val, 1000);
  if (!s) return '';
  return isSafeUrl(s) ? s : '';
};

const sanitizeExamId = (id: string): string => {
  const cleaned = id.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  return cleaned || `ex-${Date.now()}`;
};

export function sanitizeExamForFirestore(exam: Exam): Record<string, unknown> {
  const id = sanitizeExamId(exam.id);
  const startDateRaw = clampStr(exam.startDate, 20);
  const startDate = /^\d{4}-\d{2}-\d{2}$/.test(startDateRaw) ? startDateRaw : '';

  const payload: Record<string, unknown> = {
    id,
    name: clampStr(exam.name, 200) || 'Untitled Exam',
    category: VALID_CATEGORIES.includes(exam.category) ? exam.category : 'Other',
    stage: clampStr(exam.stage, 300),
    examDateText: clampStr(exam.examDateText, 150),
    startDate,
    shiftTime: clampStr(exam.shiftTime, 200),
    centre: clampStr(exam.centre, 500),
    regNumber: clampStr(exam.regNumber, 120),
    rollNumber: clampStr(exam.rollNumber, 120),
    admitCard: VALID_ADMIT.includes(exam.admitCard) ? exam.admitCard : 'Not Released',
    status: VALID_STATUS.includes(exam.status) ? exam.status : 'Upcoming',
    expectedResultDate: clampStr(exam.expectedResultDate, 120),
    result: VALID_RESULT.includes(exam.result) ? exam.result : 'Pending',
    applicationUrl: safeCloudUrl(exam.applicationUrl),
    callLetterUrl: safeCloudUrl(exam.callLetterUrl),
    notes: clampStr(exam.notes, 2000),
    updatedAt: serverTimestamp()
  };

  if (exam.admitCardPortalUrl) {
    const portal = safeCloudUrl(exam.admitCardPortalUrl);
    if (portal) payload.admitCardPortalUrl = portal;
  }
  if (exam.admitCardPortalLabel) {
    payload.admitCardPortalLabel = clampStr(exam.admitCardPortalLabel, 300);
  }
  if (exam.localAppFileId) payload.localAppFileId = clampStr(exam.localAppFileId, 300);
  if (exam.localAppFileName) payload.localAppFileName = clampStr(exam.localAppFileName, 300);
  if (exam.localCallLetterFileId) {
    payload.localCallLetterFileId = clampStr(exam.localCallLetterFileId, 300);
  }
  if (exam.localCallLetterFileName) {
    payload.localCallLetterFileName = clampStr(exam.localCallLetterFileName, 300);
  }
  if (exam.autoDetectedSource) {
    payload.autoDetectedSource = clampStr(exam.autoDetectedSource, 300);
  }

  return payload;
}

export interface CloudSnapshotMeta {
  fromCache: boolean;
  empty: boolean;
}

export function subscribeToCloudExams(
  onData: (exams: Exam[], meta: CloudSnapshotMeta) => void,
  onError: (err: Error) => void
): Unsubscribe | null {
  const db = getFirebaseDb();
  if (!db) return null;

  const colRef = collection(db, 'exams');
  return onSnapshot(
    colRef,
    { includeMetadataChanges: false },
    (snapshot) => {
      const list: Exam[] = snapshot.docs.map((d) => {
        const data = d.data() as Partial<Exam> & { updatedAt?: unknown };
        const { updatedAt: _ignored, ...rest } = data;
        return {
          ...(rest as Exam),
          id: d.id
        };
      });
      onData(list, { fromCache: snapshot.metadata.fromCache, empty: snapshot.empty });
    },
    (err) => {
      onError(err);
    }
  );
}

export async function upsertCloudExam(exam: Exam): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const payload = sanitizeExamForFirestore(exam);
  await setDoc(doc(db, 'exams', payload.id as string), payload);
}

export async function deleteCloudExam(examId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await deleteDoc(doc(db, 'exams', sanitizeExamId(examId)));
}

export async function syncFullExamListToCloud(
  nextExams: Exam[],
  previousExams: Exam[] = []
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  const nextIds = new Set(nextExams.map((e) => sanitizeExamId(e.id)));
  const removedIds = previousExams
    .map((e) => sanitizeExamId(e.id))
    .filter((id) => !nextIds.has(id));

  const batch = writeBatch(db);
  for (const exam of nextExams) {
    const payload = sanitizeExamForFirestore(exam);
    batch.set(doc(db, 'exams', payload.id as string), payload);
  }
  for (const id of removedIds) {
    batch.delete(doc(db, 'exams', id));
  }
  await batch.commit();
}
