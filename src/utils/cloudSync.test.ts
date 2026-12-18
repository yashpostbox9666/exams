import { describe, expect, it } from 'vitest';
import { INITIAL_EXAMS } from '../data/exams';
import { sanitizeExamForFirestore } from './cloudSync';

describe('cloudSync', () => {
  it('sanitizes exams to match strict Firestore security rule schema', () => {
    const sample = {
      ...INITIAL_EXAMS[0],
      id: 'ex 1/bad@id',
      name: '  Test Exam  ',
      startDate: 'not-a-date',
      applicationUrl: 'javascript:alert(1)',
      callLetterUrl: 'https://drive.google.com/file/d/abc/view',
      admitCardPortalUrl: 'https://ssc.gov.in/',
      admitCardPortalLabel: 'SSC Portal'
    };

    const payload = sanitizeExamForFirestore(sample);
    expect(payload.id).toBe('ex-1-bad-id');
    expect(payload.name).toBe('Test Exam');
    expect(payload.startDate).toBe('');
    expect(payload.applicationUrl).toBe('');
    expect(payload.callLetterUrl).toBe('https://drive.google.com/file/d/abc/view');
    expect(payload.admitCardPortalUrl).toBe('https://ssc.gov.in/');
    expect(payload.updatedAt).toBeDefined();
    expect(Object.values(payload).every((v) => v !== undefined)).toBe(true);
  });

  it('sanitizes every seeded exam without undefined values', () => {
    for (const exam of INITIAL_EXAMS) {
      const payload = sanitizeExamForFirestore(exam);
      expect(typeof payload.id).toBe('string');
      expect((payload.id as string).match(/^[a-zA-Z0-9_-]+$/)).not.toBeNull();
      expect((payload.name as string).length).toBeGreaterThan(0);
      expect(Object.values(payload).every((v) => v !== undefined)).toBe(true);
    }
  });
});
