import { useEffect, useMemo, useState } from 'react';
import RecordsTable from '../components/RecordsTable';
import Dropdown from '../components/Dropdown';
import DatePicker from '../components/DatePicker';
import FilterModal from '../components/FilterModal';
import Toast, { useToast } from '../components/Toast';
import { loadFreightInvoices, saveFreightInvoices, formatMoney, formatDateMonDDYYYY } from '../data/freightInvoices';
import { CARRIER_OPTIONS, COST_TYPE_OPTIONS } from '../data/freightInvoiceOptions';
import '../components/FilterModal.css';
import './FreightInvoices.css';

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
function Ellipsis({ value }) { const text = value == null || String(value).trim() === '' ? '—' : String(value); return <span className="fi-ellipsis" title={text}>{text}</span>; }

function EyeIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>;
}

function EditIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5 4 4" /><path d="M4 20l4.2-.8L19 8.4 15.6 5 4.8 15.8 4 20Z" /></svg>;
}

export default function FreightInvoices({ onCreate, onView, onEdit }) {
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
      const saved = sessionStorage.getItem('loomwise-freight-invoice-toast');
      if (saved === 'created' || saved === 'updated') {
        sessionStorage.removeItem('loomwise-freight-invoice-toast');
        showToast({
          type: 'success',
          message: saved === 'created' ? 'Freight invoice created successfully' : 'Freight invoice updated successfully',
        });
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const refresh = () => { setRows(loadFreightInvoices()); showToast({ type: 'success', message: 'Freight invoices refreshed' }); };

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
        defaultSortKey=""
        defaultSortDir="desc"
        getRowActions={(row) => [
          { label: 'View', icon: <EyeIcon />, onClick: () => onView(row) },
          { label: 'Edit', icon: <EditIcon />, onClick: () => onEdit(row) },
        ]}
        portalRowActions
        closeRowMenuOnScroll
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
              <Dropdown id="fi-filter-cost" label="Cost Type" options={COST_TYPE_OPTIONS} value={COST_TYPE_OPTIONS.find((option) => option.label === draftCostType)?.value || ''} placeholder="Select Cost Type" onChange={(value) => setDraftCostType(COST_TYPE_OPTIONS.find((option) => option.value === value)?.label || '')} className="fi-dd" menuClassName="fi-dd-menu" searchable searchPlaceholder="Search cost type" />
            </div>
            <div className="fi-filter-field">
              <label className="cf-label">Carrier</label>
              <Dropdown id="fi-filter-carrier" label="Carrier" options={CARRIER_OPTIONS} value={CARRIER_OPTIONS.find((option) => option.label === draftCarrier)?.value || ''} placeholder="Select Carrier" onChange={(value) => setDraftCarrier(CARRIER_OPTIONS.find((option) => option.value === value)?.label || '')} className="fi-dd" menuClassName="fi-dd-menu" searchable searchPlaceholder="Search carrier" />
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
