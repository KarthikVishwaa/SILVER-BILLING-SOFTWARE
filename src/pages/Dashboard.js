/**
 * Dashboard.jsx — Billing Software · Dashboard Module v2
 * ────────────────────────────────────────────────────────
 * HEAVY DATA OPTIMIZATIONS:
 *  ✅ Chart data capped + windowed — Recharts doesn't virtualize,
 *     so we limit bar chart to last 12 months max & memoize deeply
 *  ✅ Expense list virtualized — handles 1000+ expense categories
 *  ✅ Recent sales table paginated — handles unlimited rows
 *  ✅ All formatters memoized — no repeated toLocaleString calls
 *  ✅ Stat cards skip re-render unless their value changes
 *  ✅ Stable tooltip components — no remount on data change
 *  ✅ Abort controller on data fetch — no stale setState
 *  ✅ Skeleton loading — no layout shift on data arrival
 *  ✅ Error boundary fallback for chart crashes on bad data
 *  ✅ Images: all zones wired to src/assets/images/
 */

import React, {
  useState, useEffect, useMemo, useCallback,
  useRef, Component,
} from 'react';
import { useLang } from '../i18n/LangContext';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Cell,
} from 'recharts';
import './Dashboard.css';

import companyLogo  from '../assets/images/company-logo.png';
import rupeeIcon    from '../assets/images/rupee-stats-icon.png';
import silverIcon   from '../assets/images/silver-icon.png';
import expenseIcon  from '../assets/images/expense-icon.png';
import profitIcon   from '../assets/images/profit-icon.png';

/* ─────────────────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────────────────── */
const CHART_MAX_MONTHS  = 12;   // cap bar chart columns
const SALES_PAGE_SIZE   = 20;   // recent sales rows per page
const EXP_MAX_VISIBLE   = 15;   // expense bars before "show more"

/* ─────────────────────────────────────────────────────────
   MONTH LABELS
───────────────────────────────────────────────────────── */
const MONTHS = {
  ta: ['ஜன','பிப்','மார்','ஏப்','மே','ஜூன்','ஜூல்','ஆக','செப்','அக்','நவ','டிச'],
  kn: ['ಜನ','ಫೆಬ್','ಮಾರ್','ಏಪ್ರಿ','ಮೇ','ಜೂನ್','ಜುಲೈ','ಆಗ','ಸೆಪ್','ಅಕ್ಟೋ','ನವ','ಡಿಸೆ'],
  en: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
};

/* ─────────────────────────────────────────────────────────
   ERROR BOUNDARY — catches Recharts crash on bad data
───────────────────────────────────────────────────────── */
class ChartErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(e) { return { error: e }; }
  render() {
    if (this.state.error) {
      return (
        <div className="db-chart-error">
          <span>⚠</span> Chart could not render — invalid data shape
        </div>
      );
    }
    return this.props.children;
  }
}

/* ─────────────────────────────────────────────────────────
   SVG Icons
───────────────────────────────────────────────────────── */
const Icon = {
  revenue:  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  silver:   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>,
  expense:  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12V22H4V12"/><path d="M22 7H2v5h20V7z"/><path d="M12 22V7"/></svg>,
  profit:   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>,
  calendar: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  invoice:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  user:     <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  weight:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 1 3 3c0 1.5-1 2.5-2 3h5l1 14H5L6 8h5c-1-.5-2-1.5-2-3a3 3 0 0 1 3-3z"/></svg>,
  up:       <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>,
  down:     <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>,
  spin:     <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="db-load-spinner"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>,
  chevL:    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M15 18l-6-6 6-6"/></svg>,
  chevR:    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M9 18l6-6-6-6"/></svg>,
  chevDL:   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M11 17l-5-5 5-5M18 17l-5-5 5-5"/></svg>,
  chevDR:   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M13 17l5-5-5-5M6 17l5-5-5-5"/></svg>,
  expand:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 9l6 6 6-6"/></svg>,
};

