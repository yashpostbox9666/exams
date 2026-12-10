import { describe, expect, it } from 'vitest';
import { INITIAL_EXAMS } from '../data/exams';
import {
  mergeOrAddParsedExam,
  parseExamText,
  parseFlexibleDateString
} from './examDocumentParser';

describe('examDocumentParser', () => {
  it('parses flexible Indian and ISO date strings into ISO and readable label', () => {
    expect(parseFlexibleDateString('12/12/2026')).toEqual({
      iso: '2026-12-12',
      displayText: 'December 12, 2026 (Saturday)'
    });
    expect(parseFlexibleDateString('Exam window: February 6-21, 2027')).toEqual({
      iso: '2027-02-06',
      displayText: 'February 6–21, 2027'
    });
    expect(parseFlexibleDateString('20th Dec 2026')).toEqual({
      iso: '2026-12-20',
      displayText: 'December 20, 2026 (Sunday)'
    });
  });

  it('auto-detects all key fields from an Indian Call Letter document', () => {
    const sampleCallLetter = `
      INSTITUTE OF BANKING PERSONNEL SELECTION (IBPS)
      E-CALL LETTER FOR ONLINE PRELIMINARY EXAMINATION (CRP PO/MT-XVII)
      Candidate Name: YASHWANTH M
      Date of Birth: 14/05/2001
      Registration No: 2660991122
      Roll No / User ID: 2581098877
      Date of Examination: 18/01/2027
      Shift: Shift-II
      Reporting Time: 10:30 AM
      Exam Time: 11:30 AM - 12:30 PM
      Venue of Examination: iON Digital Zone iDZ 2 Keesara
      Vasanta Vibrance Pvt Ltd, Medchal-Malkajgiri, Hyderabad
      Venue Code: A 16404
      Please carry original photo ID along with photocopy.
    `;

    const parsed = parseExamText(sampleCallLetter, 'IBPS_PO_Call_Letter_2027.pdf', {
      todayIso: '2026-12-09'
    });

    expect(parsed.docKind).toBe('call_letter');
    expect(parsed.draft.name).toBe('IBPS PO');
    expect(parsed.draft.category).toBe('Banking & Insurance');
    expect(parsed.draft.stage).toContain('Prelims');
    expect(parsed.draft.startDate).toBe('2027-01-18');
    expect(parsed.draft.regNumber).toBe('2660991122');
    expect(parsed.draft.rollNumber).toBe('2581098877');
    expect(parsed.draft.shiftTime).toContain('Shift-II');
    expect(parsed.draft.shiftTime).toContain('10:30 AM');
    expect(parsed.draft.centre).toContain('iON Digital Zone iDZ 2 Keesara');
    expect(parsed.draft.centre).toContain('A 16404');
    expect(parsed.draft.admitCard).toBe('Downloaded');
    expect(parsed.draft.status).toBe('Upcoming');
    expect(parsed.confidence).toBe('high');
  });

  it('distinguishes date of birth from examination date and detects scorecard results', () => {
    const sampleResult = `
      NIACL AO (Scale-I) Prelims Score Card 2027
      Registration No: 991234567
      Roll Number: 441200891
      Date of Birth: 14/05/2001
      Date of Examination: 04/02/2027
      Total Marks Obtained: 74.25 / 100
      Qualifying Status: Qualified for Mains Examination
      Mains exam scheduled on: March 14, 2027
    `;

    const parsed = parseExamText(sampleResult, 'NIACL_AO_Scorecard.pdf', {
      todayIso: '2027-02-20'
    });

    expect(parsed.docKind).toBe('result');
    expect(parsed.draft.name).toBe('NIACL AO (Scale-I)');
    expect(parsed.draft.startDate).toBe('2027-02-04');
    expect(parsed.draft.status).toBe('Completed');
    expect(parsed.draft.result).toBe('Qualified');
    expect(parsed.draft.notes).toContain('74.25');
  });

  it('merges a newly dropped Call Letter into existing UPSC EPFO exam without creating duplicates', () => {
    const epfoCallLetter = parseExamText(
      `
        UNION PUBLIC SERVICE COMMISSION (UPSC)
        E-ADMIT CARD — UPSC EPFO Recruitment Test (RT)
        URN: URN 261398084113
        Roll Number: 991204567
        Date of Exam: 20/12/2026
        Reporting Time: 08:30 AM
        Examination Centre: Hyderabad Central University Block B
      `,
      'UPSC_EPFO_AdmitCard.pdf',
      {
        todayIso: '2026-12-09',
        driveUrl: 'https://drive.google.com/file/d/NEW_EPFO_CL_12345/view'
      }
    );

    const merged = mergeOrAddParsedExam(INITIAL_EXAMS, epfoCallLetter, {
      sourceLabel: 'Dropped File: UPSC_EPFO_AdmitCard.pdf'
    });

    expect(merged.action).toBe('updated');
    expect(merged.exams).toHaveLength(INITIAL_EXAMS.length);
    expect(merged.exam.id).toBe('ex-15');
    expect(merged.exam.rollNumber).toBe('991204567');
    expect(merged.exam.admitCard).toBe('Downloaded');
    expect(merged.exam.callLetterUrl).toBe('https://drive.google.com/file/d/NEW_EPFO_CL_12345/view');
    expect(merged.exam.applicationUrl).toBe(
      'https://drive.google.com/file/d/1CfVnOvwmBRmdHf5zfOaffLA2jMdlMRsu/view?usp=drivesdk'
    );
  });

  it('does NOT mis-merge SSC CPO into SSC CGL despite shared SSC OTR number', () => {
    const sscCpo = parseExamText(
      `
        STAFF SELECTION COMMISSION — SSC CPO (Sub-Inspector in Delhi Police)
        Admission Certificate — Tier-I (CBE)
        Registration No: 10026170538
        Roll No: 826990011223
        Date of Examination: 15/02/2027
        Shift-I • Reporting Time: 07:45 AM
        Venue: iON Digital Zone Secunderabad
      `,
      'SSC_CPO_Call_Letter.pdf',
      { todayIso: '2026-12-09' }
    );

    const merged = mergeOrAddParsedExam(INITIAL_EXAMS, sscCpo);
    expect(merged.action).toBe('added');
    expect(merged.exams).toHaveLength(INITIAL_EXAMS.length + 1);
    expect(merged.exam.name).toBe('SSC CPO');
  });
});
