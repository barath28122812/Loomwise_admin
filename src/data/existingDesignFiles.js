const STORAGE_KEY = 'loomwise-existing-design-files';

const SEED_RECORDS = [
  {
    id: 'edf-cnt009',
    contactId: 'CNT009',
    company: 'Harbour Coffee Co',
    clientName: 'Oliver Bennett',
    title: 'CNT009 - Harbour Coffee Co - Oliver Bennett',
    designCount: 1,
    designLabel: '1 Design',
    createdOn: 'Nov 28, 2026',
    files: [
      { name: 'Harbour-Coffee-Co-design.pdf', type: 'application/pdf' },
    ],
  },
  {
    id: 'edf-cnt0025',
    contactId: 'CNT0025',
    company: 'Northgate Fitness Limited',
    clientName: 'Amelia Clarke',
    title: 'CNT0025 - Northgate Fitness Limited - Amelia Clarke',
    designCount: 1,
    designLabel: '1 Design',
    createdOn: 'Jun 17, 2026',
    files: [
      { name: 'Northgate-Fitness-design.pdf', type: 'application/pdf' },
    ],
  },
  {
    id: 'edf-cnt0011',
    contactId: 'CNT0011',
    company: 'Kingsway Hotels',
    clientName: 'George Hughes',
    title: 'CNT0011 - Kingsway Hotels - George Hughes',
    designCount: 0,
    designLabel: '0 Designs',
    createdOn: 'Apr 30, 2026',
    files: [],
  },
  {
    id: 'edf-cnt001',
    contactId: 'CNT001',
    company: 'Oakleaf Garden Centre',
    clientName: 'Jack Evans',
    title: 'CNT001 - Oakleaf Garden Centre - Jack Evans',
    designCount: 0,
    designLabel: '0 Designs',
    createdOn: 'Apr 08, 2026',
    files: [],
  },
];

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeStore(rows) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
}

export function fetchExistingDesignFiles() {
  const stored = readStore();
  return stored || [...SEED_RECORDS];
}

export function saveExistingDesignFiles(rows) {
  writeStore(rows);
}

export function getNextExistingContactId(rows) {
  let maxNum = 0;
  for (const row of rows) {
    const m = String(row.contactId || '').match(/^CNT0*(\d+)$/i);
    if (m) {
      const n = parseInt(m[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  const next = Math.max(maxNum + 1, 1);
  return `CNT0${String(next).padStart(2, '0')}`.replace(/^CNT0(\d{3,})$/, 'CNT$1');
}

export function formatCreatedOn(date) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${String(date.getDate()).padStart(2, '0')}, ${date.getFullYear()}`;
}
