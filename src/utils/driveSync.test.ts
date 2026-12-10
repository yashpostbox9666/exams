import { describe, expect, it, vi } from 'vitest';
import { INITIAL_EXAMS } from '../data/exams';
import {
  createDefaultDriveSyncConfig,
  extractDriveFileIdFromUrl,
  isSyncDue,
  runDriveVerificationCycle,
  seedKnownDriveFilesFromExams
} from './driveSync';

describe('driveSync', () => {
  it('extracts Google Drive file IDs and seeds existing exam links to prevent duplicate imports', () => {
    expect(
      extractDriveFileIdFromUrl('https://drive.google.com/file/d/1Qj89oZk3DkPsRAGaA9iajgNDbCS_U-lZ/view?usp=drivesdk')
    ).toBe('1Qj89oZk3DkPsRAGaA9iajgNDbCS_U-lZ');

    const known = seedKnownDriveFilesFromExams(INITIAL_EXAMS);
    expect(known['1Qj89oZk3DkPsRAGaA9iajgNDbCS_U-lZ']).toBeDefined();
    expect(known['1T3EwAUqfmdtu6D4nmNoAXgoFUhRjSWGl']).toBeDefined();
    expect(known['1GltET_bFWHc1hFeq0wrcsqO7pxM5taQh']).toBeDefined();
  });

  it('evaluates 1-hour sync schedule accurately', () => {
    const cfg = createDefaultDriveSyncConfig(INITIAL_EXAMS);
    const now = Date.parse('2026-12-09T16:00:00Z');
    expect(isSyncDue(cfg, now)).toBe(true);

    const freshCfg = {
      ...cfg,
      nextCheckAt: new Date(now + 45 * 60_000).toISOString()
    };
    expect(isSyncDue(freshCfg, now)).toBe(false);
    expect(isSyncDue(freshCfg, now + 60 * 60_000)).toBe(true);
  });

  it('skips already-verified Drive files and auto-parses & adds brand new Drive files', async () => {
    const cfg = {
      ...createDefaultDriveSyncConfig(INITIAL_EXAMS),
      mode: 'apps_script' as const,
      appsScriptUrl: 'https://script.google.com/macros/s/MOCK_DEPLOY_ID/exec'
    };

    const newFileText = `
      RESERVE BANK OF INDIA (RBI Grade B)
      ONLINE APPLICATION RECEIPT — Phase-I
      Registration No: RBI2027009812
      Exam Date: 28/03/2027
      Allotted City: Hyderabad
    `;
    const utf8Bytes = new TextEncoder().encode(newFileText);
    const encodedContent = btoa(String.fromCharCode(...utf8Bytes));

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('action=list')) {
        return new Response(
          JSON.stringify({
            ok: true,
            files: [
              // Already existing SBI PO link on website -> MUST be skipped as verified
              {
                id: '1Qj89oZk3DkPsRAGaA9iajgNDbCS_U-lZ',
                name: 'SBI_PO_Application.pdf',
                mimeType: 'application/pdf',
                folderId: '1MFOIx2Dl4xpmWhkc98waOebNYBykl1TY'
              },
              // Brand-new RBI Grade B file -> MUST be downloaded, parsed & added
              {
                id: 'BRAND_NEW_RBI_FILE_9876543210',
                name: 'RBI_Grade_B_Application_2027.txt',
                mimeType: 'text/plain',
                modifiedTime: '2026-12-09T15:55:00Z',
                folderId: '1MFOIx2Dl4xpmWhkc98waOebNYBykl1TY',
                webViewLink: 'https://drive.google.com/file/d/BRAND_NEW_RBI_FILE_9876543210/view'
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('action=download') && url.includes('BRAND_NEW_RBI_FILE_9876543210')) {
        return new Response(
          JSON.stringify({
            ok: true,
            id: 'BRAND_NEW_RBI_FILE_9876543210',
            contentBase64: encodedContent
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      throw new Error(`Unexpected fetch URL: ${url}`);
    }) as unknown as typeof fetch;

    const nowMs = Date.parse('2026-12-09T16:00:00Z');
    const result = await runDriveVerificationCycle({
      config: cfg,
      exams: INITIAL_EXAMS,
      fetchFn: mockFetch,
      nowMs
    });

    expect(result.totalScannedFiles).toBe(2);
    expect(result.verifiedExistingCount).toBe(1);
    expect(result.imported).toHaveLength(1);
    expect(result.imported[0].action).toBe('added');
    expect(result.imported[0].exam.name).toBe('RBI Grade B');
    expect(result.imported[0].exam.regNumber).toBe('RBI2027009812');
    expect(result.imported[0].exam.startDate).toBe('2027-03-28');
    expect(result.imported[0].exam.applicationUrl).toBe(
      'https://drive.google.com/file/d/BRAND_NEW_RBI_FILE_9876543210/view'
    );
    expect(result.nextExams).toHaveLength(INITIAL_EXAMS.length + 1);
    expect(result.nextConfig.lastStatus).toBe('ok');
    expect(result.nextConfig.knownFiles['BRAND_NEW_RBI_FILE_9876543210']).toBeDefined();
    expect(result.nextConfig.nextCheckAt).toBe(new Date(nowMs + 60 * 60_000).toISOString());
  });
});
