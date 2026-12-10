import type {
  AdmitCardStatus,
  Exam,
  ExamCategory,
  ExamStatus,
  ResultStatus,
  SortOption,
  StatusFilter
} from '../types/exam';

export function isSafeUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

export function getTodayISO(referenceDate: Date = new Date()): string {
  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDaysUntil(dateStr: string, todayIso: string = getTodayISO()): number | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const today = new Date(`${todayIso}T00:00:00`);
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatMonthGroup(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return 'Dates TBA';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return 'Dates TBA';
  return dt.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function formatDateNice(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

export function formatExamDateInputLabel(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return '';
  const monthDayYear = dt.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'long' });
  return `${monthDayYear} (${weekday})`;
}

export function statusBadgeClass(status: ExamStatus | string): string {
  switch (status) {
    case 'Upcoming':
      return 'bg-orange-500/12 text-orange-700 border-orange-400/35';
    case 'Applied':
      return 'bg-blue-500/12 text-blue-700 border-blue-400/35';
    case 'Completed':
      return 'bg-emerald-500/12 text-emerald-700 border-emerald-500/30';
    case 'Skipped':
      return 'bg-slate-200/80 text-slate-700 border-slate-300';
    default:
      return 'bg-white/45 backdrop-blur-md text-slate-700 border-slate-300/85';
  }
}

export function resultBadgeClass(result: ResultStatus | string): string {
  switch (result) {
    case 'Qualified':
    case 'Selected':
      return 'bg-emerald-500/12 text-emerald-700 border-emerald-500/35';
    case 'Not Qualified':
      return 'bg-rose-500/12 text-rose-700 border-rose-400/40';
    case 'Awaited':
      return 'bg-sky-500/12 text-sky-700 border-sky-400/40';
    default:
      return 'bg-white/85 text-slate-600 border-slate-300/85';
  }
}

export function admitCardBadgeClass(ac: AdmitCardStatus | string): string {
  switch (ac) {
    case 'Downloaded':
      return 'bg-emerald-50/90 text-emerald-700 border-emerald-500/25';
    case 'Available':
      return 'bg-orange-500/12 text-orange-700 border-orange-400/35';
    case 'Not Released':
      return 'bg-white/80 text-slate-600 border-slate-300/80';
    default:
      return 'bg-white/70 text-slate-500 border-slate-200/85';
  }
}

export function categoryDotColor(cat: ExamCategory | string): string {
  switch (cat) {
    case 'Banking & Insurance':
      return 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.7)]';
    case 'Engineering / PSU':
      return 'bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.7)]';
    case 'SSC & Railways':
      return 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]';
    case 'UPSC & Central':
      return 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.7)]';
    default:
      return 'bg-slate-400';
  }
}

export function getNextSpotlightExam(exams: Exam[], todayIso: string = getTodayISO()): Exam | null {
  const candidates = exams
    .filter(
      (e) =>
        (e.status === 'Upcoming' || e.status === 'Applied') &&
        Boolean(e.startDate) &&
        e.startDate >= todayIso
    )
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  return candidates[0] ?? null;
}

export function getInitialCalendarState(
  exams: Exam[],
  todayIso: string = getTodayISO()
): { year: number; month: number; selectedDate: string } {
  const next = getNextSpotlightExam(exams, todayIso);
  if (next && /^\d{4}-\d{2}-\d{2}$/.test(next.startDate)) {
    const [y, m] = next.startDate.split('-').map(Number);
    return { year: y, month: m - 1, selectedDate: next.startDate };
  }
  const [y, m] = todayIso.split('-').map(Number);
  return { year: y, month: m - 1, selectedDate: todayIso };
}

export interface ExamFilterParams {
  search: string;
  statusFilter: StatusFilter;
  categoryFilter: ExamCategory | 'All';
  sort: SortOption;
}

