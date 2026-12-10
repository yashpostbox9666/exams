import { DRIVE_FOLDERS, PHOTO_STORAGE_KEY, QUICK_LINKS, STORAGE_KEY } from '../data/exams';
import type { Exam } from '../types/exam';

export async function fetchAssetAsDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return url;
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : url);
      reader.onerror = () => resolve(url);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function buildStandaloneHtml(options: {
  exams: Exam[];
  avatarDataUrl: string;
  backdropDataUrl: string;
  iconDataUrl: string;
}): string {
  const { exams, avatarDataUrl, backdropDataUrl, iconDataUrl } = options;

  const serializedExams = safeJsonForScript(exams);
  const serializedFolders = safeJsonForScript(DRIVE_FOLDERS);
  const serializedQuickLinks = safeJsonForScript(QUICK_LINKS);
  const serializedAvatar = safeJsonForScript(avatarDataUrl);
  const serializedIcon = safeJsonForScript(iconDataUrl);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Exam Command Center — 2026–2027 | Yashwanth M</title>
  <meta name="application-name" content="Exam Center" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="Exam Center" />
  <meta name="theme-color" content="#a7c5ff" />
  <link id="faviconLink" rel="icon" type="image/png" href="${iconDataUrl}" />
  <link id="appleTouchIconLink" rel="apple-touch-icon" href="${iconDataUrl}" />
  <script src="https://cdn.tailwindcss.com/3.4.17"><\/script>
  <script src="https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js"><\/script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Playfair+Display:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root { color-scheme: light; }
    body {
      font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background-color: #dbeafe;
      color: #0f172a;
    }
    .cinematic-backdrop {
      position: fixed; inset: 0; z-index: 0; pointer-events: none;
      background-image: url("${backdropDataUrl}");
      background-size: cover; background-position: center; background-repeat: no-repeat;
      transform: scale(1.03);
    }
    .cinematic-backdrop::after {
      content: ""; position: absolute; inset: 0;
      background:
        radial-gradient(ellipse 80% 50% at 20% 0%, rgba(255, 255, 255, 0.22), transparent 60%),
        radial-gradient(ellipse 70% 50% at 85% 95%, rgba(212, 175, 55, 0.14), transparent 55%),
        linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(248, 250, 255, 0.08) 50%, rgba(255, 250, 240, 0.16) 100%);
      backdrop-filter: saturate(1.18) contrast(1.03);
      -webkit-backdrop-filter: saturate(1.18) contrast(1.03);
    }
    .font-display { font-family: 'Playfair Display', Georgia, serif; letter-spacing: -0.015em; }
    .font-mono-code { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace; }
    .royal-header {
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.50) 0%, rgba(255, 255, 255, 0.34) 100%);
      backdrop-filter: blur(28px) saturate(1.8); -webkit-backdrop-filter: blur(28px) saturate(1.8);
      border-bottom: 1px solid rgba(255, 255, 255, 0.72);
      box-shadow: 0 8px 32px -12px rgba(15, 23, 42, 0.12), inset 0 -1px 0 rgba(212, 175, 55, 0.24);
    }
    .glass-panel {
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.54) 0%, rgba(255, 255, 255, 0.30) 52%, rgba(255, 252, 245, 0.42) 100%);
      backdrop-filter: blur(28px) saturate(1.75); -webkit-backdrop-filter: blur(28px) saturate(1.75);
      border: 1px solid rgba(255, 255, 255, 0.78);
      box-shadow: 0 14px 38px -14px rgba(15, 23, 42, 0.16), 0 0 0 1px rgba(212, 175, 55, 0.16), inset 0 1.5px 0 rgba(255, 255, 255, 0.92);
    }
    .glass-card {
      position: relative;
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.56) 0%, rgba(255, 255, 255, 0.28) 55%, rgba(255, 251, 242, 0.44) 100%);
      backdrop-filter: blur(26px) saturate(1.75); -webkit-backdrop-filter: blur(26px) saturate(1.75);
      border: 1px solid rgba(255, 255, 255, 0.80);
      box-shadow: 0 14px 34px -12px rgba(15, 23, 42, 0.15), 0 0 0 1px rgba(212, 175, 55, 0.18), inset 0 1.5px 0 rgba(255, 255, 255, 0.95);
      transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), border-color 240ms ease, box-shadow 240ms ease;
    }
    .glass-card:hover {
      transform: translateY(-4px); border-color: rgba(212, 175, 55, 0.62);
    }
    .hero-cinema {
      background:
        radial-gradient(circle at 92% 14%, rgba(212, 175, 55, 0.24), transparent 44%),
        radial-gradient(circle at 8% 88%, rgba(37, 99, 235, 0.18), transparent 52%),
        linear-gradient(135deg, rgba(255, 255, 255, 0.60) 0%, rgba(255, 255, 255, 0.32) 50%, rgba(255, 249, 236, 0.48) 100%);
      backdrop-filter: blur(32px) saturate(1.85); -webkit-backdrop-filter: blur(32px) saturate(1.85);
      border: 1px solid rgba(255, 255, 255, 0.85);
      box-shadow: 0 24px 56px -16px rgba(15, 23, 42, 0.20), 0 0 0 1px rgba(212, 175, 55, 0.28);
    }
    .royal-btn-primary {
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 52%, #172554 100%);
      color: #f8e3a8; border: 1px solid rgba(212, 175, 55, 0.65);
    }
    .glass-chip {
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.56) 0%, rgba(255, 255, 255, 0.30) 100%);
      backdrop-filter: blur(18px) saturate(1.6); border: 1px solid rgba(255, 255, 255, 0.78);
    }
    .royal-gold-ring { background: linear-gradient(135deg, #d4af37 0%, #f7e4a1 45%, #b8860b 100%); }
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    .modal-backdrop { background-color: rgba(15, 23, 42, 0.36); backdrop-filter: blur(8px); }
    @keyframes pulseSoft { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.45; transform: scale(0.92); } }
    .pulse-dot { animation: pulseSoft 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    select option { background-color: #ffffff; color: #0f172a; }
  </style>
</head>
<body class="min-h-screen antialiased selection:bg-blue-500/25 selection:text-slate-900 relative">
  <div class="cinematic-backdrop" aria-hidden="true"></div>
  <header class="sticky top-0 z-30 royal-header">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-11 h-11 rounded-full royal-gold-ring p-[2.5px] shrink-0">
          <img id="headerAvatarImg" src="${avatarDataUrl}" alt="Yashwanth M" class="w-full h-full rounded-full object-cover bg-white/40" />
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h1 class="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">EXAM COMMAND CENTER</h1>
            <span class="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-blue-500/12 text-blue-700 border border-blue-300/60">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-dot"></span>
              Standalone Snapshot
            </span>
          </div>
          <p class="text-xs text-slate-600 truncate">Yashwanth M &bull; 2026–2027 Mission Dossier &amp; Document Vault</p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button id="btnExportCSV" type="button" class="px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-500/12 border border-emerald-500/30 rounded-lg">Export CSV</button>
        <button id="btnAddExam" type="button" class="royal-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl">
          <i data-lucide="plus" class="w-4 h-4"></i><span>Add Exam</span>
        </button>
      </div>
    </div>
  </header>

  <main class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
    <section id="spotlightSection" class="hero-cinema rounded-2xl p-5 sm:p-6"></section>
    <section class="glass-panel rounded-2xl p-3.5 sm:p-4 space-y-3">
      <div class="flex flex-col sm:flex-row gap-3">
        <input id="searchInput" type="text" placeholder="Search exam, venue, roll no., reg no., or notes..." class="flex-1 px-3.5 py-2.5 text-sm bg-white/80 text-slate-900 border border-slate-300/80 rounded-xl focus:outline-none" />
        <div class="inline-flex bg-white/85 p-1 rounded-xl border border-slate-200/85">
          <button type="button" data-view="cards" class="view-btn px-2.5 py-1.5 rounded-lg text-xs font-medium">Cards</button>
          <button type="button" data-view="calendar" class="view-btn px-2.5 py-1.5 rounded-lg text-xs font-medium">Calendar</button>
          <button type="button" data-view="table" class="view-btn px-2.5 py-1.5 rounded-lg text-xs font-medium">Table</button>
          <button type="button" data-view="vault" class="view-btn px-2.5 py-1.5 rounded-lg text-xs font-medium">Vault</button>
        </div>
      </div>
    </section>
    <section id="mainContent"></section>
  </main>

  <div id="examModal" class="hidden fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4">
    <div class="bg-white/95 rounded-2xl border border-slate-300/80 w-full max-w-xl p-5 space-y-4">
      <div class="flex items-center justify-between">
        <h2 id="modalTitle" class="font-display text-lg font-bold text-slate-900">Edit Exam</h2>
        <button id="btnCloseModal" type="button" class="text-slate-600 hover:text-slate-900">Close</button>
      </div>
      <form id="examForm" class="space-y-3 text-sm">
        <input type="hidden" id="fieldId" />
        <input id="fieldName" required placeholder="Exam Name" class="w-full px-3 py-2 border rounded-lg" />
        <div class="grid grid-cols-2 gap-3">
          <input id="fieldStage" placeholder="Stage" class="w-full px-3 py-2 border rounded-lg" />
          <input id="fieldStartDate" type="date" class="w-full px-3 py-2 border rounded-lg" />
        </div>
        <input id="fieldExamDateText" placeholder="Exam Date Text" class="w-full px-3 py-2 border rounded-lg" />
        <input id="fieldCentre" placeholder="Exam Centre" class="w-full px-3 py-2 border rounded-lg" />
        <div class="grid grid-cols-2 gap-3">
          <input id="fieldRegNumber" placeholder="Reg Number" class="w-full px-3 py-2 border rounded-lg font-mono-code" />
          <input id="fieldRollNumber" placeholder="Roll Number" class="w-full px-3 py-2 border rounded-lg font-mono-code" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <select id="fieldStatus" class="w-full px-3 py-2 border rounded-lg">
            <option>Upcoming</option><option>Applied</option><option>Completed</option><option>Skipped</option>
          </select>
          <select id="fieldResult" class="w-full px-3 py-2 border rounded-lg">
            <option>Pending</option><option>Awaited</option><option>Qualified</option><option>Selected</option><option>Not Qualified</option>
          </select>
        </div>
        <textarea id="fieldNotes" rows="2" placeholder="Notes" class="w-full px-3 py-2 border rounded-lg"></textarea>
        <div class="flex justify-end gap-2">
          <button id="btnCancelModal" type="button" class="px-4 py-2 bg-slate-100 rounded-lg">Cancel</button>
          <button type="submit" class="px-4 py-2 royal-btn-primary rounded-lg">Save</button>
        </div>
      </form>
    </div>
  </div>

  <script>
    (function () {
      const STORAGE_KEY = ${safeJsonForScript(STORAGE_KEY)};
      const PHOTO_STORAGE_KEY = ${safeJsonForScript(PHOTO_STORAGE_KEY)};
      const INITIAL_EXAMS = ${serializedExams};
      const DRIVE_FOLDERS = ${serializedFolders};
      const QUICK_LINKS = ${serializedQuickLinks};
      const DEFAULT_AVATAR = ${serializedAvatar};
      const DEFAULT_ICON = ${serializedIcon};
      let exams = INITIAL_EXAMS;
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) { const p = JSON.parse(saved); if (Array.isArray(p) && p.length) exams = p; }
      } catch (e) {}
      let view = 'cards';
      let search = '';
      const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      const safeUrl = u => /^https?:\\/\\//i.test(String(u || '').trim());
      const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(exams)); } catch (e) {} };
      const todayIso = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); };
      function render() {
        const q = search.trim().toLowerCase();
        const filtered = exams.filter(e => !q || [e.name, e.stage, e.centre, e.regNumber, e.rollNumber, e.notes].join(' ').toLowerCase().includes(q));
        const next = exams.filter(e => (e.status === 'Upcoming' || e.status === 'Applied') && e.startDate >= todayIso()).sort((a,b) => a.startDate.localeCompare(b.startDate))[0];
        const spot = document.getElementById('spotlightSection');
        if (next) {
          const days = Math.round((new Date(next.startDate + 'T00:00:00') - new Date(todayIso() + 'T00:00:00')) / 86400000);
          spot.innerHTML = '<div class="flex flex-wrap items-center justify-between gap-4"><div class="flex items-center gap-4"><img src="' + DEFAULT_AVATAR + '" class="w-16 h-16 rounded-2xl object-cover border-2 border-amber-400" /><div><div class="text-xs font-bold uppercase text-orange-700">Next Target Mission</div><h2 class="font-display text-2xl font-bold">' + esc(next.name) + '</h2><p class="text-xs text-slate-700">' + esc(next.examDateText) + (next.centre ? ' &bull; ' + esc(next.centre) : '') + '</p></div></div><div class="px-4 py-2 rounded-xl bg-white/80 text-center"><div class="font-display text-2xl font-bold text-orange-700">' + (days === 0 ? 'NOW' : days) + '</div><div class="text-[10px] uppercase text-slate-600">Days Left</div></div></div>';
        } else {
          spot.innerHTML = '<div class="font-display text-xl font-bold">All Current Exams Completed</div>';
        }
        document.querySelectorAll('.view-btn').forEach(b => {
          b.className = 'view-btn px-2.5 py-1.5 rounded-lg text-xs font-medium ' + (b.dataset.view === view ? 'royal-btn-primary' : 'text-slate-600');
        });
        const main = document.getElementById('mainContent');
        if (view === 'vault') {
          main.innerHTML = '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">' + DRIVE_FOLDERS.map(f => '<a href="' + esc(f.url) + '" target="_blank" class="glass-card rounded-xl p-4 block"><div class="font-display font-bold text-sm">' + esc(f.title) + '</div><div class="text-xs text-slate-600">' + esc(f.subtitle) + '</div></a>').join('') + '</div>';
        } else {
          main.innerHTML = '<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">' + filtered.map(ex => '<article class="glass-card rounded-2xl p-4 space-y-2.5"><div class="flex justify-between gap-2"><div><h3 class="font-display font-bold text-base">' + esc(ex.name) + '</h3><p class="text-xs text-slate-600">' + esc(ex.stage) + '</p></div><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/80 border">' + esc(ex.status) + '</span></div><div class="text-xs text-slate-700 bg-white/70 rounded-xl p-3 space-y-1"><div><strong>' + esc(ex.examDateText || 'TBA') + '</strong></div><div>' + esc(ex.centre || 'Centre TBA') + '</div>' + (ex.regNumber ? '<div class="font-mono-code">Reg: ' + esc(ex.regNumber) + '</div>' : '') + '</div><div class="flex justify-between items-center pt-2"><div class="flex gap-2">' + (safeUrl(ex.applicationUrl) ? '<a href="' + esc(ex.applicationUrl) + '" target="_blank" class="text-xs font-semibold text-blue-700 underline">App PDF</a>' : '') + (safeUrl(ex.callLetterUrl) ? '<a href="' + esc(ex.callLetterUrl) + '" target="_blank" class="text-xs font-semibold text-emerald-700 underline">Call Letter</a>' : '') + '</div><button type="button" data-edit="' + esc(ex.id) + '" class="edit-btn px-2.5 py-1 text-xs glass-chip rounded-lg font-semibold">Edit</button></div></article>').join('') + '</div>';
        }
        if (window.lucide) lucide.createIcons();
      }
      document.getElementById('searchInput').addEventListener('input', e => { search = e.target.value; render(); });
      document.querySelectorAll('.view-btn').forEach(b => b.addEventListener('click', () => { view = b.dataset.view; render(); }));
      document.getElementById('btnAddExam').addEventListener('click', () => {
        document.getElementById('examForm').reset(); document.getElementById('fieldId').value = '';
        document.getElementById('modalTitle').textContent = 'Add Exam';
        document.getElementById('examModal').classList.remove('hidden');
      });
      document.getElementById('mainContent').addEventListener('click', e => {
        const b = e.target.closest('.edit-btn');
        if (!b) return;
        const ex = exams.find(x => x.id === b.dataset.edit);
        if (!ex) return;
        document.getElementById('fieldId').value = ex.id;
        document.getElementById('fieldName').value = ex.name || '';
        document.getElementById('fieldStage').value = ex.stage || '';
        document.getElementById('fieldStartDate').value = ex.startDate || '';
        document.getElementById('fieldExamDateText').value = ex.examDateText || '';
        document.getElementById('fieldCentre').value = ex.centre || '';
        document.getElementById('fieldRegNumber').value = ex.regNumber || '';
        document.getElementById('fieldRollNumber').value = ex.rollNumber || '';
        document.getElementById('fieldStatus').value = ex.status || 'Upcoming';
        document.getElementById('fieldResult').value = ex.result || 'Pending';
        document.getElementById('fieldNotes').value = ex.notes || '';
        document.getElementById('modalTitle').textContent = 'Edit — ' + ex.name;
        document.getElementById('examModal').classList.remove('hidden');
      });
      ['btnCloseModal', 'btnCancelModal'].forEach(id => document.getElementById(id).addEventListener('click', () => document.getElementById('examModal').classList.add('hidden')));
      document.getElementById('examForm').addEventListener('submit', e => {
        e.preventDefault();
        const id = document.getElementById('fieldId').value;
        const idx = exams.findIndex(x => x.id === id);
        const base = idx >= 0 ? exams[idx] : { id: 'ex-' + Date.now(), category: 'Other', shiftTime: '', admitCard: 'Not Released', expectedResultDate: '', applicationUrl: '', callLetterUrl: '' };
        const nextItem = {
          ...base,
          name: document.getElementById('fieldName').value.trim(),
          stage: document.getElementById('fieldStage').value.trim(),
          startDate: document.getElementById('fieldStartDate').value,
          examDateText: document.getElementById('fieldExamDateText').value.trim(),
          centre: document.getElementById('fieldCentre').value.trim(),
          regNumber: document.getElementById('fieldRegNumber').value.trim(),
          rollNumber: document.getElementById('fieldRollNumber').value.trim(),
          status: document.getElementById('fieldStatus').value,
          result: document.getElementById('fieldResult').value,
          notes: document.getElementById('fieldNotes').value.trim()
        };
        if (idx >= 0) exams[idx] = nextItem; else exams.push(nextItem);
        save(); document.getElementById('examModal').classList.add('hidden'); render();
      });
      document.getElementById('btnExportCSV').addEventListener('click', () => {
        const cols = ['Exam','Stage','Date','Centre','Reg No','Roll No','Status','Result'];
        const csv = [cols.join(','), ...exams.map(e => [e.name,e.stage,e.examDateText,e.centre,e.regNumber,e.rollNumber,e.status,e.result].map(v => '"' + String(v||'').replace(/"/g,'""') + '"').join(','))].join('\\n');
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'exam_tracker.csv'; a.click();
      });
      render();
    })();
  <\/script>
</body>
</html>`;
}
