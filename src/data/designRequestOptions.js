import { apiFetch } from '../api.js';

function optionRows(payload, keys) {
  if (Array.isArray(payload)) return payload;
  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key];
    if (Array.isArray(payload?.data?.[key])) return payload.data[key];
  }
  if (Array.isArray(payload?.data)) return payload.data;
  throw new Error('Options API returned an invalid response.');
}

async function fetchOptions(path, label, keys) {
  try {
    const response = await apiFetch(path);
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(payload?.message || payload?.error || `${label} options request failed (${response.status}).`);
    }
    return optionRows(payload, keys);
  } catch (error) {
    console.error(`Unable to load ${label} options.`, error);
    return [];
  }
}

function asOption(option) {
  if (typeof option === 'string') {
    return { value: option, label: option, name: option };
  }
  const name = option.name || option.fullName || option.label || option.email || '';
  const email = option.email || '';
  const value = String(option.value || option.id || option._id || option.code || email || name);
  return {
    ...option,
    value,
    name,
    email,
    label: option.label || (email && !String(name).includes(email) ? `${name} (${email})` : name),
  };
}

export async function fetchDistributors() {
  const rows = await fetchOptions('/api/distributors', 'distributor', ['distributors', 'rows']);
  return rows.map((row) => {
    const option = asOption(row);
    const id = String(row.id || row._id || row.code || option.value);
    const name = row.name || row.companyName || option.name;
    const email = row.email || '';
    return {
      ...row,
      id,
      name,
      email,
      value: id,
      label: row.label || `${name} (${email || id})`,
    };
  }).filter((row) => row.name);
}

export async function fetchDepartmentPocs(distributorId) {
  if (!distributorId) return [];
  const rows = await fetchOptions(
    `/api/distributors/${encodeURIComponent(distributorId)}/department-pocs`,
    'department POC',
    ['departmentPocs', 'pocs', 'rows'],
  );
  return rows.map((row) => {
    const option = asOption(row);
    return {
      ...option,
      value: row.name || row.fullName || row.value || row.id || row._id || option.value,
      label: option.label || option.name,
    };
  }).filter((row) => row.label);
}

export async function fetchCsExecutives() {
  const rows = await fetchOptions('/api/cs-executives', 'CS executive', ['csExecutives', 'executives', 'rows']);
  return rows.map(asOption).filter((option) => option.label);
}

export async function fetchProductTypes() {
  const rows = await fetchOptions('/api/products', 'product', ['products', 'productTypes', 'rows']);
  return rows.map((row) => typeof row === 'string' ? row : row.name || row.label || row.value).filter(Boolean);
}

export async function fetchProjectTypes() {
  const rows = await fetchOptions('/api/project-types', 'project type', ['projectTypes', 'types', 'rows']);
  return rows.map(asOption).filter((option) => option.label);
}
