import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import FilterModal from '../components/FilterModal';
import Toast, { useToast } from '../components/Toast';
import { loadFreightInvoices, saveFreightInvoices, formatMoney, formatDateMonDDYYYY } from '../data/freightInvoices';
import '../components/FilterModal.css';
import './FreightInvoices.css';

const COST_TYPES = ['Customs charge', 'Freight charges', 'Service Charge'];

function parseDateOnly(iso) {
  if (!iso) return '';
  const s = String(iso).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '';
  const y=d.getFullYear(); const mo=String(d.getMonth()+1).padStart(2,'0'); const da=String(d.getDate()).padStart(2,'0');
  return `${y}-${mo}-${da}`;
}
function Ellipsis({ value }) { const text = value == null || value === '' ? '-' : String(value); return <span className="fi-ellipsis" title={text}>{text}</span>; }

export default function FreightInvoices({ onCreate }) {
  const { toast, showToast, hideToast } = useToast(2800);
  const [rows, setRows] = useState(() => loadFreightInvoices());

  const [showFilter, setShowFilter] = useState(false);
  const [draftCostType, setDraftCostType] = useState('');
  const [draftCarrier, setDraftCarrier] = useState('');
  const [draftFrom, setDraftFrom] = useState('');
  const [draftTo, setDraftTo] = useState('');
  const [appliedCostType, setAppliedCostType] = useState('');
  const [appliedCarrier, setAppliedCarrier] = useState('');
  const [appliedFrom, setAppliedFrom] = useState('');
  const [appliedTo, setAppliedTo] = useState('');
  const [dateError, setDateError] = useState('');

  useEffect(() => { saveFreightInvoices(rows); }, [rows]);
  useEffect(() => {
    try {
      if (sessionStorage.getItem('loomwise-freight-invoice-toast') === 'created') {
        sessionStorage.removeItem('loomwise-freight-invoice-toast');
        showToast({ type: 'success', message: 'Freight invoice created successfully' });
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const refresh = () => { setRows(loadFreightInvoices()); showToast({ type: 'success', message: 'Freight invoices refreshed' }); };

  const carrierOptions = useMemo(() => {
    const set = new Set();
    rows.forEach((r) => { if (r.carrier) set.add(r.carrier); });
    return Array.from(set).sort().map((c) => ({ value: c, label: c }));
  }, [rows]);

  const filtered = useMemo(() => rows.filter((row) => {
    if (appliedCostType && row.costType !== appliedCostType) return false;
    if (appliedCarrier && row.carrier !== appliedCarrier) return false;
    const d = parseDateOnly(row.invoiceDate);
    if (appliedFrom && (!d || d < appliedFrom)) return false;
    if (appliedTo && (!d || d > appliedTo)) return false;
    return true;
  }), [rows, appliedCostType, appliedCarrier, appliedFrom, appliedTo]);

  const filterActive = Boolean(appliedCostType || appliedCarrier || appliedFrom || appliedTo);
  const openFilter = () => { setDraftCostType(appliedCostType); setDraftCarrier(appliedCarrier); setDraftFrom(appliedFrom); setDraftTo(appliedTo); setDateError(''); setShowFilter(true); };
  const applyFilter = () => {
    if (draftFrom && draftTo && draftTo < draftFrom) { setDateError('Invoice Date To cannot be before Invoice Date From.'); return; }
    setAppliedCostType(draftCostType); setAppliedCarrier(draftCarrier); setAppliedFrom(draftFrom); setAppliedTo(draftTo); setShowFilter(false);
  };
  const resetFilter = () => { setDraftCostType(''); setDraftCarrier(''); setDraftFrom(''); setDraftTo(''); setDateError(''); setAppliedCostType(''); setAppliedCarrier(''); setAppliedFrom(''); setAppliedTo(''); setShowFilter(false); };

  const onDelete = (row) => {
    if (!window.confirm(`Delete freight invoice ${row.invoiceFreightId}?`)) return;
    setRows((prev) => prev.filter((r) => r.invoiceFreightId !== row.invoiceFreightId));
    showToast({ type: 'success', message: 'Freight invoice deleted' });
  };

  const columns = useMemo(() => [
    { key: 'invoiceFreightId', label: 'Invoice-Freight ID', width: 180, render: (row) => <Ellipsis value={row.invoiceFreightId} /> },
    { key: 'trackingNo', label: 'Tracking No', width: 180, render: (row) => <Ellipsis value={row.trackingNo} /> },
    { key: 'carrier', label: 'Carrier', width: 140, render: (row) => <Ellipsis value={row.carrier} /> },
    { key: 'costType', label: 'Cost Type', width: 170, render: (row) => <Ellipsis value={row.costType} /> },
    { key: 'invoiceRefNo', label: 'Invoice Ref No', width: 170, render: (row) => <Ellipsis value={row.invoiceRefNo} /> },
    { key: 'invoiceDate', label: 'Invoice Date', width: 150, render: (row) => formatDateMonDDYYYY(row.invoiceDate), getSortValue: (row) => parseDateOnly(row.invoiceDate) || '' },
    { key: 'invoiceAmount', label: 'Invoice Amount', width: 150, render: (row) => formatMoney(row.invoiceAmount), getSortValue: (row) => Number(row.invoiceAmount) || 0 },
  ], []);

  return (
    <div className="fi-page">
      <section className="fi-header-card">
        <div className="fi-header-left">
          <h1 className="fi-title">Invoices-Freight</h1>
          <span className="fi-count">{rows.length} Records</span>
        </div>
        <div className="fi-header-right">
          <button type="button" className="fi-refresh" aria-label="Refresh" title="Refresh" onClick={refresh}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="fi-primary-btn" onClick={onCreate}><span aria-hidden="true">+</span><span>New Invoice-Freight</span></button>
        </div>
      </section>

      <RecordsTable
        className="fi-table"
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.invoiceFreightId}
        searchPlaceholder="Search Invoices-Freight..."
        searchAriaLabel="Search Invoices-Freight"
        emptyMessage="No freight invoices found"
        emptyContent={(
          <div className="fi-empty">
            <span className="fi-empty__icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            </span>
            <span className="fi-empty__text">No freight invoices found</span>
          </div>
        )}
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={filterActive}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        defaultSortKey="invoiceDate"
        defaultSortDir="desc"
        getRowActions={() => [
          { label: 'View', onClick: () => showToast({ type: 'warning', message: 'View is coming soon' }) },
          { label: 'Edit', onClick: () => showToast({ type: 'warning', message: 'Edit is coming soon' }) },
          { label: 'Delete', danger: true, onClick: onDelete },
        ]}
        minWidth={1240}
      />

      {showFilter && (
        <FilterModal
          title="Filter"
          onClose={() => setShowFilter(false)}
          onReset={resetFilter}
          onApply={applyFilter}
          width={770}
          bodyMaxHeight={0}
          footerGap={36}
          className="fi-filter-modal"
        >
          <div className="fi-filter-grid">
            <div className="fi-filter-field">
              <label className="cf-label">Cost Type</label>
              <Dropdown id="fi-filter-cost" label="Cost Type" options={COST_TYPES.map((c)=>({value:c,label:c}))} value={draftCostType} placeholder="Select Cost Type" onChange={setDraftCostType} className="fi-dd" menuClassName="fi-dd-menu" />
            </div>
            <div className="fi-filter-field">
              <label className="cf-label">Carrier</label>
              <Dropdown id="fi-filter-carrier" label="Carrier" options={carrierOptions} value={draftCarrier} placeholder="Select Carrier" onChange={setDraftCarrier} className="fi-dd" menuClassName="fi-dd-menu" />
            </div>
            <div className="fi-filter-field">
              <label className="cf-label">Invoice Date From</label>
              <DatePicker id="fi-filter-from" label="Invoice Date From" value={draftFrom} onChange={(v)=>{setDraftFrom(v); setDateError('');}} placeholder="dd/mm/yy" />
            </div>
            <div className="fi-filter-field">
              <label className="cf-label">Invoice Date To</label>
              <DatePicker id="fi-filter-to" label="Invoice Date To" value={draftTo} onChange={(v)=>{setDraftTo(v); setDateError('');}} minDate={draftFrom || ''} placeholder="dd/mm/yy" />
            </div>
          </div>
          {dateError && <p className="fi-date-error">{dateError}</p>}
        </FilterModal>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}
