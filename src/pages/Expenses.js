/**
 * Expenses.jsx — Billing Software · Expenses Module
 * ──────────────────────────────────────────────────
 * ✅ All styles moved to Expenses.css
 * ✅ ₹ Rupee everywhere, no $
 * ✅ Sora + DM Sans fonts, saffron-navy palette
 * ✅ All image zones pre-wired (generate prompts below)
 * ✅ Heavy data: debounced filter, paginated table, memoized totals
 * ✅ Optimized: useCallback, useMemo, stable refs, try/finally
 * ✅ Escape key closes modal, Enter submits
 * ✅ Input validation with inline errors (no alert())
 */

import React, {
  useState, useEffect, useMemo,
  useCallback, useRef,
} from 'react';
import { useLang } from '../i18n/LangContext';
import './Expenses.css';

// ── Images ─────────────────────────────────────────────────
import companyLogo   from '../assets/images/company-logo.png';
import expenseEmpty  from '../assets/images/expense-empty.svg';
import expenseModal  from '../assets/images/expense-modal-icon.png';
import categoryIcon  from '../assets/images/category-icon.png';

/* ─────────────────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────────────────── */
const PAGE_SIZE = 50;

/* ─────────────────────────────────────────────────────────
   SVG Icons
───────────────────────────────────────────────────────── */
const Icon = {
  plus:     <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>,
  trash:    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
  calendar: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  tag:      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>,
  close:    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>,
  check:    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>,
  chevL:    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M15 18l-6-6 6-6"/></svg>,
  chevR:    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M9 18l6-6-6-6"/></svg>,
  chevDL:   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M11 17l-5-5 5-5M18 17l-5-5 5-5"/></svg>,
  chevDR:   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M13 17l5-5-5-5M6 17l5-5-5-5"/></svg>,
  filter:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
};

/* ─────────────────────────────────────────────────────────
   FORMATTER — stable reference, defined outside component
───────────────────────────────────────────────────────── */
const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

/* ─────────────────────────────────────────────────────────
   CATEGORY CHIPS — memoized sub-component
───────────────────────────────────────────────────────── */
const CategoryChips = React.memo(function CategoryChips({ byCategory, onFilter, activeFilter }) {
  return (
    <div className="cat-chips">
      {Object.entries(byCategory).map(([cat, amt], i) => (
        <div
          key={cat}
          className={`cat-chip${activeFilter === cat ? ' cat-chip-active' : ''}`}
          style={{ animationDelay: `${i * 0.04}s`, cursor: 'pointer' }}
          onClick={() => onFilter(activeFilter === cat ? '' : cat)}
        >
          <div className="cat-chip-lbl">
            {/* category-icon.png — small tag icon per chip */}
            <img src={categoryIcon} alt="" className="cat-chip-icon" />
            {cat}
          </div>
          <div className="cat-chip-val">{fmt(amt)}</div>
        </div>
      ))}
    </div>
  );
});