export function filterAndSortExams(exams: Exam[], params: ExamFilterParams): Exam[] {
  const q = params.search.trim().toLowerCase();
  const filtered = exams.filter((ex) => {
    if (params.categoryFilter !== 'All' && ex.category !== params.categoryFilter) return false;

    if (params.statusFilter === 'Upcoming') {
      if (ex.status !== 'Upcoming' && ex.status !== 'Applied') return false;
    } else if (params.statusFilter === 'Completed') {
      if (ex.status !== 'Completed') return false;
    } else if (params.statusFilter === 'Awaited') {
      if (ex.result !== 'Awaited') return false;
    } else if (params.statusFilter === 'HasCallLetter') {
      if (!isSafeUrl(ex.callLetterUrl) && !ex.localCallLetterFileId) return false;
    } else if (params.statusFilter === 'Qualified') {
      if (ex.result !== 'Qualified' && ex.result !== 'Selected') return false;
    } else if (params.statusFilter === 'Not Qualified') {
      if (ex.result !== 'Not Qualified') return false;
    }

    if (q) {
      const haystack = [
        ex.name,
        ex.stage,
        ex.category,
        ex.centre,
        ex.regNumber,
        ex.rollNumber,
        ex.examDateText,
        ex.shiftTime,
        ex.expectedResultDate,
        ex.status,
        ex.result,
        ex.notes
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  const statusOrder: Record<ExamStatus, number> = {
    Upcoming: 1,
    Applied: 2,
    Completed: 3,
    Skipped: 4
  };

  return [...filtered].sort((a, b) => {
    if (params.sort === 'nameAsc') return a.name.localeCompare(b.name);
    if (params.sort === 'status') {
      const diff = (statusOrder[a.status] || 9) - (statusOrder[b.status] || 9);
      if (diff !== 0) return diff;
    }
    if (params.sort === 'dateDesc') {
      const daDesc = a.startDate || '0000-01-01';
      const dbDesc = b.startDate || '0000-01-01';
      return dbDesc.localeCompare(daDesc);
    }
    const da = a.startDate || '9999-12-31';
    const db = b.startDate || '9999-12-31';
    return da.localeCompare(db);
  });
}

export function computeExamKPIs(exams: Exam[]) {
  return {
    total: exams.length,
    upcoming: exams.filter((e) => e.status === 'Upcoming' || e.status === 'Applied').length,
    awaited: exams.filter((e) => e.result === 'Awaited').length,
    completed: exams.filter((e) => e.status === 'Completed').length,
    qualified: exams.filter((e) => e.result === 'Qualified' || e.result === 'Selected').length,
    appCount: exams.filter((e) => isSafeUrl(e.applicationUrl) || Boolean(e.localAppFileId)).length,
    callLetterCount: exams.filter((e) => isSafeUrl(e.callLetterUrl) || Boolean(e.localCallLetterFileId)).length
  };
}

export function buildExamsCSV(exams: Exam[]): string {
  const headers = [
    'Exam',
    'Category',
    'Stage',
    'Exam Date(s)',
    'Start Date',
    'Shift / Time',
    'Exam Centre',
    'Registration No.',
    'Roll No.',
    'Admit Card',
    'Status',
    'Expected Result Date',
    'Result',
    'Application PDF',
    'Call Letter PDF',
    'Notes'
  ];
  const csvEscape = (val: string | undefined) => `"${String(val || '').replace(/"/g, '""')}"`;
  const rows = exams.map((e) =>
    [
      e.name,
      e.category,
      e.stage,
      e.examDateText,
      e.startDate,
      e.shiftTime,
      e.centre,
      e.regNumber,
      e.rollNumber,
      e.admitCard,
      e.status,
      e.expectedResultDate,
      e.result,
      e.applicationUrl,
      e.callLetterUrl,
      e.notes
    ]
      .map(csvEscape)
      .join(',')
  );
  return [headers.map(csvEscape).join(','), ...rows].join('\n');
}

const VALID_CATEGORIES: ExamCategory[] = [
  'Banking & Insurance',
  'Engineering / PSU',
  'SSC & Railways',
  'UPSC & Central',
  'Other'
];
const VALID_STATUSES: ExamStatus[] = ['Upcoming', 'Applied', 'Completed', 'Skipped'];
const VALID_ADMIT_CARDS: AdmitCardStatus[] = ['Not Released', 'Available', 'Downloaded', 'N/A'];
const VALID_RESULTS: ResultStatus[] = ['Pending', 'Awaited', 'Qualified', 'Selected', 'Not Qualified'];

export function parseImportedExamsJson(rawJson: string): Exam[] {
  const parsed: unknown = JSON.parse(rawJson);
  if (!Array.isArray(parsed)) {
    throw new Error('Invalid JSON format: expected an array of exams.');
  }

  return parsed.map((rawItem, idx) => {
    const item = (rawItem && typeof rawItem === 'object' ? rawItem : {}) as Record<string, unknown>;
    const str = (key: string, fallback = '') => (typeof item[key] === 'string' ? item[key] : fallback);
    const category = VALID_CATEGORIES.includes(item.category as ExamCategory)
      ? (item.category as ExamCategory)
      : 'Other';
    const status = VALID_STATUSES.includes(item.status as ExamStatus)
      ? (item.status as ExamStatus)
      : 'Applied';
    const admitCard = VALID_ADMIT_CARDS.includes(item.admitCard as AdmitCardStatus)
      ? (item.admitCard as AdmitCardStatus)
      : 'Not Released';
    const result = VALID_RESULTS.includes(item.result as ResultStatus)
      ? (item.result as ResultStatus)
      : 'Pending';

    return {
      id: str('id') || `ex-imp-${Date.now()}-${idx}`,
      name: str('name', 'Untitled Exam').trim() || 'Untitled Exam',
      category,
      stage: str('stage'),
      examDateText: str('examDateText'),
      startDate: str('startDate'),
      shiftTime: str('shiftTime'),
      centre: str('centre'),
      regNumber: str('regNumber'),
      rollNumber: str('rollNumber'),
      admitCard,
      status,
      expectedResultDate: str('expectedResultDate'),
      result,
      applicationUrl: isSafeUrl(str('applicationUrl')) ? str('applicationUrl').trim() : '',
      callLetterUrl: isSafeUrl(str('callLetterUrl')) ? str('callLetterUrl').trim() : '',
      notes: str('notes')
    };
  });
}
