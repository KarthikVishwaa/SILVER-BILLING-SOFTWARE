import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLang } from '../i18n/LangContext';

// ─── Unit conversion helpers ──────────────────────────────────────
function toKg(qty, unit) {
  const q = parseFloat(qty) || 0;
  if (unit === 'kg') return q;
  if (unit === 'g') return q / 1000;
  if (unit === 'mg') return q / 1000000;
  return q / 1000;
}

function rateToPerKg(rate, unit) {
  const r = parseFloat(rate) || 0;
  if (unit === 'kg') return r;
  if (unit === 'g') return r * 1000;
  if (unit === 'mg') return r * 1000000;
  return r * 1000;
}

function calcItemAmt(qty, unit, rate) {
  return toKg(qty, unit) * rateToPerKg(rate, unit);
}

function normalizeState(value = '') {
  return String(value).trim().toLowerCase().replace(/\./g, '');
}

function getAutoTaxBreakup(subtotal, taxRatePercent, shopState, customerState) {
  const taxAmount = subtotal * (taxRatePercent / 100);
  const sameState =
    normalizeState(shopState || 'Tamil Nadu') ===
    normalizeState(customerState || 'Tamil Nadu');

  if (sameState) {
    return {
      gstType: 'INTRA',
      cgstRate: taxRatePercent / 2,
      sgstRate: taxRatePercent / 2,
      igstRate: 0,
      cgstAmount: +(taxAmount / 2).toFixed(2),
      sgstAmount: +(taxAmount / 2).toFixed(2),
      igstAmount: 0,
      taxAmount: +taxAmount.toFixed(2),
    };
  }

  return {
    gstType: 'INTER',
    cgstRate: 0,
    sgstRate: 0,
    igstRate: taxRatePercent,
    cgstAmount: 0,
    sgstAmount: 0,
    igstAmount: +taxAmount.toFixed(2),
    taxAmount: +taxAmount.toFixed(2),
  };
}

// ─── Icons ────────────────────────────────────────────────────────
const Icon = {
  search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>,
  plus: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>,
  print: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>,
  trash: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
  invoice: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  user: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  location: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  weight: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 1 3 3c0 1.5-1 2.5-2 3h5l1 14H5L6 8h5c-1-.5-2-1.5-2-3a3 3 0 0 1 3-3z"/></svg>,
  check: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>,
  close: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>,
  note: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/></svg>,
  calendar: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  empty: <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  spin: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{animation:'sspin 1s linear infinite'}}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>,
  info: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  view: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  download: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  dots: <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>,
};

const EMPTY_ITEM = { name: '', qty: '', unit: 'g', rate: '' };