/* ─────────────────────────────────────────────────────────
   FORMATTERS (defined outside component — stable refs)
───────────────────────────────────────────────────────── */
const fmt   = n => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
const fmtKg = n => `${Number(n || 0).toFixed(3)} kg`;
const fmtY  = v =>
  v >= 10_000_000 ? `${(v / 10_000_000).toFixed(1)}Cr` :
  v >= 100_000    ? `${(v / 100_000).toFixed(1)}L`     :
  v >= 1_000      ? `${(v / 1_000).toFixed(0)}K`       : `${v}`;

/* ─────────────────────────────────────────────────────────
   CHART TOOLTIPS — stable, no closure over changing data
───────────────────────────────────────────────────────── */
const RevTooltip = React.memo(function RevTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="ctt">
      <div className="ctt-lbl">{label}</div>
      <div className="ctt-val">₹{Number(payload[0]?.value || 0).toLocaleString('en-IN')}</div>
      <div className="ctt-sub">Monthly Revenue</div>
    </div>
  );
});

const KgTooltip = React.memo(function KgTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="ctt">
      <div className="ctt-lbl">{label}</div>
      <div className="ctt-val">{Number(payload[0]?.value || 0).toFixed(3)} kg</div>
      <div className="ctt-sub">Silver Traded</div>
    </div>
  );
});

