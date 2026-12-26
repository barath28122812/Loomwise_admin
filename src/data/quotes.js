export const QUOTES_STORAGE_KEY = 'loomwise-quotes';

export const SEED_QUOTES = [
  {
    quoteNo: 'SPQUOTE0902',
    versionNo: 'V1',
    quoteType: 'INTERNAL',
    quoteSource: 'Email',
    createdBy: 'Indrazith M',
    createdAt: '2026-12-15T11:41:00',
    designRequest: 'Des299 (Karleigh Pacheco)',
    status: 'Pending Review',
    actionRequired: true,
    versions: [
      { versionNo: 'V1', createdAt: '2026-12-15T11:41:00', status: 'Pending Review' },
    ],
  },
  {
    quoteNo: 'SPQUOTE0900',
    versionNo: 'V2',
    quoteType: 'INTERNAL',
    quoteSource: 'Estimate Quote W/O-Po',
    createdBy: 'Harikrishnan RD',
    createdAt: '2026-12-15T10:05:00',
    designRequest: 'Des299 (Karleigh Pacheco)',
    status: 'Revised Quote',
    actionRequired: false,
    versions: [
      { versionNo: 'V1', createdAt: '2026-12-14T09:10:00', status: 'Revised Quote' },
      { versionNo: 'V2', createdAt: '2026-12-15T10:05:00', status: 'Revised Quote' },
    ],
  },
];

function cloneQuote(q) {
  return { ...q, versions: Array.isArray(q.versions) ? q.versions.map((v) => ({ ...v })) : [] };
}

export function loadQuotes() {
  try {
    const raw = localStorage.getItem(QUOTES_STORAGE_KEY);
    if (!raw) return SEED_QUOTES.map(cloneQuote);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SEED_QUOTES.map(cloneQuote);
    return parsed;
  } catch {
    return SEED_QUOTES.map(cloneQuote);
  }
}

export function saveQuotes(rows) {
  localStorage.setItem(QUOTES_STORAGE_KEY, JSON.stringify(rows));
}

export async function createQuote(record) {
  // Give the saving state a moment to render before persisting.
  await new Promise((resolve) => setTimeout(resolve, 200));
  const rows = loadQuotes();
  const saved = { ...record, quoteNo: getNextQuoteNo(rows) };
  saveQuotes([saved, ...rows]);
  return saved;
}

export function getNextQuoteNo(rows) {
  let max = 900; // so next after 902 in seed is 903; but handle general
  for (const row of rows || []) {
    const m = String(row.quoteNo || '').match(/^SPQUOTE(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]));
  }
  // ensure at least 0903 if seeds exist
  if (max < 902) max = 902;
  return `SPQUOTE${String(max + 1).padStart(4, '0')}`;
}

export function formatQuoteCreatedAt(value) {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return '-';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  let h = d.getHours();
  const min = String(d.getMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${mm}/${dd}/${yyyy} ${String(h).padStart(2, '0')}:${min} ${ampm}`;
}

export function formatQuoteDateShort(value) {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}
