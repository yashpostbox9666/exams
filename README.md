# Exam Command Center — 2026–2027 (Yashwanth M)

A modern **Vite + React + TypeScript PWA** built from the Exam Command Center dossier, featuring an installable Progressive Web App manifest, offline Service Worker precaching, interactive views, Google Drive / Canva quick links, and portable HTML / CSV / JSON exports.

## Features

- **Zero-Form Drag & Drop Auto-Detection:** Drop any Call Letter, Application Form PDF, Scorecard, or Screenshot anywhere on the page (or inside Add Exam) to extract Exam Name, Stage, Category, Exam Date, Shift/Reporting Time, Venue/Code, Reg No., Roll No., and Result status automatically using PDF.js + Tesseract OCR (plus optional Gemini AI boost) and store local attachments offline in IndexedDB
- **Hourly Google Drive Verification & Auto-Import:** Automatically monitors your tracked Drive folders every 60 minutes (Apps Script Bridge, Drive API Key, Google Sign-In OAuth, or Local Drive Folder), skips already-linked Drive files, and auto-adds new files into your schedule
- **5 Interactive Views:** Calendar (with monthly jump pills & daily dossier), Cards, Table, Timeline, and Document Vault
- **Next Target Mission Hero:** Automatic live countdown to the nearest upcoming exam (`T-X` days) with direct Application & Call Letter PDF actions
- **Installable PWA:** Real `manifest.webmanifest` + offline Service Worker (`sw.js`) built automatically with hashed production assets
- **Portable Standalone Snapshot (`exam_tracker.html`):** Downloads a clean single-file HTML snapshot with your latest edits and profile photo baked in
- **Backup & Restore:** Export CSV (Google Sheets ready) or JSON backup, import JSON backups, or reset to the 23-exam Drive dossier
- **Ready to Deploy:** Includes `netlify.toml` and `vercel.json` configs for instant deployment of `dist/`

## Local Development

```bash
npm install
npm run dev
```

## Production Build & Preview

```bash
npm run test
npm run build
npm run preview
```

Then open `http://127.0.0.1:4173` in your browser, or deploy the generated `dist/` folder directly to Netlify (`app.netlify.com/drop`) or Vercel.