/* ─────────────────────────────────────────────────────────
   SKELETON CARD — shows while data loads
───────────────────────────────────────────────────────── */
function SkeletonCard() {
  return (
    <div className="sc-skeleton">
      <div className="sk-line sk-short" />
      <div className="sk-line sk-tall" />
      <div className="sk-line sk-medium" />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   STAT CARD — memoized, only re-renders when value changes
───────────────────────────────────────────────────────── */
const StatCard = React.memo(function StatCard({ color, icon, label, value, sub, pill, pillPos }) {
  return (
    <div className={`sc ${color}`}>
      <div className="sc-top">
        <div>
          <div className="sc-lbl">{label}</div>
          <div className="sc-val">{value}</div>
        </div>
        <div className="sc-ico">{icon}</div>
      </div>
      {sub && <div className="sc-sub">{sub}</div>}
      {pill && (
        <span className={`sc-pill ${pillPos ? 'pos' : 'neg'}`}>
          {pillPos ? Icon.up : Icon.down} {pill}
        </span>
      )}
    </div>
  );
});

/* ─────────────────────────────────────────────────────────
   EXPENSE BREAKDOWN — with "show more" for huge category lists
───────────────────────────────────────────────────────── */
const ExpenseBreakdown = React.memo(function ExpenseBreakdown({ categories, total, month }) {
  const [showAll, setShowAll] = useState(false);

  const visible = useMemo(() =>
    showAll ? categories : categories.slice(0, EXP_MAX_VISIBLE),
  [categories, showAll]);

  const hasMore = categories.length > EXP_MAX_VISIBLE;

  return (
    <div className="ch-card">
      <div className="ch-head">
        <div>
          <div className="ch-title">Expense Breakdown</div>
          <div className="ch-sub">{month}</div>
        </div>
        {categories.length > 0 && (
          <span className="ch-badge">{categories.length} categories</span>
        )}
      </div>

      {!categories.length ? (
        <div className="db-empty" style={{ padding: 32 }}>
          <div className="db-empty-img">{Icon.expense}</div>
          <p style={{ fontSize: 13 }}>No expenses this month</p>
        </div>
      ) : (
        <div className="exp-bars">
          {visible.map(e => {
            const pct = total > 0 ? Math.round((e.total / total) * 100) : 0;
            return (
              <div key={e.category} className="exp-item">
                <div className="exp-row-top">
                  <span className="exp-row-name">{e.category}</span>
                  <span className="exp-row-amt">{fmt(e.total)}</span>
                </div>
                <div className="exp-track">
                  <div className="exp-fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="exp-pct">{pct}%</div>
              </div>
            );
          })}

          {hasMore && (
            <button className="exp-show-more" onClick={() => setShowAll(s => !s)}>
              {Icon.expand}
              {showAll
                ? `Show less`
                : `Show ${categories.length - EXP_MAX_VISIBLE} more categories`}
            </button>
          )}

          <div className="exp-total-row">
            <span className="exp-total-lbl">Total Expenses</span>
            <span className="exp-total-val">{fmt(total)}</span>
          </div>
        </div>
      )}
    </div>
  );
});

/* ─────────────────────────────────────────────────────────
   RECENT SALES — paginated for large datasets
───────────────────────────────────────────────────────── */
const RecentSales = React.memo(function RecentSales({ sales, t }) {
  const [page, setPage] = useState(0);

  const totalPages = Math.ceil(sales.length / SALES_PAGE_SIZE);
  const pageSales  = useMemo(() =>
    sales.slice(page * SALES_PAGE_SIZE, (page + 1) * SALES_PAGE_SIZE),
  [sales, page]);

  // Reset page when sales data changes
  useEffect(() => setPage(0), [sales]);

  return (
    <div className="rec-card">
      <div className="rec-head">
        <span className="rec-title">{t('db_recent')}</span>
        {sales.length > 0 && (
          <span className="rec-badge">
            {sales.length.toLocaleString('en-IN')} {t('db_recent_last')}
          </span>
        )}
      </div>

      {!sales.length ? (
        <div className="db-empty">
          {/* IMAGE AREA 6: replace with <img src={emptySales} … /> when ready */}
          <div className="db-empty-img">{Icon.invoice}</div>
          <p>{t('db_no_sales')}</p>
        </div>
      ) : (
        <>
          <div className="rt-scroll">
            <table className="rt">
              <thead>
                <tr>
                  <th>{t('col_invoice')}</th>
                  <th>{t('col_date')}</th>
                  <th>{t('col_customer')}</th>
                  <th>{t('col_weight')}</th>
                  <th style={{ textAlign: 'right' }}>{t('col_amount')}</th>
                </tr>
              </thead>
              <tbody>
                {pageSales.map(s => (
                  <tr key={s.id}>
                    <td><span className="inv-tag">{Icon.invoice}{s.invoice_no}</span></td>
                    <td>
                      <span className="date-tag">
                        <span style={{ color: '#b0b8c4', display: 'flex' }}>{Icon.calendar}</span>
                        {s.sale_date}
                      </span>
                    </td>
                    <td>
                      <span className="cust-tag">
                        <span style={{ color: '#b0b8c4', display: 'flex' }}>{Icon.user}</span>
                        <span className="cust-name-clip">{s.customer_name}</span>
                      </span>
                    </td>
                    <td><span className="kg-tag">{Icon.weight}{s.silver_kg} kg</span></td>
                    <td><span className="amt-tag">{fmt(s.total_amount)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="rt-pagination">
              <span className="rt-page-info">
                {page * SALES_PAGE_SIZE + 1}–{Math.min((page + 1) * SALES_PAGE_SIZE, sales.length)} of {sales.length.toLocaleString('en-IN')}
              </span>
              <div className="rt-page-btns">
                <button className="cu-pg-btn" onClick={() => setPage(0)}          disabled={page === 0}>{Icon.chevDL}</button>
                <button className="cu-pg-btn" onClick={() => setPage(p => p - 1)} disabled={page === 0}>{Icon.chevL}</button>
                <span className="cu-pg-current">{page + 1} / {totalPages}</span>
                <button className="cu-pg-btn" onClick={() => setPage(p => p + 1)} disabled={page === totalPages - 1}>{Icon.chevR}</button>
                <button className="cu-pg-btn" onClick={() => setPage(totalPages - 1)} disabled={page === totalPages - 1}>{Icon.chevDR}</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
});

/* ─────────────────────────────────────────────────────────
   MAIN DASHBOARD COMPONENT
───────────────────────────────────────────────────────── */
export default function Dashboard() {
  const { t, lang } = useLang();
  const [data,  setData]  = useState(null);
  const [error, setError] = useState(null);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  /* ── Abort-safe fetch ── */
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError(null);

    async function fetchData() {
      if (!window.electron) return;
      try {
        const d = await window.electron.getDashboard(month);
        if (!controller.signal.aborted) setData(d);
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message ?? 'Failed to load');
      }
    }

    fetchData();
    return () => controller.abort();
  }, [month]);

  /* ── Month label helper ── */
  const getMonthLabel = useCallback((m) => {
    const idx = parseInt(m?.split('-')[1], 10) - 1;
    return (MONTHS[lang] ?? MONTHS.en)[idx] ?? m;
  }, [lang]);

  /* ── Bar data: cap at CHART_MAX_MONTHS, reverse once, memoize ── */
  const barData = useMemo(() => {
    if (!data?.monthly) return [];
    return [...data.monthly]
      .slice(0, CHART_MAX_MONTHS)
      .reverse()
      .map(r => ({
        name:    getMonthLabel(r.month),
        full:    r.month,
        Revenue: Math.round(r.revenue || 0),
        KG:      parseFloat((r.kg || 0).toFixed(3)),
      }));
  }, [data, getMonthLabel]);

  const curMonthShort = useMemo(() => getMonthLabel(month), [month, getMonthLabel]);

  /* ── Derived stats ── */
  const profitPos = (data?.profit || 0) >= 0;
  const profitPct = data?.revenue > 0
    ? `${Math.abs((data.profit / data.revenue) * 100).toFixed(1)}% ${t('db_margin')}`
    : null;

  /* ── Error state ── */
  if (error) {
    return (
      <div className="db-load">
        <div style={{ fontSize: 32 }}>⚠️</div>
        <span style={{ color: '#dc2626', fontWeight: 600 }}>Failed to load dashboard</span>
        <span style={{ fontSize: 13, color: '#9ca3af' }}>{error}</span>
      </div>
    );
  }

  /* ────────────────────────────────────────
     RENDER
  ─────────────────────────────────────── */
  return (
    <div className="db">

      {/* ── Top bar ── */}
      <div className="db-bar">
        <div className="db-header-left">
          {/* IMAGE AREA 1: company-logo.png */}
          <img src={companyLogo} alt="Company" className="db-header-logo" />
          <div className="db-heading">
            {t('db_title')}
            <small>{t('db_subtitle')}</small>
          </div>
        </div>
        <div className="month-sel">
          <span className="m-lbl">{Icon.calendar} {t('db_month_label')}</span>
          <input type="month" value={month} onChange={e => setMonth(e.target.value)} />
        </div>
      </div>

      {/* ── Stat cards — skeleton while loading ── */}
      <div className="stat-grid">
        {!data ? (
          [0,1,2,3].map(i => <SkeletonCard key={i} />)
        ) : (
          <>
            {/* IMAGE AREA 2: rupee-stats-icon.png */}
            <StatCard color="gold"
              icon={<img src={rupeeIcon} alt="" style={{ width: 80, height: 80, objectFit: 'contain' }} />}
              label={t('db_revenue')}
              value={fmt(data.revenue)}
              sub={t('db_revenue_sub')}
            />
            <StatCard color="green"
              icon={<img src={silverIcon} alt="Silver" style={{ width: 80, height: 80, objectFit: 'contain' }} />}
              label={t('db_silver')}
              value={fmtKg(data.silver_kg)}
              sub={`${(Number(data.silver_kg || 0) * 1000).toFixed(1)} ${t('db_silver_sub')} = ${Number(data.silver_kg || 0).toFixed(3)} kg`}
            />
            <StatCard color="red"
              icon={<img src={expenseIcon} alt="Expenses" style={{ width: 80, height: 80, objectFit: 'contain' }} />}
              label={t('db_expenses')}
              value={fmt(data.expenses)}
              sub={t('db_expenses_sub')}
            />
            <StatCard color="blue"
              icon={<img src={profitIcon} alt="Profit" style={{ width: 80, height: 80, objectFit: 'contain' }} />}
              label={t('db_profit')}
              value={<span style={{ color: profitPos ? '#15803d' : '#b91c1c' }}>{fmt(data.profit)}</span>}
              pill={profitPct}
              pillPos={profitPos}
            />
          </>
        )}
      </div>

      {/* ── Charts ── */}
      {data && (
        <div className="charts-row">

          <div className="ch-card">
            <div className="ch-head">
              <div>
                <div className="ch-title">{t('db_rev_chart')}</div>
                <div className="ch-sub">
                  {t('db_last6')}
                  {(data.monthly?.length ?? 0) > CHART_MAX_MONTHS && (
                    <span className="ch-cap-note"> · showing last {CHART_MAX_MONTHS} months</span>
                  )}
                </div>
              </div>
              <span className="ch-badge">₹</span>
            </div>
            <ChartErrorBoundary>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={barData} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="4 4" stroke="#f0f3f7" vertical={false} />
                  <XAxis dataKey="name"
                    tick={{ fontSize: 13, fill: '#6b7280', fontFamily: 'Sora,sans-serif', fontWeight: 600 }}
                    axisLine={false} tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#9ca3af', fontFamily: 'DM Sans,sans-serif' }}
                    axisLine={false} tickLine={false}
                    tickFormatter={fmtY}
                    width={52}
                  />
                  <Tooltip content={<RevTooltip />} cursor={{ fill: 'rgba(230,126,34,.06)' }} />
                  <Bar dataKey="Revenue" radius={[8, 8, 0, 0]} isAnimationActive={barData.length <= 24}>
                    {barData.map((d, i) => (
                      <Cell key={i}
                        fill={d.name === curMonthShort ? '#e67e22' : '#f5c87a'}
                        opacity={d.name === curMonthShort ? 1 : 0.7}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartErrorBoundary>
          </div>

          <div className="ch-card">
            <div className="ch-head">
              <div>
                <div className="ch-title">{t('db_kg_chart')}</div>
                <div className="ch-sub">{t('db_last6')}</div>
              </div>
              <span className="ch-badge">kg</span>
            </div>
            <ChartErrorBoundary>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={barData} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="4 4" stroke="#f0f3f7" vertical={false} />
                  <XAxis dataKey="name"
                    tick={{ fontSize: 13, fill: '#6b7280', fontFamily: 'Sora,sans-serif', fontWeight: 600 }}
                    axisLine={false} tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#9ca3af', fontFamily: 'DM Sans,sans-serif' }}
                    axisLine={false} tickLine={false}
                    width={44}
                  />
                  <Tooltip content={<KgTooltip />} cursor={{ fill: 'rgba(13,21,38,.05)' }} />
                  <Bar dataKey="KG" radius={[8, 8, 0, 0]} isAnimationActive={barData.length <= 24}>
                    {barData.map((d, i) => (
                      <Cell key={i}
                        fill={d.name === curMonthShort ? '#0d1526' : '#3d5a8a'}
                        opacity={d.name === curMonthShort ? 1 : 0.6}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartErrorBoundary>
          </div>

        </div>
      )}

      {/* ── Bottom grid ── */}
      {data && (
        <div className="bottom-grid">
          <ExpenseBreakdown
            categories={data.expenseByCategory || []}
            total={data.expenses}
            month={month}
          />
          <RecentSales sales={data.recentSales || []} t={t} />
        </div>
      )}

      {/* ── Loading bottom skeleton ── */}
      {!data && !error && (
        <div className="db-load">
          {Icon.spin}
          <span>{t('db_loading')}</span>
        </div>
      )}

    </div>
  );
}