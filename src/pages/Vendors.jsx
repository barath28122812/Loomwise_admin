import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchVendors } from '../data/vendorsStore';
import RecordsTable from '../components/RecordsTable';
import FilterModal from '../components/FilterModal';
import Dropdown from '../components/Dropdown';
import Toast, { useToast } from '../components/Toast';
import { createVendorOnboardingToken } from '../data/vendorOnboardingStore';
import './Vendors.css';

const STATUS_OPTIONS = [
  'Active',
  'Inactive',
  'Pending Review',
  'Info Required',
  'Draft',
  'Created',
  'Onboarded',
  'Pending Onboard',
  'Pending Re-review',
  'Under Vendor Review',
].map((status) => ({ value: status, label: status }));

function formatDateTime(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const pad = (n) => String(n).padStart(2, '0');
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${month}/${day}/${year} ${pad(hours)}:${minutes}:${seconds} ${ampm}`;
}

function getVendorLegalName(row) {
  const legalBusinessName = String(row.legalBusinessName || '').trim();
  if (legalBusinessName) return legalBusinessName;
  const legacyLegalName = String(row.legalName || '').trim();
  return legacyLegalName && legacyLegalName !== row.email ? legacyLegalName : '';
}

const COLUMNS = [
  { key: 'vendorId', label: 'Vendor Id', width: 160 },
  {
    key: 'legalName',
    label: 'Legal Name',
    width: 280,
    getSearchValue: getVendorLegalName,
    getSortValue: getVendorLegalName,
    render: (row) => {
      const legalName = getVendorLegalName(row);
      return <span className="rt-cell-text" title={legalName}>{legalName}</span>;
    },
  },
  { key: 'email', label: 'Email', width: 320 },
  {
    key: 'createdAt',
    label: 'Created At',
    width: 220,
    searchable: false,
    render: (row) => <span className="rt-cell-text" title={formatDateTime(row.createdAt)}>{formatDateTime(row.createdAt)}</span>,
    getSortValue: (row) => {
      const t = new Date(row.createdAt).getTime();
      return Number.isNaN(t) ? '' : t;
    },
    getExportValue: (row) => formatDateTime(row.createdAt),
  },
  {
    key: 'updatedAt',
    label: 'Updated At',
    width: 220,
    searchable: false,
    render: (row) => <span className="rt-cell-text" title={formatDateTime(row.updatedAt)}>{formatDateTime(row.updatedAt)}</span>,
    getSortValue: (row) => {
      const t = new Date(row.updatedAt).getTime();
      return Number.isNaN(t) ? '' : t;
    },
    getExportValue: (row) => formatDateTime(row.updatedAt),
  },
  {
    key: 'status',
    label: 'Status',
    width: 170,
    searchable: false,
    render: (row) => {
      const status = row.status || row.vendorStatus || row.onboardingStatus || 'Pending Onboard';
      return <span className={`vendors-status vendors-status--${status.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{status}</span>;
    },
  },
];

const COLUMN_SETTINGS = {
  storageKey: 'loomwise-vendor-visible-columns',
  alwaysVisibleKeys: ['vendorId'],
  defaultVisibleKeys: ['legalName', 'email', 'createdAt', 'updatedAt'],
  optionalColumnCount: 5,
};

