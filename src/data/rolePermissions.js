/**
 * Shared role permission catalog.
 * Used by Create / View / Edit role pages.
 *
 * Permission acronyms (display order follows spec):
 *   CRUD     = Create, List, View, Update, Delete
 *   CLONE    = View, List, Create, Update, Clone
 *   DOWNLOAD = View, List, Update, Create, Download
 *   VLU      = View, List, Update
 *   CLVU     = Create, List, View, Update
 */
export const PERM = {
  CRUD: ['Create', 'List', 'View', 'Update', 'Delete'],
  CLONE: ['View', 'List', 'Create', 'Update', 'Clone'],
  DOWNLOAD: ['View', 'List', 'Update', 'Create', 'Download'],
  VLU: ['View', 'List', 'Update'],
  CLVU: ['Create', 'List', 'View', 'Update'],
};

// For display in the table we show permissions in a consistent readable order.
// "Available Permissions" and "Granted Permissions" join these with ", ".
export const PERM_DISPLAY_ORDER = ['View', 'List', 'Create', 'Update', 'Delete', 'Clone', 'Download'];

export function orderPerms(perms) {
  const set = new Set(perms || []);
  return PERM_DISPLAY_ORDER.filter((p) => set.has(p));
}

export function samePermSet(a, b) {
  if (a.length !== b.length) return false;
  const sa = new Set(a);
  return b.every((p) => sa.has(p));
}

function mod(name, submodules) {
  return { name, submodules };
}
function sub(name, screens, opts = {}) {
  return { name, screens, placeholder: !!opts.placeholder };
}
function scr(name, perms) {
  return { name, perms: [...perms] };
}