const CSS = `
  @keyframes sspin{to{transform:rotate(360deg)}}
  @keyframes sfadeup{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
  @keyframes sslideup{from{transform:translateY(16px);opacity:0}to{transform:translateY(0);opacity:1}}
  @keyframes dropIn{from{opacity:0;transform:translateY(-6px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}

  .sl-wrap{max-width:1100px;margin:0 auto;animation:sfadeup .25s ease}
  .sl-bar{display:flex;align-items:center;justify-content:space-between;margin-bottom:22px;gap:12px;flex-wrap:wrap}
  .sl-search{display:flex;align-items:center;gap:8px;background:#fff;border:2px solid #e2e6ea;border-radius:10px;padding:10px 14px;min-width:280px;transition:all .15s}
  .sl-search:focus-within{border-color:#c0a840;box-shadow:0 0 0 4px rgba(192,168,64,.12)}
  .sl-search input{border:none;outline:none;font-size:14px;background:transparent;color:#1a1a2e;width:100%}
  .sl-search input::placeholder{color:#b8c0cc}
  .sl-filters{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
  .sl-month{padding:10px 14px;border:2px solid #e2e6ea;border-radius:10px;font-size:14px;font-weight:500;color:#1a1a2e;outline:none;background:#fff;cursor:pointer;transition:all .15s}
  .sl-month:focus{border-color:#c0a840;box-shadow:0 0 0 4px rgba(192,168,64,.12)}
  .sl-clear{padding:9px 14px;border-radius:9px;border:1.5px solid #e2e8f0;background:#fff;color:#64748b;font-size:13px;font-weight:600;cursor:pointer;transition:all .15s}
  .sl-clear:hover{background:#f8fafc}
  .btn-new{display:inline-flex;align-items:center;gap:8px;padding:11px 20px;border-radius:10px;border:none;background:#1a1a2e;color:#ffd700;font-size:14px;font-weight:700;cursor:pointer;transition:all .15s;white-space:nowrap}
  .btn-new:hover{background:#2d2d4e}
  .sl-alert{display:flex;align-items:center;gap:10px;padding:13px 18px;border-radius:10px;font-size:14px;font-weight:500;margin-bottom:18px;animation:sfadeup .2s}
  .sl-alert.success{background:#dcfce7;color:#15803d;border:1.5px solid #bbf7d0}
  .sl-alert.error{background:#fee2e2;color:#b91c1c;border:1.5px solid #fecaca}
  .sl-card{background:#fff;border-radius:14px;border:1.5px solid #edf0f4;overflow:visible}
  .sl-table{width:100%;border-collapse:collapse}
  .sl-table thead tr{background:#f8f9fb;border-bottom:2px solid #edf0f4}
  .sl-table th{padding:13px 16px;font-size:12px;font-weight:700;color:#8a95a3;text-transform:uppercase;letter-spacing:.6px;text-align:left;white-space:nowrap}
  .sl-table td{padding:13px 16px;font-size:14px;color:#2d3748;border-bottom:1px solid #f5f7fa;vertical-align:middle}
  .sl-table tbody tr:last-child td{border-bottom:none}
  .sl-table tbody tr{transition:background .1s}
  .sl-table tbody tr:hover{background:#fafbfd}
  .inv-pill{display:inline-flex;align-items:center;gap:5px;background:#fef9c3;color:#92400e;font-size:13px;font-weight:700;padding:5px 10px;border-radius:7px;border:1px solid #fde68a}
  .kg-pill{display:inline-flex;align-items:center;gap:5px;background:#f0fdf4;color:#15803d;font-size:13px;font-weight:700;padding:4px 9px;border-radius:6px}
  .amt-val{font-size:15px;font-weight:800;color:#1a1a2e}
  .sub-val{font-size:12.5px;color:#9ca3af}
  .gst-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:700;border:1px solid}
  .gst-badge.intra{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe}
  .gst-badge.inter{background:#faf5ff;color:#7c3aed;border-color:#ddd6fe}

  .act-row{display:flex;gap:6px;align-items:center}
  .btn-view{display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:8px;border:1.5px solid #e2e8f0;background:#fff;color:#374151;font-size:13px;font-weight:600;cursor:pointer;transition:all .15s;white-space:nowrap}
  .btn-view:hover{background:#f1f5f9;border-color:#cbd5e1}
  .btn-print{display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:8px;border:none;background:#1a1a2e;color:#ffd700;font-size:13px;font-weight:600;cursor:pointer;transition:all .15s;white-space:nowrap}
  .btn-print:hover{background:#2d2d4e}
  .btn-print:disabled{opacity:.5;cursor:not-allowed}
  .btn-pdf{display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:8px;border:1.5px solid #16a34a;background:#f0fdf4;color:#15803d;font-size:13px;font-weight:600;cursor:pointer;transition:all .15s;white-space:nowrap}
  .btn-pdf:hover{background:#dcfce7}
  .btn-pdf:disabled{opacity:.5;cursor:not-allowed}
  .btn-kebab{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:8px;border:1.5px solid #e2e8f0;background:#fff;color:#64748b;cursor:pointer;transition:all .15s;flex-shrink:0}
  .btn-kebab:hover{background:#f1f5f9;border-color:#cbd5e1;color:#1a1a2e}
  .act-dropdown{position:relative;display:inline-flex;align-items:center}
  .act-menu{position:absolute;top:calc(100% + 5px);right:0;background:#fff;border:1.5px solid #e2e8f0;border-radius:10px;box-shadow:0 8px 32px rgba(0,0,0,.15);min-width:160px;z-index:9999;animation:dropIn .14s ease;overflow:hidden}
  .act-menu-item{display:flex;align-items:center;gap:8px;width:100%;padding:10px 14px;border:none;background:transparent;font-size:13.5px;font-weight:500;color:#374151;cursor:pointer;text-align:left;transition:background .1s}
  .act-menu-item:hover{background:#f8fafc}
  .act-menu-danger{color:#dc2626}
  .act-menu-danger:hover{background:#fff5f5}

  .sl-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:72px 20px;gap:14px}
  .sl-empty .ie{color:#e2e8f0}
  .sl-empty p{font-size:16px;font-weight:600;color:#9ca3af}
  .sl-empty span{font-size:13px;color:#b8c0cc}

  .m-bg{position:fixed;inset:0;background:rgba(10,14,28,.55);display:flex;align-items:center;justify-content:center;z-index:1000;backdrop-filter:blur(4px);animation:sfadeup .15s}
  .m-box{background:#fff;border-radius:16px;width:min(1100px,96vw);height:92vh;max-height:92vh;overflow-y:auto;box-shadow:0 32px 100px rgba(0,0,0,.25);animation:sslideup .2s ease;display:flex;flex-direction:column}
  .m-box::-webkit-scrollbar{width:5px}
  .m-box::-webkit-scrollbar-track{background:#f8f9fb}
  .m-box::-webkit-scrollbar-thumb{background:#e2e8f0;border-radius:10px}
  .m-head{padding:22px 32px 16px;border-bottom:2px solid #f5f7fa;display:flex;align-items:flex-start;justify-content:space-between;position:sticky;top:0;background:#fff;z-index:1}
  .m-title{font-size:20px;font-weight:800;color:#1a1a2e;letter-spacing:-.3px}
  .m-sub{font-size:13px;color:#9ca3af;margin-top:3px}
  .m-close{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9px;border:none;background:#f1f5f9;color:#64748b;cursor:pointer;transition:all .15s;flex-shrink:0}
  .m-close:hover{background:#e2e8f0;color:#1a1a2e}
  .m-body{padding:24px 32px;display:flex;flex-direction:column;gap:20px;flex:1}
  .f3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px}
  .f2{display:grid;grid-template-columns:1fr 1fr;gap:16px}
  .fld{display:flex;flex-direction:column;gap:6px}
  .fld label{font-size:13px;font-weight:700;color:#374151;letter-spacing:.3px;display:flex;align-items:center;justify-content:space-between}
  .fld label .tn{font-size:12px;color:#9ca3af;font-weight:400;margin-left:4px}
  .fld-wrap{position:relative;display:flex;align-items:center}
  .fld-ico{position:absolute;left:13px;color:#c0c8d4;display:flex;pointer-events:none}
  .fld input,.fld select{width:100%;padding:12px 14px 12px 40px;border:2px solid #e2e6ea;border-radius:10px;font-size:15px;color:#1a1a2e;outline:none;transition:all .15s;background:#fff;font-weight:500}
  .fld input:focus,.fld select:focus{border-color:#c0a840;box-shadow:0 0 0 4px rgba(192,168,64,.12);background:#fffdf0}
  .fld input[readonly]{background:#f8f9fb;color:#6b7280;border-color:#f0f0f0;cursor:default}
  .fld input[readonly]:focus{border-color:#f0f0f0;box-shadow:none;background:#f8f9fb}

  .edit-inv-btn{padding:3px 10px;border-radius:5px;border:1.5px solid #e2e8f0;background:#f8fafc;color:#64748b;font-size:11px;font-weight:700;cursor:pointer;transition:all .15s;text-transform:uppercase;letter-spacing:.4px;white-space:nowrap}
  .edit-inv-btn:hover{border-color:#c0a840;background:#fffdf0;color:#a16207}
  .edit-inv-btn.active{background:#1a1a2e;color:#ffd700;border-color:#1a1a2e}

  .rate-hint-bar{background:#fffbeb;border:1.5px solid #fde68a;border-radius:10px;padding:10px 16px;display:flex;align-items:center;gap:8px;font-size:13px;color:#92400e;font-weight:500}
  .rate-hint-bar strong{color:#78350f}
  .gst-preview{background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:10px;padding:12px 16px;display:flex;flex-wrap:wrap;gap:14px;font-size:13px;color:#334155}
  .gst-preview strong{color:#0f172a}
  .gst-manual-row{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#fff7ed;border:1.5px solid #fed7aa;border-radius:10px;font-size:13px;color:#9a3412;font-weight:600}

  .section-sep{font-size:14px;font-weight:800;color:#1a1a2e;display:flex;align-items:center;gap:10px;text-transform:uppercase;letter-spacing:.5px}
  .section-sep::after{content:'';flex:1;height:2px;background:#f5f7fa}
  .items-wrap{border:2px solid #edf0f4;border-radius:12px;overflow:hidden}
  .it-head{display:grid;grid-template-columns:2.2fr 0.9fr 1.1fr 1.2fr 1.1fr 36px;background:#f8f9fb;border-bottom:2px solid #edf0f4}
  .it-head span{padding:10px 10px;font-size:11px;font-weight:700;color:#8a95a3;text-transform:uppercase;letter-spacing:.6px}
  .it-row{display:grid;grid-template-columns:2.2fr 0.9fr 1.1fr 1.2fr 1.1fr 36px;border-bottom:1px solid #f5f7fa;align-items:center;transition:background .1s}
  .it-row:last-child{border-bottom:none}
  .it-row:hover{background:#fafbfd}
  .it-cell{padding:7px 8px}
  .it-input{width:100%;padding:9px 10px;border:2px solid transparent;border-radius:8px;font-size:14px;color:#1a1a2e;outline:none;background:transparent;transition:all .15s;font-weight:500}
  .it-input:focus{border-color:#c0a840;background:#fffdf0;box-shadow:0 0 0 3px rgba(192,168,64,.1)}
  .it-input::placeholder{color:#c8d0dc}
  .it-input.has-val{background:#f8f9fb}
  .unit-sel{width:100%;padding:9px 8px;border:2px solid #e2e6ea;border-radius:8px;font-size:14px;font-weight:700;color:#1a1a2e;outline:none;background:#fff;cursor:pointer;transition:all .15s;-webkit-appearance:none;text-align:center}
  .unit-sel:focus{border-color:#c0a840;box-shadow:0 0 0 3px rgba(192,168,64,.1);background:#fffdf0}
  .unit-sel.u-kg{background:#e8f4e8;border-color:#22c55e;color:#15803d}
  .unit-sel.u-g{background:#fef9c3;border-color:#d97706;color:#92400e}
  .unit-sel.u-mg{background:#ede9fe;border-color:#8b5cf6;color:#5b21b6}
  .it-amt{font-weight:700;font-size:14px;color:#1a1a2e;text-align:right;padding-right:10px;display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:2px}
  .it-amt-main{font-size:14px;font-weight:800;color:#1a1a2e}
  .it-amt-sub{font-size:11px;color:#9ca3af}
  .it-del{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:7px;border:none;background:transparent;color:#d1d5db;cursor:pointer;transition:all .15s;margin:auto}
  .it-del:hover{background:#fee2e2;color:#dc2626}
  .add-row-btn{display:flex;align-items:center;gap:8px;padding:11px 18px;background:#f8f9fb;border:none;font-size:14px;font-weight:600;color:#6b7280;cursor:pointer;transition:all .15s;width:100%;border-top:1px dashed #e2e6ea}
  .add-row-btn:hover{background:#f0f3f7;color:#1a1a2e}

  .totals-panel{background:linear-gradient(135deg,#1a1a2e 0%,#2d2d4e 100%);border-radius:12px;padding:18px 22px;display:flex;flex-direction:column;gap:10px}
  .tot-row{display:flex;justify-content:space-between;align-items:center;font-size:14px}
  .tot-row .lbl{color:rgba(255,255,255,.6);font-weight:500}
  .tot-row .val{color:#fff;font-weight:600}
  .tot-divider{border:none;border-top:1px solid rgba(255,255,255,.15);margin:2px 0}
  .tot-grand{display:flex;justify-content:space-between;align-items:center}
  .tot-grand .lbl{font-size:16px;font-weight:700;color:rgba(255,255,255,.8)}
  .tot-grand .val{font-size:26px;font-weight:900;color:#ffd700;letter-spacing:-.5px}
  .tot-kg-badge{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.1);color:#86efac;font-size:13px;font-weight:700;padding:7px 14px;border-radius:8px;border:1px solid rgba(134,239,172,.3)}

  .m-foot{padding:16px 32px 24px;display:flex;justify-content:flex-end;gap:10px;position:sticky;bottom:0;background:#fff;border-top:2px solid #f5f7fa}
  .btn-cancel{padding:11px 22px;border-radius:10px;border:2px solid #e2e8f0;background:#fff;color:#64748b;font-size:14px;font-weight:600;cursor:pointer;transition:all .15s}
  .btn-cancel:hover{background:#f8fafc}
  .btn-save{padding:11px 28px;border-radius:10px;border:none;background:#1a1a2e;color:#ffd700;font-size:15px;font-weight:800;cursor:pointer;transition:all .15s;display:flex;align-items:center;gap:8px}
  .btn-save:hover{background:#2d2d4e}
  .btn-save:disabled{opacity:.55;cursor:not-allowed}
  .err-msg{font-size:12px;color:#ef4444;font-weight:500}

  .vi-bg{position:fixed;inset:0;background:rgba(10,14,28,.6);display:flex;align-items:center;justify-content:center;z-index:1100;backdrop-filter:blur(5px);animation:sfadeup .15s}
  .vi-box{background:#fff;border-radius:16px;width:min(740px,95vw);max-height:92vh;overflow-y:auto;box-shadow:0 32px 100px rgba(0,0,0,.28);animation:sslideup .2s ease;display:flex;flex-direction:column}
  .vi-box::-webkit-scrollbar{width:5px}
  .vi-box::-webkit-scrollbar-track{background:#f8f9fb}
  .vi-box::-webkit-scrollbar-thumb{background:#e2e8f0;border-radius:10px}
  .vi-head{padding:18px 24px 14px;border-bottom:2px solid #f5f7fa;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;background:#fff;z-index:1}
  .vi-inv-badge{background:#fef9c3;color:#92400e;font-size:14px;font-weight:800;padding:5px 12px;border-radius:7px;border:1px solid #fde68a;display:inline-flex;align-items:center;gap:5px}
  .vi-head-info{display:flex;align-items:center;gap:12px}
  .vi-head-title{font-size:17px;font-weight:800;color:#1a1a2e}
  .vi-head-sub{font-size:12px;color:#9ca3af;margin-top:2px}
  .vi-body{padding:20px 24px;display:flex;flex-direction:column;gap:16px}
  .vi-meta{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .vi-meta-box{background:#f8f9fb;border-radius:9px;padding:12px 14px;border:1.5px solid #edf0f4}
  .vi-meta-lbl{font-size:11px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px}
  .vi-meta-val{font-size:14px;font-weight:700;color:#1a1a2e}
  .vi-section-title{font-size:12px;font-weight:800;color:#9ca3af;text-transform:uppercase;letter-spacing:.7px;margin-bottom:8px}
  .vi-items{width:100%;border-collapse:collapse;border:1.5px solid #edf0f4;border-radius:10px;overflow:hidden}
  .vi-items thead tr{background:#1a1a2e}
  .vi-items th{padding:9px 12px;font-size:11px;font-weight:700;color:rgba(255,255,255,.5);text-transform:uppercase;letter-spacing:.6px;text-align:left}
  .vi-items th:last-child{text-align:right}
  .vi-items td{padding:10px 12px;font-size:13.5px;color:#2d3748;border-bottom:1px solid #f5f7fa}
  .vi-items tbody tr:last-child td{border-bottom:none}
  .vi-items tbody tr:hover{background:#fafbfd}
  .vi-items td:last-child{text-align:right;font-weight:700;color:#1a1a2e}
  .vi-totals{background:linear-gradient(135deg,#1a1a2e 0%,#2d2d4e 100%);border-radius:10px;padding:14px 18px;display:flex;flex-direction:column;gap:8px}
  .vi-tot-row{display:flex;justify-content:space-between;align-items:center;font-size:13.5px}
  .vi-tot-row .lbl{color:rgba(255,255,255,.55);font-weight:500}
  .vi-tot-row .val{color:#fff;font-weight:600}
  .vi-tot-div{border:none;border-top:1px solid rgba(255,255,255,.15);margin:2px 0}
  .vi-tot-grand{display:flex;justify-content:space-between;align-items:center}
  .vi-tot-grand .lbl{font-size:14px;font-weight:700;color:rgba(255,255,255,.75)}
  .vi-tot-grand .val{font-size:22px;font-weight:900;color:#ffd700;letter-spacing:-.4px}
  .vi-silver{display:inline-flex;align-items:center;gap:6px;background:#f0fdf4;color:#15803d;font-size:13px;font-weight:700;padding:8px 14px;border-radius:8px;border:1.5px solid #bbf7d0}
  .vi-notes{background:#fffbeb;border:1.5px solid #fde68a;border-radius:8px;padding:10px 14px;font-size:13px;color:#92400e}
  .vi-notes strong{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px;color:#78350f}
  .vi-foot{padding:14px 24px 20px;border-top:2px solid #f5f7fa;display:flex;justify-content:flex-end;align-items:center;gap:8px;position:sticky;bottom:0;background:#fff;flex-wrap:wrap}
  .pdf-success{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:8px;background:#dcfce7;color:#15803d;font-size:13px;font-weight:600;border:1.5px solid #bbf7d0}

  @media(max-width:860px){.f3{grid-template-columns:1fr 1fr}.f2{grid-template-columns:1fr 1fr}.m-body{padding:18px 18px}.m-head{padding:18px 18px 14px}.m-foot{padding:14px 18px 20px}.vi-meta{grid-template-columns:1fr}}
  @media(max-width:600px){.f3{grid-template-columns:1fr}.f2{grid-template-columns:1fr}.m-box{height:100vh;max-height:100vh;border-radius:0;width:100vw;max-width:100vw}}
`;

