const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  // ── Window Controls ─────────────────────────────────────────
  minimizeWindow: () => ipcRenderer.invoke('window-minimize'),
  toggleMaximizeWindow: () => ipcRenderer.invoke('window-toggle-maximize'),
  closeWindow: () => ipcRenderer.invoke('window-close'),

  // ── Settings ────────────────────────────────────────────────
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: s => ipcRenderer.invoke('save-settings', s),

  // ── Shop Logo ───────────────────────────────────────────────
  uploadShopLogo: () => ipcRenderer.invoke('upload-shop-logo'),
  removeShopLogo: () => ipcRenderer.invoke('remove-shop-logo'),

  // ── E-Signature ─────────────────────────────────────────────
  uploadEsign: () => ipcRenderer.invoke('upload-esign'),
  removeEsign: () => ipcRenderer.invoke('remove-esign'),

  // ── Customers ───────────────────────────────────────────────
  getCustomers: () => ipcRenderer.invoke('get-customers'),
  addCustomer: c => ipcRenderer.invoke('add-customer', c),
  updateCustomer: c => ipcRenderer.invoke('update-customer', c),
  deleteCustomer: id => ipcRenderer.invoke('delete-customer', id),

  // ── Sales / Invoices ────────────────────────────────────────
  nextInvoiceNo: () => ipcRenderer.invoke('next-invoice-no'),
  checkInvoiceNo: n => ipcRenderer.invoke('check-invoice-no', n),
  getSales: f => ipcRenderer.invoke('get-sales', f),
  addSale: s => ipcRenderer.invoke('add-sale', s),
  deleteSale: id => ipcRenderer.invoke('delete-sale', id),
  directPrintInvoice: s => ipcRenderer.invoke('direct-print-invoice', s),
  printInvoice: s => ipcRenderer.invoke('print-invoice', s),
  saveInvoicePdf: s => ipcRenderer.invoke('save-invoice-pdf', s),
  saveInvoiceHtml: s => ipcRenderer.invoke('save-invoice-html', s),

  // ── Expenses ────────────────────────────────────────────────
  getExpenses: f => ipcRenderer.invoke('get-expenses', f),
  addExpense: e => ipcRenderer.invoke('add-expense', e),
  deleteExpense: id => ipcRenderer.invoke('delete-expense', id),

  // ── Dashboard & Reports ─────────────────────────────────────
  getDashboard: month => ipcRenderer.invoke('get-dashboard', month),
  exportExcel: opts => ipcRenderer.invoke('export-excel', opts),
  exportAllData: () => ipcRenderer.invoke('export-all-data'),

  // ── Danger Zone ─────────────────────────────────────────────
  getDataCounts: () => ipcRenderer.invoke('get-data-counts'),
  deleteAllData: () => ipcRenderer.invoke('delete-all-data'),
});