export default function Vendors({ onNewVendor, onOpenVendor }) {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [linkInfo, setLinkInfo] = useState(null);
  const [showFilter, setShowFilter] = useState(false);
  const [appliedStatus, setAppliedStatus] = useState('');
  const [draftStatus, setDraftStatus] = useState('');
  const [pageResetKey, setPageResetKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);
  const linkInputRef = useRef(null);
  const { toast, showToast, hideToast } = useToast();
  const onboardingLink = linkInfo ? `${window.location.origin}/vendor-onboarding/${linkInfo.token}` : '';
  const filteredVendors = useMemo(() => {
    if (!appliedStatus) return vendors;
    return vendors.filter((vendor) => {
      const status = vendor.status || vendor.vendorStatus || vendor.onboardingStatus || '';
      return String(status).toLowerCase() === appliedStatus.toLowerCase();
    });
  }, [vendors, appliedStatus]);

  const loadVendors = async () => {
    setLoading(true);
    try {
      const data = await fetchVendors();
      setVendors(Array.isArray(data) ? data : []);
    } catch (error) {
      showToast({ type: 'error', message: error?.message || 'Unable to load vendors.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchVendors()
      .then((data) => {
        if (active) setVendors(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        if (active) showToast({ type: 'error', message: error?.message || 'Unable to load vendors.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [showToast]);

  useEffect(() => () => {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
  }, []);

  const openLinkModal = () => {
    try {
      const { token, expiresAt } = createVendorOnboardingToken();
      setCopied(false);
      setLinkInfo({ token, expiresAt });
    } catch {
      showToast({ type: 'error', message: 'Unable to create an onboarding link. Please try again.' });
    }
  };

  const closeLinkModal = () => {
    if (copyTimerRef.current) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setCopied(false);
    setLinkInfo(null);
  };

  const handleCopyLink = async () => {
    let copiedToClipboard = false;
    try {
      await navigator.clipboard.writeText(onboardingLink);
      copiedToClipboard = true;
    } catch {
      try {
        const input = linkInputRef.current;
        if (input) {
          input.select();
          copiedToClipboard = document.execCommand('copy');
        }
      } catch {
        copiedToClipboard = false;
      }
    }
    if (!copiedToClipboard) {
      showToast({ type: 'error', message: 'Unable to copy the onboarding link.' });
      return;
    }
    setCopied(true);
    showToast({ type: 'success', message: 'Link copied to clipboard' });
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2000);
  };

  const openFilter = () => {
    setDraftStatus(appliedStatus);
    setShowFilter(true);
  };

  const applyFilter = () => {
    setAppliedStatus(draftStatus);
    setPageResetKey((key) => key + 1);
    setShowFilter(false);
  };

  const resetFilter = () => {
    setDraftStatus('');
    setAppliedStatus('');
    setPageResetKey((key) => key + 1);
    setShowFilter(false);
  };

  return (
    <div className="vendors-page">
      <section className="vendors-header-card">
        <div className="vendors-header-card__left">
          <h1 className="vendors-header-card__title">Vendor</h1>
          <span className="vendors-header-card__badge">{filteredVendors.length} Records</span>
        </div>
        <div className="vendors-header-card__right">
          <button type="button" className="vendors-refresh-btn" aria-label="Refresh vendors" onClick={loadVendors} title="Refresh">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" />
              <path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <button type="button" className="vendors-btn vendors-btn--outline" onClick={openLinkModal}>
            Onboarding Link
          </button>
          <button type="button" className="vendors-btn vendors-btn--primary" onClick={onNewVendor}>
            <span aria-hidden="true">+</span> New Vendor
          </button>
        </div>
      </section>

      <RecordsTable
        columns={COLUMNS}
        rows={filteredVendors}
        rowKey="vendorId"
        loading={loading}
        searchPlaceholder="Search"
        searchAriaLabel="Search vendors"
        emptyMessage="No vendors yet"
        loadingMessage="Loading vendors..."
        showFilter={true}
        onFilterClick={openFilter}
        filterActive={Boolean(appliedStatus)}
        pageResetKey={pageResetKey}
        showExport={false}
        pageSizeOptions={[10, 25, 50, 100]}
        columnSettings={COLUMN_SETTINGS}
        portalRowActions
        defaultSortKey="createdAt"
        defaultSortDir="desc"
        getRowActions={(row) => [
          { label: '👁 View', onClick: () => onOpenVendor?.('view', row.vendorId) },
          { label: '✏️ Edit', onClick: () => onOpenVendor?.('edit', row.vendorId) },
        ]}
      />

      {linkInfo && (
        <FilterModal
          title="Vendor Onboarding Link"
          onClose={closeLinkModal}
          width={670}
          bodyMaxHeight={0}
          className="vendor-link-modal"
          footer={(
            <div className="vendor-link-modal__footer">
              <button type="button" className="vendor-link-modal__copy" onClick={handleCopyLink}>
                {copied ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="8" y="8" width="13" height="13" rx="2" />
                    <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
                  </svg>
                )}
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>
              <p className="vendor-link-modal__expiry">
                Link expires: {new Date(linkInfo.expiresAt).toLocaleString('en-US')}
              </p>
            </div>
          )}
        >
          <div className="vendor-link-modal__field">
            <label className="vendor-link-modal__label" htmlFor="vendor-onboarding-link-input">Link</label>
            <input
              id="vendor-onboarding-link-input"
              ref={linkInputRef}
              className="vendor-link-modal__input"
              type="text"
              value={onboardingLink}
              readOnly
              onClick={(event) => event.currentTarget.select()}
            />
          </div>
        </FilterModal>
      )}

      {showFilter && (
        <FilterModal
          onClose={() => setShowFilter(false)}
          onReset={resetFilter}
          onApply={applyFilter}
          width={770}
          bodyMaxHeight={160}
          footerGap={24}
          className="vendors-filter-modal"
        >
          <div className="vendors-filter-modal__field">
            <label className="cf-label" htmlFor="vendors-status-filter">Status</label>
            <Dropdown
              id="vendors-status-filter"
              label="Status"
              options={STATUS_OPTIONS}
              value={draftStatus}
              placeholder="Select Status"
              onChange={setDraftStatus}
              className="vendors-filter-dropdown"
            />
          </div>
        </FilterModal>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}
