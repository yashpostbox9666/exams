import { Calendar, Camera, FileText, MapPin, Paperclip, Pencil, Plus, Ticket } from 'lucide-react';
import type { Exam } from '../types/exam';
import { getDaysUntil, isSafeUrl } from '../utils/examHelpers';
import { openLocalAttachmentInNewTab } from '../utils/localFileStore';

interface SpotlightHeroProps {
  nextExam: Exam | null;
  profilePhoto: string;
  onChangePhoto: () => void;
  onEditExam: (id: string) => void;
  onAddExam: () => void;
}

export function SpotlightHero({
  nextExam,
  profilePhoto,
  onChangePhoto,
  onEditExam,
  onAddExam
}: SpotlightHeroProps) {
  const days = nextExam ? getDaysUntil(nextExam.startDate) : null;

  return (
    <section id="spotlightSection" className="hero-cinema rounded-2xl p-4 sm:p-6 relative overflow-hidden">
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <button
            id="btnChangePhotoHero"
            type="button"
            onClick={onChangePhoto}
            title="Click to upload or change your photo"
            className="relative group hidden sm:block w-20 h-20 rounded-2xl royal-gold-ring p-[2.5px] shrink-0 shadow-xl shadow-indigo-950/60 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
          >
            <img
              id="heroAvatarImg"
              src={profilePhoto}
              alt="Yashwanth M"
              className="w-full h-full rounded-[14px] object-cover bg-white/40 backdrop-blur-md"
            />
            <span className="absolute inset-0 rounded-2xl bg-slate-900/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-white transition-opacity">
              <Camera className="w-4 h-4 text-amber-300" />
              <span>Change</span>
            </span>
          </button>

          {nextExam ? (
            <div className="space-y-2 min-w-0">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-orange-500/12 border border-orange-400/35 text-orange-700 text-[11px] font-semibold uppercase tracking-widest">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 pulse-dot" />
                <span>Next Target Mission</span>
              </div>
              <div id="spotlightContent" className="space-y-2">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                    {nextExam.name}
                  </h2>
                  {nextExam.stage && (
                    <span className="text-xs sm:text-sm text-blue-700 font-medium">{nextExam.stage}</span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-orange-600 shrink-0" />
                    <span>{nextExam.examDateText || nextExam.startDate}</span>
                  </span>
                  {nextExam.centre && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>{nextExam.centre}</span>
                    </span>
                  )}
                  {nextExam.regNumber && (
                    <span className="inline-flex items-center gap-1.5 font-mono-code text-xs bg-white/75 px-2 py-0.5 rounded-md border border-slate-300/80 text-slate-800">
                      Reg: {nextExam.regNumber}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2 min-w-0">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/12 border border-emerald-400/35 text-emerald-700 text-[11px] font-semibold uppercase tracking-widest">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Mission Dossier</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                All Scheduled Exams Completed
              </h2>
              <p className="text-xs sm:text-sm text-slate-700">
                Add your next upcoming competitive exam or update pending dates and results.
              </p>
            </div>
          )}
        </div>

        {nextExam ? (
          <div className="flex flex-col sm:flex-row sm:flex-nowrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto shrink-0">
            <div className="flex items-center justify-between sm:justify-start gap-2.5">
              <div
                id="spotlightCountdownBox"
                className="flex items-center sm:block gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-white/75 border border-blue-300/60 text-center sm:min-w-[96px]"
              >
                <div
                  id="spotlightDaysNum"
                  className="font-display text-2xl sm:text-3xl font-bold text-orange-700 leading-none"
                >
                  {days === null ? '--' : days === 0 ? 'NOW' : days}
                </div>
                <div
                  id="spotlightDaysLabel"
                  className="text-[10px] uppercase tracking-widest text-slate-600 sm:mt-1"
                >
                  {days === 0 ? 'Exam Day' : days === 1 ? 'Day Left' : 'Days Left'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onEditExam(nextExam.id)}
                className="sm:hidden inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold bg-blue-500/15 hover:bg-indigo-500/30 text-blue-800 rounded-xl border border-blue-400/40 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Update</span>
              </button>
            </div>
            <div id="spotlightDocBtns" className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 empty:hidden">
              {isSafeUrl(nextExam.applicationUrl) ? (
                <a
                  href={nextExam.applicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold bg-white/80 hover:bg-white/45 backdrop-blur-md text-blue-800 rounded-xl border border-blue-400/35 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Application</span>
                </a>
              ) : (
                nextExam.localAppFileId && (
                  <button
                    type="button"
                    onClick={() =>
                      nextExam.localAppFileId && void openLocalAttachmentInNewTab(nextExam.localAppFileId)
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold bg-white/80 hover:bg-white/45 backdrop-blur-md text-blue-800 rounded-xl border border-blue-400/35 transition-colors cursor-pointer"
                  >
                    <Paperclip className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Local App</span>
                  </button>
                )
              )}
              {isSafeUrl(nextExam.callLetterUrl) ? (
                <a
                  href={nextExam.callLetterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold bg-emerald-500/12 hover:bg-emerald-500/30 text-emerald-800 rounded-xl border border-emerald-500/35 transition-colors"
                >
                  <Ticket className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Call Letter</span>
                </a>
              ) : nextExam.localCallLetterFileId ? (
                <button
                  type="button"
                  onClick={() =>
                    nextExam.localCallLetterFileId &&
                    void openLocalAttachmentInNewTab(nextExam.localCallLetterFileId)
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold bg-emerald-500/12 hover:bg-emerald-500/30 text-emerald-800 rounded-xl border border-emerald-500/35 transition-colors cursor-pointer"
                >
                  <Paperclip className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Local Call Letter</span>
                </button>
              ) : (
                isSafeUrl(nextExam.admitCardPortalUrl) && (
                  <a
                    href={nextExam.admitCardPortalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={nextExam.admitCardPortalLabel || 'Open official admit card portal'}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-xl border transition-colors ${
                      nextExam.admitCard === 'Downloaded' || nextExam.admitCard === 'Available'
                        ? 'bg-emerald-500/12 hover:bg-emerald-500/30 text-emerald-800 border-emerald-500/35'
                        : 'bg-white/80 hover:bg-white text-slate-700 border-slate-300/80'
                    }`}
                  >
                    <Ticket className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {nextExam.admitCard === 'Downloaded' || nextExam.admitCard === 'Available'
                        ? 'Call Letter PDF'
                        : nextExam.admitCard}
                    </span>
                  </a>
                )
              )}
            </div>
            <button
              id="btnSpotlightEdit"
              type="button"
              onClick={() => onEditExam(nextExam.id)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold bg-blue-500/15 hover:bg-indigo-500/30 text-blue-800 rounded-xl border border-blue-400/40 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Update</span>
            </button>
          </div>
        ) : (
          <div className="shrink-0">
            <button
              type="button"
              onClick={onAddExam}
              className="royal-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Next Exam</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
