import { getActiveBranches, loadBranches } from './branches';

// Fallback static branches (legacy). Saved branches take precedence when present.
export const TOPBAR_BRANCHES = [
  { value: 'UK', timezone: 'Europe/London' },
  { value: 'EUR', timezone: 'Europe/Berlin' },
  { value: 'USA', timezone: 'America/New_York' },
];

export function getTopbarBranchOptions() {
  const saved = loadBranches();
  if (saved.length > 0) {
    // show all saved branches (including inactive? no - inactive not offered in dropdowns for new records;
    // but top bar must still show currently selected name if it uses it. We return all and let UI handle.)
    return saved.map((b) => ({ value: b.branchName || b.branchCode, timezone: b.timezone || '', code: b.branchCode || '', status: b.status || 'Active' }));
  }
  return TOPBAR_BRANCHES.map((b) => ({ ...b, code: b.value, status: 'Active' }));
}

export function getSelectableTopbarBranchOptions(currentValue) {
  const opts = getTopbarBranchOptions();
  return opts.filter((b) => b.status !== 'Inactive' || b.value === currentValue);
}

export function getBranchTimezoneLabel(branch) {
  const opts = getTopbarBranchOptions();
  const match = opts.find((b) => b.value === branch || b.code === branch);
  return match && match.timezone ? `${match.value} - ${match.timezone}` : (TOPBAR_BRANCHES.find((b) => b.value === branch)?.timezone ? `${branch} - ${TOPBAR_BRANCHES.find((b) => b.value === branch).timezone}` : '');
}

export function getBranchTimezone(branch) {
  const opts = getTopbarBranchOptions();
  const match = opts.find((b) => b.value === branch || b.code === branch);
  return match?.timezone || TOPBAR_BRANCHES.find((b) => b.value === branch)?.timezone || '';
}
