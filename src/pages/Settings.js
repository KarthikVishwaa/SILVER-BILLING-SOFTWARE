/**
 * Settings.jsx — Silver Billing
 * Every invoice text label is editable from this page.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useLang } from '../i18n/LangContext';
import { LANG_OPTIONS } from '../i18n/translations';
import './Settings.css';

import companyLogo  from '../assets/images/company-logo.png';
import silverBgIcon from '../assets/images/silver-icon.png';

// ─── Icons ────────────────────────────────────────────────────────
const Icon = {
  shop:    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  inv:     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  lang:    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  info:    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  save:    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>,
  check:   <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>,
  danger:  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  download:<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  trash:   <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
  spin:    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="spin-icon"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>,
  receipt: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  users:   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/></svg>,
  expense: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12V22H4V12"/><path d="M22 7H2v5h20V7z"/><path d="M12 22V7"/></svg>,
  close:   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>,
  skull:   <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a9 9 0 0 1 9 9c0 3.18-1.65 5.97-4.13 7.59L16 21H8l-.87-2.41A9 9 0 0 1 12 2z"/><line x1="9" y1="14" x2="9.01" y2="14"/><line x1="15" y1="14" x2="15.01" y2="14"/><path d="M10 18v1M14 18v1"/></svg>,
  sign:    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>,
  bank:    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 9l9-6 9 6"/><line x1="12" y1="9" x2="12" y2="21"/><line x1="3" y1="14" x2="21" y2="14"/></svg>,
  tag:     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>,
};

const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
const CONFIRM_WORD = 'DELETE';

// ─── Reusable field ───────────────────────────────────────────────
function Fld({ label, hint, value, onChange, placeholder, type = 'text', maxLength, inputMode }) {
  return (
    <div className="st-fld">
      <label>{label}{hint && <span style={{ fontSize: 10, fontWeight: 500, color: 'var(--text-4)', textTransform: 'none', letterSpacing: 0, marginLeft: 4 }}>— {hint}</span>}</label>
      <input
        type={type} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder} maxLength={maxLength} inputMode={inputMode}
      />
    </div>
  );
}

// ─── Image upload field ───────────────────────────────────────────
function ImgField({ label, hint, value, loading, onUpload, onRemove }) {
  return (
    <div className="st-fld">
      <label>{label}{hint && <span style={{ fontSize: 10, fontWeight: 500, color: 'var(--text-4)', textTransform: 'none', letterSpacing: 0, marginLeft: 4 }}>— {hint}</span>}</label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', border: '1.5px solid var(--border)' }}>
        {value
          ? <img src={value} alt={label} style={{ width: 80, height: 54, borderRadius: 8, objectFit: 'contain', border: '1.5px solid var(--border)', background: '#fff', padding: 3, flexShrink: 0 }} />
          : <div style={{ width: 80, height: 54, borderRadius: 8, flexShrink: 0, background: 'linear-gradient(135deg,#0d1526,#243350)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, color: '#e67e22', border: '1.5px dashed rgba(230,126,34,.4)' }}>{label.charAt(0)}</div>
        }
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: 'Sora,sans-serif', fontSize: 13, fontWeight: 700, color: 'var(--text-1)', marginBottom: 5 }}>
            {value ? `${label} uploaded ✓` : `No ${label.toLowerCase()} set`}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 10 }}>PNG / JPG — appears on printed invoices</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={onUpload} disabled={loading} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 'var(--radius-sm)', border: 'none', background: 'linear-gradient(135deg,#0d1526,#172035)', color: '#e67e22', fontFamily: 'Sora,sans-serif', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
              {loading ? Icon.spin : Icon.download}{value ? `Change ${label}` : `Upload ${label}`}
            </button>
            {value && (
              <button onClick={onRemove} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--danger-bd)', background: 'var(--danger-lt)', color: 'var(--danger)', fontFamily: 'DM Sans,sans-serif', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                {Icon.trash} Remove
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Section label ────────────────────────────────────────────────
function SectionLabel({ children }) {
  return (
    <div style={{ fontFamily: 'Sora,sans-serif', fontSize: 11, fontWeight: 800, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '.7px', paddingBottom: 6, borderBottom: '1.5px solid var(--surface-3)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ width: 3, height: 14, background: 'var(--saffron)', borderRadius: 2, flexShrink: 0, display: 'inline-block' }} />
      {children}
    </div>
  );
}

// ─── Delete modal ─────────────────────────────────────────────────
function DeleteModal({ counts, onConfirm, onCancel, deleting }) {
  const { t } = useLang();
  const [typed, setTyped] = useState('');
  const ok = typed.trim().toUpperCase() === CONFIRM_WORD;
  useEffect(() => {
    const fn = e => { if (e.key === 'Escape' && !deleting) onCancel(); };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [onCancel, deleting]);
  return (
    <div className="del-overlay" onClick={e => { if (e.target.classList.contains('del-overlay') && !deleting) onCancel(); }}>
      <div className="del-modal">
        <div className="del-top">
          <div className="del-skull">{Icon.skull}</div>
          <div className="del-top-title">{t('dz_modal_title') || 'Delete All Data?'}</div>
          <div className="del-top-sub">{t('dz_modal_sub') || 'This will permanently erase ALL records.'}</div>
        </div>
        <div className="del-body">
          <div className="del-warn-box">
            <div className="del-warn-row"><span className="del-warn-dot" />{counts.salesCount} Sales &amp; Invoices</div>
            <div className="del-warn-row"><span className="del-warn-dot" />{counts.expensesCount} Expenses</div>
            <div className="del-warn-row"><span className="del-warn-dot" />{counts.customersCount} Customers</div>
          </div>
          <div className="del-type-label">Type DELETE to confirm</div>
          <input className={`del-type-input${ok ? ' correct' : ''}`} value={typed} onChange={e => setTyped(e.target.value)} placeholder={CONFIRM_WORD} autoFocus spellCheck={false} autoComplete="off" />
          <div className="del-hint">{ok ? '✓ You may now confirm deletion' : 'Type the word DELETE in capitals'}</div>
          <div className="del-btns">
            <button className="del-cancel" onClick={onCancel} disabled={deleting}>Cancel</button>
            <button className="del-confirm" disabled={!ok || deleting} onClick={onConfirm}>
              {deleting ? Icon.spin : Icon.trash}
              {deleting ? 'Deleting…' : 'Delete Everything'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────
export default function Settings() {
  const { t, lang, setLang } = useLang();

  const DEFAULTS = {
    // Shop
    shop_name: '', shop_tagline: '', shop_address: '', shop_phone: '',
    shop_gstin: '', shop_state: 'Tamil Nadu', shop_pincode: '', shop_proprietor: '',
    // Bank 1
    shop_bank_name: '', shop_bank_branch: '', shop_bank_ac: '', shop_bank_ifsc: '',
    // Bank 2
    shop_bank2_name: '', shop_bank2_branch: '', shop_bank2_ac: '', shop_bank2_ifsc: '',
    // Invoice config
    tax_rate: '3', invoice_prefix: 'INV', silver_rate_g: '300', silver_rate_kg: '300000',
    // Images
    shop_logo: '', shop_esign: '',
    // ── EVERY INVOICE TEXT LABEL ──
    inv_top_blessing:    'SRI GANESHAYA NAMAHA',
    inv_doc_label:       'Tax Invoice',
    inv_original_tag:    'Original For Buyer',
    inv_jurisdiction:    '',
    inv_bill_type:       'CREDIT',
    inv_transport_default: 'BY HAND',
    inv_col_sno:         'Sno',
    inv_col_particulars: 'Particulars',
    inv_col_hsn:         'HSN Code',
    inv_col_weight:      'Weight',
    inv_col_weight_sub:  'Kg/Gram',
    inv_col_rate:        'Rate',
    inv_col_rate_sub:    'Per Kg.',
    inv_col_amount:      'Amount',
    inv_label_total_qty: 'Total Qty',
    inv_label_gross:     'Gross Value',
    inv_label_cgst:      'CGST',
    inv_label_sgst:      'SGST',
    inv_label_igst:      'IGST',
    inv_label_roundoff:  'Round off',
    inv_label_total:     'TOTAL :',
    inv_label_words:     'Total amount in words :',
    inv_label_bank:      'Bank details',
    inv_label_for:       'For.',
    inv_label_sign:      'Authorised Signatory.',
    inv_label_proprietor:'Proprietor :',
    inv_label_transport: 'Mode of Transport',
    inv_label_vehicle:   'Vehicle No',
    inv_label_supply:    'Place of Supply',
    inv_label_bill_no:   'Bill No :',
    inv_label_bill_date: 'Bill Date :',
    inv_label_to:        'To.',
    inv_label_gstin_cust:'GSTIN',
    inv_label_pan:       'PAN',
    inv_label_mobile:    'Mobile no :',
  };

  const [form, setFormState] = useState(DEFAULTS);
  const [saved, setSaved]       = useState(false);
  const [error, setError]       = useState(null);
  const [counts, setCounts]     = useState(null);
  const [exporting, setExporting]   = useState(false);
  const [exportDone, setExportDone] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting]     = useState(false);
  const [deleted, setDeleted]       = useState(false);
  const [logoLoading, setLogoLoading]   = useState(false);
  const [esignLoading, setEsignLoading] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      if (!window.electron) { setError('Electron API not available'); return; }
      const [settings, dataCounts] = await Promise.all([
        window.electron.getSettings(),
        window.electron.getDataCounts(),
      ]);
      setFormState(f => ({ ...f, ...settings }));
      setCounts(dataCounts);
    } catch (err) {
      setError('Failed to load settings: ' + err.message);
      setTimeout(() => setError(null), 5000);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const setField = useCallback((k, v) => setFormState(f => ({ ...f, [k]: v })), []);

  const handleRateG  = useCallback(v => { const g = parseFloat(v)||0; setFormState(f => ({ ...f, silver_rate_g: v, silver_rate_kg: g > 0 ? String(g*1000) : f.silver_rate_kg })); }, []);
  const handleRateKg = useCallback(v => { const k = parseFloat(v)||0; setFormState(f => ({ ...f, silver_rate_kg: v, silver_rate_g: k > 0 ? String(k/1000) : f.silver_rate_g })); }, []);

  const save = useCallback(async () => {
    try {
      if (!window.electron) throw new Error('Electron API not available');
      await window.electron.saveSettings(form);
      setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch (err) { setError('Failed to save: ' + err.message); setTimeout(() => setError(null), 5000); }
  }, [form]);

  const handleExport = useCallback(async () => {
    try {
      if (!window.electron) throw new Error('Electron API not available');
      setExporting(true); setExportDone(null);
      const r = await window.electron.exportAllData();
      if (r?.success) { setExportDone(r); setTimeout(() => setExportDone(null), 6000); }
      else throw new Error('Export failed');
    } catch (err) { setError('Export failed: ' + err.message); setTimeout(() => setError(null), 5000); }
    finally { setExporting(false); }
  }, []);

  const handleDelete = useCallback(async () => {
    try {
      if (!window.electron) throw new Error('Electron API not available');
      setDeleting(true);
      const r = await window.electron.deleteAllData();
      setShowDelete(false);
      if (r?.success) { setDeleted(true); setCounts({ salesCount:0, expensesCount:0, customersCount:0, totalRev:0, totalKg:0 }); setTimeout(() => setDeleted(false), 6000); }
      else throw new Error('Delete failed');
    } catch (err) { setShowDelete(false); setError('Delete failed: '+err.message); setTimeout(() => setError(null),5000); }
    finally { setDeleting(false); }
  }, []);

  const handleUploadLogo = useCallback(async () => {
    try { if (!window.electron) throw new Error(); setLogoLoading(true); const r = await window.electron.uploadShopLogo(); if (r?.success && r.dataUrl) { setField('shop_logo', r.dataUrl); setSaved(true); setTimeout(()=>setSaved(false),2500); } }
    catch (err) { setError('Logo upload failed: '+err.message); setTimeout(()=>setError(null),4000); }
    finally { setLogoLoading(false); }
  }, [setField]);

  const handleRemoveLogo = useCallback(async () => {
    try { if (!window.electron) throw new Error(); await window.electron.removeShopLogo(); setField('shop_logo',''); }
    catch (err) { setError('Remove logo failed: '+err.message); }
  }, [setField]);

  const handleUploadEsign = useCallback(async () => {
    try { if (!window.electron) throw new Error(); setEsignLoading(true); const r = await window.electron.uploadEsign(); if (r?.success && r.dataUrl) { setField('shop_esign', r.dataUrl); setSaved(true); setTimeout(()=>setSaved(false),2500); } }
    catch (err) { setError('E-Sign upload failed: '+err.message); setTimeout(()=>setError(null),4000); }
    finally { setEsignLoading(false); }
  }, [setField]);

  const handleRemoveEsign = useCallback(async () => {
    try { if (!window.electron) throw new Error(); await window.electron.removeEsign(); setField('shop_esign',''); }
    catch (err) { setError('Remove e-sign failed: '+err.message); }
  }, [setField]);

  const rateG  = parseFloat(form.silver_rate_g)  || 0;
  const rateKg = parseFloat(form.silver_rate_kg) || 0;
  const noData = counts?.salesCount === 0 && counts?.expensesCount === 0 && counts?.customersCount === 0;

  // ── Helper: simple text field row ────────────────────────────────
  const sf = (key, label, placeholder, hint) => (
    <Fld label={label} hint={hint} value={form[key] ?? ''} onChange={v => setField(key, v)} placeholder={placeholder} />
  );

  return (
    <div className="st-wrap">

      {/* PAGE HEADER */}
      <div className="st-page-header">
        <img src={companyLogo} alt="Company" className="st-logo-img" />
        <div>
          <div className="st-page-title">Settings</div>
          <div className="st-page-subtitle">Configure shop, invoice labels, rates, bank &amp; signature</div>
        </div>
      </div>

      {error      && <div className="st-alert-error">{Icon.danger} {error}</div>}
      {saved      && <div className="st-alert-success">{Icon.check} Settings saved successfully</div>}
      {deleted    && <div className="del-done">{Icon.check} All data permanently deleted.</div>}
      {exportDone && (
        <div className="st-alert-info">
          {Icon.download}
          <span>{exportDone.path} &nbsp;·&nbsp; {exportDone.counts?.sales} sales · {exportDone.counts?.expenses} expenses · {exportDone.counts?.customers} customers</span>
        </div>
      )}

      {/* ══ LANGUAGE ══════════════════════════════════════════════ */}
      <div className="st-card">
        <div className="st-card-head"><div className="ico purple">{Icon.lang}</div><div className="st-card-title">{t('st_lang_label')}</div></div>
        <div className="st-body">
          <div className="lang-row">
            {LANG_OPTIONS.map(opt => (
              <button key={opt.code} className={`lang-btn${lang===opt.code?' active':''}`} onClick={() => setLang(opt.code)}>
                <span className="lang-native">{opt.native}</span>
                <span className="lang-lbl">{opt.label}</span>
                {lang===opt.code && <span className="lang-chk"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg></span>}
              </button>
            ))}
          </div>
          <p className="lang-note">
            {lang==='en'&&'App interface will display in English'}
            {lang==='ta'&&'பயன்பாடு தமிழில் காட்டப்படும்'}
            {lang==='kn'&&'ಅಪ್ಲಿಕೇಶನ್ ಕನ್ನಡದಲ್ಲಿ ತೋರಿಸಲಾಗುತ್ತದೆ'}
          </p>
        </div>
      </div>

      {/* ══ SHOP INFO ═════════════════════════════════════════════ */}
      <div className="st-card">
        <div className="st-card-head"><div className="ico gold">{Icon.shop}</div><span className="st-card-title">Shop Information</span></div>
        <div className="st-body">
          <ImgField label="Shop Logo" hint="appears at top of invoice" value={form.shop_logo} loading={logoLoading} onUpload={handleUploadLogo} onRemove={handleRemoveLogo} />
          {sf('shop_name',      'Shop Name',         'e.g. Sapna Silvers')}
          {sf('shop_tagline',   'Shop Tagline',      'Manufactures of Silver Leg Chains…',  'shown below shop name on invoice')}
          {sf('shop_address',   'Shop Address',      '184, Muniyappan Kovil Street, Shevapet, Salem-636002')}
          <div className="st-grid2">
            {sf('shop_phone',   'Phone',             '9876543210')}
            {sf('shop_gstin',   'GSTIN',             '33EEAPK8407M1ZC')}
          </div>
          <div className="st-grid2">
            {sf('shop_state',   'Shop State',        'Tamil Nadu')}
            <Fld label="Shop Pincode" value={form.shop_pincode} onChange={v => setField('shop_pincode', v.replace(/[^\d]/g,'').slice(0,6))} placeholder="636002" inputMode="numeric" />
          </div>
          {sf('shop_proprietor','Proprietor / Owner Name', 'e.g. Kishorekumar Thanaji Mane', 'printed below signature on invoice')}
          <div style={{ paddingTop: 4 }}><button className="st-save-btn" onClick={save}>{Icon.save} Save Shop Info</button></div>
        </div>
      </div>

      {/* ══ BANK DETAILS ══════════════════════════════════════════ */}
      <div className="st-card">
        <div className="st-card-head"><div className="ico blue">{Icon.bank}</div><div><div className="st-card-title">Bank Details</div><div className="st-card-sub">Printed at the bottom of every invoice</div></div></div>
        <div className="st-body">
          <SectionLabel>Primary Bank Account</SectionLabel>
          <div className="st-grid2">
            {sf('shop_bank_name',   'Bank Name',   'HDFC')}
            {sf('shop_bank_branch', 'Branch',      'Shevapet')}
          </div>
          <div className="st-grid2">
            {sf('shop_bank_ac',     'Account Number', '50200039468198')}
            <Fld label="IFSC Code" value={form.shop_bank_ifsc} onChange={v => setField('shop_bank_ifsc', v.toUpperCase())} placeholder="HDFC0003673" />
          </div>

          <SectionLabel>Secondary Bank Account <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></SectionLabel>
          <div className="st-grid2">
            {sf('shop_bank2_name',   'Bank Name',   'HDFC')}
            {sf('shop_bank2_branch', 'Branch',      'Shevapet')}
          </div>
          <div className="st-grid2">
            {sf('shop_bank2_ac',     'Account Number', '50200040126762')}
            <Fld label="IFSC Code" value={form.shop_bank2_ifsc} onChange={v => setField('shop_bank2_ifsc', v.toUpperCase())} placeholder="HDFC0003673" />
          </div>
          <div style={{ paddingTop: 4 }}><button className="st-save-btn" onClick={save}>{Icon.save} Save Bank Details</button></div>
        </div>
      </div>

      {/* ══ E-SIGNATURE ═══════════════════════════════════════════ */}
      <div className="st-card">
        <div className="st-card-head"><div className="ico green">{Icon.sign}</div><div><div className="st-card-title">E-Signature / Stamp</div><div className="st-card-sub">Printed bottom-right of every invoice above "Authorised Signatory"</div></div></div>
        <div className="st-body">
          <ImgField label="E-Signature" hint="PNG with transparent background recommended" value={form.shop_esign} loading={esignLoading} onUpload={handleUploadEsign} onRemove={handleRemoveEsign} />
          <div className="rate-tip">💡 Upload a <strong>PNG with transparent background</strong> of your signature or rubber stamp. Recommended size: <strong>300×100 px</strong>.</div>
          <div style={{ paddingTop: 4 }}><button className="st-save-btn" onClick={save}>{Icon.save} Save Signature</button></div>
        </div>
      </div>

      {/* ══ INVOICE TEXT LABELS ═══════════════════════════════════ */}
      <div className="st-card">
        <div className="st-card-head"><div className="ico purple">{Icon.tag}</div><div><div className="st-card-title">Invoice Text Labels</div><div className="st-card-sub">Every word printed on the invoice — edit to match your format</div></div></div>
        <div className="st-body">

          <SectionLabel>Header Section</SectionLabel>
          <div className="st-grid2">
            {sf('inv_top_blessing',  'Top Blessing Line',       'SRI GANESHAYA NAMAHA',   'first line at top of invoice — leave blank to hide')}
            {sf('inv_doc_label',     'Document Type Label',     'Tax Invoice',             'e.g. Tax Invoice / Proforma Invoice')}
          </div>
          <div className="st-grid2">
            {sf('inv_original_tag',  'Corner Tag',              'Original For Buyer',      'top-right corner — leave blank to hide')}
            {sf('inv_jurisdiction',  'Jurisdiction Line',       'Subject to Salem Jurisdiction', 'leave blank to auto-generate from shop state')}
          </div>

          <SectionLabel>Bill Info Row</SectionLabel>
          <div className="st-grid2">
            {sf('inv_label_bill_no',   'Bill Number Label',     'Bill No :')}
            {sf('inv_label_bill_date', 'Bill Date Label',       'Bill Date :')}
          </div>
          {sf('inv_bill_type',         'Bill Type',             'CREDIT',                  'centre cell — e.g. CREDIT / DEBIT / CASH')}

          <SectionLabel>Customer Section</SectionLabel>
          <div className="st-grid2">
            {sf('inv_label_to',        '"To." Label',           'To.')}
            {sf('inv_label_supply',    'Place of Supply Label', 'Place of Supply')}
          </div>
          <div className="st-grid2">
            {sf('inv_label_transport', 'Transport Mode Label',  'Mode of Transport')}
            {sf('inv_transport_default','Default Transport Text','BY HAND',                'pre-filled in every invoice — can be changed per invoice')}
          </div>
          {sf('inv_label_vehicle',     'Vehicle No Label',      'Vehicle No')}

          <SectionLabel>Customer GSTIN / PAN / Mobile Row</SectionLabel>
          <div className="st-grid3">
            {sf('inv_label_gstin_cust','Customer GSTIN Label',  'GSTIN')}
            {sf('inv_label_pan',       'Customer PAN Label',    'PAN')}
            {sf('inv_label_mobile',    'Customer Mobile Label', 'Mobile no :')}
          </div>

          <SectionLabel>Items Table Column Headers</SectionLabel>
          <div className="st-grid3">
            {sf('inv_col_sno',        'Col 1 — Serial No',       'Sno')}
            {sf('inv_col_particulars','Col 2 — Item Name',       'Particulars')}
            {sf('inv_col_hsn',        'Col 3 — HSN Code',        'HSN Code')}
          </div>
          <div className="st-grid2">
            <div className="st-grid2">
              {sf('inv_col_weight',    'Col 4 — Weight Header',  'Weight')}
              {sf('inv_col_weight_sub','Col 4 — Weight Sub-text','Kg/Gram')}
            </div>
            <div className="st-grid2">
              {sf('inv_col_rate',      'Col 5 — Rate Header',    'Rate')}
              {sf('inv_col_rate_sub',  'Col 5 — Rate Sub-text',  'Per Kg.')}
            </div>
          </div>
          <div className="st-grid2">
            {sf('inv_col_amount',      'Col 6 — Amount',         'Amount')}
            {sf('inv_label_total_qty', '"Total Qty" Label',      'Total Qty')}
          </div>

          <SectionLabel>Totals Section</SectionLabel>
          <div className="st-grid3">
            {sf('inv_label_gross',    '"Gross Value" Label',     'Gross Value')}
            {sf('inv_label_cgst',     '"CGST" Label',            'CGST')}
            {sf('inv_label_sgst',     '"SGST" Label',            'SGST')}
          </div>
          <div className="st-grid3">
            {sf('inv_label_igst',     '"IGST" Label',            'IGST')}
            {sf('inv_label_roundoff', '"Round off" Label',       'Round off')}
            {sf('inv_label_total',    '"TOTAL" Label',           'TOTAL :')}
          </div>
          {sf('inv_label_words',      '"Amount in Words" Prefix','Total amount in words :')}

          <SectionLabel>Footer / Signature Section</SectionLabel>
          <div className="st-grid2">
            {sf('inv_label_bank',     '"Bank details" Header',   'Bank details')}
            {sf('inv_label_for',      '"For." Prefix',           'For.',                   'before shop name in signature area')}
          </div>
          <div className="st-grid2">
            {sf('inv_label_sign',     'Signature Label',         'Authorised Signatory.')}
            {sf('inv_label_proprietor','"Proprietor :" Label',   'Proprietor :')}
          </div>

          <div style={{ paddingTop: 4 }}><button className="st-save-btn" onClick={save}>{Icon.save} Save All Invoice Labels</button></div>
        </div>
      </div>

      {/* ══ SILVER RATE ═══════════════════════════════════════════ */}
      <div className="st-card">
        <div className="st-card-head">
          <div className="ico green"><img src={silverBgIcon} alt="" style={{ width: 20, height: 20, objectFit: 'contain' }} /></div>
          <div><div className="st-card-title">Silver Rate</div><div className="st-card-sub">Auto-filled in new invoices — override per item anytime</div></div>
        </div>
        <div className="st-body">
          <div className="rate-preview">
            <div className="rate-preview-item"><div className="rate-preview-lbl">Per Gram</div><div className="rate-preview-val">₹{rateG>0?rateG.toLocaleString('en-IN'):'—'}</div></div>
            <div className="rate-preview-eq">=</div>
            <div className="rate-preview-item"><div className="rate-preview-lbl">Per Kg</div><div className="rate-preview-val">₹{rateKg>0?rateKg.toLocaleString('en-IN'):'—'}</div></div>
            <div className="rate-preview-eq">=</div>
            <div className="rate-preview-item"><div className="rate-preview-lbl">Per 10g</div><div className="rate-preview-val">₹{rateG>0?(rateG*10).toLocaleString('en-IN'):'—'}</div></div>
          </div>
          <div className="st-grid2">
            <div className="st-fld">
              <label>Rate per Gram (₹/g)</label>
              <input className="rate-input" type="number" value={form.silver_rate_g} onChange={e=>handleRateG(e.target.value)} placeholder="300" min="0" step="0.01" inputMode="decimal"/>
              <span className="hint">e.g. ₹300 per gram</span>
            </div>
            <div className="st-fld">
              <label>Rate per Kg (₹/kg)</label>
              <input className="rate-input" type="number" value={form.silver_rate_kg} onChange={e=>handleRateKg(e.target.value)} placeholder="300000" min="0" step="1" inputMode="decimal"/>
              <span className="hint">Auto = rate/g × 1000</span>
            </div>
          </div>
          <div className="rate-tip">💡 Rates are pre-filled in every new invoice. You can still change them per item.</div>
        </div>
      </div>

      {/* ══ INVOICE SETTINGS ══════════════════════════════════════ */}
      <div className="st-card">
        <div className="st-card-head"><div className="ico blue">{Icon.inv}</div><span className="st-card-title">{t('st_inv_settings') || 'Invoice Settings'}</span></div>
        <div className="st-body">
          <div className="st-grid2">
            <div className="st-fld">
              <label>Invoice Prefix</label>
              <input value={form.invoice_prefix} onChange={e=>setField('invoice_prefix',e.target.value)} placeholder="INV"/>
              <span className="hint">e.g. INV → INV-0001</span>
            </div>
            <div className="st-fld">
              <label>Default GST Rate (%)</label>
              <input type="number" value={form.tax_rate} onChange={e=>setField('tax_rate',e.target.value)} placeholder="3" min="0" max="28" step="0.5" inputMode="decimal"/>
              <span className="hint">CGST+SGST or IGST. Can override per invoice.</span>
            </div>
          </div>
          <div style={{ paddingTop: 4 }}><button className="st-save-btn" onClick={save}>{Icon.save} Save Invoice Settings</button></div>
        </div>
      </div>

      {/* ══ DANGER ZONE ═══════════════════════════════════════════ */}
      <div className="dz-card">
        <div className="dz-head">
          <div className="dz-head-ico">{Icon.danger}</div>
          <div><div className="dz-title">Danger Zone</div><div className="dz-subtitle">Irreversible actions — proceed with caution</div></div>
        </div>
        <div className="dz-body">
          {counts && (
            <>
              <div className="dz-summary">
                <div className="dz-stat"><div className="dz-stat-ico">{Icon.receipt}</div><div className="dz-stat-val">{counts.salesCount.toLocaleString('en-IN')}</div><div className="dz-stat-lbl">Sales</div></div>
                <div className="dz-stat"><div className="dz-stat-ico">{Icon.expense}</div><div className="dz-stat-val">{counts.expensesCount.toLocaleString('en-IN')}</div><div className="dz-stat-lbl">Expenses</div></div>
                <div className="dz-stat"><div className="dz-stat-ico">{Icon.users}</div><div className="dz-stat-val">{counts.customersCount.toLocaleString('en-IN')}</div><div className="dz-stat-lbl">Customers</div></div>
              </div>
              <div className="dz-rev-bar">
                <span>Total Revenue: <strong>{fmt(counts.totalRev)}</strong></span>
                <span>Silver Sold: <strong>{Number(counts.totalKg||0).toFixed(3)} kg</strong></span>
              </div>
            </>
          )}
          <div className="dz-action">
            <div>
              <div className="dz-action-title">Download Full Backup</div>
              <div className="dz-action-desc">Export all sales, expenses and customers as CSV before deleting.</div>
            </div>
            <button className="btn-download" onClick={handleExport} disabled={exporting}>
              {exporting?Icon.spin:Icon.download}{exporting?'Exporting…':'Download Backup'}
            </button>
          </div>
          <div className="dz-action">
            <div>
              <div className="dz-action-title red">Delete All Data</div>
              <div className="dz-action-desc">Permanently removes all sales, invoices, expenses and customers. Settings are kept.</div>
            </div>
            <button className="btn-delete-trigger" onClick={()=>setShowDelete(true)} disabled={noData}>
              {Icon.trash} Delete All
            </button>
          </div>
        </div>
      </div>

      {/* ══ ABOUT ═════════════════════════════════════════════════ */}
      <div className="st-card">
        <div className="st-card-head"><div className="ico gray">{Icon.info}</div><span className="st-card-title">{t('st_about_title')}</span></div>
        <div className="st-body"><p className="st-about">{t('st_about_text')}</p></div>
      </div>

      {showDelete && counts && (
        <DeleteModal counts={counts} deleting={deleting} onConfirm={handleDelete} onCancel={()=>setShowDelete(false)}/>
      )}
    </div>
  );
}