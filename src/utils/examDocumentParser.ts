import type {
  AdmitCardStatus,
  DetectedDocKind,
  Exam,
  ExamCategory,
  ExamStatus,
  ParsedExamExtraction,
  ResultStatus
} from '../types/exam';
import { formatExamDateInputLabel, getTodayISO, isSafeUrl } from './examHelpers';

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11
};

const FULL_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

interface ExamCatalogEntry {
  name: string;
  category: ExamCategory;
  patterns: RegExp[];
}

const EXAM_CATALOG: ExamCatalogEntry[] = [
  {
    name: 'SBI PO',
    category: 'Banking & Insurance',
    patterns: [/\bSBI\s*PO\b/i, /State\s+Bank\s+of\s+India.*Probationary\s+Officer/i, /CRPD\/PO\b/i]
  },
  {
    name: 'SBI Clerk',
    category: 'Banking & Insurance',
    patterns: [/\bSBI\s*Clerk\b/i, /Junior\s+Associate\s*\(?Customer\s+Support/i, /CRPD\/CR\b/i]
  },
  {
    name: 'IBPS RRB Office Assistant',
    category: 'Banking & Insurance',
    patterns: [/IBPS\s*RRB.*Office\s+Assistant/i, /CRP[\s-]*RRBs?.*Office\s+Assistant/i, /Multipurpose/i]
  },
  {
    name: 'IBPS RRB PO (Officer Scale-I)',
    category: 'Banking & Insurance',
    patterns: [/IBPS\s*RRB.*(?:Scale[\s-]*I|PO|Officer)/i, /CRP[\s-]*RRBs?.*(?:Scale[\s-]*I|Officer)/i]
  },
  {
    name: 'IBPS PO',
    category: 'Banking & Insurance',
    patterns: [/\bIBPS\s*PO\b/i, /CRP[\s-]*PO\/MT/i, /Probationary\s+Officers?\s*\/\s*Management\s+Trainees?/i]
  },
  {
    name: 'IBPS Clerk',
    category: 'Banking & Insurance',
    patterns: [/\bIBPS\s*Clerk\b/i, /CRP[\s-]*CSA/i, /Customer\s+Service\s+Associates?/i]
  },
  {
    name: 'IBPS SO',
    category: 'Banking & Insurance',
    patterns: [/\bIBPS\s*SO\b/i, /CRP[\s-]*SPL/i, /Specialist\s+Officers?/i]
  },
  {
    name: 'NICL AO (Scale-I)',
    category: 'Banking & Insurance',
    patterns: [/\bNICL\s*AO\b/i, /National\s+Insurance.*Administrative\s+Officer/i]
  },
  {
    name: 'NICL Assistant',
    category: 'Banking & Insurance',
    patterns: [/\bNICL\s*Assistant\b/i, /National\s+Insurance.*Assistant/i]
  },
  {
    name: 'NIACL AO (Scale-I)',
    category: 'Banking & Insurance',
    patterns: [/\bNIACL\s*AO\b/i, /New\s+India\s+Assurance.*Administrative\s+Officer/i]
  },
  {
    name: 'NIACL Assistant',
    category: 'Banking & Insurance',
    patterns: [/\bNIACL\s*Assistant\b/i, /New\s+India\s+Assurance.*Assistant/i]
  },
  {
    name: 'UIICL AO (Scale-I)',
    category: 'Banking & Insurance',
    patterns: [/\bUIICL?\s*AO\b/i, /United\s+India\s+Insurance.*Administrative\s+Officer/i]
  },
  {
    name: 'OICL AO (Scale-I)',
    category: 'Banking & Insurance',
    patterns: [/\bOICL?\s*AO\b/i, /Oriental\s+Insurance.*Administrative\s+Officer/i]
  },
  {
    name: 'RBI Grade B',
    category: 'Banking & Insurance',
    patterns: [/\bRBI\s*Grade[\s-]*B\b/i, /Reserve\s+Bank\s+of\s+India.*Grade[\s-]*B/i]
  },
  {
    name: 'RBI Assistant',
    category: 'Banking & Insurance',
    patterns: [/\bRBI\s*Assistant\b/i, /Reserve\s+Bank\s+of\s+India.*Assistant/i]
  },
  {
    name: 'NABARD Grade A',
    category: 'Banking & Insurance',
    patterns: [/\bNABARD\b/i]
  },
  {
    name: 'SEBI Grade A',
    category: 'Banking & Insurance',
    patterns: [/\bSEBI\b/i]
  },
  {
    name: 'LIC AAO',
    category: 'Banking & Insurance',
    patterns: [/\bLIC\s*AAO\b/i, /Life\s+Insurance\s+Corporation.*Assistant\s+Administrative/i]
  },
  {
    name: 'LIC ADO',
    category: 'Banking & Insurance',
    patterns: [/\bLIC\s*ADO\b/i]
  },
  {
    name: 'SSC CGL',
    category: 'SSC & Railways',
    patterns: [/\bSSC\s*CGL\b/i, /Combined\s+Graduate\s+Level/i]
  },
  {
    name: 'SSC CHSL',
    category: 'SSC & Railways',
    patterns: [/\bSSC\s*CHSL\b/i, /Combined\s+Higher\s+Secondary/i]
  },
  {
    name: 'SSC JE',
    category: 'Engineering / PSU',
    patterns: [/\bSSC\s*JE\b/i, /Junior\s+Engineer.*(?:Civil|Mechanical|Electrical|Electronics|SSC)/i, /Scientific\s+Assistant\s+in\s+IMD/i]
  },
  {
    name: 'SSC MTS',
    category: 'SSC & Railways',
    patterns: [/\bSSC\s*MTS\b/i, /Multi[\s-]Tasking\s+Staff/i]
  },
  {
    name: 'SSC CPO',
    category: 'SSC & Railways',
    patterns: [/\bSSC\s*CPO\b/i, /Sub[\s-]Inspector\s+in\s+Delhi\s+Police/i]
  },
  {
    name: 'SSC GD',
    category: 'SSC & Railways',
    patterns: [/\bSSC\s*GD\b/i, /Constable\s*\(GD\)/i]
  },
  {
    name: 'RRB JE',
    category: 'SSC & Railways',
    patterns: [/\bRRB\s*JE\b/i, /CEN\s*0?4\/202[4-9]/i, /Junior\s+Engineer.*(?:DMS|CMA|Railway\s+Recruitment)/i]
  },
  {
    name: 'RRB NTPC Graduate',
    category: 'SSC & Railways',
    patterns: [/RRB\s*NTPC\s*Graduate/i, /CEN\s*0?6\/202[4-9]/i, /Non[\s-]Technical\s+Popular\s+Categories.*Graduate/i]
  },
  {
    name: 'RRB NTPC Undergraduate',
    category: 'SSC & Railways',
    patterns: [/RRB\s*NTPC\s*Undergraduate/i, /CEN\s*0?7\/202[4-9]/i]
  },
  {
    name: 'RRB NTPC Station Master',
    category: 'SSC & Railways',
    patterns: [/RRB\s*NTPC\s*Station\s*Master/i, /CEN\s*0?8\/202[4-9]/i, /Station\s+Master.*RRB/i]
  },
  {
    name: 'RRB NTPC',
    category: 'SSC & Railways',
    patterns: [/\bRRB\s*NTPC\b/i, /Non[\s-]Technical\s+Popular\s+Categories/i]
  },
  {
    name: 'RRB ALP',
    category: 'SSC & Railways',
    patterns: [/\bRRB\s*ALP\b/i, /Assistant\s+Loco\s+Pilot/i]
  },
  {
    name: 'RRB Technician',
    category: 'SSC & Railways',
    patterns: [/\bRRB\s*Technician\b/i]
  },
  {
    name: 'RRB Group D',
    category: 'SSC & Railways',
    patterns: [/\bRRB\s*Group[\s-]*D\b/i, /Level[\s-]*1\s+Posts.*Railway/i]
  },
  {
    name: 'GATE',
    category: 'Engineering / PSU',
    patterns: [/\bGATE[\s-]*202\d\b/i, /Graduate\s+Aptitude\s+Test\s+in\s+Engineering/i]
  },
  {
    name: 'AAI JE',
    category: 'Engineering / PSU',
    patterns: [/\bAAI\s*JE\b/i, /Airports\s+Authority\s+of\s+India/i]
  },
  {
    name: 'Coal India Limited (CIL) MT',
    category: 'Engineering / PSU',
    patterns: [/\bCoal\s+India\b/i, /\bCIL\s*MT\b/i, /\bCIL202\d/i]
  },
  {
    name: 'BEL Probationary Engineer',
    category: 'Engineering / PSU',
    patterns: [/Bharat\s+Electronics\s+Limited/i, /\bBEL\s*Probationary/i, /\bBEL2\d{5,}/i]
  },
  {
    name: 'CWC Junior Executive',
    category: 'Engineering / PSU',
    patterns: [/Central\s+Warehousing\s+Corporation/i, /\bCWC\s*Junior\s*Executive/i]
  },
  {
    name: 'ISRO ICRB',
    category: 'Engineering / PSU',
    patterns: [/\bISRO\b/i, /\bICRB\b/i, /Scientist\/Engineer[\s-]*'?SC'?/i]
  },
  {
    name: 'DRDO CEPTAM',
    category: 'Engineering / PSU',
    patterns: [/\bDRDO\b/i, /\bCEPTAM\b/i]
  },
  {
    name: 'BARC OCES',
    category: 'Engineering / PSU',
    patterns: [/\bBARC\b/i, /\bOCES\b/i]
  },
  {
    name: 'UPSC EPFO (APFC / EO-AO)',
    category: 'UPSC & Central',
    patterns: [/UPSC\s*EPFO/i, /Employees'?\s+Provident\s+Fund\s+Organisation/i, /\bEO\/?AO\b/i, /\bAPFC\b/i]
  },
  {
    name: 'UPSC CSE',
    category: 'UPSC & Central',
    patterns: [/UPSC\s*(?:CSE|Civil\s+Services)/i]
  },
  {
    name: 'UPSC CDS',
    category: 'UPSC & Central',
    patterns: [/UPSC\s*CDS\b/i, /Combined\s+Defence\s+Services/i]
  },
  {
    name: 'UPSC ESE',
    category: 'UPSC & Central',
    patterns: [/UPSC\s*(?:ESE|IES)\b/i, /Engineering\s+Services\s+Examination/i]
  },
  {
    name: 'APPSC',
    category: 'UPSC & Central',
    patterns: [/\bAPPSC\b/i, /Andhra\s+Pradesh\s+Public\s+Service\s+Commission/i]
  },
  {
    name: 'TSPSC / TGPSC',
    category: 'UPSC & Central',
    patterns: [/\bT[SG]PSC\b/i, /Telangana.*Public\s+Service\s+Commission/i]
  },
  {
    name: 'ITAT Recruitment',
    category: 'UPSC & Central',
    patterns: [/\bITAT\b/i, /Income\s+Tax\s+Appellate\s+Tribunal/i]
  }
];

function normalizeSpaces(input: string): string {
  return input.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim();
}

function cleanLine(input: string): string {
  return normalizeSpaces(input).replace(/^[:\-–•|]+/, '').trim();
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '\n')
    .replace(/<style[\s\S]*?<\/style>/gi, '\n')
    .replace(/<(br|\/p|\/div|\/tr|\/li|\/h[1-6])[^>]*>/gi, '\n')
    .replace(/<t[dh][^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"');
}

function toIsoDate(year: number, monthZeroBased: number, day: number): string | null {
  if (year < 2020 || year > 2035 || monthZeroBased < 0 || monthZeroBased > 11 || day < 1 || day > 31) {
    return null;
  }
  const dt = new Date(year, monthZeroBased, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== monthZeroBased || dt.getDate() !== day) {
    return null;
  }
  return `${year}-${String(monthZeroBased + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseFlexibleDateString(fragment: string): { iso: string; displayText: string } | null {
  const s = normalizeSpaces(fragment);
  if (!s) return null;

  // YYYY-MM-DD
  const isoMatch = s.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]) - 1;
    const d = Number(isoMatch[3]);
    const iso = toIsoDate(y, m, d);
    if (iso) {
      return { iso, displayText: formatExamDateInputLabel(iso) };
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmyMatch = s.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2})\b/);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]) - 1;
    const y = Number(dmyMatch[3]);
    const iso = toIsoDate(y, m, d);
    if (iso) {
      return { iso, displayText: formatExamDateInputLabel(iso) };
    }
  }

  // Range like "February 6-21, 2027" or "February 6–21, 2027"
  const monthRangeMatch = s.match(
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})\s*[–-]\s*(\d{1,2})(?:,?\s*(20\d{2}))\b/i
  );
  if (monthRangeMatch) {
    const monthKey = monthRangeMatch[1].toLowerCase().slice(0, 3);
    const mIdx = MONTH_INDEX[monthKey] ?? MONTH_INDEX[monthRangeMatch[1].toLowerCase()];
    const d1 = Number(monthRangeMatch[2]);
    const d2 = Number(monthRangeMatch[3]);
    const y = Number(monthRangeMatch[4]);
    const iso = toIsoDate(y, mIdx, d1);
    if (iso) {
      return {
        iso,
        displayText: `${FULL_MONTH_NAMES[mIdx]} ${d1}–${d2}, ${y}`
      };
    }
  }

  // "12 December 2026" or "12th Dec, 2026"
  const dMonthY = s.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?[\s,-]+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[,\s-]+(20\d{2})\b/i
  );
  if (dMonthY) {
    const d = Number(dMonthY[1]);
    const mKey = dMonthY[2].toLowerCase().slice(0, 3);
    const mIdx = MONTH_INDEX[mKey] ?? MONTH_INDEX[dMonthY[2].toLowerCase()];
    const y = Number(dMonthY[3]);
    const iso = toIsoDate(y, mIdx, d);
    if (iso) {
      return { iso, displayText: formatExamDateInputLabel(iso) };
    }
  }

  // "December 12, 2026"
  const monthDY = s.match(
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,\s*|\s+)(20\d{2})\b/i
  );
  if (monthDY) {
    const mKey = monthDY[1].toLowerCase().slice(0, 3);
    const mIdx = MONTH_INDEX[mKey] ?? MONTH_INDEX[monthDY[1].toLowerCase()];
    const d = Number(monthDY[2]);
    const y = Number(monthDY[3]);
    const iso = toIsoDate(y, mIdx, d);
    if (iso) {
      return { iso, displayText: formatExamDateInputLabel(iso) };
    }
  }

  return null;
}

function detectDocumentKind(text: string, fileName: string, folderHint?: string): DetectedDocKind {
  const combined = `${fileName}\n${text}`;
  const lower = combined.toLowerCase();

  const scoreScorecard =
    (lower.match(/score\s*card|scorecard|marks\s+obtained|qualifying\s+status|section[\s-]*wise\s+marks|cut[\s-]*off\s+marks|provisional\s+allotment/g) ?? []).length;
  const scoreCallLetter =
    (lower.match(/call\s*letter|e[\s-]*call\s*letter|admit\s*card|e[\s-]*admit\s*card|hall\s*ticket|admission\s+certificate|venue\s+of\s+examination|reporting\s+time|gate\s+clos/g) ?? []).length;
  const scoreApp =
    (lower.match(/application\s*form|application\s+receipt|online\s+registration|confirmation\s+page|declaration\s+by\s+the\s+candidate|fee\s+paid|transaction\s+id|print\s+application|otpr/g) ?? []).length;
  const scoreNotification =
    (lower.match(/city\s+intimation|exam\s+city\s+slip|application\s+status|information\s+handout/g) ?? []).length;

  if (scoreCallLetter >= 2 || /call[\s_-]*letter|admit[\s_-]*card|hall[\s_-]*ticket/i.test(fileName)) {
    return 'call_letter';
  }
  if (scoreScorecard >= 2 || /result|score[\s_-]*card|merit/i.test(fileName)) {
    return 'result';
  }
  if (scoreApp >= 2 || /app(?:lication)?[\s_-]*(?:form|pdf|receipt)/i.test(fileName)) {
    return 'application';
  }
  if (scoreCallLetter > scoreApp && scoreCallLetter > scoreScorecard) return 'call_letter';
  if (scoreScorecard > scoreApp && scoreScorecard > 0) return 'result';
  if (scoreNotification > 0) return 'notification';
  if (scoreApp > 0) return 'application';

  if (folderHint === 'call_letter') return 'call_letter';
  if (folderHint === 'application') return 'application';
  return 'unknown';
}

function cleanFileNameToTitle(fileName: string): string {
  const base = fileName.replace(/\.[a-z0-9]{2,5}$/i, '');
  const stripped = base
    .replace(/\(\d+\)/g, ' ')
    .replace(
      /\b(call[\s_-]*letter|admit[\s_-]*card|application[\s_-]*form|application|receipt|compressed|signed|final|print|copy|yashwanth|scan|page)\b/gi,
      ' '
    )
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!stripped || stripped.length < 3) return 'New Competitive Exam';
  return stripped.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

function detectExamNameAndCategory(
  text: string,
  fileName: string
): { name: string; category: ExamCategory } {
  const sample = `${fileName}\n${text.slice(0, 3500)}`;

  for (const entry of EXAM_CATALOG) {
    if (entry.patterns.some((rx) => rx.test(sample))) {
      let name = entry.name;
      // Add GATE paper specialization & year if present
      if (name === 'GATE') {
        const gatePaper = sample.match(/\bGATE[\s-]*(20\d{2})\b[\s\S]{0,60}?\b(EC|CS|EE|ME|CE|IN|DA|Electronics)\b/i)
          ?? sample.match(/\b(EC|CS|EE|ME|CE|IN|DA)\b[\s\S]{0,40}?\bGATE[\s-]*(20\d{2})\b/i);
        const yearMatch = sample.match(/\bGATE[\s-]*(20\d{2})\b/i);
        const paperCode = gatePaper?.[2] && /^[A-Z]{2}$/i.test(gatePaper[2])
          ? gatePaper[2].toUpperCase()
          : gatePaper?.[1] && /^[A-Z]{2}$/i.test(gatePaper[1])
          ? gatePaper[1].toUpperCase()
          : '';
        const yr = yearMatch?.[1] || '2027';
        name = paperCode ? `GATE ${paperCode} Paper ${yr}` : `GATE ${yr}`;
      } else if (name === 'AAI JE') {
        const spec = sample.match(/Junior\s+Executive\s*\(([^)]{2,30})\)/i);
        if (spec) name = `AAI JE (${cleanLine(spec[1])})`;
      }
      return { name, category: entry.category };
    }
  }

  // Fallback heuristics for Category
  let category: ExamCategory = 'Other';
  if (/\b(bank|ibps|sbi|rbi|insurance|nicl|niacl|uiicl|lic|nabard)\b/i.test(sample)) {
    category = 'Banking & Insurance';
  } else if (/\b(ssc|rrb|railway|chsl|cgl|ntpc|constable)\b/i.test(sample)) {
    category = 'SSC & Railways';
  } else if (/\b(gate|psu|engineer|electronics|isro|drdo|barc|bhel|ongc|aai|cwc|cil|bel)\b/i.test(sample)) {
    category = 'Engineering / PSU';
  } else if (/\b(upsc|psc|appsc|tspsc|tgpsc|central\s+govt|gazetted|itat)\b/i.test(sample)) {
    category = 'UPSC & Central';
  }

  // Try first prominent heading line in text before filename fallback
  const lines = text
    .split(/\r?\n/)
    .map((l) => cleanLine(l))
    .filter((l) => l.length >= 4 && l.length <= 85);

  const heading = lines.find(
    (l) =>
      /\b(exam|examination|recruitment|test|board|commission|authority|limited|corporation)\b/i.test(l) &&
      !/^date|^name\s+of|^candidate|^declaration|^instruction/i.test(l)
  );

  return {
    name: heading ? heading.slice(0, 64) : cleanFileNameToTitle(fileName),
    category
  };
}

function detectStage(text: string): string {
  const parts: string[] = [];
  const lower = text.toLowerCase();

  if (/\bprelims?\b|\bpreliminary\b|phase[\s-]*i\b(?!i)/i.test(lower)) {
    parts.push('Prelims');
  } else if (/\bmains?\b|main\s+exam|phase[\s-]*ii\b/i.test(lower)) {
    parts.push('Mains');
  } else if (/\btier[\s-]*i\b(?!i)/i.test(lower)) {
    parts.push('Tier-I (CBE)');
  } else if (/\btier[\s-]*ii\b/i.test(lower)) {
    parts.push('Tier-II (CBE)');
  } else if (/\bcbt[\s-]*(?:stage)?\s*1\b/i.test(lower)) {
    parts.push('CBT Stage 1');
  } else if (/\bcbt[\s-]*(?:stage)?\s*2\b/i.test(lower)) {
    parts.push('CBT Stage 2');
  } else if (/\bpaper[\s-]*i\b(?!i)/i.test(lower)) {
    parts.push('Paper-I');
  } else if (/\bpaper[\s-]*ii\b/i.test(lower)) {
    parts.push('Paper-II');
  } else if (/recruitment\s+test/i.test(lower)) {
    parts.push('Recruitment Test (RT)');
  } else if (/\binterview\b/i.test(lower)) {
    parts.push('Interview');
  } else if (/computer\s+based\s+test|\bcbt\b/i.test(lower)) {
    parts.push('Computer Based Test (CBT)');
  }

  const advtMatch = text.match(
    /\b((?:CRPD|CRP)[\s\/-]*[A-Z0-9\/-]+|CEN\s*0?\d+\/20\d{2}|Advt\.?\s*(?:No\.?)?\s*[A-Z0-9\/-]+)\b/i
  );
  if (advtMatch) {
    const code = cleanLine(advtMatch[1]);
    if (!parts.some((p) => p.includes(code))) {
      if (parts.length > 0) {
        parts[0] = `${parts[0]} (${code})`;
      } else {
        parts.push(code);
      }
    }
  }

  const postCodeMatch = text.match(/\bPost\s*Code\s*[:\-]?\s*([A-Z0-9-]{1,12})\b/i);
  if (postCodeMatch && !parts.join(' ').includes(postCodeMatch[1])) {
    parts.push(`Post Code ${postCodeMatch[1]}`);
  }

  return parts.join(' • ');
}

function isBadCredentialToken(token: string): boolean {
  const t = token.trim();
  if (t.length < 4 || t.length > 26) return true;
  if (/^(date|name|time|male|female|general|obc|sc|st|ews|india|indian|none|null|page|status|paid|unpaid)$/i.test(t)) {
    return true;
  }
  // Must contain at least 2 digits to be a reg / roll / app / URN ID
  if ((t.match(/\d/g) ?? []).length < 2) return true;
  // Reject dates formatted like 12/12/2026 or 12-12-2026
  if (/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(t)) return true;
  return false;
}

function extractLabeledIdentifier(lines: string[], labelPatterns: RegExp[]): string {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const pattern of labelPatterns) {
      const m = line.match(pattern);
      if (m && m[1]) {
        const cleaned = cleanLine(m[1]).replace(/[,;.]$/, '');
        if (!isBadCredentialToken(cleaned)) return cleaned;
      }
      // Also check label at end of line with value on next line
      const colonSplit = pattern.source.split('[:\\-–]')[0];
      if (colonSplit && colonSplit !== pattern.source) {
        const labelOnly = new RegExp(`${colonSplit}[:\\-–]?\\s*$`, 'i');
        if (labelOnly.test(line) && !/\d{4,}/.test(line) && i + 1 < lines.length) {
          const nextTok = cleanLine(lines[i + 1]).split(/\s+/)[0] ?? '';
          if (!isBadCredentialToken(nextTok)) return nextTok;
        }
      }
    }
  }
  return '';
}

function extractRegNumber(lines: string[]): string {
  return extractLabeledIdentifier(lines, [
    /(?:Registration|Reg\.?|Application|App\.?|Online\s+Reg(?:istration)?|Candidate\s+Registration|URN|Enrollment)\s*(?:No\.?|Number|ID|Code)?\s*[:\-–]\s*(?:(?:URN|Reg\.?|No\.?|App\.?)\s+)*([A-Z0-9\/-]{5,24})/i,
    /\b(?:Reg\.?\s*No\.?|Registration\s*No\.?|URN)\s+(?:URN\s+)?([A-Z0-9\/-]{5,24})/i
  ]);
}

function extractRollNumber(lines: string[]): string {
  return extractLabeledIdentifier(lines, [
    /(?:Roll\s*(?:No\.?|Number)|Hall\s*Ticket\s*(?:No\.?|Number)|Admission\s*Certificate\s*No\.?|User\s*ID|Login\s*ID|Seat\s*No\.?)\s*[:\-–]\s*([A-Z0-9\/-]{5,24})/i,
    /\bRoll\s*No\.?\s+([A-Z0-9\/-]{5,24})/i
  ]);
}

function extractExamDate(lines: string[], fullText: string): { startDate: string; examDateText: string } {
  const forbiddenLabel = /(date\s+of\s+birth|dob\b|birth\s+date|printed\s+on|generated\s+on|downloaded\s+on|payment\s+date|fee\s+date|submission\s+date|applied\s+on)/i;
  const preferredLabel =
    /(date\s+of\s+(?:exam(?:ination)?|test|cbt|online\s+test)|exam(?:ination)?\s+date|test\s+date|cbt\s+date|scheduled\s+(?:date|on)|date\s*&\s*time\s+of\s+exam)/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (forbiddenLabel.test(line) && !preferredLabel.test(line)) continue;

    if (preferredLabel.test(line)) {
      const sameLine = parseFlexibleDateString(line);
      if (sameLine) {
        return { startDate: sameLine.iso, examDateText: sameLine.displayText };
      }
      if (i + 1 < lines.length) {
        const nextLine = parseFlexibleDateString(lines[i + 1]);
        if (nextLine) {
          return { startDate: nextLine.iso, examDateText: nextLine.displayText };
        }
      }
    }
  }

  // Secondary scan across lines excluding birth/print lines
  for (const line of lines) {
    if (forbiddenLabel.test(line)) continue;
    const candidate = parseFlexibleDateString(line);
    if (candidate) {
      // Favor exam period 2025-2029 over old birth years
      const year = Number(candidate.iso.slice(0, 4));
      if (year >= 2025 && year <= 2029) {
        return { startDate: candidate.iso, examDateText: candidate.displayText };
      }
    }
  }

  // Fallback on full text for ranges like "February 6-21, 2027"
  const fullParsed = parseFlexibleDateString(fullText);
  if (fullParsed && Number(fullParsed.iso.slice(0, 4)) >= 2025) {
    return { startDate: fullParsed.iso, examDateText: fullParsed.displayText };
  }

  return { startDate: '', examDateText: 'TBA' };
}

function extractShiftAndTime(lines: string[], fullText: string): string {
  let shiftLabel = '';
  let examSlot = '';
  let reporting = '';

  const shiftMatch = fullText.match(/\b(Shift[\s-]*(?:I{1,3}|IV|[1-4])|(?:Morning|Afternoon|Evening)\s+Shift)\b/i);
  if (shiftMatch) {
    shiftLabel = normalizeSpaces(shiftMatch[1]);
  }

  for (const line of lines) {
    if (!reporting) {
      const repMatch = line.match(
        /Reporting\s*Time\s*[:\-–]?\s*(\d{1,2}[:.]\d{2}\s*(?:AM|PM|hrs|Hrs)?)/i
      );
      if (repMatch) {
        reporting = `Reporting: ${normalizeSpaces(repMatch[1].replace('.', ':'))}`;
      }
    }
    if (!examSlot) {
      const slotMatch = line.match(
        /(?:Exam(?:ination)?\s*Time|Test\s*Time|Timing|Session\s*Time)\s*[:\-–]?\s*(\d{1,2}[:.]\d{2}\s*(?:AM|PM)?\s*(?:to|[-–])\s*\d{1,2}[:.]\d{2}\s*(?:AM|PM)?)/i
      );
      if (slotMatch) {
        examSlot = normalizeSpaces(slotMatch[1].replace(/\s*(?:to|-)\s*/i, ' – '));
      }
    }
  }

  if (!examSlot) {
    const genericRange = fullText.match(
      /\b(\d{1,2}:\d{2}\s*(?:AM|PM)\s*[-–to]+\s*\d{1,2}:\d{2}\s*(?:AM|PM))\b/i
    );
    if (genericRange) {
      examSlot = normalizeSpaces(genericRange[1].replace(/\s*(?:to|-)\s*/i, ' – '));
    }
  }

  const combined: string[] = [];
  if (shiftLabel) combined.push(shiftLabel);
  if (examSlot) combined.push(examSlot);
  if (reporting) {
    combined.push(combined.length > 0 ? `(${reporting})` : reporting);
  }
  return combined.join(' • ').replace('• (', '(');
}

function extractCentre(lines: string[]): string {
  const venueLabel =
    /^(?:Venue\s+of\s+Exam(?:ination)?|Exam(?:ination)?\s+Cent(?:re|er)(?:\s+Name(?:\s*&\s*Address)?)?|Test\s+Cent(?:re|er)|Allotted\s+(?:Cent(?:re|er)|Venue)|Venue\s+Name(?:\s*&\s*Address)?)\s*[:\-–]?\s*(.*)$/i;

  let venue = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(venueLabel);
    if (m) {
      const parts: string[] = [];
      if (m[1] && cleanLine(m[1]).length > 2) {
        parts.push(cleanLine(m[1]));
      }
      // Capture up to 2 continuation address lines before hitting another label
      for (let j = i + 1; j <= Math.min(lines.length - 1, i + 2); j++) {
        const nxt = lines[j];
        if (/^(Registration|Roll|Reporting|Gate|Shift|Password|Date\s+of|Signature|Instructions|Venue\s+Code)/i.test(nxt)) {
          break;
        }
        if (cleanLine(nxt).length > 3) {
          parts.push(cleanLine(nxt));
        }
      }
      if (parts.length > 0) {
        venue = parts.join(', ');
        break;
      }
    }
  }

  if (!venue) {
    const idzLine = lines.find((l) => /iON\s+Digital\s+Zone|\biDZ\b/i.test(l));
    if (idzLine) venue = idzLine;
  }

  // Append Venue / Centre Code if mentioned separately
  const joined = lines.join('\n');
  const codeMatch = joined.match(/\b(?:Venue|Cent(?:re|er))\s*Code\s*[:\-–]?\s*([A-Z0-9\s-]{2,12})/i);
  if (codeMatch && venue && !venue.toLowerCase().includes(codeMatch[1].trim().toLowerCase())) {
    venue = `${venue} • Venue ${cleanLine(codeMatch[1])}`;
  }

  if (!venue) {
    const prefCity = joined.match(
      /(?:Exam\s+City\s*(?:Preference|Choice)?\s*(?:1|I)?|Preference\s*1|First\s+Choice\s+City|Allotted\s+City)\s*[:\-–]?\s*([A-Za-z][A-Za-z\s,-]{2,40})/i
    );
    if (prefCity) {
      venue = `Pref 1: ${cleanLine(prefCity[1]).split(/\n/)[0]}`;
    }
  }

  return venue.slice(0, 180);
}

function extractExpectedResultDate(lines: string[]): string {
  for (const line of lines) {
    const m = line.match(
      /(?:Expected\s+Result(?:\s+Date)?|Tentative\s+Result|Declaration\s+of\s+Result)\s*[:\-–]?\s*([A-Za-z0-9,\s–-]{4,40})/i
    );
    if (m && m[1]) return cleanLine(m[1]);
  }
  return '';
}

function detectResultStatus(text: string, docKind: DetectedDocKind): ResultStatus {
  if (docKind !== 'result') return 'Pending';
  if (/\bnot\s+qualified\b|\bnot\s+shortlisted\b|\bunsuccessful\b/i.test(text)) {
    return 'Not Qualified';
  }
  if (/\bprovisionally\s+selected\b|\bselected\b|\ballotted\b/i.test(text)) {
    return 'Selected';
  }
  if (/\bqualified\b|\bshortlisted\b|\bcleared\b/i.test(text)) {
    return 'Qualified';
  }
  return 'Awaited';
}

function extractNotes(lines: string[], docKind: DetectedDocKind, sourceLabel: string): string {
  const chunks: string[] = [];
  const joined = lines.join('\n');

  const marksMatch = joined.match(
    /(?:Total\s+(?:Marks|Score)\s+Obtained|Marks\s+Scored|Percentile)\s*[:\-–]?\s*([0-9.\/ ]{1,20})/i
  );
  if (marksMatch) {
    chunks.push(`Score: ${cleanLine(marksMatch[1])}`);
  }

  const mainsMatch = joined.match(/\bMains\s+(?:exam\s+)?(?:scheduled|on|date)\s*[:\-–]?\s*([A-Za-z0-9,\s–-]{5,32})/i);
  if (mainsMatch) {
    chunks.push(`Mains: ${cleanLine(mainsMatch[1])}`);
  }

  const rrbBoard = joined.match(/\b(RRB\s+(?:Chennai|Bengaluru|Secunderabad|Hyderabad|Mumbai|Kolkata|Delhi))\b/i);
  if (rrbBoard) {
    chunks.push(rrbBoard[1]);
  }

  if (docKind === 'call_letter') {
    const carryMatch = joined.match(/(carry\s+(?:original\s+)?photo\s+id[^.\n]{0,80})/i);
    if (carryMatch) chunks.push(cleanLine(carryMatch[1]));
  }

  if (chunks.length === 0 && sourceLabel) {
    chunks.push(`Auto-detected from ${sourceLabel}`);
  }
  return chunks.join(' • ').slice(0, 220);
}

/**
 * Pure deterministic parser taking already-extracted text + filename.
 * Tuned for Indian government, banking, PSU, SSC, RRB, GATE, and UPSC documents.
 */
export function parseExamText(
  rawText: string,
  fileName: string,
  options?: {
    folderHint?: 'application' | 'call_letter' | 'completed' | 'auto';
    driveUrl?: string;
    extractionMethod?: ParsedExamExtraction['extractionMethod'];
    todayIso?: string;
  }
): ParsedExamExtraction {
  const todayIso = options?.todayIso ?? getTodayISO();
  const normalizedText = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  const lines = normalizedText
    .split('\n')
    .map((l) => cleanLine(l))
    .filter(Boolean);

  const docKind = detectDocumentKind(normalizedText, fileName, options?.folderHint);
  const { name, category } = detectExamNameAndCategory(normalizedText, fileName);
  const stage = detectStage(normalizedText);
  const { startDate, examDateText } = extractExamDate(lines, normalizedText);
  const shiftTime = extractShiftAndTime(lines, normalizedText);
  const centre = extractCentre(lines);
  const regNumber = extractRegNumber(lines);
  const rollNumber = extractRollNumber(lines);
  const expectedResultDate = extractExpectedResultDate(lines);
  const result = detectResultStatus(normalizedText, docKind);

  let status: ExamStatus = startDate ? 'Upcoming' : 'Applied';
  if (options?.folderHint === 'completed' || (startDate && startDate < todayIso)) {
    status = 'Completed';
  } else if (docKind === 'result') {
    status = 'Completed';
  } else if (docKind === 'application' && !startDate) {
    status = 'Applied';
  }

  let admitCard: AdmitCardStatus = 'Not Released';
  if (docKind === 'call_letter') {
    admitCard = 'Downloaded';
  } else if (docKind === 'notification' && /city|admission\s+certificate/i.test(normalizedText)) {
    admitCard = 'Available';
  }

  // Also grab any Drive URL embedded directly in text if driveUrl isn't provided
  const embeddedDriveUrlMatch = normalizedText.match(
    /https:\/\/drive\.google\.com\/file\/d\/[a-zA-Z0-9_-]+[^\s"')>]*/i
  );
  const driveLink =
    (options?.driveUrl && isSafeUrl(options.driveUrl) ? options.driveUrl : '') ||
    (embeddedDriveUrlMatch ? embeddedDriveUrlMatch[0] : '');

  let applicationUrl = '';
  let callLetterUrl = '';
  if (driveLink) {
    if (docKind === 'call_letter' || options?.folderHint === 'call_letter') {
      callLetterUrl = driveLink;
    } else {
      applicationUrl = driveLink;
    }
  }

  const notes = extractNotes(lines, docKind, fileName);

  const detectedFields: string[] = [];
  if (name) detectedFields.push('Exam Name');
  if (stage) detectedFields.push('Stage');
  if (startDate || (examDateText && examDateText !== 'TBA')) detectedFields.push('Exam Date');
  if (shiftTime) detectedFields.push('Shift / Time');
  if (centre) detectedFields.push('Venue / Centre');
  if (regNumber) detectedFields.push('Reg No.');
  if (rollNumber) detectedFields.push('Roll No.');
  if (expectedResultDate) detectedFields.push('Expected Result');
  if (applicationUrl || callLetterUrl) detectedFields.push('Drive Link');

  const confidence: ParsedExamExtraction['confidence'] =
    detectedFields.length >= 4 ? 'high' : detectedFields.length >= 2 ? 'medium' : 'low';

  return {
    draft: {
      name,
      category,
      stage,
      examDateText,
      startDate,
      shiftTime,
      expectedResultDate,
      centre,
      regNumber,
      rollNumber,
      admitCard,
      status,
      result,
      applicationUrl,
      callLetterUrl,
      notes
    },
    docKind,
    confidence,
    detectedFields,
    rawTextPreview: normalizedText.slice(0, 600),
    extractionMethod:
      options?.extractionMethod ?? (normalizedText.length > 0 ? 'text' : 'filename-fallback')
  };
}

let pdfWorkerConfigured = false;

async function extractPdfTextWithPdfJs(
  bytes: Uint8Array,
  onProgress?: (msg: string) => void
): Promise<{ text: string; scannedFallbackText: string; method: 'pdf-text' | 'ocr' }> {
  onProgress?.('Reading PDF document...');
  const pdfjs = await import('pdfjs-dist');

  if (!pdfWorkerConfigured && typeof window !== 'undefined' && typeof Worker !== 'undefined') {
    try {
      const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
      if (workerMod?.default) {
        pdfjs.GlobalWorkerOptions.workerSrc = workerMod.default;
        pdfWorkerConfigured = true;
      }
    } catch {
      // Proceed even if worker URL cannot resolve in non-Vite test runners
    }
  }

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(bytes),
    useWorkerFetch: false,
    verbosity: 0
  });
  const pdf = await loadingTask.promise;
  const pageCount = Math.min(pdf.numPages, 6);
  const pageTexts: string[] = [];

  for (let p = 1; p <= pageCount; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();

    // Cluster PDF text items by visual Y coordinate so table labels and values align properly
    const rowBuckets: Array<{ y: number; items: Array<{ x: number; str: string }> }> = [];
    for (const rawItem of content.items) {
      if (!('str' in rawItem) || typeof rawItem.str !== 'string') continue;
      const str = rawItem.str;
      if (!str.trim()) continue;
      const x = Array.isArray(rawItem.transform) ? Number(rawItem.transform[4] ?? 0) : 0;
      const y = Array.isArray(rawItem.transform) ? Number(rawItem.transform[5] ?? 0) : 0;

      let bucket = rowBuckets.find((b) => Math.abs(b.y - y) <= 3.5);
      if (!bucket) {
        bucket = { y, items: [] };
        rowBuckets.push(bucket);
      }
      bucket.items.push({ x, str });
    }

    rowBuckets.sort((a, b) => b.y - a.y);
    const lines = rowBuckets.map((b) =>
      b.items
        .sort((a, bItem) => a.x - bItem.x)
        .map((it) => it.str)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
    );
    pageTexts.push(lines.filter(Boolean).join('\n'));
  }

  const directText = pageTexts.join('\n').trim();
  if (directText.replace(/\s+/g, '').length >= 60) {
    return { text: directText, scannedFallbackText: '', method: 'pdf-text' };
  }

  // Scanned PDF fallback via canvas + Tesseract OCR when running in a browser canvas context
  if (typeof document !== 'undefined' && pdf.numPages >= 1) {
    try {
      onProgress?.('Scanned PDF detected — running OCR...');
      const pagesToOcr = Math.min(pdf.numPages, 2);
      const ocrChunks: string[] = [];
      for (let p = 1; p <= pagesToOcr; p++) {
        const page = await pdf.getPage(p);
        const viewport = page.getViewport({ scale: 1.8 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (blob) {
          const ocrText = await runTesseractOcr(blob, onProgress);
          if (ocrText) ocrChunks.push(ocrText);
        }
      }
      const joined = ocrChunks.join('\n').trim();
      if (joined.length > directText.length) {
        return { text: joined, scannedFallbackText: joined, method: 'ocr' };
      }
    } catch {
      // Ignore OCR errors offline
    }
  }

  return { text: directText, scannedFallbackText: '', method: 'pdf-text' };
}

async function runTesseractOcr(
  input: Blob | Uint8Array | File,
  onProgress?: (msg: string) => void
): Promise<string> {
  try {
    onProgress?.('Running image OCR...');
    const tesseractMod = (await import('tesseract.js')) as unknown as {
      createWorker?: typeof import('tesseract.js').createWorker;
      default?: { createWorker?: typeof import('tesseract.js').createWorker };
    };
    const createWorkerFn = tesseractMod.createWorker ?? tesseractMod.default?.createWorker;
    if (!createWorkerFn) return '';
    const worker = await createWorkerFn('eng');
    const imageSource =
      input instanceof Uint8Array
        ? new Blob([new Uint8Array(input).buffer])
        : input;
    const result = await worker.recognize(imageSource);
    await worker.terminate();
    return result?.data?.text?.trim() ?? '';
  } catch {
    return '';
  }
}

async function parseWithGeminiIfAvailable(
  apiKey: string,
  textOrHint: string,
  bytes: Uint8Array,
  mimeType: string,
  fileName: string
): Promise<Partial<ParsedExamExtraction['draft']> & { docKind?: DetectedDocKind } | null> {
  if (!apiKey.trim()) return null;

  const isSupportedBinary =
    mimeType.startsWith('image/') || mimeType === 'application/pdf';

  const parts: Array<Record<string, unknown>> = [
    {
      text: `Extract structured Indian competitive exam details from this document (${fileName}). Return ONLY valid JSON with keys: name, category (one of "Banking & Insurance", "Engineering / PSU", "SSC & Railways", "UPSC & Central", "Other"), stage, examDateText, startDate (YYYY-MM-DD or ""), shiftTime, expectedResultDate, centre, regNumber, rollNumber, admitCard ("Not Released"|"Available"|"Downloaded"|"N/A"), status ("Upcoming"|"Applied"|"Completed"|"Skipped"), result ("Pending"|"Awaited"|"Qualified"|"Selected"|"Not Qualified"), notes, docKind ("call_letter"|"application"|"result"|"notification"|"unknown"). Extracted OCR/text hint:\n${textOrHint.slice(0, 8000)}`
    }
  ];

  if (isSupportedBinary && bytes.byteLength <= 4_500_000) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    parts.push({
      inline_data: {
        mime_type: mimeType,
        data: btoa(binary)
      }
    });
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
        })
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const jsonText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!jsonText) return null;
    return JSON.parse(jsonText) as Partial<ParsedExamExtraction['draft']> & {
      docKind?: DetectedDocKind;
    };
  } catch {
    return null;
  }
}

export async function parseExamFile(options: {
  bytes: Uint8Array;
  fileName: string;
  mimeType: string;
  folderHint?: 'application' | 'call_letter' | 'completed' | 'auto';
  driveUrl?: string;
  preExtractedText?: string;
  geminiApiKey?: string;
  onProgress?: (msg: string) => void;
}): Promise<ParsedExamExtraction> {
  const {
    bytes,
    fileName,
    mimeType,
    folderHint,
    driveUrl,
    preExtractedText,
    geminiApiKey,
    onProgress
  } = options;

  let extractedText = (preExtractedText ?? '').trim();
  let method: ParsedExamExtraction['extractionMethod'] = extractedText ? 'text' : 'filename-fallback';

  const lowerName = fileName.toLowerCase();
  const isPdf = mimeType === 'application/pdf' || lowerName.endsWith('.pdf');
  const isImage =
    mimeType.startsWith('image/') ||
    /\.(png|jpe?g|webp|bmp|gif)$/i.test(lowerName);

  if (!extractedText) {
    if (isPdf && bytes.byteLength > 0) {
      try {
        const pdfRes = await extractPdfTextWithPdfJs(bytes, onProgress);
        extractedText = pdfRes.text;
        method = pdfRes.method;
      } catch {
        // Ignore PDF failure; fall through to Gemini or filename
      }
    } else if (isImage && bytes.byteLength > 0) {
      const ocrText = await runTesseractOcr(bytes, onProgress);
      if (ocrText) {
        extractedText = ocrText;
        method = 'ocr';
      }
    } else if (bytes.byteLength > 0) {
      const raw = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      extractedText = lowerName.endsWith('.html') || lowerName.endsWith('.htm')
        ? stripHtmlToText(raw)
        : raw;
      method = 'text';
    }
  }

  let parsed = parseExamText(extractedText, fileName, {
    folderHint,
    driveUrl,
    extractionMethod: method
  });

  // Optional Gemini AI structured boost when user provided key & either file is image/sparse or high precision requested
  if (geminiApiKey && geminiApiKey.trim()) {
    onProgress?.('Enhancing extraction with Gemini AI...');
    const ai = await parseWithGeminiIfAvailable(
      geminiApiKey,
      extractedText,
      bytes,
      mimeType || (isPdf ? 'application/pdf' : 'text/plain'),
      fileName
    );
    if (ai) {
      parsed = {
        ...parsed,
        extractionMethod: 'gemini',
        draft: {
          ...parsed.draft,
          name: (ai.name && ai.name.trim()) || parsed.draft.name,
          category: ai.category || parsed.draft.category,
          stage: ai.stage || parsed.draft.stage,
          examDateText: ai.examDateText || parsed.draft.examDateText,
          startDate: ai.startDate || parsed.draft.startDate,
          shiftTime: ai.shiftTime || parsed.draft.shiftTime,
          expectedResultDate: ai.expectedResultDate || parsed.draft.expectedResultDate,
          centre: ai.centre || parsed.draft.centre,
          regNumber: ai.regNumber || parsed.draft.regNumber,
          rollNumber: ai.rollNumber || parsed.draft.rollNumber,
          admitCard: ai.admitCard || parsed.draft.admitCard,
          status: ai.status || parsed.draft.status,
          result: ai.result || parsed.draft.result,
          notes: ai.notes || parsed.draft.notes
        },
        docKind: ai.docKind && ai.docKind !== 'unknown' ? ai.docKind : parsed.docKind
      };
    }
  }

  return parsed;
}

function normalizeExamKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function shareCoreExamIdentity(aName: string, bName: string): boolean {
  const na = normalizeExamKey(aName);
  const nb = normalizeExamKey(bName);
  if (!na || !nb) return false;
  if (na === nb) return true;
  // Require strong overlap so "SSC CGL" doesn't match "SSC CHSL" or "SSC JE"
  const tokensA = na.split(' ').filter((w) => w.length >= 2);
  const tokensB = nb.split(' ').filter((w) => w.length >= 2);
  const shortest = tokensA.length <= tokensB.length ? tokensA : tokensB;
  const longest = tokensA.length <= tokensB.length ? tokensB : tokensA;
  return shortest.length >= 2 && shortest.every((t) => longest.includes(t));
}

function stagesCompatible(existingStage: string, incomingStage: string): boolean {
  const a = existingStage.toLowerCase();
  const b = incomingStage.toLowerCase();
  if (!a || !b) return true;
  if (a.includes('prelim') && b.includes('main')) return false;
  if (a.includes('main') && b.includes('prelim')) return false;
  if (a.includes('tier-i') && !a.includes('tier-ii') && b.includes('tier-ii')) return false;
  if (a.includes('tier-ii') && b.includes('tier-i') && !b.includes('tier-ii')) return false;
  return true;
}

export function mergeOrAddParsedExam(
  existingExams: Exam[],
  parsed: ParsedExamExtraction,
  attachment?: {
    localFileId?: string;
    localFileName?: string;
    sourceLabel?: string;
  }
): { action: 'updated' | 'added'; exam: Exam; exams: Exam[] } {
  const { draft, docKind } = parsed;

  // Locate matching exam safely (guards against shared OTRs like SSC 10026170538 across CGL/CHSL/JE)
  const matchIdx = existingExams.findIndex((ex) => {
    if (
      draft.rollNumber &&
      ex.rollNumber &&
      draft.rollNumber.toLowerCase() === ex.rollNumber.toLowerCase()
    ) {
      return true;
    }
    const nameMatch = shareCoreExamIdentity(ex.name, draft.name);
    if (!nameMatch || !stagesCompatible(ex.stage, draft.stage)) return false;

    if (draft.regNumber && ex.regNumber) {
      const a = draft.regNumber.toLowerCase();
      const b = ex.regNumber.toLowerCase();
      return a === b || b.includes(a) || a.includes(b);
    }
    return true;
  });

  if (matchIdx >= 0) {
    const existing = existingExams[matchIdx];
    const isCallLetter = docKind === 'call_letter';

    const merged: Exam = {
      ...existing,
      stage: existing.stage || draft.stage,
      examDateText:
        draft.examDateText && draft.examDateText !== 'TBA'
          ? draft.examDateText
          : existing.examDateText,
      startDate: draft.startDate || existing.startDate,
      shiftTime: draft.shiftTime || existing.shiftTime,
      expectedResultDate: draft.expectedResultDate || existing.expectedResultDate,
      centre:
        draft.centre && (!existing.centre || existing.centre.startsWith('Pref 1:') || !existing.centre.includes('Venue'))
          ? draft.centre
          : existing.centre,
      regNumber: existing.regNumber || draft.regNumber,
      rollNumber: draft.rollNumber || existing.rollNumber,
      admitCard:
        isCallLetter || draft.callLetterUrl
          ? 'Downloaded'
          : existing.admitCard !== 'Not Released'
          ? existing.admitCard
          : draft.admitCard,
      status:
        docKind === 'result' || existing.status === 'Completed'
          ? 'Completed'
          : draft.startDate
          ? draft.status
          : existing.status,
      result: docKind === 'result' && draft.result !== 'Pending' ? draft.result : existing.result,
      applicationUrl: existing.applicationUrl || draft.applicationUrl,
      callLetterUrl: draft.callLetterUrl || existing.callLetterUrl,
      notes:
        existing.notes && draft.notes && !existing.notes.includes(draft.notes)
          ? `${existing.notes} • ${draft.notes}`
          : existing.notes || draft.notes,
      localCallLetterFileId:
        isCallLetter && attachment?.localFileId
          ? attachment.localFileId
          : existing.localCallLetterFileId,
      localCallLetterFileName:
        isCallLetter && attachment?.localFileName
          ? attachment.localFileName
          : existing.localCallLetterFileName,
      localAppFileId:
        !isCallLetter && attachment?.localFileId
          ? attachment.localFileId
          : existing.localAppFileId,
      localAppFileName:
        !isCallLetter && attachment?.localFileName
          ? attachment.localFileName
          : existing.localAppFileName,
      autoDetectedSource: attachment?.sourceLabel || existing.autoDetectedSource
    };

    const next = [...existingExams];
    next[matchIdx] = merged;
    return { action: 'updated', exam: merged, exams: next };
  }

  const isCallLetter = docKind === 'call_letter';
  const created: Exam = {
    id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: draft.name,
    category: draft.category,
    stage: draft.stage,
    examDateText: draft.examDateText || 'TBA',
    startDate: draft.startDate,
    shiftTime: draft.shiftTime,
    centre: draft.centre,
    regNumber: draft.regNumber,
    rollNumber: draft.rollNumber,
    admitCard: draft.admitCard,
    status: draft.status,
    expectedResultDate: draft.expectedResultDate,
    result: draft.result,
    applicationUrl: draft.applicationUrl,
    callLetterUrl: draft.callLetterUrl,
    notes: draft.notes,
    localAppFileId: !isCallLetter ? attachment?.localFileId : undefined,
    localAppFileName: !isCallLetter ? attachment?.localFileName : undefined,
    localCallLetterFileId: isCallLetter ? attachment?.localFileId : undefined,
    localCallLetterFileName: isCallLetter ? attachment?.localFileName : undefined,
    autoDetectedSource: attachment?.sourceLabel
  };

  return {
    action: 'added',
    exam: created,
    exams: [created, ...existingExams]
  };
}
