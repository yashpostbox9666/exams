import { describe, expect, it } from 'vitest';
import { INITIAL_EXAMS } from '../data/exams';
import {
  buildExamsCSV,
  computeExamKPIs,
  filterAndSortExams,
  formatExamDateInputLabel,
  getDaysUntil,
  getInitialCalendarState,
  getNextSpotlightExam,
  isSafeUrl,
  parseImportedExamsJson
} from './examHelpers';
import { buildStandaloneHtml } from './standaloneExport';

describe('examHelpers', () => {
  it('validates only http/https URLs', () => {
    expect(isSafeUrl('https://drive.google.com/file/d/abc/view')).toBe(true);
    expect(isSafeUrl('http://localhost:4173')).toBe(true);
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('')).toBe(false);
  });

  it('computes countdown days accurately', () => {
    expect(getDaysUntil('2026-12-12', '2026-12-09')).toBe(3);
    expect(getDaysUntil('2026-12-09', '2026-12-09')).toBe(0);
    expect(getDaysUntil('2026-12-01', '2026-12-09')).toBe(-8);
    expect(getDaysUntil('', '2026-12-09')).toBeNull();
  });

  it('picks nearest upcoming exam for spotlight and initial calendar month', () => {
    const next = getNextSpotlightExam(INITIAL_EXAMS, '2026-12-09');
    expect(next?.id).toBe('ex-14');
    expect(next?.name).toBe('IBPS RRB Office Assistant');

    const cal = getInitialCalendarState(INITIAL_EXAMS, '2026-12-09');
    expect(cal).toEqual({ year: 2026, month: 11, selectedDate: '2026-12-12' });

    const cal2027 = getInitialCalendarState(INITIAL_EXAMS, '2027-01-20');
    expect(cal2027).toEqual({ year: 2027, month: 1, selectedDate: '2027-02-06' });
  });

  it('formats YYYY-MM-DD into readable examDateText', () => {
    expect(formatExamDateInputLabel('2026-12-12')).toBe('December 12, 2026 (Saturday)');
    expect(formatExamDateInputLabel('')).toBe('');
  });

  it('filters and sorts exams across status, category, and search query', () => {
    const upcomingOnly = filterAndSortExams(INITIAL_EXAMS, {
      search: '',
      statusFilter: 'Upcoming',
      categoryFilter: 'All',
      sort: 'dateAsc'
    });
    expect(upcomingOnly.every((e) => e.status === 'Upcoming' || e.status === 'Applied')).toBe(true);
    expect(upcomingOnly[0].startDate).toBe('2026-12-12');

    const gateSearch = filterAndSortExams(INITIAL_EXAMS, {
      search: 'M144C72',
      statusFilter: 'All',
      categoryFilter: 'Engineering / PSU',
      sort: 'nameAsc'
    });
    expect(gateSearch).toHaveLength(1);
    expect(gateSearch[0].name).toBe('GATE EC Paper 2027');
  });

  it('computes KPI totals matching the 23 synced exams', () => {
    const kpi = computeExamKPIs(INITIAL_EXAMS);
    expect(kpi.total).toBe(23);
    expect(kpi.completed).toBe(13);
    expect(kpi.upcoming).toBe(10);
    expect(kpi.awaited).toBe(6);
    expect(kpi.appCount).toBe(22);
    expect(kpi.callLetterCount).toBe(15);
  });

  it('exports valid CSV with escaped quotes and parses JSON backups safely', () => {
    const csv = buildExamsCSV(INITIAL_EXAMS.slice(0, 2));
    expect(csv.split('\n')).toHaveLength(3);
    expect(csv).toContain('"SBI PO"');

    const imported = parseImportedExamsJson(
      JSON.stringify([
        {
          name: 'Custom Exam',
          category: 'InvalidCategory',
          status: 'Upcoming',
          applicationUrl: 'javascript:alert(1)',
          callLetterUrl: 'https://drive.google.com/file/d/123/view'
        }
      ])
    );
    expect(imported).toHaveLength(1);
    expect(imported[0].category).toBe('Other');
    expect(imported[0].applicationUrl).toBe('');
    expect(imported[0].callLetterUrl).toBe('https://drive.google.com/file/d/123/view');
  });

  it('bakes current exams and assets cleanly into standalone HTML export', () => {
    const customExams = [
      ...INITIAL_EXAMS,
      {
        ...INITIAL_EXAMS[0],
        id: 'ex-custom-test',
        name: 'ISRO Scientist/Engineer </script> EC',
        startDate: '2027-03-15'
      }
    ];
    const html = buildStandaloneHtml({
      exams: customExams,
      avatarDataUrl: 'data:image/jpeg;base64,AAAA',
      backdropDataUrl: 'data:image/jpeg;base64,BBBB',
      iconDataUrl: 'data:image/png;base64,CCCC'
    });
    expect(html).toContain('ISRO Scientist/Engineer \\u003c/script> EC');
    expect(html).toContain('data:image/jpeg;base64,AAAA');
    expect(html).not.toContain('homeScreenModal');
  });
});
