import { useEffect, useMemo, useState } from 'react';
import Toast, { useToast } from '../components/Toast';
import { GARMENTS, LOGO_PLACEMENTS } from '../data/garments';
import { addDesignRequestComment, fetchDesignRequestById } from '../data/designRequestsStore';
import './ViewDesignRequest.css';

const TABS = ['Basic Info', 'Designs', 'Documents', 'Comments'];

function valueFor(...values) {
  const value = values.find((item) => item !== undefined && item !== null && item !== '');
  if (Array.isArray(value)) return value.join(', ') || '-';
  if (value && typeof value === 'object') {
    return value.name || value.label || value.email || '-';
  }
  return value === 0 ? '0' : value || '-';
}

function formatPerson(name, email) {
  const person = valueFor(name);
  if (person === '-') return person;
  const address = valueFor(email);
  if (address === '-' || String(person).includes('(')) return person;
  return `${person} (${address})`;
}

function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}

function getLogoPlacementNames(request) {
  let placements = request.logoPlacements;
  if (typeof placements === 'string') {
    try {
      placements = JSON.parse(placements);
    } catch {
      placements = placements.split(',').map((placement) => placement.trim()).filter(Boolean);
    }
  }
  if (!Array.isArray(placements)) return [];
  return placements.map((placement) => {
    if (placement && typeof placement === 'object') return placement.name || placement.label || '';
    return LOGO_PLACEMENTS.find((item) => item.id === placement)?.name || String(placement);
  }).filter(Boolean);
}

function getFileHref(file) {
  return file?.url || file?.downloadUrl || file?.fileUrl || file?.dataUrl || file?.path || '';
}

function toFileItem(item, category) {
  if (typeof item === 'string') {
    const isUrl = /^(https?:|\/|data:|blob:)/i.test(item);
    const name = isUrl ? item.split('/').pop().split('?')[0] || `${category} file` : item;
    return { name, category, url: isUrl ? item : '' };
  }
  if (!item || typeof item !== 'object') return null;
  return {
    ...item,
    name: item.name || item.fileName || item.originalname || `${category} file`,
    category,
    url: getFileHref(item),
  };
}