export const ROLE_PERMISSION_MODULES = [
  mod('Contacts', [
    sub('Contacts - Parent Company', [
      scr('Basic Info', PERM.CRUD),
      scr('Department Poc S', PERM.CRUD),
      scr('Credit Terms', PERM.CRUD),
      scr('Address', PERM.CRUD),
      scr('Bank', PERM.CRUD),
      scr('Document', PERM.VLU),
      scr('Other Details', PERM.CRUD),
      scr('Comment', PERM.VLU),
      scr('Documents', PERM.CRUD),
      scr('Comments', PERM.CRUD),
      scr('Associated Distributors', PERM.CRUD),
    ]),
    sub('Contacts - Distributor', [
      scr('Department Poc S', PERM.CRUD),
      scr('Basic Info', PERM.CRUD),
      scr('Credit Terms', PERM.CRUD),
      scr('Bank', PERM.CRUD),
      scr('Other Details', PERM.CRUD),
      scr('Address', PERM.CRUD),
      scr('Document', PERM.VLU),
      scr('Comment', PERM.VLU),
      scr('Documents', PERM.CRUD),
      scr('Comments', PERM.CRUD),
    ]),
  ]),
  mod('Access History', [
    sub('Access History - Access History', [
      scr('Access History', PERM.CRUD),
    ]),
  ]),
  mod('Purchase', [
    // (*) No screen list provided. Keep existing rows if any; otherwise placeholder.
    sub('Purchase - Payments', [scr('Payments', PERM.CRUD)], { placeholder: true }),
    sub('Purchase - Production Milestone', [scr('Production Milestone', PERM.CRUD)], { placeholder: true }),
    sub('Purchase - Order', [scr('Order', PERM.CRUD)], { placeholder: true }),
    sub('Purchase - Bills', [scr('Bills', PERM.CRUD)], { placeholder: true }),
  ]),
  mod('Settings', [
    sub('Settings - Data Setups', [
      scr('Products - Sleeve Type', PERM.CLONE),
      scr('Products - Category', PERM.CLONE),
      scr('Products - Size Types', PERM.CLONE),
      scr('Products - Decoration Type', PERM.CLONE),
      scr('Onboarding', PERM.CLONE),
      scr('Products - UOM', PERM.CLONE),
      scr('Sequence', PERM.CRUD),
      scr('Products - Logo Placements', PERM.CLONE),
      scr('Products - Material', PERM.CLONE),
      scr('Products - Fit Types', PERM.CLONE),
      scr('Products - Worked On', PERM.CLONE),
      scr('Contacts - Payment Terms', PERM.CLONE),
      scr('Payment Invoice', PERM.CLONE),
      scr('Quote - Estimation Delivery Date', PERM.CLONE),
      scr('Quote - Expires On', PERM.CLONE),
      scr('Purchase Bills Adjustment Type', PERM.CLVU),
      scr('Vendor Self Audit Form', PERM.CLVU),
      scr('Shipment Carrier', PERM.CRUD),
      scr('Packing List Carton', PERM.CLVU),
      scr('Purchase Payment Adjustment Type', PERM.CLVU),
      scr('Purchase Payment Type', PERM.CLVU),
      scr('Standard Shipping Charge', PERM.CLVU),
      scr('Invoices-Freight Cost Type', PERM.CRUD),
    ]),
    sub('Settings - Departments', [scr('Departments', PERM.CRUD)]),
    sub('Settings - Organization Settings', [
      scr('Basic Info', PERM.CRUD),
      scr('History', PERM.CRUD),
    ]),
  ]),
  mod('Setup', [
    sub('Setup - Branch', [
      scr('Basic Info', PERM.CRUD),
      scr('History', PERM.CRUD),
    ]),
    sub('Setup - Roles', [scr('Roles', PERM.CRUD)]),
    sub('Setup - Users', [
      scr('Basic Info', PERM.CRUD),
      scr('History', PERM.CRUD),
    ]),
    // (*) No screen list provided.
    sub('Setup - Approval Workflow', [scr('Approval Workflow', PERM.CRUD)], { placeholder: true }),
    sub('Setup - Bank', [
      scr('Basic Info', PERM.CRUD),
      scr('History', PERM.CRUD),
    ]),
    // (*) No screen list provided.
    sub('Setup - Process Flow', [scr('Process Flow', PERM.CRUD)], { placeholder: true }),
    // (*) No screen list provided.
    sub('Setup - Notification Workflow', [scr('Notification Workflow', PERM.CRUD)], { placeholder: true }),
  ]),
  mod('Leads', [
    sub('Leads - Leads', [scr('Contact Form Submissions', PERM.CRUD)]),
  ]),
  mod('Payment Receipt', [
    // (*) No screen list provided.
    sub('Payment Receipt - Payment Receipt', [scr('Payment Receipt', PERM.CRUD)], { placeholder: true }),
  ]),
  mod('Dashboard', [
    sub('Dashboard - Dashboard', [scr('Dashboard', PERM.CRUD)]),
  ]),
  mod('Shipment', [
    // (*) No screen list provided.
    sub('Shipment - Shipment', [scr('Shipment', PERM.CRUD)], { placeholder: true }),
  ]),
  mod('Products', [
    // (*) No screen list provided.
    sub('Products - Products', [scr('Products', PERM.CRUD)], { placeholder: true }),
  ]),
  mod('Design', [
    // (*) No screen list provided.
    sub('Design - Trending Designs', [scr('Trending Designs', PERM.CRUD)], { placeholder: true }),
    sub('Design - Design Repository', [
      scr('New Records', PERM.DOWNLOAD),
      scr('Existing Records', PERM.DOWNLOAD),
    ]),
    sub('Design - Design Request', [
      scr('Documents', PERM.CRUD),
      scr('Design', PERM.CRUD),
      scr('Comments', PERM.CRUD),
      scr('History', PERM.CRUD),
      scr('Document', PERM.CLVU),
      scr('Basic Info', PERM.CRUD),
    ]),
    // (*) No screen list provided.
    sub('Design - Design Concept Template', [scr('Design Concept Template', PERM.CRUD)], { placeholder: true }),
  ]),
  mod('Vendors', [
    // (*) No screen list provided.
    sub('Vendors - PO Data Setup', [scr('PO Data Setup', PERM.CRUD)], { placeholder: true }),
    // (*) No screen list provided.
    sub('Vendors - Documents', [scr('Documents', PERM.CRUD)], { placeholder: true }),
    // (*) No screen list provided.
    sub('Vendors - Inventory', [scr('Inventory', PERM.CRUD)], { placeholder: true }),
    // (*) No screen list provided.
    sub('Vendors - Basic Info', [scr('Basic Info', PERM.CRUD)], { placeholder: true }),
    // (*) No screen list provided.
    sub('Vendors - Users', [scr('Users', PERM.CRUD)], { placeholder: true }),
  ]),
  mod('Invoices-Freight', [
    // (*) Screen list not provided; use List, View, Create, Update per spec.
    sub('Invoices-Freight - Invoices-Freight', [scr('Invoices-Freight', PERM.CLVU)], { placeholder: true }),
  ]),
  mod('Sales', [
    sub('Sales - Quote', [
      scr('Design Product Pricing', PERM.DOWNLOAD),
      scr('Summary Discount', PERM.DOWNLOAD),
      scr('Proforma Invoice', PERM.DOWNLOAD),
      scr('Basic Details', PERM.DOWNLOAD),
    ]),
    sub('Sales - Order', [
      scr('Proforma Invoice', PERM.DOWNLOAD),
      scr('Basic Details', PERM.DOWNLOAD),
      scr('Design Product Pricing', PERM.DOWNLOAD),
      scr('Summary Discount', PERM.DOWNLOAD),
    ]),
    sub('Sales - Invoice', [
      scr('Basic Details', PERM.DOWNLOAD),
      scr('Design Product Pricing', PERM.DOWNLOAD),
      scr('Summary Discount', PERM.DOWNLOAD),
      scr('Proforma Invoice', PERM.DOWNLOAD),
    ]),
    sub('Sales - Estimate Quote', [
      scr('Select Product', PERM.DOWNLOAD),
      scr('Configure Details', PERM.DOWNLOAD),
      scr('Review Quote', PERM.DOWNLOAD),
    ]),
  ]),
  mod('Catalog', [
    // (*) No screen list provided.
    sub('Catalog - Catalog Statistics', [scr('Catalog Statistics', PERM.CRUD)], { placeholder: true }),
    sub('Catalog - Catalog View', [scr('Catalog View', PERM.CRUD)]),
  ]),
];