// ─── View Invoice Modal ───────────────────────────────────────────
function ViewInvoiceModal({ sale, onClose, onPrint, printing }) {
  const [savingPdf, setSavingPdf] = useState(false);
  const [pdfDone, setPdfDone] = useState(false);
  const [pdfError, setPdfError] = useState('');

  const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

  const tax = {
    cgstRate: Number(sale.cgst_rate || 0),
    sgstRate: Number(sale.sgst_rate || 0),
    igstRate: Number(sale.igst_rate || 0),
    cgstAmount: Number(sale.cgst_amount || 0),
    sgstAmount: Number(sale.sgst_amount || 0),
    igstAmount: Number(sale.igst_amount || 0),
  };

  useEffect(() => {
    const fn = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [onClose]);

  const handleDownloadPdf = async () => {
    setSavingPdf(true);
    setPdfDone(false);
    setPdfError('');
    try {
      const r = await window.electron.saveInvoicePdf(sale);
      if (r?.success) {
        setPdfDone(true);
        setTimeout(() => setPdfDone(false), 4000);
      } else if (r && !r.success && r.error) {
        setPdfError(r.error);
        setTimeout(() => setPdfError(''), 5000);
      }
    } catch (err) {
      setPdfError(err.message || 'PDF generation failed');
      setTimeout(() => setPdfError(''), 5000);
    } finally {
      setSavingPdf(false);
    }
  };

  return (
    <div className="vi-bg" onClick={e => { if (e.target.classList.contains('vi-bg')) onClose(); }}>
      <div className="vi-box">
        <div className="vi-head">
          <div className="vi-head-info">
            <span className="vi-inv-badge">{Icon.invoice} {sale.invoice_no}</span>
            <div>
              <div className="vi-head-title">Invoice Details</div>
              <div className="vi-head-sub">{sale.sale_date}</div>
            </div>
          </div>
          <button className="m-close" onClick={onClose}>{Icon.close}</button>
        </div>

        <div className="vi-body">
          <div className="vi-meta">
            <div className="vi-meta-box">
              <div className="vi-meta-lbl">Customer</div>
              <div className="vi-meta-val">{sale.customer_name}</div>
            </div>
            <div className="vi-meta-box">
              <div className="vi-meta-lbl">Date</div>
              <div className="vi-meta-val">{sale.sale_date}</div>
            </div>
            <div className="vi-meta-box">
              <div className="vi-meta-lbl">State</div>
              <div className="vi-meta-val">{sale.customer_state || 'Tamil Nadu'}</div>
            </div>
            <div className="vi-meta-box">
              <div className="vi-meta-lbl">Pincode</div>
              <div className="vi-meta-val">{sale.customer_pincode || '-'}</div>
            </div>
            <div className="vi-meta-box">
              <div className="vi-meta-lbl">Address</div>
              <div className="vi-meta-val">{sale.customer_address || '-'}</div>
            </div>
          </div>

          <div>
            <div className="vi-section-title">Items</div>
            <table className="vi-items">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Unit</th>
                  <th>Rate</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {(sale.items || []).map((it, i) => {
                  const qty = parseFloat(it.qty) || 0;
                  const rate = parseFloat(it.rate) || 0;
                  const unit = it.unit || 'g';
                  const amt = calcItemAmt(qty, unit, rate);
                  return (
                    <tr key={i}>
                      <td style={{ fontWeight: 600, color: '#1a1a2e' }}>{it.name || '—'}</td>
                      <td>{qty.toFixed(3)}</td>
                      <td style={{ color: '#6b7280' }}>{unit}</td>
                      <td>₹{rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}/{unit}</td>
                      <td>{fmt(amt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="vi-totals">
            <span className="vi-silver">
              {Icon.weight}&nbsp;Silver: {(sale.silver_kg * 1000).toFixed(3)} g = {Number(sale.silver_kg).toFixed(4)} kg
            </span>
            <hr className="vi-tot-div" />
            <div className="vi-tot-row">
              <span className="lbl">Subtotal</span>
              <span className="val">{fmt(sale.subtotal)}</span>
            </div>
            <div className="vi-tot-row">
              <span className="lbl">CGST ({tax.cgstRate}%)</span>
              <span className="val">{fmt(tax.cgstAmount)}</span>
            </div>
            <div className="vi-tot-row">
              <span className="lbl">SGST ({tax.sgstRate}%)</span>
              <span className="val">{fmt(tax.sgstAmount)}</span>
            </div>
            <div className="vi-tot-row">
              <span className="lbl">IGST ({tax.igstRate}%)</span>
              <span className="val">{fmt(tax.igstAmount)}</span>
            </div>
            <hr className="vi-tot-div" />
            <div className="vi-tot-grand">
              <span className="lbl">Total</span>
              <span className="val">{fmt(sale.total_amount)}</span>
            </div>
          </div>

          {sale.notes && (
            <div className="vi-notes">
              <strong>Notes</strong>
              {sale.notes}
            </div>
          )}
        </div>

        <div className="vi-foot">
          {pdfDone && <span className="pdf-success">{Icon.check} PDF Saved!</span>}
          {pdfError && <span style={{display:'inline-flex',alignItems:'center',gap:6,padding:'7px 12px',borderRadius:8,background:'#fee2e2',color:'#b91c1c',fontSize:13,fontWeight:600,border:'1.5px solid #fecaca'}}>{Icon.close} {pdfError}</span>}
          <button className="btn-cancel" onClick={onClose}>Close</button>
          <button className="btn-pdf" onClick={handleDownloadPdf} disabled={savingPdf}>
            {savingPdf ? Icon.spin : Icon.download}
            {savingPdf ? 'Generating...' : 'Download PDF'}
          </button>
          <button className="btn-print" onClick={() => onPrint(sale)} disabled={printing === sale.id}>
            {printing === sale.id ? Icon.spin : Icon.print} Print
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Action dropdown ──────────────────────────────────────────────
function ActionDropdown({ sale, printing, onPrint, onDelete }) {
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const fn = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const fn = e => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open]);

  return (
    <>
      <div className="act-row">
        <button className="btn-view" onClick={() => setViewing(true)}>
          {Icon.view} View
        </button>
        <div className="act-dropdown" ref={ref}>
          <button className="btn-kebab" onClick={() => setOpen(o => !o)} title="More actions">
            {Icon.dots}
          </button>
          {open && (
            <div className="act-menu">
              <button
                className="act-menu-item act-menu-danger"
                onClick={() => { setOpen(false); onDelete(sale.id, sale.invoice_no); }}
              >
                {Icon.trash} Delete Invoice
              </button>
            </div>
          )}
        </div>
      </div>

      {viewing && (
        <ViewInvoiceModal
          sale={sale}
          onClose={() => setViewing(false)}
          onPrint={onPrint}
          printing={printing}
        />
      )}
    </>
  );
}

export default function Sales() {
  const { t } = useLang();

  const [sales, setSales] = useState([]);
  const [customers, setCust] = useState([]);
  const [settings, setSettings] = useState({});
  const [showModal, setModal] = useState(false);
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('');
  const [msg, setMsg] = useState(null);
  const [printing, setPrinting] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);
  const [formErr, setFormErr] = useState({});

  const [invManual, setInvManual] = useState(false);
  const [invDuplicate, setInvDuplicate] = useState(false);
  const [invChecking, setInvChecking] = useState(false);

  useEffect(() => {
    if (!invManual || !form?.invoice_no?.trim()) { setInvDuplicate(false); return; }
    setInvChecking(true);
    const id = setTimeout(async () => {
      try {
        const r = await window.electron.checkInvoiceNo(form.invoice_no.trim());
        setInvDuplicate(r?.exists || false);
      } catch (_) {
      } finally {
        setInvChecking(false);
      }
    }, 400);
    return () => clearTimeout(id);
  }, [form?.invoice_no, invManual]);

  const load = useCallback(async () => {
    if (!window.electron) return;
    try {
      const [s, c, st] = await Promise.all([
        window.electron.getSales({ search, month: month || undefined }),
        window.electron.getCustomers(),
        window.electron.getSettings(),
      ]);
      setSales(s);
      setCust(c);
      setSettings(st);
    } catch (err) {
      flash('error', 'Failed to load data: ' + err.message);
    }
  }, [search, month]);

  useEffect(() => { load(); }, [load]);

  const openNew = async () => {
    if (!window.electron) return;
    try {
      const inv = await window.electron.nextInvoiceNo();
      const defaultRateG = settings.silver_rate_g || '';
      setForm({
        invoice_no: inv,
        customer_id: '',
        customer_name: '',
        customer_gstin: '',
        customer_pan: '',
        customer_phone: '',
        customer_state: settings.shop_state || 'Tamil Nadu',
        customer_pincode: '',
        customer_address: '',
        sale_date: new Date().toISOString().slice(0, 10),
        items: [{ ...EMPTY_ITEM, rate: defaultRateG }],
        notes: '',
        manual_gst: false,
        cgst_rate: '',
        sgst_rate: '',
        igst_rate: '',
        hsn_code: '7106'
      });
      setFormErr({});
      setInvManual(false);
      setInvDuplicate(false);
      setModal(true);
    } catch (err) {
      flash('error', 'Could not generate invoice number');
    }
  };

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const setItem = (i, k, v) => {
    setForm(f => {
      const items = [...f.items];
      items[i] = { ...items[i], [k]: v };
      if (k === 'unit') {
        const oldUnit = f.items[i].unit || 'g';
        const oldRate = parseFloat(f.items[i].rate) || 0;
        if (oldRate > 0) {
          const oldKgRate = rateToPerKg(oldRate, oldUnit);
          let newRate;
          if (v === 'kg') newRate = oldKgRate;
          else if (v === 'g') newRate = oldKgRate / 1000;
          else if (v === 'mg') newRate = oldKgRate / 1000000;
          else newRate = oldKgRate / 1000;
          items[i].rate = newRate.toFixed(4).replace(/\.?0+$/, '');
        }
      }
      return { ...f, items };
    });
  };

  const addItem = () => {
    const defaultRateG = settings.silver_rate_g || '';
    setForm(f => ({ ...f, items: [...f.items, { ...EMPTY_ITEM, rate: defaultRateG }] }));
  };

  const remItem = i => {
    if (form.items.length === 1) return;
    setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  };

  const calcTotals = (items, stgs, customerState, formValues = {}) => {
    let subtotal = 0;
    let silverKg = 0;

    (items || []).forEach(it => {
      subtotal += calcItemAmt(it.qty, it.unit || 'g', it.rate);
      silverKg += toKg(it.qty, it.unit || 'g');
    });

    const defaultTaxRate = parseFloat(stgs?.tax_rate || settings.tax_rate || 3);
    const shopState = stgs?.shop_state || settings.shop_state || 'Tamil Nadu';

    let cgstRate = 0;
    let sgstRate = 0;
    let igstRate = 0;

    if (formValues.manual_gst) {
      cgstRate = parseFloat(formValues.cgst_rate) || 0;
      sgstRate = parseFloat(formValues.sgst_rate) || 0;
      igstRate = parseFloat(formValues.igst_rate) || 0;
    } else {
      const autoTax = getAutoTaxBreakup(
        subtotal,
        defaultTaxRate,
        shopState,
        customerState || shopState
      );
      cgstRate = autoTax.cgstRate;
      sgstRate = autoTax.sgstRate;
      igstRate = autoTax.igstRate;
    }

    const cgstAmount = +((subtotal * cgstRate) / 100).toFixed(2);
    const sgstAmount = +((subtotal * sgstRate) / 100).toFixed(2);
    const igstAmount = +((subtotal * igstRate) / 100).toFixed(2);
    const taxAmount = +(cgstAmount + sgstAmount + igstAmount).toFixed(2);

    return {
      subtotal: +subtotal.toFixed(2),
      taxAmount,
      total: +(subtotal + taxAmount).toFixed(2),
      silverKg: +silverKg.toFixed(6),
      gstType: igstRate > 0 ? 'INTER' : 'INTRA',
      cgstRate,
      sgstRate,
      igstRate,
      cgstAmount,
      sgstAmount,
      igstAmount,
    };
  };

  const handleCustSelect = id => {
    const c = customers.find(c => String(c.id) === String(id));
    setForm(f => ({
      ...f,
      customer_id: id,
      customer_name: c ? c.name : '',
      customer_gstin: c?.gstin || '',
      customer_pan: c?.pan || '',
      customer_phone: c?.phone || '',
      customer_state: c?.state || settings.shop_state || 'Tamil Nadu',
      customer_pincode: c?.pincode || '',
      customer_address: c?.address || '',
    }));
  };

  const save = async () => {
    const errs = {};
    if (!form.customer_name.trim()) errs.customer_name = t('sl_err_cust');
    if (!form.customer_state.trim()) errs.customer_state = 'State is required';
    if (invManual && invDuplicate) errs.invoice_no = 'Invoice number already exists';

    const totals = calcTotals(form.items, settings, form.customer_state, form);
    if (totals.total <= 0) errs.items = t('sl_err_items');

    if (Object.keys(errs).length) {
      setFormErr(errs);
      return;
    }

    setSaving(true);
    try {
      const sale = {
        ...form,
        subtotal: totals.subtotal,
        tax_amount: totals.taxAmount,
        total_amount: totals.total,
        silver_kg: totals.silverKg,
        gst_type: totals.gstType,
        cgst_rate: totals.cgstRate,
        sgst_rate: totals.sgstRate,
        igst_rate: totals.igstRate,
        cgst_amount: totals.cgstAmount,
        sgst_amount: totals.sgstAmount,
        igst_amount: totals.igstAmount,
      };
      await window.electron.addSale(sale);
      setModal(false);
      setForm(null);
      flash('success', `${t('sl_saved')} — ${sale.invoice_no}`);
      load();
    } catch (err) {
      flash('error', 'Failed to save invoice: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const printInv = async sale => {
    setPrinting(sale.id);
    try {
      const r = await window.electron.directPrintInvoice(sale);
      if (!r.success) flash('error', r.error || 'Print failed');
    } catch (err) {
      flash('error', 'Print error: ' + err.message);
    } finally {
      setPrinting(null);
    }
  };

  const del = async (id, inv) => {
    if (!window.confirm(`${t('sl_del_confirm')} ${inv}${t('sl_del_q')}`)) return;
    try {
      await window.electron.deleteSale(id);
      load();
    } catch (err) {
      flash('error', 'Delete failed: ' + err.message);
    }
  };

  const flash = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  const liveTotals = form ? calcTotals(form.items, settings, form.customer_state, form) : null;
  const silverRateG = parseFloat(settings.silver_rate_g || 0);
  const silverRateKg = parseFloat(settings.silver_rate_kg || 0);

  return (
    <div className="sl-wrap">
      <style>{CSS}</style>

      {msg && (
        <div className={`sl-alert ${msg.type}`}>
          {msg.type === 'success' ? Icon.check : Icon.close}
          {msg.text}
        </div>
      )}

      <div className="sl-bar">
        <div className="sl-filters">
          <div className="sl-search">
            <span style={{ color:'#b8c0cc', display:'flex' }}>{Icon.search}</span>
            <input placeholder={t('sl_search')} value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <input type="month" className="sl-month" value={month} onChange={e => setMonth(e.target.value)} />
          {month && <button className="sl-clear" onClick={() => setMonth('')}>{t('ex_all')}</button>}
        </div>
        <button className="btn-new" onClick={openNew}>{Icon.plus} {t('sl_new')}</button>
      </div>

      <div className="sl-card">
        {sales.length === 0 ? (
          <div className="sl-empty">
            <span className="ie">{Icon.empty}</span>
            <p>{t('sl_no_sales')}</p>
            <span>{t('sl_no_sales_sub')}</span>
          </div>
        ) : (
          <table className="sl-table">
            <thead>
              <tr>
                <th>{t('col_invoice')}</th>
                <th>{t('col_date')}</th>
                <th>{t('col_customer')}</th>
                <th>GST Type</th>
                <th>{t('col_weight')}</th>
                <th>{t('col_subtotal')}</th>
                <th>{t('col_tax')}</th>
                <th style={{ textAlign:'right' }}>{t('col_total')}</th>
                <th>{t('col_actions')}</th>
              </tr>
            </thead>
            <tbody>
              {sales.map(s => (
                <tr key={s.id}>
                  <td><span className="inv-pill">{Icon.invoice}{s.invoice_no}</span></td>
                  <td>
                    <span style={{ display:'inline-flex', alignItems:'center', gap:5, color:'#6b7280', fontSize:13 }}>
                      <span style={{ color:'#b0b8c4', display:'flex' }}>{Icon.calendar}</span>{s.sale_date}
                    </span>
                  </td>
                  <td>
                    <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
                      <span style={{ display:'inline-flex', alignItems:'center', gap:6, fontWeight:500 }}>
                        <span style={{ color:'#b0b8c4', display:'flex' }}>{Icon.user}</span>{s.customer_name}
                      </span>
                      <span style={{ fontSize:12, color:'#94a3b8' }}>
                        {s.customer_address ? `${s.customer_address}, ` : ''}
                        {s.customer_state || 'Tamil Nadu'}{s.customer_pincode ? ` - ${s.customer_pincode}` : ''}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={`gst-badge ${s.gst_type === 'INTER' ? 'inter' : 'intra'}`}>
                      {s.gst_type === 'INTER' ? 'IGST' : 'CGST + SGST'}
                    </span>
                  </td>
                  <td>
                    <span className="kg-pill">
                      {Icon.weight}
                      {(s.silver_kg * 1000).toFixed(3)} g
                      <span style={{ color:'#9ca3af', fontSize:11 }}>= {Number(s.silver_kg).toFixed(4)} kg</span>
                    </span>
                  </td>
                  <td><span className="sub-val">{fmt(s.subtotal)}</span></td>
                  <td><span className="sub-val">{fmt(s.tax_amount)}</span></td>
                  <td style={{ textAlign:'right' }}><span className="amt-val">{fmt(s.total_amount)}</span></td>
                  <td>
                    <ActionDropdown
                      sale={s}
                      printing={printing}
                      onPrint={printInv}
                      onDelete={del}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && form && (
        <div className="m-bg" onClick={e => { if (e.target.classList.contains('m-bg')) setModal(false); }}>
          <div className="m-box">
            <div className="m-head">
              <div>
                <div className="m-title">
                  {t('sl_title')} <span style={{ color:'#c0a840' }}>— {form.invoice_no}</span>
                </div>
                <div className="m-sub">{t('sl_modal_sub')}</div>
              </div>
              <button className="m-close" onClick={() => setModal(false)}>{Icon.close}</button>
            </div>

            <div className="m-body">
              {(silverRateG > 0 || silverRateKg > 0) && (
                <div className="rate-hint-bar">
                  {Icon.info}
                  <span>
                    {t('sl_rate_label') || 'Current silver rate'}:&nbsp;
                    {silverRateG > 0 && <strong>₹{silverRateG.toLocaleString('en-IN')}/g</strong>}
                    {silverRateG > 0 && silverRateKg > 0 && <span style={{ color:'#d97706' }}>&nbsp;=&nbsp;</span>}
                    {silverRateKg > 0 && <strong>₹{silverRateKg.toLocaleString('en-IN')}/kg</strong>}
                    &nbsp;— Rates are pre-filled from Settings
                  </span>
                </div>
              )}

              <div className="f3">
                <div className="fld">
                  <label>
                    <span>
                      {t('sl_inv_no')}
                      <span className="tn">{invManual ? 'Manual' : t('sl_inv_auto')}</span>
                    </span>
                    <button
                      type="button"
                      className={`edit-inv-btn${invManual ? ' active' : ''}`}
                      onClick={() => { setInvManual(m => !m); setInvDuplicate(false); }}
                    >
                      {invManual ? 'Auto ↩' : 'Edit'}
                    </button>
                  </label>
                  <div className="fld-wrap">
                    <span className="fld-ico">{Icon.invoice}</span>
                    <input
                      value={form.invoice_no}
                      readOnly={!invManual}
                      onChange={e => invManual && setField('invoice_no', e.target.value)}
                      style={invManual ? {
                        borderColor: invDuplicate ? '#ef4444' : '#c0a840',
                        background: invDuplicate ? '#fff5f5' : '#fffdf0',
                      } : {}}
                    />
                    {invManual && invChecking && (
                      <span style={{ position:'absolute', right:12, display:'flex', color:'#9ca3af' }}>{Icon.spin}</span>
                    )}
                  </div>
                  {invManual && invDuplicate && <span className="err-msg">Invoice number already exists</span>}
                  {invManual && !invDuplicate && !invChecking && form.invoice_no && (
                    <span style={{ fontSize:12, color:'#15803d', fontWeight:500 }}>Available</span>
                  )}
                  {formErr.invoice_no && <span className="err-msg">{formErr.invoice_no}</span>}
                </div>

                <div className="fld">
                  <label>{t('sl_date')}</label>
                  <div className="fld-wrap">
                    <span className="fld-ico">{Icon.calendar}</span>
                    <input type="date" value={form.sale_date} onChange={e => setField('sale_date', e.target.value)} />
                  </div>
                </div>

                <div className="fld">
                  <label>{t('sl_sel_cust')}</label>
                  <div className="fld-wrap">
                    <span className="fld-ico">{Icon.user}</span>
                    <select value={form.customer_id} onChange={e => handleCustSelect(e.target.value)}>
                      <option value="">{t('sl_walkin')}</option>
                      {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="fld">
                <label>{t('sl_cust_name')}</label>
                <div className="fld-wrap">
                  <span className="fld-ico">{Icon.user}</span>
                  <input
                    value={form.customer_name}
                    onChange={e => { setField('customer_name', e.target.value); setFormErr(er => ({ ...er, customer_name:'' })); }}
                    placeholder={t('sl_cust_ph')}
                    style={formErr.customer_name ? { borderColor:'#ef4444', background:'#fff5f5' } : {}}
                  />
                </div>
                {formErr.customer_name && <span className="err-msg">{formErr.customer_name}</span>}
              </div>

              <div className="fld">
                <label>Customer Address (Optional)</label>
                <div className="fld-wrap">
                  <span className="fld-ico">{Icon.location}</span>
                  <input
                    value={form.customer_address || ''}
                    onChange={e => setField('customer_address', e.target.value)}
                    placeholder="e.g. Rahul Street, Salem"
                  />
                </div>
              </div>

              <div className="f2">
                <div className="fld">
                  <label>Customer State</label>
                  <div className="fld-wrap">
                    <span className="fld-ico">{Icon.user}</span>
                    <input
                      value={form.customer_state}
                      onChange={e => { setField('customer_state', e.target.value); setFormErr(er => ({ ...er, customer_state:'' })); }}
                      placeholder="Tamil Nadu"
                      style={formErr.customer_state ? { borderColor:'#ef4444', background:'#fff5f5' } : {}}
                    />
                  </div>
                  {formErr.customer_state && <span className="err-msg">{formErr.customer_state}</span>}
                </div>

                <div className="fld">
                  <label>Pincode</label>
                  <div className="fld-wrap">
                    <span className="fld-ico">{Icon.note}</span>
                    <input
                      value={form.customer_pincode}
                      onChange={e => setField('customer_pincode', e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                      placeholder="636007"
                    />
                  </div>
                </div>
              </div>

              {/* NEW FIELDS SECTION - GSTIN, PAN, Phone, HSN */}
              <div className="f3">
                <div className="fld">
                  <label>Customer GSTIN <span className="tn">(optional)</span></label>
                  <div className="fld-wrap">
                    <span className="fld-ico">{Icon.note}</span>
                    <input
                      value={form.customer_gstin || ''}
                      onChange={e => setField('customer_gstin', e.target.value.toUpperCase())}
                      placeholder="e.g. 27BHMPG4249P1ZC"
                      maxLength={15}
                    />
                  </div>
                </div>

                <div className="fld">
                  <label>Customer PAN <span className="tn">(optional)</span></label>
                  <div className="fld-wrap">
                    <span className="fld-ico">{Icon.note}</span>
                    <input
                      value={form.customer_pan || ''}
                      onChange={e => setField('customer_pan', e.target.value.toUpperCase())}
                      placeholder="e.g. BHMPG4249P"
                      maxLength={10}
                    />
                  </div>
                </div>

                <div className="fld">
                  <label>Customer Mobile <span className="tn">(optional)</span></label>
                  <div className="fld-wrap">
                    <span className="fld-ico">{Icon.user}</span>
                    <input
                      value={form.customer_phone || ''}
                      onChange={e => setField('customer_phone', e.target.value.replace(/[^\d]/g, '').slice(0, 10))}
                      placeholder="9876543210"
                      inputMode="numeric"
                      maxLength={10}
                    />
                  </div>
                </div>
              </div>

              <div className="fld" style={{ maxWidth: 180 }}>
                <label>HSN Code</label>
                <div className="fld-wrap">
                  <span className="fld-ico">{Icon.note}</span>
                  <input
                    value={form.hsn_code || '7106'}
                    onChange={e => setField('hsn_code', e.target.value)}
                    placeholder="7106"
                    maxLength={8}
                  />
                </div>
                <span className="err-msg" style={{ color: 'var(--text-4)', fontSize: 11 }}>
                  Default HSN for silver is 7106
                </span>
              </div>

              <div className="gst-manual-row">
                <input
                  type="checkbox"
                  checked={!!form.manual_gst}
                  onChange={e => setField('manual_gst', e.target.checked)}
                  style={{ width: 16, height: 16 }}
                />
                <span>Allow manual GST entry for this invoice</span>
              </div>

              <div className="f3">
                <div className="fld">
                  <label>CGST %</label>
                  <div className="fld-wrap">
                    <span className="fld-ico">{Icon.note}</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.cgst_rate}
                      onChange={e => setField('cgst_rate', e.target.value)}
                      readOnly={!form.manual_gst}
                      placeholder="1.5"
                    />
                  </div>
                </div>

                <div className="fld">
                  <label>SGST %</label>
                  <div className="fld-wrap">
                    <span className="fld-ico">{Icon.note}</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.sgst_rate}
                      onChange={e => setField('sgst_rate', e.target.value)}
                      readOnly={!form.manual_gst}
                      placeholder="1.5"
                    />
                  </div>
                </div>

                <div className="fld">
                  <label>IGST %</label>
                  <div className="fld-wrap">
                    <span className="fld-ico">{Icon.note}</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.igst_rate}
                      onChange={e => setField('igst_rate', e.target.value)}
                      readOnly={!form.manual_gst}
                      placeholder="3"
                    />
                  </div>
                </div>
              </div>

              {liveTotals && (
                <div className="gst-preview">
                  <span><strong>Shop State:</strong> {settings.shop_state || 'Tamil Nadu'}</span>
                  <span><strong>Customer State:</strong> {form.customer_state || '-'}</span>
                  <span><strong>GST Type:</strong> {liveTotals.gstType === 'INTER' ? 'IGST' : 'CGST + SGST'}</span>
                  <span><strong>Mode:</strong> {form.manual_gst ? 'Manual GST' : 'Auto GST'}</span>
                </div>
              )}

              <div>
                <div className="section-sep">{t('sl_items_title')}</div>
                {formErr.items && <div style={{ fontSize:13, color:'#ef4444', marginBottom:8 }}>{formErr.items}</div>}
                <div className="items-wrap">
                  <div className="it-head">
                    <span>{t('sl_item_name')}</span>
                    <span>{t('sl_qty')}</span>
                    <span>{t('sl_unit')}</span>
                    <span>{t('sl_rate')}</span>
                    <span style={{ textAlign:'right', paddingRight:10 }}>{t('col_amount')}</span>
                    <span></span>
                  </div>
                  {form.items.map((it, i) => {
                    const qty = parseFloat(it.qty) || 0;
                    const rate = parseFloat(it.rate) || 0;
                    const unit = it.unit || 'g';
                    const amt = calcItemAmt(qty, unit, rate);
                    const kg = toKg(qty, unit);
                    return (
                      <div className="it-row" key={i}>
                        <div className="it-cell">
                          <input className={`it-input${it.name ? ' has-val' : ''}`} value={it.name}
                            onChange={e => setItem(i, 'name', e.target.value)} placeholder="e.g. Silver Chain" />
                        </div>
                        <div className="it-cell">
                          <input className={`it-input${it.qty ? ' has-val' : ''}`} type="number" value={it.qty}
                            onChange={e => setItem(i, 'qty', e.target.value)} placeholder="0" min="0" step="0.001" />
                        </div>
                        <div className="it-cell">
                          <select className={`unit-sel u-${unit}`} value={unit}
                            onChange={e => setItem(i, 'unit', e.target.value)}>
                            <option value="g">{t('unit_g')}</option>
                            <option value="kg">{t('unit_kg')}</option>
                            <option value="mg">{t('unit_mg')}</option>
                          </select>
                        </div>
                        <div className="it-cell">
                          <input className={`it-input${it.rate ? ' has-val' : ''}`} type="number" value={it.rate}
                            onChange={e => setItem(i, 'rate', e.target.value)}
                            placeholder={unit === 'kg' ? '₹/kg' : unit === 'mg' ? '₹/mg' : '₹/g'}
                            min="0" step="0.01" />
                        </div>
                        <div className="it-amt">
                          <span className="it-amt-main">₹{amt.toFixed(2)}</span>
                          {qty > 0 && <span className="it-amt-sub">{kg.toFixed(4)} kg</span>}
                        </div>
                        <div className="it-cell" style={{ padding: 0 }}>
                          <button className="it-del" onClick={() => remItem(i)}>{Icon.close}</button>
                        </div>
                      </div>
                    );
                  })}
                  <button className="add-row-btn" onClick={addItem}>
                    {Icon.plus} {t('sl_add_row')}
                  </button>
                </div>
              </div>

              {liveTotals && (
                <div className="totals-panel">
                  <span className="tot-kg-badge">
                    {Icon.weight}&nbsp;
                    {t('sl_total_wt')}: {(liveTotals.silverKg * 1000).toFixed(3)} {t('sl_grams')}
                    &nbsp;=&nbsp;
                    <strong>{liveTotals.silverKg.toFixed(4)} kg</strong>
                  </span>
                  <hr className="tot-divider" />
                  <div className="tot-row">
                    <span className="lbl">{t('sl_subtotal')}</span>
                    <span className="val">{fmt(liveTotals.subtotal)}</span>
                  </div>
                  <div className="tot-row">
                    <span className="lbl">CGST ({liveTotals.cgstRate}%)</span>
                    <span className="val">{fmt(liveTotals.cgstAmount)}</span>
                  </div>
                  <div className="tot-row">
                    <span className="lbl">SGST ({liveTotals.sgstRate}%)</span>
                    <span className="val">{fmt(liveTotals.sgstAmount)}</span>
                  </div>
                  <div className="tot-row">
                    <span className="lbl">IGST ({liveTotals.igstRate}%)</span>
                    <span className="val">{fmt(liveTotals.igstAmount)}</span>
                  </div>
                  <hr className="tot-divider" />
                  <div className="tot-grand">
                    <span className="lbl">{t('sl_grand')}</span>
                    <span className="val">{fmt(liveTotals.total)}</span>
                  </div>
                </div>
              )}

              <div className="fld">
                <label>{t('sl_notes')}</label>
                <div className="fld-wrap">
                  <span className="fld-ico">{Icon.note}</span>
                  <input value={form.notes} onChange={e => setField('notes', e.target.value)}
                    placeholder={t('sl_notes_ph')} />
                </div>
              </div>
            </div>

            <div className="m-foot">
              <button className="btn-cancel" onClick={() => setModal(false)}>{t('sl_cancel')}</button>
              <button className="btn-save" onClick={save} disabled={saving}>
                {saving ? Icon.spin : Icon.check}
                {saving ? t('sl_saving') : t('sl_save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}