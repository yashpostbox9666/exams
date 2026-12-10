import { Trash2 } from 'lucide-react';
import type { Exam } from '../../types/exam';

interface DeleteModalProps {
  targetExam: Exam | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteModal({ targetExam, onCancel, onConfirm }: DeleteModalProps) {
  if (!targetExam) return null;

  return (
    <div
      id="deleteModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deleteModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4"
    >
      <div className="bg-white/90 backdrop-blur-3xl border border-white/90 shadow-2xl rounded-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-rose-500/12 text-rose-600 border border-rose-300/80 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 id="deleteModalTitle" className="font-display text-base font-bold text-slate-900">
              Delete Exam?
            </h3>
            <p id="deleteModalText" className="text-sm text-slate-600 mt-1">
              Remove &ldquo;{targetExam.name}&rdquo; from your tracker?
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            id="btnCancelDelete"
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            id="btnConfirmDelete"
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