export function screenKey(moduleName, submoduleName, screenName) {
  return `${moduleName}|||${submoduleName}|||${screenName}`;
}

export function parseScreenKey(key) {
  const [moduleName, submoduleName, screenName] = String(key).split('|||');
  return { moduleName, submoduleName, screenName };
}

export function forEachScreen(cb) {
  ROLE_PERMISSION_MODULES.forEach((m) => {
    m.submodules.forEach((sm) => {
      sm.screens.forEach((sc) => {
        cb(m, sm, sc, screenKey(m.name, sm.name, sc.name));
      });
    });
  });
}

export function allScreenKeys() {
  const keys = [];
  forEachScreen((m, sm, sc, key) => keys.push(key));
  return keys;
}

export function buildEmptyGrants() {
  return {};
}

// Returns a new grants object where every screen has all its available perms granted.
export function buildAllGrants() {
  const grants = {};
  forEachScreen((m, sm, sc, key) => { grants[key] = [...sc.perms]; });
  return grants;
}

export function getGrantedForScreen(grants, key) {
  const v = grants && grants[key];
  return Array.isArray(v) ? v : [];
}

export function isScreenFullyGranted(grants, key, available) {
  const g = getGrantedForScreen(grants, key);
  return available.every((p) => g.includes(p));
}

