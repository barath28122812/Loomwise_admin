import { useEffect, useMemo, useRef, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { apiFetch } from '../api';
import './Dashboard.css';

const ROLE_OPTIONS = ['Admin', 'CS Executive', 'Finance', 'Sales'];
const DELAY_OPTIONS = [
  { key: 'all', label: 'Delayed By' },
  { key: '1-day', label: 'Delay by 1 day' },
  { key: '2-days', label: 'Delay by 2 days' },
  { key: '3-6-days', label: 'Delay by 3–6 days' },
  { key: '7-plus-days', label: 'Delay by 7+ days' },
];

function monthLabel(value) {
  if (!value) return '';
  const [year, month] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(new Date(year, month - 1, 1));
}

function formatCurrency(value, region) {
  return new Intl.NumberFormat(region === 'EUR' ? 'de-DE' : 'en-GB', {
    style: 'currency',
    currency: region === 'EUR' ? 'EUR' : 'GBP',
  }).format(Number(value || 0));
}

function Icon({ name }) {
  const common = {
    width: 30,
    height: 30,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };
  if (name === 'request') {
    return <svg {...common}><path d="m15 5 4 4" /><path d="M4 20l4.2-.8L19 8.4 15.6 5 4.8 15.8 4 20Z" /><path d="M13.5 6.5 17 10" /></svg>;
  }
  if (name === 'delivered') {
    return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></svg>;
  }
  if (name === 'orders') {
    return <svg {...common}><circle cx="9" cy="20" r="1" /><circle cx="18" cy="20" r="1" /><path d="M2 3h2l2.4 11.4a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L21 7H5" /></svg>;
  }
  return <svg {...common}><path d="M12 2v20" /><path d="M17 6.5c-.7-.9-1.8-1.5-3.5-1.5-2.2 0-3.5 1-3.5 2.6 0 4 7 1.7 7 5.7 0 1.7-1.4 2.8-3.8 2.8-1.7 0-3-.6-4-1.7" /></svg>;
}

function FilterIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="4" y1="5" x2="20" y2="5" />
      <line x1="7" y1="12" x2="17" y2="12" />
      <line x1="10" y1="19" x2="14" y2="19" />
    </svg>
  );
}

function SkeletonCard({ className = '' }) {
  return (
    <div className={`dashboard-skeleton-card ${className}`} aria-hidden="true">
      <span className="dashboard-skeleton dashboard-skeleton--title" />
      <span className="dashboard-skeleton dashboard-skeleton--chart" />
      <span className="dashboard-skeleton dashboard-skeleton--line" />
    </div>
  );
}

