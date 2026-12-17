// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('App integration', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it('renders Exam Command Center with 22 exams and switches views cleanly', async () => {
    await act(async () => {
      root.render(<App />);
    });

    expect(container.textContent).toContain('EXAM COMMAND CENTER');
    expect(container.textContent).toContain('UPSC EPFO (APFC / EO-AO)');
    expect(container.textContent).toContain('22 / 22 exams');

    const cardsTab = Array.from(container.querySelectorAll('[role="tab"]')).find((el) =>
      el.textContent?.includes('Cards')
    ) as HTMLButtonElement | undefined;
    expect(cardsTab).toBeDefined();

    await act(async () => {
      cardsTab?.click();
    });
    expect(container.textContent).toContain('GATE EC Paper 2027');

    const vaultTab = Array.from(container.querySelectorAll('[role="tab"]')).find((el) =>
      el.textContent?.includes('Vault')
    ) as HTMLButtonElement | undefined;
    await act(async () => {
      vaultTab?.click();
    });
    expect(container.textContent).toContain('Google Drive Shared Folders & Master Files');
  });

  it('filters exams by search input and opens Add Exam modal', async () => {
    await act(async () => {
      root.render(<App />);
    });

    const searchInput = container.querySelector('#searchInput') as HTMLInputElement;
    expect(searchInput).not.toBeNull();

    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      setter?.call(searchInput, 'GATE EC');
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    });

    expect(container.textContent).toContain('1 / 22 exams');

    const addBtn = container.querySelector('#btnAddExam') as HTMLButtonElement;
    await act(async () => {
      addBtn.click();
    });
    expect(container.querySelector('#examModal')).not.toBeNull();
    expect(container.textContent).toContain('Add New Exam');

    const homeBtn = container.querySelector('#btnOpenHomeScreen') as HTMLButtonElement;
    await act(async () => {
      homeBtn.click();
    });
    expect(container.querySelector('#homeScreenModal')).not.toBeNull();
    expect(container.textContent).toContain('⋮ Menu');
    expect(container.textContent).not.toContain('&vellip;');
  });

  it('auto-detects and adds an uploaded exam file without manual form entry and opens Drive sync modal', async () => {
    await act(async () => {
      root.render(<App />);
    });

    const quickInput = container.querySelector('#quickExamFileInput') as HTMLInputElement;
    expect(quickInput).not.toBeNull();

    const docContent = [
      'ISRO ICRB Scientist/Engineer SC Recruitment 2027',
      'Application Receipt Confirmation',
      'Registration No: ISRO2027EC9911',
      'Date of Examination: 14/03/2027',
      'Exam Centre: Hyderabad Zone 1'
    ].join('\n');

    const fakeFile = new File([docContent], 'ISRO_EC_Application.txt', {
      type: 'text/plain'
    });
    // Ensure File.arrayBuffer exists cleanly in jsdom
    Object.defineProperty(fakeFile, 'arrayBuffer', {
      value: async () => new TextEncoder().encode(docContent).buffer
    });

    await act(async () => {
      Object.defineProperty(quickInput, 'files', {
        configurable: true,
        value: [fakeFile]
      });
      quickInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 30));
    });

    expect(container.textContent).toContain('23 / 23 exams');
    expect(container.textContent).toContain('ISRO ICRB');

    const driveSyncBtn = container.querySelector('#btnOpenDriveSyncSettings') as HTMLButtonElement;
    await act(async () => {
      driveSyncBtn.click();
    });
    expect(container.querySelector('#driveSyncModal')).not.toBeNull();
    expect(container.textContent).toContain('Hourly Google Drive Verification');
  });

  it('auto-migrates stale pre-revision localStorage data while preserving custom exams', async () => {
    const staleCached = [
      {
        id: 'ex-23',
        name: 'Coal India Limited (CIL) MT',
        category: 'Engineering / PSU',
        stage: 'CBT',
        examDateText: 'August 24, 2026',
        startDate: '2026-08-24',
        shiftTime: '',
        centre: '',
        regNumber: 'CIL20260263673',
        rollNumber: '',
        admitCard: 'Downloaded',
        status: 'Completed',
        expectedResultDate: 'TBA',
        result: 'Pending',
        applicationUrl: '',
        callLetterUrl: '',
        notes: ''
      },
      {
        id: 'ex-1799999999999',
        name: 'Custom Local Exam',
        category: 'Other',
        stage: 'Prelims',
        examDateText: 'May 10, 2027',
        startDate: '2027-05-10',
        shiftTime: '',
        centre: 'Hyderabad',
        regNumber: 'CUST123',
        rollNumber: '',
        admitCard: 'Not Released',
        status: 'Upcoming',
        expectedResultDate: 'June 2027',
        result: 'Pending',
        applicationUrl: '',
        callLetterUrl: '',
        notes: ''
      }
    ];
    localStorage.setItem('yashwanth_exam_tracker_v2_cinematic', JSON.stringify(staleCached));

    await act(async () => {
      root.render(<App />);
    });

    expect(container.textContent).toContain('23 / 23 exams');
    expect(container.textContent).toContain('UPSC EPFO (APFC / EO-AO)');
    expect(container.textContent).not.toContain('Coal India Limited (CIL) MT');
    const cardsTab = Array.from(container.querySelectorAll('[role="tab"]')).find((el) =>
      el.textContent?.includes('Cards')
    ) as HTMLButtonElement | undefined;
    await act(async () => {
      cardsTab?.click();
    });
    expect(container.textContent).toContain('Custom Local Exam');
    expect(container.textContent).not.toContain('Coal India Limited (CIL) MT');
  });
});
