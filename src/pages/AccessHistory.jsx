import { useMemo, useState, useEffect } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import Toast, { useToast } from '../components/Toast';
import { DISTRIBUTORS } from '../data/distributors';
import { loadAccessHistory, saveAccessHistory } from '../data/accessHistory';
import '../components/FilterModal.css';
import './AccessHistory.css';

const CONTACT_ID_OPTIONS = [
  'CNT00187','CNT00183','CNT00179','CNT00177','CNT00176','CNT00174','CNT00173','CNT00172','CNT00170','CNT00168',
  'CNT00166','CNT00164','CNT00163','CNT00162','CNT00160','CNT00153','CNT00151','CNT00149','CNT00148','CNT00147',
  'CNT00145','CNT00144','CNT00143','CNT00142','CNT00141','CNT00139','CNT00138','CNT00137','CNT00136','CNT00135',
  'CNT00134','CNT00133','CNT00132','CNT00131','CNT00130','CNT00129','CNT00128','CNT00127','CNT00126','CNT00125',
  'CNT00122','CNT00121','CNT00120','CNT00119','CNT00118','CNT00117','CNT00116','CNT00115','CNT00114','CNT00113',
  'CNT00112','CNT00111','CNT00110','CNT00109','CNT00108','CNT00107','CNT00106','CNT00105','CNT00104','CNT0099',
  'CNT0098','CNT0097','CNT0095','CNT0094','CNT0093','CNT0092','CNT0091','CNT0090','CNT0088','CNT0087',
  'CNT0086','CNT0084','CNT0083','CNT0079','CNT0072','CNT0071','CNT0069','CNT0068','CNT0065','CNT0064',
  'CNT0063','CNT0062','CNT0060','CNT0059','CNT0058','CNT0057','CNT0054','CNT0053','CNT0051','CNT0050',
  'CNT0048','CNT0047','CNT0046','CNT0045','CNT0043','CNT0042','CNT0041','CNT0040','CNT0039','CNT0038'
];

const EMAIL_SENT_OPTIONS = ['Yes', 'No'];

function pad2(n) { return String(n).padStart(2, '0'); }