function DonutCard({ title, value, total, centerLabel, items, tooltipLabel, filter, onFilterClick, filterOpen, onSelectFilter }) {
  const chartData = items.map((item) => ({ ...item, value: Number(item.value) }));
  return (
    <section className="dashboard-card dashboard-donut-card">
      <div className="dashboard-card__heading">
        <h2>{title}</h2>
        {filter && (
          <div className="dashboard-filter-wrap">
            <button type="button" className={`dashboard-filter-pill${filterOpen ? ' dashboard-filter-pill--open' : ''}`} onClick={onFilterClick} aria-expanded={filterOpen}>
              <FilterIcon />
              <span>{filter}</span>
            </button>
            {filterOpen && (
              <div className="dashboard-filter-menu" role="listbox" aria-label="Filter delayed shipments">
                {DELAY_OPTIONS.map((option) => (
                  <button type="button" key={option.key} role="option" aria-selected={filter === (option.key === 'all' ? 'Delayed By' : option.label)} onClick={() => onSelectFilter(option.key)}>
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="dashboard-donut-content">
        <div className="dashboard-donut-visual">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="68%" outerRadius="88%" startAngle={90} endAngle={-270} paddingAngle={1} stroke="none">
                {chartData.map((item) => <Cell key={item.key || item.name} fill={item.color} />)}
              </Pie>
              <Tooltip formatter={(amount) => [amount, tooltipLabel]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="dashboard-donut-center">
            <div className="dashboard-donut-center__value">
              <strong>{value}</strong><span>/{total}</span>
            </div>
            <span className="dashboard-donut-center__label">{centerLabel}</span>
          </div>
        </div>
        <div className="dashboard-legend">
          {items.map((item) => (
            <div className="dashboard-legend__item" key={item.key || item.name}>
              <span className="dashboard-legend__dot" style={{ backgroundColor: item.color }} />
              <span>{item.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FunnelChart({ stages }) {
  const widths = [96, 108, 208, 178, 76, 68, 60, 52];
  const centerX = 120;
  const segmentHeight = 38;
  const verticalGap = 2;
  return (
    <div className="dashboard-funnel-layout">
      <svg className="dashboard-funnel-svg" viewBox="0 0 240 318" role="img" aria-label="Conversion funnel">
        {stages.map((stage, index) => {
          const topWidth = widths[index];
          const nextWidth = widths[index + 1] || Math.max(42, topWidth - 8);
          const y = index * (segmentHeight + verticalGap);
          const points = [
            `${centerX - topWidth / 2},${y}`,
            `${centerX + topWidth / 2},${y}`,
            `${centerX + nextWidth / 2},${y + segmentHeight}`,
            `${centerX - nextWidth / 2},${y + segmentHeight}`,
          ].join(' ');
          return <polygon key={stage.key} points={points} fill={stage.color} />;
        })}
      </svg>
      <div className="dashboard-funnel-legend">
        {stages.map((stage) => (
          <div className="dashboard-funnel-legend__item" key={stage.key}>
            <span className="dashboard-legend__dot" style={{ backgroundColor: stage.color }} />
            <span className="dashboard-funnel-legend__label">{stage.name}</span>
            <strong>({stage.value})</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function DistributorList({ title, entries, valueFormatter = (value) => value }) {
  return (
    <section className="dashboard-distributor-column">
      <h3>{title}</h3>
      <div className="dashboard-distributor-list" aria-label={title}>
        {entries.map((entry) => (
          <article className="dashboard-distributor-item" key={`${title}-${entry.name}`}>
            <div className="dashboard-distributor-item__name">
              <strong title={entry.name}>{entry.name}</strong>
              <span>Distributor</span>
            </div>
            <b title={String(valueFormatter(entry.value))}>{valueFormatter(entry.value)}</b>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function Dashboard({ region = 'UK' }) {
  const [role, setRole] = useState('Admin');
  const [dateRange, setDateRange] = useState({ start: '2026-01', end: '2026-12' });
  const [draftDateRange, setDraftDateRange] = useState(dateRange);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(null);
  const [delayedFilter, setDelayedFilter] = useState('all');
  const [selectedDistributor, setSelectedDistributor] = useState('');
  const [distributorSearch, setDistributorSearch] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [loadResult, setLoadResult] = useState(null);
  const distributorFilterRef = useRef(null);
  const delayFilterRef = useRef(null);
  const datePickerRef = useRef(null);
  const requestKey = `${role}|${region}|${dateRange.start}|${dateRange.end}|${refreshKey}`;

  useEffect(() => {
    let active = true;
    const key = `${role}|${region}|${dateRange.start}|${dateRange.end}|${refreshKey}`;
    apiFetch(`/api/dashboard?from=${encodeURIComponent(dateRange.start)}&to=${encodeURIComponent(dateRange.end)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Unable to load dashboard data.');
        return response.json();
      })
      .then((response) => {
        if (active) setLoadResult({ key, data: response });
      })
      .catch((loadError) => {
        if (active) setLoadResult({ key, error: loadError.message || 'Unable to load dashboard data.' });
      });
    return () => { active = false; };
  }, [role, region, dateRange, refreshKey]);

  useEffect(() => {
    if (!menuOpen && !datePickerOpen) return undefined;
    const onPointerDown = (event) => {
      if (menuOpen === 'distributor' && !distributorFilterRef.current?.contains(event.target)) setMenuOpen(null);
      if (menuOpen === 'delay' && !delayFilterRef.current?.contains(event.target)) setMenuOpen(null);
      if (datePickerOpen && !datePickerRef.current?.contains(event.target)) setDatePickerOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(null);
        setDatePickerOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen, datePickerOpen]);

  const currentLoadResult = loadResult?.key === requestKey ? loadResult : null;
  const data = currentLoadResult?.data || null;
  const loading = !currentLoadResult;
  const error = currentLoadResult?.error || '';
  const currency = useMemo(() => (value) => formatCurrency(value, region), [region]);
  const dateRangeLabel = `${monthLabel(dateRange.start)} - ${monthLabel(dateRange.end)}`;
  const delays = data?.delayedShipments?.breakdown || [];
  const visibleDelays = delayedFilter === 'all' ? delays : delays.filter((item) => item.key === delayedFilter);
  const delayedValue = delayedFilter === 'all'
    ? data?.delayedShipments?.totalDelayed || 0
    : visibleDelays.reduce((sum, item) => sum + item.value, 0);
  const funnelStages = useMemo(() => {
    const stages = data?.funnel?.stages || [];
    const selectedValues = data?.funnel?.byDistributor?.[selectedDistributor];
    if (!selectedValues) return stages;
    return stages.map((stage, index) => ({ ...stage, value: selectedValues[index] ?? stage.value }));
  }, [data, selectedDistributor]);
  const distributorOptions = data?.funnel?.distributors || [];
  const visibleDistributors = distributorOptions.filter((distributor) => distributor.name.toLowerCase().includes(distributorSearch.trim().toLowerCase()));
  const selectedDelayLabel = DELAY_OPTIONS.find((option) => option.key === delayedFilter)?.label || 'Delayed By';

  const applyDateRange = (event) => {
    event.preventDefault();
    if (!draftDateRange.start || !draftDateRange.end || draftDateRange.start > draftDateRange.end) return;
    setDateRange({ ...draftDateRange });
    setDatePickerOpen(false);
  };

  const chooseDelay = (key) => {
    setDelayedFilter(key);
    setMenuOpen(null);
  };

  const selectDistributor = (id) => {
    setSelectedDistributor(id);
    setDistributorSearch('');
    setMenuOpen(null);
  };

  const kpis = data?.kpis;
  const top = data?.topDistributors;

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <h1>Dashboard</h1>
        <div className="dashboard-header__controls">
          <label className="dashboard-role-select">
            <span className="dashboard-visually-hidden">Dashboard role</span>
            <select value={role} onChange={(event) => setRole(event.target.value)} aria-label="Dashboard role">
              {ROLE_OPTIONS.map((option) => <option value={option} key={option}>{option}</option>)}
            </select>
          </label>
          <button type="button" className={`dashboard-refresh${loading ? ' dashboard-refresh--loading' : ''}`} aria-label="Refresh dashboard" title="Refresh dashboard" onClick={() => setRefreshKey((key) => key + 1)}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" /><path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
            </svg>
          </button>
          <div className="dashboard-date-wrap" ref={datePickerRef}>
            <button type="button" className={`dashboard-date-pill${datePickerOpen ? ' dashboard-date-pill--open' : ''}`} onClick={() => { setDraftDateRange(dateRange); setDatePickerOpen((open) => !open); }} aria-expanded={datePickerOpen}>
              <FilterIcon />
              <span>{dateRangeLabel}</span>
            </button>
            {datePickerOpen && (
              <form className="dashboard-date-popover" onSubmit={applyDateRange}>
                <label>From <input type="month" value={draftDateRange.start} onChange={(event) => setDraftDateRange((range) => ({ ...range, start: event.target.value }))} /></label>
                <label>To <input type="month" value={draftDateRange.end} onChange={(event) => setDraftDateRange((range) => ({ ...range, end: event.target.value }))} /></label>
                {draftDateRange.start > draftDateRange.end && <span className="dashboard-date-error">End month must be after start month.</span>}
                <div className="dashboard-date-popover__actions">
                  <button type="button" onClick={() => setDatePickerOpen(false)}>Cancel</button>
                  <button type="submit" disabled={!draftDateRange.start || !draftDateRange.end || draftDateRange.start > draftDateRange.end}>Apply</button>
                </div>
              </form>
            )}
          </div>
        </div>
      </header>

      {error && <p className="dashboard-error" role="alert">{error}</p>}
      {data?.sampleData && <p className="dashboard-sample-notice" role="status">Showing sample dashboard data. Configure DATABASE_URL to load live data.</p>}

      <section className="dashboard-kpis" aria-label="Dashboard KPIs" aria-busy={loading}>
        {loading || !kpis ? (
          Array.from({ length: 4 }, (_, index) => <div className="dashboard-kpi-card dashboard-kpi-card--skeleton" key={index}><span className="dashboard-skeleton dashboard-skeleton--icon" /><span className="dashboard-skeleton dashboard-skeleton--label" /><span className="dashboard-skeleton dashboard-skeleton--number" /></div>)
        ) : (
          <>
            <article className="dashboard-kpi-card">
              <span className="dashboard-kpi-icon dashboard-kpi-icon--purple"><Icon name="request" /></span>
              <span className="dashboard-kpi-card__copy"><span>Design Requests</span><strong>{kpis.designRequests.toLocaleString('en-GB')}</strong></span>
            </article>
            <article className="dashboard-kpi-card">
              <span className="dashboard-kpi-icon dashboard-kpi-icon--green"><Icon name="delivered" /></span>
              <span className="dashboard-kpi-card__copy"><span>Designs Delivered</span><strong>{kpis.designsDelivered.toLocaleString('en-GB')}</strong></span>
            </article>
            <article className="dashboard-kpi-card">
              <span className="dashboard-kpi-icon dashboard-kpi-icon--yellow"><Icon name="orders" /></span>
              <span className="dashboard-kpi-card__copy"><span>Orders Placed</span><strong>{kpis.ordersPlaced.toLocaleString('en-GB')}</strong></span>
            </article>
            <article className="dashboard-kpi-card">
              <span className="dashboard-kpi-icon dashboard-kpi-icon--cyan"><Icon name="revenue" /></span>
              <span className="dashboard-kpi-card__copy"><span>Revenue</span><strong>{currency(kpis.revenue)}</strong></span>
            </article>
          </>
        )}
      </section>

      <section className="dashboard-donuts" aria-label="Design and shipment summaries" aria-busy={loading}>
        {loading || !data ? (
          <><SkeletonCard /><SkeletonCard /></>
        ) : (
          <>
            <DonutCard
              title="Designs Pending"
              value={data.designsPending.pending}
              total={data.designsPending.total}
              centerLabel="Designs Pending"
              items={data.designsPending.breakdown}
              tooltipLabel="Requests"
            />
            <div ref={delayFilterRef}>
              <DonutCard
                title="Delayed Shipments"
                value={delayedValue}
                total={data.delayedShipments.totalShipments}
                centerLabel="Total Delayed"
                items={visibleDelays}
                tooltipLabel="Shipments"
                filter={selectedDelayLabel}
                filterOpen={menuOpen === 'delay'}
                onFilterClick={() => setMenuOpen((open) => open === 'delay' ? null : 'delay')}
                onSelectFilter={chooseDelay}
              />
            </div>
          </>
        )}
      </section>

      <section className="dashboard-bottom" aria-busy={loading}>
        {loading || !data || !top ? (
          <>
            <SkeletonCard className="dashboard-bottom__funnel" />
            <SkeletonCard className="dashboard-bottom__top" />
          </>
        ) : (
          <>
            <section className="dashboard-card dashboard-funnel-card">
              <div className="dashboard-card__heading">
                <h2>Conversion Funnel</h2>
                <div className="dashboard-filter-wrap" ref={distributorFilterRef}>
                  <button type="button" className={`dashboard-filter-pill${menuOpen === 'distributor' ? ' dashboard-filter-pill--open' : ''}`} onClick={() => { setMenuOpen((open) => open === 'distributor' ? null : 'distributor'); setDistributorSearch(''); }} aria-expanded={menuOpen === 'distributor'}>
                    <FilterIcon />
                    <span>{distributorOptions.find((distributor) => distributor.id === selectedDistributor)?.name || 'Select Distributor'}</span>
                  </button>
                  {menuOpen === 'distributor' && (
                    <div className="dashboard-distributor-menu">
                      <input type="search" value={distributorSearch} onChange={(event) => setDistributorSearch(event.target.value)} placeholder="Search distributor..." aria-label="Search distributors" autoFocus />
                      <button type="button" onClick={() => selectDistributor('')}>All Distributors</button>
                      {visibleDistributors.map((distributor) => (
                        <button type="button" key={distributor.id} onClick={() => selectDistributor(distributor.id)}>{distributor.name}</button>
                      ))}
                      {!visibleDistributors.length && <span className="dashboard-distributor-menu__empty">No distributors found.</span>}
                    </div>
                  )}
                </div>
              </div>
              <FunnelChart stages={funnelStages} />
            </section>
            <section className="dashboard-card dashboard-top-card">
              <h2>Top 10 Distributors</h2>
              <div className="dashboard-top-columns">
                <DistributorList title="By Design Requests" entries={top.byDesignRequests} />
                <DistributorList title="By Orders Placed" entries={top.byOrdersPlaced} />
                <DistributorList title="By Revenue" entries={top.byRevenue} valueFormatter={currency} />
              </div>
            </section>
          </>
        )}
      </section>
    </div>
  );
}