export function isScreenPartiallyGranted(grants, key, available) {
  const g = getGrantedForScreen(grants, key);
  const count = available.filter((p) => g.includes(p)).length;
  return count > 0 && count < available.length;
}

export function getSubmoduleState(grants, submodule) {
  let total = 0;
  let grantedFull = 0;
  let grantedAny = 0;
  submodule.screens.forEach((sc) => {
    total += 1;
    const key = screenKey(submodule._moduleName, submodule.name, sc.name);
    if (isScreenFullyGranted(grants, key, sc.perms)) grantedFull += 1;
    else if (isScreenPartiallyGranted(grants, key, sc.perms) || getGrantedForScreen(grants, key).length > 0) grantedAny += 1;
  });
  if (grantedFull === total && total > 0) return 'all';
  if (grantedFull > 0 || grantedAny > 0) return 'some';
  return 'none';
}

export function getModuleState(grants, module) {
  let total = 0;
  let grantedFull = 0;
  let grantedAny = 0;
  module.submodules.forEach((sm) => {
    sm.screens.forEach((sc) => {
      total += 1;
      const key = screenKey(module.name, sm.name, sc.name);
      if (isScreenFullyGranted(grants, key, sc.perms)) grantedFull += 1;
      else if (isScreenPartiallyGranted(grants, key, sc.perms) || getGrantedForScreen(grants, key).length > 0) grantedAny += 1;
    });
  });
  if (grantedFull === total && total > 0) return 'all';
  if (grantedFull > 0 || grantedAny > 0) return 'some';
  return 'none';
}

export function setScreenGrants(grants, key, available, granted) {
  const next = { ...(grants || {}) };
  const valid = (granted || []).filter((p) => available.includes(p));
  if (valid.length === 0) delete next[key];
  else next[key] = orderPerms(valid);
  return next;
}

export function toggleScreenAll(grants, module, submodule, screen, force) {
  const key = screenKey(module.name, submodule.name, screen.name);
  const currentlyAll = isScreenFullyGranted(grants, key, screen.perms);
  const nextOn = typeof force === 'boolean' ? force : !currentlyAll;
  return setScreenGrants(grants, key, screen.perms, nextOn ? screen.perms : []);
}

export function toggleSubmoduleAll(grants, module, submodule, force) {
  const state = getModuleSubState(grants, module, submodule);
  const nextOn = typeof force === 'boolean' ? force : state !== 'all';
  let next = { ...(grants || {}) };
  submodule.screens.forEach((sc) => {
    next = setScreenGrants(next, screenKey(module.name, submodule.name, sc.name), sc.perms, nextOn ? sc.perms : []);
  });
  return next;
}

export function toggleModuleAll(grants, module, force) {
  const state = getModuleState(grants, module);
  const nextOn = typeof force === 'boolean' ? force : state !== 'all';
  let next = { ...(grants || {}) };
  module.submodules.forEach((sm) => {
    sm.screens.forEach((sc) => {
      next = setScreenGrants(next, screenKey(module.name, sm.name, sc.name), sc.perms, nextOn ? sc.perms : []);
    });
  });
  return next;
}

export function getModuleSubState(grants, module, submodule) {
  let total = 0;
  let grantedFull = 0;
  let grantedAny = 0;
  submodule.screens.forEach((sc) => {
    total += 1;
    const key = screenKey(module.name, submodule.name, sc.name);
    const g = getGrantedForScreen(grants, key);
    const full = isScreenFullyGranted(grants, key, sc.perms);
    if (full) grantedFull += 1;
    else if (g.length > 0) grantedAny += 1;
  });
  if (grantedFull === total && total > 0) return 'all';
  if (grantedFull > 0 || grantedAny > 0) return 'some';
  return 'none';
}

export function countGrantedPermissions(grants) {
  let n = 0;
  Object.values(grants || {}).forEach((arr) => { if (Array.isArray(arr)) n += arr.length; });
  return n;
}