function formatDateTime(name, isoDate, time) {
  if (!isoDate && !time && !name) return '';
  const safeName = name || '-';
  let datePart = '';
  if (isoDate) {
    const d = new Date(`${isoDate}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      datePart = `${pad2(d.getDate())} ${months[d.getMonth()]} ${d.getFullYear()}`;
    }
  }
  const timePart = time || '';
  return [safeName, datePart, timePart].filter(Boolean).join(' • ');
}

function getLoginDisplay(row) {
  if (row.loginDisplay) return row.loginDisplay;
  return formatDateTime(row.loginName || row.distributorLegalName || row.contactId, row.loginDate, row.loginTime);
}
function getLogoutDisplay(row) {
  if (row.logoutDisplay) return row.logoutDisplay;
  return formatDateTime(row.logoutName || row.distributorLegalName || row.contactId, row.logoutDate, row.logoutTime);
}

function DateTimeCell({ value }) {
  const text = value || '-';
  return <span className="ah-datetime" title={text}>{text}</span>;
}

export default function AccessHistory() {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows] = useState(() => loadAccessHistory());
  const [showFilter, setShowFilter] = useState(false);

  const [draftContactId, setDraftContactId] = useState('');
  const [draftDistributor, setDraftDistributor] = useState('');
  const [draftEmailSent, setDraftEmailSent] = useState('');
  const [draftLoginFrom, setDraftLoginFrom] = useState('');
  const [draftLoginTo, setDraftLoginTo] = useState('');

  const [applied, setApplied] = useState({ contactId: '', distributor: '', emailSent: '', loginFrom: '', loginTo: '' });

  useEffect(() => { saveAccessHistory(rows); }, [rows]);

  const distributorOptions = useMemo(() => {
    const names = [];
    const seen = new Set();
    for (const d of DISTRIBUTORS) {
      const name = String(d.name || '').trim();
      if (name && !seen.has(name.toLowerCase())) { seen.add(name.toLowerCase()); names.push(name); }
    }
    return names.map((n) => ({ value: n, label: n }));
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (applied.contactId && String(r.contactId) !== applied.contactId) return false;
      if (applied.distributor && String(r.distributorLegalName || '').toLowerCase() !== String(applied.distributor).toLowerCase()) return false;
      if (applied.emailSent && String(r.emailSent || '') !== applied.emailSent) return false;
      if (applied.loginFrom && String(r.loginDate || '') < applied.loginFrom) return false;
      if (applied.loginTo && String(r.loginDate || '') > applied.loginTo) return false;
      return true;
    });
  }, [rows, applied]);

  const filterActive = Boolean(applied.contactId || applied.distributor || applied.emailSent || applied.loginFrom || applied.loginTo);

  const openFilter = () => {
    setDraftContactId(applied.contactId);
    setDraftDistributor(applied.distributor);
    setDraftEmailSent(applied.emailSent);
    setDraftLoginFrom(applied.loginFrom);
    setDraftLoginTo(applied.loginTo);
    setShowFilter(true);
  };

  const applyFilter = () => {
    let from = draftLoginFrom;
    let to = draftLoginTo;
    if (from && to && to < from) {
      // enforce "cannot be before From" by clamping To up to From
      to = from;
      setDraftLoginTo(to);
    }
    setApplied({ contactId: draftContactId, distributor: draftDistributor, emailSent: draftEmailSent, loginFrom: from, loginTo: to });
    setShowFilter(false);
  };

  const resetFilter = () => {
    setDraftContactId('');
    setDraftDistributor('');
    setDraftEmailSent('');
    setDraftLoginFrom('');
    setDraftLoginTo('');
    setApplied({ contactId: '', distributor: '', emailSent: '', loginFrom: '', loginTo: '' });
    setShowFilter(false);
  };

  const columns = useMemo(() => [
    { key: 'sessionId', label: 'Session ID', width: 140, render: (row) => <span className="ah-session" title={row.sessionId || '-'}>{row.sessionId || '-'}</span> },
    { key: 'contactId', label: 'Contact ID', width: 150, render: (row) => <span className="rt-cell-text" title={row.contactId || '-'}>{row.contactId || '-'}</span> },
    { key: 'distributorLegalName', label: 'Distributor Legal Name', width: 260, render: (row) => <span className="rt-cell-text" title={row.distributorLegalName || '-'}>{row.distributorLegalName || '-'}</span> },
    { key: 'loginDateTime', label: 'Login Date & Time', width: 280, render: (row) => <DateTimeCell value={getLoginDisplay(row)} />, getSortValue: (row) => `${row.loginDate || ''} ${row.loginTime || ''}`.trim() },
    { key: 'logoutDateTime', label: 'Logout Date & Time', width: 280, render: (row) => <DateTimeCell value={getLogoutDisplay(row)} />, getSortValue: (row) => `${row.logoutDate || ''} ${row.logoutTime || ''}`.trim() },
  ], []);

  return (
    <div className="ah-page">
      <section className="ah-header-card">
        <div className="ah-header-left">
          <h1 className="ah-title">Access History</h1>
          <span className="ah-count">{filtered.length} Records</span>
        </div>
      </section>

      <RecordsTable
        className="ah-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.sessionId || row.id || String(Math.random())}
        searchPlaceholder="Search"
        searchAriaLabel="Search access history"
        emptyMessage="No access history found"
        emptyContent={(
          <div className="ah-empty">
            <span className="ah-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <circle cx="18" cy="18" r="4" />
                <path d="M18 16v2l1.5 1.5" />
              </svg>
            </span>
            <span className="ah-empty__text">No access history found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="sessionId"
        defaultSortDir="desc"
        getRowActions={() => [
          { label: 'View', onClick: () => showToast({ type: 'warning', message: 'View is coming soon' }) },
        ]}
        minWidth={1180}
      />

      {showFilter && (
        <div className="cf-overlay" role="dialog" aria-modal="true" aria-label="Filter" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowFilter(false); }}>
          <div className="cf-modal ah-filter-modal" style={{ width: 'min(820px, 100%)' }}>
            <div className="cf-modal__header">
              <h2 className="cf-modal__title">Filter</h2>
              <button type="button" className="cf-modal__close" aria-label="Close" onClick={() => setShowFilter(false)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="cf-modal__body ah-filter-body">
              <div className="ah-filter-grid">
                <div className="ah-filter-field">
                  <label className="cf-label">Contact ID</label>
                  <Dropdown
                    id="ah-filter-contact"
                    label="Contact ID"
                    options={CONTACT_ID_OPTIONS.map((v) => ({ value: v, label: v }))}
                    value={draftContactId}
                    placeholder="Select Contact ID"
                    onChange={setDraftContactId}
                    className="ah-filter-dd"
                    menuClassName="ah-filter-dd-menu"
                    searchable={true}
                    searchPlaceholder="Search Contact ID"
                  />
                </div>
                <div className="ah-filter-field">
                  <label className="cf-label">Distributor Legal Name</label>
                  <Dropdown
                    id="ah-filter-distributor"
                    label="Distributor Legal Name"
                    options={distributorOptions}
                    value={draftDistributor}
                    placeholder="Select Distributor Legal Name"
                    onChange={setDraftDistributor}
                    className="ah-filter-dd ah-filter-dd--truncate"
                    menuClassName="ah-filter-dd-menu"
                  />
                </div>
                <div className="ah-filter-field">
                  <label className="cf-label">Email Sent</label>
                  <Dropdown
                    id="ah-filter-email-sent"
                    label="Email Sent"
                    options={EMAIL_SENT_OPTIONS.map((v) => ({ value: v, label: v }))}
                    value={draftEmailSent}
                    placeholder="Select Email Sent"
                    onChange={setDraftEmailSent}
                    className="ah-filter-dd"
                    menuClassName="ah-filter-dd-menu"
                  />
                </div>
                <div className="ah-filter-field" aria-hidden="true" />
                <div className="ah-filter-field">
                  <label className="cf-label">Login Date From</label>
                  <DatePicker
                    id="ah-login-from"
                    label="Login Date From"
                    value={draftLoginFrom}
                    onChange={(v) => {
                      setDraftLoginFrom(v);
                      if (draftLoginTo && v && draftLoginTo < v) setDraftLoginTo(v);
                    }}
                    className="ah-filter-dd"
                    placeholder="dd/mm/yy"
                  />
                </div>
                <div className="ah-filter-field">
                  <label className="cf-label">Login Date To</label>
                  <DatePicker
                    id="ah-login-to"
                    label="Login Date To"
                    value={draftLoginTo}
                    minDate={draftLoginFrom || ''}
                    onChange={setDraftLoginTo}
                    className="ah-filter-dd"
                    placeholder="dd/mm/yy"
                  />
                </div>
              </div>
            </div>
            <div className="cf-modal__footer ah-filter-footer">
              <button type="button" className="cf-btn cf-btn--outline ah-filter-btn" onClick={resetFilter}>Reset</button>
              <button type="button" className="cf-btn cf-btn--solid ah-filter-btn" onClick={applyFilter}>Apply</button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}
