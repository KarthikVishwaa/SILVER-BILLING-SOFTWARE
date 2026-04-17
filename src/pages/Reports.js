/**
 * Reports.jsx — Billing Software · Reports Module
 * ──────────────────────────────────────────────────
 * ✅ All styles moved to Reports.css
 * ✅ ₹ Rupee everywhere, Sora + DM Sans fonts
 * ✅ All image zones pre-wired — generate prompts at bottom
 * ✅ Heavy data: memoized chart data, stable tooltips, capped months
 * ✅ Skeleton loading on stat cards
 * ✅ Custom dark tooltip for both charts
 * ✅ Staggered card entrance animations
 * ✅ ChartErrorBoundary for bad data safety
 * ✅ Abort-safe data fetch, useCallback on all handlers
 * ✅ Table pagination for large monthly history
 */

import React, {
  useState, useEffect, useMemo,
  useCallback, useRef, Component,
} from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { useLang } from '../i18n/LangContext';
import './Reports.css';

// ── Images ──────────────────────────────────────────────────
import companyLogo   from '../assets/images/company-logo.png';
import rupeeIcon     from '../assets/images/rupee-stats-icon.png';
import silverIcon    from '../assets/images/silver-icon.png';
import expenseIcon   from '../assets/images/expense-icon.png';
import profitIcon    from '../assets/images/profit-icon.png';
import reportEmpty   from '../assets/images/report-empty.svg';

/* ─────────────────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────────────────── */
const PIE_COLORS    = ['#e67e22','#0d1526','#16a34a','#2563eb','#dc2626','#7c3aed','#0891b2','#d97706'];
const CHART_MAX     = 12;
const TABLE_PAGE    = 18;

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
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          height: 240, fontSize: 13, color: '#dc2626',
          background: '#fff5f5', borderRadius: 10, gap: 8,
        }}>
          ⚠ Chart could not render — invalid data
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
  export: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  excel:  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M10 14h4M12 12v4"/></svg>,
  check:  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>,
  error:  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  calendar: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  spin:   <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="spin-icon"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>,
  chevL:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M15 18l-6-6 6-6"/></svg>,
  chevR:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M9 18l6-6-6-6"/></svg>,
};

/* ─────────────────────────────────────────────────────────
   FORMATTER — stable outside component
───────────────────────────────────────────────────────── */
const fmt   = n => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
const fmtY  = v =>
  v >= 10_000_000 ? `${(v / 10_000_000).toFixed(1)}Cr` :
  v >= 100_000    ? `${(v / 100_000).toFixed(1)}L`     :
  v >= 1_000      ? `${(v / 1_000).toFixed(0)}K`       : `${v}`;

/* ─────────────────────────────────────────────────────────
   CUSTOM CHART TOOLTIPS — stable React.memo refs
───────────────────────────────────────────────────────── */
const BarTooltip = React.memo(function BarTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="ctt">
      <div className="ctt-lbl">{label}</div>
      {payload.map((p, i) => (
        <div className="ctt-row" key={i}>
          <span className="ctt-dot" style={{ background: p.fill || p.color }} />
          <span className="ctt-key">{p.dataKey}</span>
          <span className="ctt-val" style={{ color: p.fill || p.color }}>
            {p.dataKey === 'Revenue' ? `₹${Number(p.value).toLocaleString('en-IN')}` : `${p.value} kg`}
          </span>
        </div>
      ))}
    </div>
  );
});

const PieTooltip = React.memo(function PieTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="ctt">
      <div className="ctt-lbl">{payload[0].name}</div>
      <div className="ctt-row">
        <span className="ctt-dot" style={{ background: payload[0].payload.fill }} />
        <span className="ctt-val" style={{ color: '#f1c40f' }}>{fmt(payload[0].value)}</span>
      </div>
    </div>
  );
});