export function hasAnyGranted(grants) {
  return countGrantedPermissions(grants) > 0;
}

// Build the QA Admin default grants as shown in screenshots:
// "all Sales permissions, and List, View, Create, Update for Invoices-Freight".
export function buildQaAdminDefaultGrants() {
  let grants = {};
  const sales = ROLE_PERMISSION_MODULES.find((m) => m.name === 'Sales');
  if (sales) grants = toggleModuleAll(grants, sales, true);
  const inv = ROLE_PERMISSION_MODULES.find((m) => m.name === 'Invoices-Freight');
  if (inv) {
    inv.submodules.forEach((sm) => {
      sm.screens.forEach((sc) => {
        grants = setScreenGrants(grants, screenKey(inv.name, sm.name, sc.name), sc.perms, ['List', 'View', 'Create', 'Update']);
      });
    });
  }
  return grants;
}


// Convert old-format permissions (module -> {View,Create,Edit,Delete}) to new screen-level grants.
// Mapping: View -> List + View, Create -> Create, Edit -> Update, Delete -> Delete.
// Applied only to screens that actually have the mapped permission available.
// Old top-level "Estimate Quote" module maps to Sales > Sales - Estimate Quote.
export function migrateLegacyPermissions(legacy) {
  if (!legacy || typeof legacy !== 'object' || Array.isArray(legacy)) return {};
  const entries = Object.entries(legacy);
  if (entries.length === 0) return {};
  const looksOld = entries.some(([, v]) => v && typeof v === 'object' && !Array.isArray(v) && ('View' in v || 'Create' in v || 'Edit' in v || 'Delete' in v));
  if (!looksOld) return {};

  const mapPerm = (p) => {
    if (p === 'View') return ['View', 'List'];
    if (p === 'Create') return ['Create'];
    if (p === 'Edit') return ['Update'];
    if (p === 'Delete') return ['Delete'];
    return [];
  };

  let grants = {};
  for (const [modName, permsObj] of entries) {
    if (!permsObj || typeof permsObj !== 'object') continue;
    const enabled = ['View', 'Create', 'Edit', 'Delete'].filter((p) => !!permsObj[p]);
    if (enabled.length === 0) continue;
    const wanted = new Set();
    enabled.forEach((p) => mapPerm(p).forEach((x) => wanted.add(x)));

    const applyToModule = (module, onlySubName = null) => {
      module.submodules.forEach((sm) => {
        if (onlySubName && sm.name !== onlySubName) return;
        sm.screens.forEach((sc) => {
          const key = screenKey(module.name, sm.name, sc.name);
          const grant = sc.perms.filter((p) => wanted.has(p));
          if (grant.length > 0) {
            const existing = new Set(Array.isArray(grants[key]) ? grants[key] : []);
            grant.forEach((p) => existing.add(p));
            grants[key] = orderPerms(Array.from(existing));
          }
        });
      });
    };

    if (modName === 'Estimate Quote') {
      const sales = ROLE_PERMISSION_MODULES.find((m) => m.name === 'Sales');
      if (sales) applyToModule(sales, 'Sales - Estimate Quote');
      continue;
    }

    const mod = ROLE_PERMISSION_MODULES.find((m) => m.name === modName);
    if (mod) applyToModule(mod, null);
  }
  return sanitizeGrants(grants);
}
// Prune grants to only known screens/perms (keeps data clean, preserves unknown-safe behavior by dropping unknowns).
export function sanitizeGrants(grants) {
  const next = {};
  if (!grants || typeof grants !== 'object') return next;
  forEachScreen((m, sm, sc, key) => {
    const g = getGrantedForScreen(grants, key);
    const valid = orderPerms(g.filter((p) => sc.perms.includes(p)));
    if (valid.length > 0) next[key] = valid;
  });
  return next;
}

