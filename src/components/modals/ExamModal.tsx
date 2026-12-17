import { useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles, Upload, X } from 'lucide-react';
import type { AdmitCardStatus, Exam, ExamCategory, ExamStatus, ParsedExamExtraction, ResultStatus } from '../../types/exam';
import { formatExamDateInputLabel } from '../../utils/examHelpers';

interface ExamModalProps {
  isOpen: boolean;
  editingExam: Exam | null;
  initialStartDate?: string;
  onAutoDetectDropFile?: (
    file: File,
    autoSaveImmediately: boolean
  ) => Promise<ParsedExamExtraction | null>;
  onClose: () => void;
  onSave: (exam: Exam) => void;
}

const EMPTY_FORM = {
  name: '',
  stage: '',
  category: 'Banking & Insurance' as ExamCategory,
  examDateText: '',
  startDate: '',
  shiftTime: '',
  expectedResultDate: '',
  centre: '',
  regNumber: '',
  rollNumber: '',
  applicationUrl: '',
  callLetterUrl: '',
  status: 'Upcoming' as ExamStatus,
  admitCard: 'Not Released' as AdmitCardStatus,
  result: 'Pending' as ResultStatus,
  notes: ''
};

export function ExamModal({
  isOpen,
  editingExam,
  initialStartDate,
  onAutoDetectDropFile,
  onClose,
  onSave
}: ExamModalProps) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [modalDragOver, setModalDragOver] = useState(false);
  const [autoSaveOnDrop, setAutoSaveOnDrop] = useState(true);
  const [detectingFile, setDetectingFile] = useState(false);
  const autoFormattedDateRef = useRef<string>('');
  const nameInputRef = useRef<HTMLInputElement>(null);
  const modalFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingExam) {
      setForm({
        name: editingExam.name || '',
        stage: editingExam.stage || '',
        category: editingExam.category || 'Other',
        examDateText: editingExam.examDateText || '',
        startDate: editingExam.startDate || '',
        shiftTime: editingExam.shiftTime || '',
        expectedResultDate: editingExam.expectedResultDate || '',
        centre: editingExam.centre || '',
        regNumber: editingExam.regNumber || '',
        rollNumber: editingExam.rollNumber || '',
        applicationUrl: editingExam.applicationUrl || '',
        callLetterUrl: editingExam.callLetterUrl || '',
        status: editingExam.status || 'Upcoming',
        admitCard: editingExam.admitCard || 'Not Released',
        result: editingExam.result || 'Pending',
        notes: editingExam.notes || ''
      });
      autoFormattedDateRef.current = '';
    } else {
      const start = initialStartDate || '';
      const formatted = start ? formatExamDateInputLabel(start) : '';
      autoFormattedDateRef.current = formatted;
      setForm({
        ...EMPTY_FORM,
        startDate: start,
        examDateText: formatted
      });
    }

    const timer = setTimeout(() => nameInputRef.current?.focus(), 20);
    return () => clearTimeout(timer);
  }, [isOpen, editingExam, initialStartDate]);

  if (!isOpen) return null;

  const handleStartDateChange = (newDate: string) => {
    const formatted = formatExamDateInputLabel(newDate);
    setForm((prev) => {
      const shouldAutoFill =
        !prev.examDateText.trim() || prev.examDateText === autoFormattedDateRef.current;
      if (shouldAutoFill) {
        autoFormattedDateRef.current = formatted;
      }
      return {
        ...prev,
        startDate: newDate,
        examDateText: shouldAutoFill ? formatted : prev.examDateText
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) return;

    onSave({
      ...editingExam,
      id: editingExam?.id || `ex-${Date.now()}`,
      name: trimmedName,
      stage: form.stage.trim(),
      category: form.category,
      examDateText: form.examDateText.trim(),
      startDate: form.startDate,
      shiftTime: form.shiftTime.trim(),
      expectedResultDate: form.expectedResultDate.trim(),
      centre: form.centre.trim(),
      regNumber: form.regNumber.trim(),
      rollNumber: form.rollNumber.trim(),
      applicationUrl: form.applicationUrl.trim(),
      callLetterUrl: form.callLetterUrl.trim(),
      status: form.status,
      admitCard: form.admitCard,
      result: form.result,
      notes: form.notes.trim()
    });
  };

  const handleProcessModalDrop = async (file: File) => {
    if (!onAutoDetectDropFile) return;
    setDetectingFile(true);
    try {
      const parsed = await onAutoDetectDropFile(file, autoSaveOnDrop && !editingExam);
      if (parsed && (!autoSaveOnDrop || editingExam)) {
        const d = parsed.draft;
        setForm((prev) => ({
          ...prev,
          name: d.name || prev.name,
          stage: d.stage || prev.stage,
          category: d.category || prev.category,
          examDateText: d.examDateText && d.examDateText !== 'TBA' ? d.examDateText : prev.examDateText,
          startDate: d.startDate || prev.startDate,
          shiftTime: d.shiftTime || prev.shiftTime,
          expectedResultDate: d.expectedResultDate || prev.expectedResultDate,
          centre: d.centre || prev.centre,
          regNumber: d.regNumber || prev.regNumber,
          rollNumber: d.rollNumber || prev.rollNumber,
          applicationUrl: d.applicationUrl || prev.applicationUrl,
          callLetterUrl: d.callLetterUrl || prev.callLetterUrl,
          status: d.status || prev.status,
          admitCard: d.admitCard || prev.admitCard,
          result: d.result || prev.result,
          notes: d.notes || prev.notes
        }));
      }
    } finally {
      setDetectingFile(false);
    }
  };

  return (
    <div
      id="examModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onDragOver={(e) => {
        if (onAutoDetectDropFile) {
          e.preventDefault();
          setModalDragOver(true);
        }
      }}
      onDragLeave={() => setModalDragOver(false)}
      onDrop={(e) => {
        if (!onAutoDetectDropFile) return;
        e.preventDefault();
        setModalDragOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) void handleProcessModalDrop(f);
      }}
      className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
    >
      <div className="bg-white/90 backdrop-blur-3xl border border-white/90 shadow-2xl rounded-2xl w-full max-w-2xl max-h-[94dvh] sm:max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200/85 flex items-center justify-between gap-2 bg-white/65">
          <div>
            <h2 id="modalTitle" className="font-display text-base sm:text-lg font-bold text-slate-900">
              {editingExam ? `Edit — ${editingExam.name}` : 'Add New Exam'}
            </h2>
            <p className="text-xs text-slate-600">
              Drop any PDF or image below to auto-detect &amp; add instantly — or edit any detail manually.
            </p>
          </div>
          <button
            id="btnCloseModal"
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white/45 rounded-lg cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form id="examForm" onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {onAutoDetectDropFile && (
            <div
              className={`rounded-xl border-2 border-dashed p-3.5 transition-all ${
                modalDragOver
                  ? 'border-amber-500 bg-amber-50'
                  : 'border-blue-300/80 bg-gradient-to-r from-blue-50/80 via-white/90 to-amber-50/75'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-amber-400/20 border border-amber-400/50 flex items-center justify-center shrink-0">
                    {detectingFile ? (
                      <Loader2 className="w-4 h-4 text-orange-700 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-orange-700" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {detectingFile
                        ? 'Auto-detecting every exam detail...'
                        : 'Skip Typing: Drop Application PDF / Call Letter / Screenshot Here'}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Automatically detects Name, Stage, Dates, Shift, Venue, Reg No. &amp; Roll No.
                    </div>
                    {!editingExam && (
                      <label className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoSaveOnDrop}
                          onChange={(e) => setAutoSaveOnDrop(e.target.checked)}
                          className="accent-indigo-600"
                        />
                        <span>Auto-add immediately without asking me to click Save</span>
                      </label>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={detectingFile}
                  onClick={() => modalFileInputRef.current?.click()}
                  className="royal-btn-primary inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{detectingFile ? 'Parsing...' : 'Browse File'}</span>
                </button>
                <input
                  ref={modalFileInputRef}
                  type="file"
                  accept=".pdf,application/pdf,image/*,.txt,.html,.htm"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      void handleProcessModalDrop(f);
                      e.target.value = '';
                    }
                  }}
                />
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="fieldName" className="block text-xs font-semibold text-slate-700 mb-1">
                Exam Name *
              </label>
              <input
                ref={nameInputRef}
                id="fieldName"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., GATE EC Paper 2027, UPSC EPFO"
                className="w-full px-3 py-2 text-sm bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="fieldStage" className="block text-xs font-semibold text-slate-700 mb-1">
                Stage / Paper
              </label>
              <input
                id="fieldStage"
                type="text"
                value={form.stage}
                onChange={(e) => setForm({ ...form, stage: e.target.value })}
                placeholder="e.g., Prelims, Mains, CBT Stage 1"
                className="w-full px-3 py-2 text-sm bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="fieldCategory" className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                id="fieldCategory"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ExamCategory })}
                className="w-full px-3 py-2 text-sm bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Banking & Insurance">Banking &amp; Insurance</option>
                <option value="Engineering / PSU">Engineering / PSU</option>
                <option value="SSC & Railways">SSC &amp; Railways</option>
                <option value="UPSC & Central">UPSC &amp; Central</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200/85 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="fieldExamDateText" className="block text-xs font-semibold text-slate-700 mb-1">
                Exam Date(s) / Window
              </label>
              <input
                id="fieldExamDateText"
                type="text"
                value={form.examDateText}
                onChange={(e) => setForm({ ...form, examDateText: e.target.value })}
                placeholder="e.g., December 20, 2026"
                className="w-full px-3 py-2 text-sm bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="fieldStartDate" className="block text-xs font-semibold text-slate-700 mb-1">
                Start Date (Sorting)
              </label>
              <input
                id="fieldStartDate"
                type="date"
                value={form.startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="fieldShiftTime" className="block text-xs font-semibold text-slate-700 mb-1">
                Shift / Reporting Time
              </label>
              <input
                id="fieldShiftTime"
                type="text"
                value={form.shiftTime}
                onChange={(e) => setForm({ ...form, shiftTime: e.target.value })}
                placeholder="e.g., Reporting: 07:30 AM"
                className="w-full px-3 py-2 text-sm bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="fieldExpectedResult" className="block text-xs font-semibold text-slate-700 mb-1">
                Expected Result Date
              </label>
              <input
                id="fieldExpectedResult"
                type="text"
                value={form.expectedResultDate}
                onChange={(e) => setForm({ ...form, expectedResultDate: e.target.value })}
                placeholder="e.g., March 19, 2027"
                className="w-full px-3 py-2 text-sm bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200/85 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="fieldCentre" className="block text-xs font-semibold text-slate-700 mb-1">
                Exam Centre / Venue &amp; Code
              </label>
              <input
                id="fieldCentre"
                type="text"
                value={form.centre}
                onChange={(e) => setForm({ ...form, centre: e.target.value })}
                placeholder="e.g., iON Digital Zone iDZ 1 Batasingaram, Hyderabad"
                className="w-full px-3 py-2 text-sm bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="fieldRegNumber" className="block text-xs font-semibold text-slate-700 mb-1">
                Registration / App No.
              </label>
              <input
                id="fieldRegNumber"
                type="text"
                value={form.regNumber}
                onChange={(e) => setForm({ ...form, regNumber: e.target.value })}
                placeholder="e.g., M144C72 or 2680212037"
                className="w-full px-3 py-2 text-sm font-mono-code bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="fieldRollNumber" className="block text-xs font-semibold text-slate-700 mb-1">
                Roll No. / User ID
              </label>
              <input
                id="fieldRollNumber"
                type="text"
                value={form.rollNumber}
                onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                placeholder="e.g., 3441029378"
                className="w-full px-3 py-2 text-sm font-mono-code bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200/85 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="fieldApplicationUrl" className="block text-xs font-semibold text-slate-700 mb-1">
                Application PDF Link (Drive URL)
              </label>
              <input
                id="fieldApplicationUrl"
                type="url"
                value={form.applicationUrl}
                onChange={(e) => setForm({ ...form, applicationUrl: e.target.value })}
                placeholder="https://drive.google.com/file/d/..."
                className="w-full px-3 py-2 text-xs bg-white/85 text-blue-700 border border-slate-300/85 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="fieldCallLetterUrl" className="block text-xs font-semibold text-slate-700 mb-1">
                Call Letter / Admit Card Link (Drive URL)
              </label>
              <input
                id="fieldCallLetterUrl"
                type="url"
                value={form.callLetterUrl}
                onChange={(e) => setForm({ ...form, callLetterUrl: e.target.value })}
                placeholder="https://drive.google.com/file/d/..."
                className="w-full px-3 py-2 text-xs bg-white/85 text-emerald-700 border border-slate-300/85 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200/85 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="fieldStatus" className="block text-xs font-semibold text-slate-700 mb-1">
                Exam Status
              </label>
              <select
                id="fieldStatus"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ExamStatus })}
                className="w-full px-3 py-2 text-sm bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Upcoming">Upcoming</option>
                <option value="Applied">Applied</option>
                <option value="Completed">Completed</option>
                <option value="Skipped">Skipped</option>
              </select>
            </div>
            <div>
              <label htmlFor="fieldAdmitCard" className="block text-xs font-semibold text-slate-700 mb-1">
                Admit Card
              </label>
              <select
                id="fieldAdmitCard"
                value={form.admitCard}
                onChange={(e) => setForm({ ...form, admitCard: e.target.value as AdmitCardStatus })}
                className="w-full px-3 py-2 text-sm bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Not Released">Not Released</option>
                <option value="Available">Available</option>
                <option value="Downloaded">Downloaded</option>
                <option value="N/A">N/A</option>
              </select>
            </div>
            <div>
              <label htmlFor="fieldResult" className="block text-xs font-semibold text-slate-700 mb-1">
                Result Status
              </label>
              <select
                id="fieldResult"
                value={form.result}
                onChange={(e) => setForm({ ...form, result: e.target.value as ResultStatus })}
                className="w-full px-3 py-2 text-sm bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Pending">Pending</option>
                <option value="Awaited">Awaited</option>
                <option value="Qualified">Qualified</option>
                <option value="Selected">Selected</option>
                <option value="Not Qualified">Not Qualified</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200/85">
            <label htmlFor="fieldNotes" className="block text-xs font-semibold text-slate-700 mb-1">
              Notes (Marks, Cutoff, Travel, Mains Dates, Docs)
            </label>
            <textarea
              id="fieldNotes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g., Mains date, ID proofs needed, score breakdown..."
              className="w-full px-3 py-2 text-sm bg-white/75 text-slate-900 border border-slate-300/85 shadow-inner rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200/85 flex items-center justify-end gap-2">
            <button
              id="btnCancelModal"
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 rounded-lg shadow-md transition-all cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