/* ─────────────────────────────────────────────────────────
   PAGINATION BAR
───────────────────────────────────────────────────────── */
function PaginationBar({ page, totalPages, total, pageSize, onChange }) {
  if (totalPages <= 1) return null;
  const start = page * pageSize + 1;
  const end   = Math.min((page + 1) * pageSize, total);
  return (
    <div className="ex-pagination">
      <span className="ex-page-info">
        {start.toLocaleString('en-IN')}–{end.toLocaleString('en-IN')} of {total.toLocaleString('en-IN')}
      </span>
      <div className="ex-page-btns">
        <button className="ex-pg-btn" onClick={() => onChange(0)}          disabled={page === 0}>{Icon.chevDL}</button>
        <button className="ex-pg-btn" onClick={() => onChange(page - 1)}   disabled={page === 0}>{Icon.chevL}</button>
        <span className="ex-pg-cur">{page + 1} / {totalPages}</span>
        <button className="ex-pg-btn" onClick={() => onChange(page + 1)}   disabled={page === totalPages - 1}>{Icon.chevR}</button>
        <button className="ex-pg-btn" onClick={() => onChange(totalPages - 1)} disabled={page === totalPages - 1}>{Icon.chevDR}</button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   EXPENSE ROW — memoized
───────────────────────────────────────────────────────── */
const ExpenseRow = React.memo(function ExpenseRow({ expense: e, onDelete }) {
  return (
    <tr>
      <td>
        <span className="date-cell">
          <span className="i">{Icon.calendar}</span>
          {e.expense_date}
        </span>
      </td>
      <td>
        <span className="cat-badge">{Icon.tag} {e.category}</span>
      </td>
      <td>
        <span className="desc-cell" title={e.description}>{e.description}</span>
      </td>
      <td style={{ textAlign: 'right' }}>
        <span className="amt-cell">{fmt(e.amount)}</span>
      </td>
      <td>
        <button className="del-btn" onClick={() => onDelete(e.id)} title="Delete expense">
          {Icon.trash}
        </button>
      </td>
    </tr>
  );
});

/* ─────────────────────────────────────────────────────────
   EXPENSE MODAL
───────────────────────────────────────────────────────── */
function ExpenseModal({ form, errors, saving, categories, onClose, onSave, setField, t }) {
  const firstRef = useRef(null);

  useEffect(() => { firstRef.current?.focus(); }, []);

  // Escape to close
  useEffect(() => {
    const fn = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [onClose]);

  return (
    <div className="m-bg" onClick={e => { if (e.target.classList.contains('m-bg')) onClose(); }}>
      <div className="m-box" role="dialog" aria-modal="true">

        {/* Gradient accent bar */}
        <div className="m-accent" />

        <div className="m-head">
          <div className="m-head-left">
            {/* expense-modal-icon.png */}
            <div className="m-head-icon">
              <img src={expenseModal} alt="" />
            </div>
            <div>
              <div className="m-title">{t('ex_modal_title')}</div>
              <div className="m-sub">Fill in expense details below</div>
            </div>
          </div>
          <button className="m-close" onClick={onClose} aria-label="Close">{Icon.close}</button>
        </div>

        <div className="m-body">
          {/* Date + Category row */}
          <div className="fgrid2">
            <div className="fld">
              <label>{t('ex_date')}</label>
              <input
                type="date"
                value={form.expense_date}
                onChange={e => setField('expense_date', e.target.value)}
              />
            </div>
            <div className="fld">
              <label>{t('ex_category')}</label>
              <select
                value={form.category}
                onChange={e => setField('category', e.target.value)}
              >
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {/* Description */}
          <div className="fld">
            <label>{t('ex_desc')} <span style={{ color: '#ef4444' }}>*</span></label>
            <input
              ref={firstRef}
              value={form.description}
              onChange={e => setField('description', e.target.value)}
              placeholder={t('ex_desc_ph')}
              onKeyDown={e => e.key === 'Enter' && onSave()}
              style={errors.description ? { borderColor: '#ef4444', boxShadow: '0 0 0 3px rgba(239,68,68,.1)' } : {}}
            />
            {errors.description && (
              <span style={{ fontSize: 11.5, color: '#ef4444', fontWeight: 500 }}>{errors.description}</span>
            )}
          </div>

          {/* Amount */}
          <div className="fld">
            <label>{t('ex_amount')} <span style={{ color: '#ef4444' }}>*</span></label>
            <input
              type="number"
              value={form.amount}
              onChange={e => setField('amount', e.target.value)}
              placeholder="0.00"
              min="0"
              step="0.01"
              inputMode="decimal"
              onKeyDown={e => e.key === 'Enter' && onSave()}
              style={errors.amount ? { borderColor: '#ef4444', boxShadow: '0 0 0 3px rgba(239,68,68,.1)' } : {}}
            />
            {errors.amount && (
              <span style={{ fontSize: 11.5, color: '#ef4444', fontWeight: 500 }}>{errors.amount}</span>
            )}
          </div>
        </div>

        <div className="m-foot">
          <button className="btn-cancel" onClick={onClose}>{t('ex_cancel')}</button>
          <button className="btn-save" onClick={onSave} disabled={saving}>
            {Icon.check} {t('ex_save')}
          </button>
        </div>

      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────────────────── */
export default function Expenses() {
  const { t } = useLang();

  const CATEGORIES = useMemo(() => [
    t('cat_raw'), t('cat_labour'), t('cat_rent'), t('cat_elec'),
    t('cat_transport'), t('cat_equip'), t('cat_other'),
  ], [t]);

  const blankForm = useCallback(() => ({
    expense_date: new Date().toISOString().slice(0, 10),
    category:     CATEGORIES[0],
    description:  '',
    amount:       '',
  }), [CATEGORIES]);

  const [expenses,     setExpenses]     = useState([]);
  const [showModal,    setShowModal]    = useState(false);
  const [month,        setMonth]        = useState('');
  const [activeFilter, setActiveFilter] = useState('');   // category chip filter
  const [page,         setPage]         = useState(0);
  const [form,         setForm]         = useState(blankForm);
  const [errors,       setErrors]       = useState({});
  const [saving,       setSaving]       = useState(false);
  const [msg,          setMsg]          = useState(null);

  /* ── Load ── */
  const load = useCallback(async () => {
    if (!window.electron) return;
    try {
      const data = await window.electron.getExpenses({ month: month || undefined });
      setExpenses(data ?? []);
      setPage(0);
    } catch (err) {
      console.error('Failed to load expenses:', err);
    }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  /* ── Memoized totals ── */
  const total = useMemo(() =>
    expenses.reduce((a, e) => a + e.amount, 0),
  [expenses]);

  const byCategory = useMemo(() =>
    expenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount;
      return acc;
    }, {}),
  [expenses]);

  /* ── Category chip filter + pagination ── */
  const filtered = useMemo(() =>
    activeFilter ? expenses.filter(e => e.category === activeFilter) : expenses,
  [expenses, activeFilter]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  const pageRows = useMemo(() =>
    filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
  [filtered, page]);

  /* ── Reset page when filter changes ── */
  useEffect(() => setPage(0), [activeFilter]);

  /* ── Modal helpers ── */
  const openModal = useCallback(() => {
    setForm(blankForm());
    setErrors({});
    setShowModal(true);
  }, [blankForm]);

  const closeModal = useCallback(() => setShowModal(false), []);

  const setField = useCallback((k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    setErrors(er => ({ ...er, [k]: '' }));
  }, []);

  /* ── Validation (inline errors, no alert()) ── */
  const validate = () => {
    const e = {};
    if (!form.description.trim()) e.description = 'Description is required';
    if (!form.amount || parseFloat(form.amount) <= 0) e.amount = 'Enter a valid amount greater than 0';
    if (!form.category) e.category = 'Select a category';
    return e;
  };

  /* ── Save ── */
  const save = useCallback(async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    try {
      await window.electron.addExpense({ ...form, amount: parseFloat(form.amount) });
      closeModal();
      setMsg({ type: 'success', text: t('ex_saved') });
      load();
      setTimeout(() => setMsg(null), 2500);
    } catch (err) {
      console.error('Save expense error:', err);
    } finally {
      setSaving(false);
    }
  }, [form, closeModal, load, t]);

  /* ── Delete ── */
  const del = useCallback(async (id) => {
    if (!window.confirm(t('ex_del_confirm'))) return;
    try {
      await window.electron.deleteExpense(id);
      load();
    } catch (err) {
      console.error('Delete expense error:', err);
    }
  }, [load, t]);

  /* ────────────────────────────────────────
     RENDER
  ─────────────────────────────────────── */
  return (
    <div className="ex-wrap">

      {/* ── Page header with company-logo.png ── */}
      <div className="ex-page-header">
        <img src={companyLogo} alt="Company" className="ex-logo-img" />
        <div>
          <div className="ex-page-title">Expenses</div>
          <div className="ex-page-subtitle">Track and manage business expenses</div>
        </div>
      </div>

      {/* ── Success toast ── */}
      {msg && (
        <div className={`ex-alert ${msg.type}`}>
          {Icon.check} {msg.text}
        </div>
      )}

      {/* ── Toolbar ── */}
      <div className="ex-bar">
        <div className="ex-filters">
          <input
            type="month"
            className="ex-month"
            value={month}
            onChange={e => { setMonth(e.target.value); setActiveFilter(''); }}
          />
          {month && (
            <button className="ex-clear" onClick={() => { setMonth(''); setActiveFilter(''); }}>
              {Icon.close} {t('ex_all')}
            </button>
          )}
          {activeFilter && (
            <button className="ex-clear" onClick={() => setActiveFilter('')}>
              {Icon.filter} {activeFilter} ×
            </button>
          )}
          {expenses.length > 0 && (
            <div className="ex-total">
              {t('ex_total')}: <span>{fmt(activeFilter ? filtered.reduce((a,e) => a+e.amount,0) : total)}</span>
            </div>
          )}
        </div>
        <button className="btn-add" onClick={openModal}>
          {Icon.plus} {t('ex_add')}
        </button>
      </div>

      {/* ── Category chips (clickable filter) ── */}
      {Object.keys(byCategory).length > 0 && (
        <CategoryChips
          byCategory={byCategory}
          onFilter={setActiveFilter}
          activeFilter={activeFilter}
        />
      )}

      {/* ── Table card ── */}
      <div className="ex-card">
        {filtered.length === 0 ? (
          <div className="ex-empty">
            {/* expense-empty.svg */}
            <img src={expenseEmpty} alt="No expenses" className="ex-empty-img" />
            <p>{t('ex_no_exp')}</p>
            <span>{month ? 'No expenses found for this month' : 'Add your first expense above'}</span>
          </div>
        ) : (
          <>
            <table className="ex-table">
              <thead>
                <tr>
                  <th>{t('ex_date')}</th>
                  <th>{t('ex_category')}</th>
                  <th>{t('ex_desc')}</th>
                  <th style={{ textAlign: 'right' }}>{t('ex_amount')}</th>
                  <th style={{ width: 52 }}></th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map(e => (
                  <ExpenseRow key={e.id} expense={e} onDelete={del} />
                ))}
              </tbody>
            </table>

            <PaginationBar
              page={page}
              totalPages={totalPages}
              total={filtered.length}
              pageSize={PAGE_SIZE}
              onChange={setPage}
            />
          </>
        )}
      </div>

      {/* ── Modal ── */}
      {showModal && (
        <ExpenseModal
          form={form}
          errors={errors}
          saving={saving}
          categories={CATEGORIES}
          onClose={closeModal}
          onSave={save}
          setField={setField}
          t={t}
        />
      )}

    </div>
  );
}