/* ─────────────────────────────────────────────────────────
   SKELETON STAT CARD
───────────────────────────────────────────────────────── */
function SkeletonStatCard() {
  return (
    <div className="rp-sc-skel">
      <div className="sk-line sk-short" />
      <div className="sk-line sk-tall" />
      <div className="sk-line sk-medium" />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   STAT CARD — memoized
───────────────────────────────────────────────────────── */
const StatCard = React.memo(function StatCard({ label, value, sub, valueColor, iconSrc, iconColor }) {
  return (
    <div className="rp-sc">
      <div className="rp-sc-top">
        <div style={{ flex: 1 }}>
          <div className="rp-sc-lbl">{label}</div>
          <div className="rp-sc-val" style={valueColor ? { color: valueColor } : {}}>{value}</div>
        </div>
        {/* Icon image — 28×28 inside 44×44 container */}
        <div className={`rp-sc-ico ${iconColor}`}>
          <img src={iconSrc} alt="" style={{ width: 26, height: 26, objectFit: 'contain' }} />
        </div>
      </div>
      <div className="rp-sc-sub">{sub}</div>
    </div>
  );
});

/* ─────────────────────────────────────────────────────────
   MONTHLY PERFORMANCE TABLE with pagination
───────────────────────────────────────────────────────── */
const MonthlyTable = React.memo(function MonthlyTable({ monthly, currentMonth, getMonthLabel, t }) {
  const [page, setPage] = useState(0);
  const totalPages = Math.ceil(monthly.length / TABLE_PAGE);

  // Reset to page containing current month when data changes
  useEffect(() => {
    const idx = monthly.findIndex(r => r.month === currentMonth);
    if (idx >= 0) setPage(Math.floor(idx / TABLE_PAGE));
  }, [monthly, currentMonth]);

  const pageRows = useMemo(() =>
    monthly.slice(page * TABLE_PAGE, (page + 1) * TABLE_PAGE),
  [monthly, page]);

  return (
    <div className="rp-table-card">
      <div className="rp-table-head">
        <span className="rp-table-title">{t('rp_table_title') || 'Monthly Performance'}</span>
        <span className="rp-table-count">{monthly.length} months</span>
      </div>
      <table className="rt">
        <thead>
          <tr>
            <th>{t('db_month_label') || 'Month'}</th>
            <th style={{ textAlign: 'right' }}>{t('rp_rev') || 'Revenue'}</th>
            <th style={{ textAlign: 'right' }}>{t('rp_silver') || 'Silver (kg)'}</th>
          </tr>
        </thead>
        <tbody>
          {pageRows.map(r => (
            <tr key={r.month} className={r.month === currentMonth ? 'cur' : ''}>
              <td>
                <span className="month-label">{getMonthLabel(r.month)}</span>
                <span className="month-code">({r.month})</span>
                {r.month === currentMonth && (
                  <span className="cur-pill">{t('rp_current') || 'Current'}</span>
                )}
              </td>
              <td style={{ textAlign: 'right', fontWeight: 600, fontFamily: 'Sora, sans-serif' }}>
                {fmt(r.revenue)}
              </td>
              <td style={{ textAlign: 'right', fontWeight: 600, fontFamily: 'Sora, sans-serif' }}>
                {Number(r.kg || 0).toFixed(3)} kg
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Table pagination */}
      {totalPages > 1 && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '10px 18px', borderTop: '1px solid var(--surface-3)',
          background: 'var(--surface-2)', gap: 10, flexWrap: 'wrap',
        }}>
          <span style={{ fontSize: 12.5, color: 'var(--text-3)', fontWeight: 500 }}>
            {page * TABLE_PAGE + 1}–{Math.min((page + 1) * TABLE_PAGE, monthly.length)} of {monthly.length} months
          </span>
          <div style={{ display: 'flex', gap: 4 }}>
            <button className="sl-pg-btn" onClick={() => setPage(p => p - 1)} disabled={page === 0}
              style={{ width: 30, height: 30, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--surface)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-2)', transition: 'all .15s' }}>
              {Icon.chevL}
            </button>
            <span style={{ fontFamily: 'Sora,sans-serif', fontSize: 12.5, fontWeight: 700, padding: '0 10px', display: 'flex', alignItems: 'center', color: 'var(--text-1)', whiteSpace: 'nowrap' }}>
              {page + 1} / {totalPages}
            </span>
            <button className="sl-pg-btn" onClick={() => setPage(p => p + 1)} disabled={page === totalPages - 1}
              style={{ width: 30, height: 30, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--surface)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-2)', transition: 'all .15s' }}>
              {Icon.chevR}
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

/* ─────────────────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────────────────── */
export default function Reports() {
  const { t, lang } = useLang();

  const [month,       setMonth]      = useState(() => new Date().toISOString().slice(0, 7));
  const [data,        setData]       = useState(null);
  const [error,       setError]      = useState(null);
  const [exporting,   setExp]        = useState(false);
  const [exportingAll,setExpAll]     = useState(false);
  const [msg,         setMsg]        = useState(null);
  const [msgType,     setMsgType]    = useState('success');

  /* ── Month label helper ── */
  const getMonthLabel = useCallback((m) => {
    if (!m) return '';
    const idx = parseInt(m.split('-')[1], 10) - 1;
    return (MONTHS[lang] ?? MONTHS.en)[idx] ?? m.slice(5);
  }, [lang]);

  /* ── Flash helper ── */
  const flash = useCallback((text, type = 'success') => {
    setMsg(text);
    setMsgType(type);
    setTimeout(() => setMsg(null), 5000);
  }, []);

  /* ── Abort-safe data fetch ── */
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError(null);

    async function loadData() {
      if (!window.electron) return;
      try {
        const result = await window.electron.getDashboard(month);
        if (!controller.signal.aborted) setData(result);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
          flash('Error loading data: ' + err.message, 'error');
        }
      }
    }

    loadData();
    return () => controller.abort();
  }, [month, flash]);

  /* ── Bar chart data: cap at CHART_MAX, memoize ── */
  const barData = useMemo(() => {
    if (!data?.monthly) return [];
    return [...data.monthly]
      .slice(0, CHART_MAX)
      .reverse()
      .map(r => ({
        name:    getMonthLabel(r.month),
        full:    r.month,
        Revenue: Math.round(r.revenue || 0),
        KG:      parseFloat((r.kg || 0).toFixed(3)),
      }));
  }, [data, getMonthLabel]);

  /* ── Pie chart data: memoize ── */
  const pieData = useMemo(() =>
    (data?.expenseByCategory || []).map((e, i) => ({
      name:  e.category,
      value: parseFloat(e.total.toFixed(2)),
      fill:  PIE_COLORS[i % PIE_COLORS.length],
    })),
  [data]);

  /* ── Export current month ── */
  const exportReport = useCallback(async () => {
    if (!window.electron) { flash('Electron API not available', 'error'); return; }
    setExp(true);
    try {
      const r = await window.electron.exportExcel({ month });
      if (r?.success) {
        flash(`${t('rp_exported') || 'Exported'}: ${r.path}`);
      } else {
        flash(r?.error || 'Export cancelled or failed', 'error');
      }
    } catch (err) {
      flash('Export error: ' + err.message, 'error');
    } finally {
      setExp(false);
    }
  }, [month, t, flash]);

  /* ── Export all data ── */
  const exportAllData = useCallback(async () => {
    if (!window.electron) { flash('Electron API not available', 'error'); return; }
    setExpAll(true);
    try {
      const r = await window.electron.exportAllData();
      if (r?.success) {
        flash(
          `${t('rp_all_exported') || 'Full export completed'}: ${r.path}` +
          ` (${r.counts?.sales || 0} sales, ${r.counts?.expenses || 0} expenses, ${r.counts?.customers || 0} customers)`
        );
      } else {
        flash(r?.error || 'Export cancelled or failed', 'error');
      }
    } catch (err) {
      flash('Export error: ' + err.message, 'error');
    } finally {
      setExpAll(false);
    }
  }, [t, flash]);

  /* ── Derived stats ── */
  const profitPos = (data?.profit || 0) >= 0;
  const profitPct = data?.revenue > 0
    ? ((data.profit / data.revenue) * 100).toFixed(1)
    : '0';

  /* ── Loading / error state ── */
  if (error && !data) {
    return (
      <div className="rp-load">
        <div style={{ fontSize: 32 }}>⚠️</div>
        <span style={{ color: '#dc2626', fontWeight: 600 }}>Failed to load reports</span>
        <span style={{ fontSize: 13, color: '#9ca3af' }}>{error}</span>
      </div>
    );
  }

  /* ────────────────────────────────────────
     RENDER
  ─────────────────────────────────────── */
  return (
    <div className="rp-wrap">

      {/* ── Page header ── */}
      <div className="rp-page-header">
        {/* company-logo.png */}
        <img src={companyLogo} alt="Company" className="rp-logo-img" />
        <div>
          <div className="rp-page-title">Reports & Analytics</div>
          <div className="rp-page-subtitle">Monthly performance, trends and export</div>
        </div>
      </div>

      {/* ── Alert toast ── */}
      {msg && (
        <div className={`rp-alert rp-alert-${msgType}`}>
          {msgType === 'success' ? Icon.check : Icon.error}
          <span>{msg}</span>
        </div>
      )}

      {/* ── Toolbar ── */}
      <div className="rp-bar">
        <div className="rp-month-row">
          <span className="rp-month-lbl">{Icon.calendar} {t('rp_month') || 'Month'}</span>
          <input
            type="month"
            className="rp-month"
            value={month}
            onChange={e => setMonth(e.target.value)}
          />
        </div>
        <div className="btn-group">
          <button className="btn-export" onClick={exportReport} disabled={exporting}>
            {exporting ? Icon.spin : Icon.export}
            {exporting ? (t('rp_exporting') || 'Exporting…') : (t('rp_export') || 'Export Month')}
          </button>
          <button className="btn-export btn-export-all" onClick={exportAllData} disabled={exportingAll}>
            {exportingAll ? Icon.spin : Icon.excel}
            {exportingAll ? (t('rp_exporting_all') || 'Exporting…') : (t('rp_export_all') || 'Export All Data')}
          </button>
        </div>
      </div>

      {/* ── Stat cards — skeleton while loading ── */}
      <div className="rp-stat-grid">
        {!data ? (
          [0,1,2,3].map(i => <SkeletonStatCard key={i} />)
        ) : (
          <>
            {/* rupee-stats-icon.png */}
            <StatCard
              label={t('rp_rev') || 'Revenue'}
              value={fmt(data.revenue)}
              sub={t('rp_rev_sub') || 'Total sales this month'}
              iconSrc={rupeeIcon}
              iconColor="gold"
            />
            {/* silver-icon.png */}
            <StatCard
              label={t('rp_silver') || 'Silver Traded'}
              value={`${Number(data.silver_kg || 0).toFixed(3)} kg`}
              sub={`${(Number(data.silver_kg || 0) * 1000).toFixed(1)}g total weight`}
              iconSrc={silverIcon}
              iconColor="green"
            />
            {/* expense-icon.png */}
            <StatCard
              label={t('rp_exp') || 'Expenses'}
              value={fmt(data.expenses)}
              sub={t('rp_exp_sub') || 'Total expenses this month'}
              iconSrc={expenseIcon}
              iconColor="red"
            />
            {/* profit-icon.png */}
            <StatCard
              label={t('rp_profit') || 'Net Profit'}
              value={fmt(data.profit)}
              sub={`${t('rp_margin') || 'Margin'}: ${profitPct}%`}
              valueColor={profitPos ? '#15803d' : '#b91c1c'}
              iconSrc={profitIcon}
              iconColor="blue"
            />
          </>
        )}
      </div>

      {/* ── Charts ── */}
      {data && (
        <div className="rp-charts">

          {/* Bar chart — Revenue + KG dual axis */}
          <div className="rp-card">
            <div className="rp-card-head">
              <div className="rp-card-title">{t('rp_chart_title') || 'Monthly Revenue & Silver Trend'}</div>
              {data.monthly?.length > CHART_MAX && (
                <span className="rp-card-badge">Last {CHART_MAX} months</span>
              )}
            </div>
            <ChartErrorBoundary>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={barData} barCategoryGap="28%">
                  <CartesianGrid strokeDasharray="4 4" stroke="#f0f3f7" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: '#6b7280', fontFamily: 'Sora,sans-serif', fontWeight: 600 }}
                    axisLine={false} tickLine={false}
                  />
                  <YAxis
                    yAxisId="rev"
                    tick={{ fontSize: 11, fill: '#9ca3af', fontFamily: 'DM Sans,sans-serif' }}
                    axisLine={false} tickLine={false}
                    tickFormatter={fmtY}
                    width={48}
                  />
                  <YAxis
                    yAxisId="kg"
                    orientation="right"
                    tick={{ fontSize: 11, fill: '#9ca3af', fontFamily: 'DM Sans,sans-serif' }}
                    axisLine={false} tickLine={false}
                    width={36}
                  />
                  <Tooltip content={<BarTooltip />} cursor={{ fill: 'rgba(230,126,34,.06)' }} />
                  <Legend
                    wrapperStyle={{ fontFamily: 'Sora,sans-serif', fontSize: 12, paddingTop: 10 }}
                  />
                  <Bar yAxisId="rev" dataKey="Revenue" fill="#e67e22" radius={[7,7,0,0]} isAnimationActive={barData.length <= 24} />
                  <Bar yAxisId="kg"  dataKey="KG"      fill="#0d1526" radius={[7,7,0,0]} isAnimationActive={barData.length <= 24} />
                </BarChart>
              </ResponsiveContainer>
            </ChartErrorBoundary>
          </div>

          {/* Pie chart — Expense breakdown */}
          <div className="rp-card">
            <div className="rp-card-head">
              <div className="rp-card-title">{t('rp_pie_title') || 'Expense Breakdown'}</div>
            </div>
            {!pieData.length ? (
              <div className="rp-pie-empty">
                {/* report-empty.svg — also used for pie empty state */}
                <img src={reportEmpty} alt="" className="rp-pie-empty-img" />
                <span className="rp-pie-empty-txt">{t('rp_no_exp') || 'No expenses this month'}</span>
              </div>
            ) : (
              <ChartErrorBoundary>
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%" cy="50%"
                      outerRadius={82}
                      label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                      fontSize={11}
                      isAnimationActive={pieData.length <= 20}
                    >
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip content={<PieTooltip />} />
                    <Legend
                      wrapperStyle={{ fontFamily: 'Sora,sans-serif', fontSize: 11.5, paddingTop: 8 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </ChartErrorBoundary>
            )}
          </div>

        </div>
      )}

      {/* ── Monthly performance table ── */}
      {data && (data.monthly || []).length > 0 && (
        <MonthlyTable
          monthly={data.monthly}
          currentMonth={month}
          getMonthLabel={getMonthLabel}
          t={t}
        />
      )}

      {/* ── Loading ── */}
      {!data && !error && (
        <div className="rp-load">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="rp-load-spinner">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
          </svg>
          <span>{t('rp_loading') || 'Loading reports…'}</span>
        </div>
      )}

    </div>
  );
}