function collectFiles(request) {
  const files = [];
  const add = (value, category) => {
    if (Array.isArray(value)) {
      value.forEach((item) => {
        const file = toFileItem(item, category);
        if (file) files.push(file);
      });
      return;
    }
    const file = toFileItem(value, category);
    if (file) files.push(file);
  };

  add(request.logoFile || request.logo || request.logoFileName, 'Logo');
  add(request.altLogoFiles || request.alternateLogos || request.altLogoFileNames, 'Alternate logo');
  add(request.brandGuidelinesFile || request.brandGuidelines || request.brandGuidelinesFileName, 'Brand guidelines');
  add(request.productImageFiles || request.productImages || request.productImageFileNames, 'Product image');
  add(request.referenceDesignFile || request.referenceDesign || request.referenceDesignFileName, 'Reference design');
  const extraFiles = Array.isArray(request.uploadedFiles)
    ? request.uploadedFiles
    : Array.isArray(request.files)
      ? request.files
      : [];
  extraFiles.forEach((item) => {
    const rawCategory = item.category || item.fieldName || 'Document';
    const category = /product/i.test(rawCategory)
      ? 'Product image'
      : /reference/i.test(rawCategory)
        ? 'Reference design'
        : rawCategory;
    const file = toFileItem(item, category);
    if (file) files.push(file);
  });

  const seen = new Set();
  return files.filter((file) => {
    const key = `${file.name}|${file.url}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function ReadonlyField({ label, value, calendar = false }) {
  return (
    <div className="dvr-field">
      <span className="dvr-field__label">{label}</span>
      <div className="dvr-field__value">
        {calendar && (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        )}
        <span>{valueFor(value)}</span>
      </div>
    </div>
  );
}

function FileCard({ file }) {
  const href = getFileHref(file);
  const image = /\.(png|jpe?g|gif|webp|svg)$/i.test(file.name || '') || String(file.type || '').startsWith('image/');
  const content = (
    <>
      {image && href
        ? <img className="dvr-file-card__preview" src={href} alt="" />
        : <span className="dvr-file-card__icon" aria-hidden="true">▧</span>}
      <span className="dvr-file-card__body">
        <strong className="dvr-file-card__name" title={file.name}>{file.name}</strong>
        <span className="dvr-file-card__category">{file.category}</span>
      </span>
      {href && <span className="dvr-file-card__download" aria-hidden="true">↓</span>}
    </>
  );

  return href
    ? <a className="dvr-file-card" href={href} target="_blank" rel="noreferrer" download={file.name}>{content}</a>
    : <div className="dvr-file-card">{content}</div>;
}

function statusClass(status) {
  const normalized = String(status || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (/ready-to-quote|approved|completed|onboarded/.test(normalized)) return 'dvr-status--success';
  if (/cancel|reject|failed/.test(normalized)) return 'dvr-status--danger';
  if (/progress|review|pending/.test(normalized)) return 'dvr-status--warning';
  return 'dvr-status--neutral';
}

export default function ViewDesignRequest({ requestId, onBack }) {
  const { toast, showToast, hideToast } = useToast(3000);
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState(TABS[0]);
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);

  useEffect(() => {
    let active = true;
    if (!requestId) return undefined;
    fetchDesignRequestById(requestId)
      .then((record) => {
        if (active) setRequest(record);
      })
      .catch((error) => {
        console.error('Unable to load this design request.', error);
        if (active) setLoadError("Couldn't load data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [requestId]);

  const files = useMemo(() => collectFiles(request || {}), [request]);
  const comments = Array.isArray(request?.comments) ? request.comments : [];
  const requestTitle = request?.designRequestId || requestId || '';
  const status = request?.status || 'New';
  const garmentSummaryName = String(request?.garmentStylePlacement || '').split(' – ')[0].trim();
  const savedGarment = GARMENTS.find((garment) => (
    garment.id === request?.garmentStyleId || garment.name === request?.garmentStyle || garment.name === garmentSummaryName
  ));
  const garmentName = request?.garmentStyle || savedGarment?.name || garmentSummaryName;
  const garmentImage = request?.garmentImage || savedGarment?.image || '';
  const logoPlacementNames = getLogoPlacementNames(request || {});
  const noLogoPlacement = request?.noLogoPlacement === true || String(request?.noLogoPlacement).toLowerCase() === 'true';

  const submitComment = async (event) => {
    event.preventDefault();
    const text = commentText.trim();
    if (!text || !request) return;
    setCommentBusy(true);
    try {
      const savedComment = await addDesignRequestComment(requestId, text);
      const comment = typeof savedComment === 'object' && savedComment
        ? { ...savedComment, text: savedComment.text || text }
        : { text };
      setRequest((previous) => ({
        ...previous,
        comments: [...(Array.isArray(previous.comments) ? previous.comments : []), comment],
      }));
      setCommentText('');
    } catch (error) {
      console.error('Unable to add a design request comment.', error);
      showToast({ type: 'error', message: "Couldn't add comment." });
    } finally {
      setCommentBusy(false);
    }
  };

  const designFiles = files.filter((file) => /product image|reference design/i.test(file.category));

  if (!requestId) {
    return (
      <div className="dvr-state dvr-state--error" role="alert">
        <p>Design request ID is missing.</p>
        <button type="button" className="dvr-button dvr-button--outline" onClick={onBack}>Back to Design Requests</button>
      </div>
    );
  }
  if (loading) {
    return <div className="dvr-state" aria-live="polite">Loading design request...</div>;
  }
  if (loadError || !request) {
    return (
      <div className="dvr-state dvr-state--error" role="alert">
        <p>{loadError || 'Design request not found.'}</p>
        <button type="button" className="dvr-button dvr-button--outline" onClick={onBack}>Back to Design Requests</button>
      </div>
    );
  }

  return (
    <div className="dvr-page">
      <section className="dvr-header-card">
        <div className="dvr-header-card__top">
          <nav className="dvr-breadcrumb" aria-label="Breadcrumb">
            <button type="button" onClick={onBack}>Design Request</button>
            <span aria-hidden="true">›</span>
            <strong>View ({requestTitle})</strong>
          </nav>
          <div className="dvr-header-card__actions">
            <button type="button" className="dvr-button dvr-button--outline">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 3h7v7" />
                <path d="M10 14 21 3" />
                <path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" />
              </svg>
              Create Catalog
            </button>
            <span className={`dvr-status ${statusClass(status)}`}>{status}</span>
          </div>
        </div>
        <div className="dvr-tabs" role="tablist" aria-label="Design request sections">
          {TABS.map((tab) => (
            <button
              type="button"
              key={tab}
              role="tab"
              aria-selected={activeTab === tab}
              className={`dvr-tab${activeTab === tab ? ' dvr-tab--active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </section>

      {activeTab === 'Basic Info' && (
        <section className="dvr-card">
          <h2 className="dvr-section-title">Distributor information</h2>
          <div className="dvr-grid">
            <ReadonlyField label="Requested by" value={request.requestedBy} />
            <ReadonlyField label="Requested On" value={formatDate(request.requestedOn || request.createdAt)} calendar />
            <ReadonlyField label="Distributor Name" value={formatPerson(request.distributorName || request.distributor?.name, request.distributorEmail || request.distributor?.email || request.distributorId)} />
            <ReadonlyField label="Contact Department POC" value={formatPerson(request.contactDepartmentPoc?.name || request.contactDepartmentPoc, request.contactDepartmentPoc?.email || request.contactDepartmentPocEmail)} />
            <ReadonlyField label="Assigned CS Executive" value={formatPerson(request.assignedTo || request.assignedCsExecutive, request.assignedCsExecutiveEmail)} />
          </div>

          <h2 className="dvr-section-title dvr-section-title--spaced">Design Request Information</h2>
          <div className="dvr-grid">
            <ReadonlyField label="Design Request Id" value={request.designRequestId} />
            <ReadonlyField label="Contact Id" value={request.contactId} />
            <ReadonlyField label="Brand Name" value={request.brandName} />
            <ReadonlyField label="Official Website Link" value={request.officialWebsiteLink} />
            <ReadonlyField label="Industry" value={request.industry} />
            <ReadonlyField label="Tagline / Slogan" value={request.tagline} />
            <ReadonlyField label="Products / Services Offered" value={request.productsServicesOffered} />
            <ReadonlyField label="Estimated Order Quantity" value={request.estimatedOrderQuantity} />
            <ReadonlyField label="Project Type" value={request.projectTypes} />
            <ReadonlyField label="Color Preferences" value={request.colorPreferences} />
            <ReadonlyField label="Garment Style & Logo Placement" value={request.garmentStylePlacement} />
            <ReadonlyField label="Reference Design Selection" value={request.referenceDesignSelection} />
            <ReadonlyField label="Additional Project Information" value={request.additionalInfo} />
          </div>

          <h2 className="dvr-section-title dvr-section-title--spaced">Uploaded Files</h2>
          {files.length ? (
            <div className="dvr-file-grid">{files.map((file, index) => <FileCard key={`${file.category}-${file.name}-${index}`} file={file} />)}</div>
          ) : (
            <p className="dvr-empty">No uploaded files are attached to this design request.</p>
          )}
        </section>
      )}

      {activeTab === 'Designs' && (
        <section className="dvr-card">
          <h2 className="dvr-section-title">Designs</h2>
          {(garmentName || garmentImage || noLogoPlacement || logoPlacementNames.length > 0) && (
            <article className="dvr-garment-design">
              {garmentImage && <img className="dvr-garment-design__image" src={garmentImage} alt={garmentName || 'Selected garment'} />}
              <div className="dvr-garment-design__details">
                <span className="dvr-file-card__category">Selected garment</span>
                <h3>{garmentName || 'Garment style'}</h3>
                <strong>Logo placement</strong>
                <p>{noLogoPlacement ? 'No Logo Placement' : logoPlacementNames.join(', ') || 'No placements selected'}</p>
              </div>
            </article>
          )}
          {designFiles.length ? (
            <div className="dvr-file-grid">{designFiles.map((file, index) => <FileCard key={`${file.category}-${file.name}-${index}`} file={file} />)}</div>
          ) : (
            <p className="dvr-empty">{garmentName ? 'No reference design or product images have been uploaded.' : 'No designs have been uploaded.'}</p>
          )}
        </section>
      )}

      {activeTab === 'Documents' && (
        <section className="dvr-card">
          <h2 className="dvr-section-title">Documents</h2>
          {files.length ? (
            <div className="dvr-file-grid">{files.map((file, index) => <FileCard key={`${file.category}-${file.name}-${index}`} file={file} />)}</div>
          ) : (
            <p className="dvr-empty">No documents have been uploaded.</p>
          )}
        </section>
      )}

      {activeTab === 'Comments' && (
        <section className="dvr-card">
          <h2 className="dvr-section-title">Comments</h2>
          <div className="dvr-comments">
            {comments.length ? comments.map((comment, index) => (
              <article className="dvr-comment" key={comment.id || comment._id || `${comment.createdAt}-${index}`}>
                <div className="dvr-comment__meta">
                  <strong>{comment.author || comment.userName || 'User'}</strong>
                  <time>{comment.createdAt ? formatDate(comment.createdAt) : ''}</time>
                </div>
                <p>{comment.text || comment.message || ''}</p>
              </article>
            )) : <p className="dvr-empty">No comments yet.</p>}
          </div>
          <form className="dvr-comment-form" onSubmit={submitComment}>
            <label htmlFor="design-request-comment">Add a comment</label>
            <textarea id="design-request-comment" value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder="Write a comment..." rows={4} />
            <button type="submit" className="dvr-button dvr-button--primary" disabled={!commentText.trim() || commentBusy}>
              {commentBusy ? 'Adding...' : 'Add Comment'}
            </button>
          </form>
        </section>
      )}
      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}
