const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

app.commandLine.appendSwitch('disable-ffmpeg');
app.commandLine.appendSwitch('disable-accelerated-video-decode');
app.commandLine.appendSwitch('disable-accelerated-video-encode');
app.commandLine.appendSwitch('disable-gpu-sandbox');
app.commandLine.appendSwitch('no-proxy-server');

let mainWindow;
let splashWindow;
let appStartTime;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

const isDev = !app.isPackaged;
const dbPath = path.join(app.getPath('userData'), 'silver_billing.db');
let db;

// ─── DB helpers ───────────────────────────────────────────────────
function all(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}
function get(sql, params = []) { return all(sql, params)[0] || null; }
function persist() { const data = db.export(); fs.writeFileSync(dbPath, Buffer.from(data)); }
function ensureColumn(table, column, definition) {
  const cols = all(`PRAGMA table_info(${table})`);
  if (!cols.some(c => c.name === column)) db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}
function normalizeState(v = '') { return String(v).trim().toLowerCase().replace(/\./g, ''); }
function escapeHtml(v = '') {
  return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function toKg(qty, unit) {
  const q = parseFloat(qty) || 0;
  if (unit === 'kg') return q; if (unit === 'g') return q / 1000; if (unit === 'mg') return q / 1000000; return q / 1000;
}
function rateToPerKg(rate, unit) {
  const r = parseFloat(rate) || 0;
  if (unit === 'kg') return r; if (unit === 'g') return r * 1000; if (unit === 'mg') return r * 1000000; return r * 1000;
}
function calcItemAmt(qty, unit, rate) { return toKg(qty, unit) * rateToPerKg(rate, unit); }

function getTaxDetailsForInvoice(sale, st) {
  const subtotal = Number(sale.subtotal || 0);
  const defaultRate = parseFloat(st.tax_rate || 3);
  const shopState = st.shop_state || 'Tamil Nadu';
  const customerState = sale.customer_state || shopState;
  const sameState = normalizeState(shopState) === normalizeState(customerState);
  let cgstRate = Number(sale.cgst_rate ?? 0);
  let sgstRate = Number(sale.sgst_rate ?? 0);
  let igstRate = Number(sale.igst_rate ?? 0);
  const hasManualRates = cgstRate > 0 || sgstRate > 0 || igstRate > 0;
  if (!hasManualRates) {
    if (sameState) { cgstRate = defaultRate / 2; sgstRate = defaultRate / 2; igstRate = 0; }
    else { cgstRate = 0; sgstRate = 0; igstRate = defaultRate; }
  }
  const cgstAmount = Number(sale.cgst_amount ?? ((subtotal * cgstRate) / 100).toFixed(2));
  const sgstAmount = Number(sale.sgst_amount ?? ((subtotal * sgstRate) / 100).toFixed(2));
  const igstAmount = Number(sale.igst_amount ?? ((subtotal * igstRate) / 100).toFixed(2));
  const taxAmount  = Number(sale.tax_amount  ?? (cgstAmount + sgstAmount + igstAmount).toFixed(2));
  return { gst_type: igstRate > 0 ? 'INTER' : 'INTRA', cgst_rate: cgstRate, sgst_rate: sgstRate, igst_rate: igstRate, cgst_amount: cgstAmount, sgst_amount: sgstAmount, igst_amount: igstAmount, tax_amount: taxAmount };
}

// ─── Number to words (Indian) ─────────────────────────────────────
function numberToWords(num) {
  const ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  function two(n) { return n < 20 ? ones[n] : tens[Math.floor(n/10)] + (n%10 ? ' '+ones[n%10] : ''); }
  function three(n) { return n >= 100 ? ones[Math.floor(n/100)]+' Hundred'+(n%100 ? ' '+two(n%100) : '') : two(n); }
  const n = Math.round(num); if (n === 0) return 'Zero';
  let r = '';
  if (n >= 10000000) r += three(Math.floor(n/10000000))+' Crore ';
  if (n%10000000 >= 100000) r += three(Math.floor((n%10000000)/100000))+' Lakh ';
  if (n%100000 >= 1000) r += three(Math.floor((n%100000)/1000))+' Thousand ';
  if (n%1000 >= 100) r += three(Math.floor((n%1000)/100))+' Hundred ';
  if (n%100 > 0) r += two(n%100);
  return r.trim();
}
function amountInWords(amount) {
  const n = Math.abs(amount);
  const rupees = Math.floor(n);
  const paise  = Math.round((n - rupees) * 100);
  let w = (escapeHtml(String(amount).includes('.') ? '' : '') ) + 'Rupees ' + numberToWords(rupees);
  if (paise > 0) w += ' and ' + numberToWords(paise) + ' Paise';
  return w + ' Only';
}

// ─── DB init ──────────────────────────────────────────────────────
function initDB() {
  const initSqlJs = require('sql.js');
  return initSqlJs().then(SQL => {
    db = fs.existsSync(dbPath) ? new SQL.Database(fs.readFileSync(dbPath)) : new SQL.Database();

    db.run(`CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT, address TEXT,
      state TEXT DEFAULT 'Tamil Nadu', pincode TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime')))`);

    db.run(`CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT, invoice_no TEXT UNIQUE NOT NULL,
      customer_id INTEGER, customer_name TEXT NOT NULL,
      customer_state TEXT DEFAULT 'Tamil Nadu', customer_pincode TEXT DEFAULT '',
      customer_address TEXT DEFAULT '', customer_gstin TEXT DEFAULT '',
      customer_pan TEXT DEFAULT '', customer_phone TEXT DEFAULT '',
      hsn_code TEXT DEFAULT '7106', transport_mode TEXT DEFAULT '',
      vehicle_no TEXT DEFAULT '',
      sale_date TEXT NOT NULL, items TEXT NOT NULL, silver_kg REAL NOT NULL,
      subtotal REAL NOT NULL, tax_amount REAL NOT NULL,
      cgst_rate REAL DEFAULT 0, sgst_rate REAL DEFAULT 0, igst_rate REAL DEFAULT 0,
      cgst_amount REAL DEFAULT 0, sgst_amount REAL DEFAULT 0, igst_amount REAL DEFAULT 0,
      gst_type TEXT DEFAULT 'INTRA', total_amount REAL NOT NULL, notes TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime')))`);

    db.run(`CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT, expense_date TEXT NOT NULL,
      category TEXT NOT NULL, description TEXT NOT NULL, amount REAL NOT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime')))`);

    db.run(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`);

    // Existing columns
    ensureColumn('customers', 'state',    `TEXT DEFAULT 'Tamil Nadu'`);
    ensureColumn('customers', 'pincode',  `TEXT DEFAULT ''`);
    ensureColumn('sales', 'customer_state',   `TEXT DEFAULT 'Tamil Nadu'`);
    ensureColumn('sales', 'customer_pincode', `TEXT DEFAULT ''`);
    ensureColumn('sales', 'customer_address', `TEXT DEFAULT ''`);
    ensureColumn('sales', 'customer_gstin',   `TEXT DEFAULT ''`);
    ensureColumn('sales', 'customer_pan',     `TEXT DEFAULT ''`);
    ensureColumn('sales', 'customer_phone',   `TEXT DEFAULT ''`);
    ensureColumn('sales', 'hsn_code',         `TEXT DEFAULT '7106'`);
    ensureColumn('sales', 'transport_mode',   `TEXT DEFAULT ''`);
    ensureColumn('sales', 'vehicle_no',       `TEXT DEFAULT ''`);
    ensureColumn('sales', 'cgst_rate',    `REAL DEFAULT 0`);
    ensureColumn('sales', 'sgst_rate',    `REAL DEFAULT 0`);
    ensureColumn('sales', 'igst_rate',    `REAL DEFAULT 0`);
    ensureColumn('sales', 'cgst_amount',  `REAL DEFAULT 0`);
    ensureColumn('sales', 'sgst_amount',  `REAL DEFAULT 0`);
    ensureColumn('sales', 'igst_amount',  `REAL DEFAULT 0`);
    ensureColumn('sales', 'gst_type',     `TEXT DEFAULT 'INTRA'`);

    // ─── ALL SETTINGS — every invoice text is stored here ─────────
    [
      // Shop identity
      ['shop_name',          'Silver Palace'],
      ['shop_tagline',       'Manufactures of Silver Leg Chains & Order Suppliers of Silver Chains'],
      ['shop_address',       'Salem, Tamil Nadu'],
      ['shop_phone',         '9876543210'],
      ['shop_gstin',         ''],
      ['shop_state',         'Tamil Nadu'],
      ['shop_pincode',       ''],
      ['shop_proprietor',    ''],
      // Bank 1
      ['shop_bank_name',     ''],
      ['shop_bank_branch',   ''],
      ['shop_bank_ac',       ''],
      ['shop_bank_ifsc',     ''],
      // Bank 2
      ['shop_bank2_name',    ''],
      ['shop_bank2_branch',  ''],
      ['shop_bank2_ac',      ''],
      ['shop_bank2_ifsc',    ''],
      // Invoice text labels — ALL EDITABLE
      ['inv_top_blessing',   'SRI GANESHAYA NAMAHA'],   // top blessing line
      ['inv_doc_label',      'Tax Invoice'],              // "Tax Invoice" label
      ['inv_original_tag',   'Original For Buyer'],       // top-right corner tag
      ['inv_jurisdiction',   ''],                         // "Subject to Salem Jurisdiction" — empty = auto from shop_state
      ['inv_bill_type',      'CREDIT'],                   // CREDIT / DEBIT / CASH
      ['inv_transport_default', 'BY HAND'],               // default transport mode text
      ['inv_col_sno',        'Sno'],                      // table header col 1
      ['inv_col_particulars','Particulars'],              // table header col 2
      ['inv_col_hsn',        'HSN Code'],                 // table header col 3
      ['inv_col_weight',     'Weight'],                   // table header col 4
      ['inv_col_weight_sub', 'Kg/Gram'],                  // table header col 4 sub
      ['inv_col_rate',       'Rate'],                     // table header col 5
      ['inv_col_rate_sub',   'Per Kg.'],                  // table header col 5 sub
      ['inv_col_amount',     'Amount'],                   // table header col 6
      ['inv_label_total_qty','Total Qty'],                // "Total Qty" label
      ['inv_label_gross',    'Gross Value'],              // "Gross Value" label
      ['inv_label_cgst',     'CGST'],                     // "CGST" label
      ['inv_label_sgst',     'SGST'],                     // "SGST" label
      ['inv_label_igst',     'IGST'],                     // "IGST" label
      ['inv_label_roundoff', 'Round off'],                // "Round off" label
      ['inv_label_total',    'TOTAL :'],                  // "TOTAL :" label
      ['inv_label_words',    'Total amount in words :'], // words prefix label
      ['inv_label_bank',     'Bank details'],             // bank section header
      ['inv_label_for',      'For.'],                     // "For." prefix before shop name
      ['inv_label_sign',     'Authorised Signatory.'],   // signature label
      ['inv_label_proprietor','Proprietor :'],            // proprietor label
      ['inv_label_transport','Mode of Transport'],        // transport label
      ['inv_label_vehicle',  'Vehicle No'],               // vehicle label
      ['inv_label_supply',   'Place of Supply'],          // place of supply label
      ['inv_label_bill_no',  'Bill No :'],                // bill no label
      ['inv_label_bill_date','Bill Date :'],              // bill date label
      ['inv_label_to',       'To.'],                      // "To." label
      ['inv_label_gstin_cust','GSTIN'],                   // customer gstin label
      ['inv_label_pan',      'PAN'],                      // customer pan label
      ['inv_label_mobile',   'Mobile no :'],              // customer mobile label
      // Rates & invoice config
      ['tax_rate',           '3'],
      ['invoice_prefix',     'INV'],
      ['silver_rate_g',      '300'],
      ['silver_rate_kg',     '300000'],
      // Images
      ['shop_logo',          ''],
      ['shop_esign',         ''],
    ].forEach(([k, v]) =>
      db.run('INSERT OR IGNORE INTO settings (key,value) VALUES (?,?)', [k, v])
    );

    persist();
  });
}

// ─── Icon path helper ─────────────────────────────────────────────
function getIconPath() {
  const base = isDev ? path.join(__dirname, '..', 'public') : path.join(__dirname, '..', 'build');
  if (process.platform === 'win32') return path.join(base, 'icon.ico');
  if (process.platform === 'darwin') return path.join(base, 'icon.icns');
  return path.join(base, 'icon.png');
}

// ─── Splash ───────────────────────────────────────────────────────
function createSplash() {
  const { screen } = require('electron');
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  splashWindow = new BrowserWindow({
    width: 440, height: 340,
    x: Math.floor((width - 440) / 2), y: Math.floor((height - 340) / 2),
    frame: false, transparent: true, resizable: false, minimizable: false,
    maximizable: false, alwaysOnTop: true, skipTaskbar: true,
    icon: fs.existsSync(getIconPath()) ? getIconPath() : undefined,
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  });
  const splashPath = isDev
    ? path.join(__dirname, '..', 'public', 'splash.html')
    : path.join(__dirname, '..', 'build', 'splash.html');
  splashWindow.loadFile(splashPath);
  splashWindow.once('ready-to-show', () => splashWindow.show());
}

// ─── Main window ──────────────────────────────────────────────────
function createMainWindow() {
  const preloadPath = path.join(__dirname, 'preload.js');
  const { screen } = require('electron');
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const iconPath = getIconPath();
  mainWindow = new BrowserWindow({
    width: 1280, height: 820, minWidth: 960, minHeight: 640,
    x: Math.floor((width - 1280) / 2), y: Math.floor((height - 820) / 2),
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    title: 'Silver Billing', show: false,
    minimizable: true, maximizable: true, closable: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true, preload: preloadPath },
  });
  const url = isDev ? 'http://localhost:3000' : `file://${path.join(__dirname, '..', 'build', 'index.html')}`;
  mainWindow.loadURL(url);
  mainWindow.once('ready-to-show', () => {
    const elapsed = Date.now() - appStartTime;
    const delay = Math.max(0, 2800 - elapsed);
    setTimeout(() => {
      if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
      mainWindow.show(); mainWindow.focus();
      if (isDev) mainWindow.webContents.openDevTools({ mode: 'detach' });
    }, delay);
  });
}

app.whenReady().then(() => { appStartTime = Date.now(); createSplash(); initDB().then(createMainWindow); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createMainWindow(); });

// ════════════════════════════════════════════════════════════════════
// IPC HANDLERS
// ════════════════════════════════════════════════════════════════════

ipcMain.handle('window-minimize',        () => { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize(); return { success: true }; });
ipcMain.handle('window-toggle-maximize', () => { if (!mainWindow || mainWindow.isDestroyed()) return { success: false }; if (mainWindow.isMaximized()) mainWindow.unmaximize(); else mainWindow.maximize(); return { success: true, maximized: mainWindow.isMaximized() }; });
ipcMain.handle('window-close',           () => { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close(); return { success: true }; });

ipcMain.handle('get-settings', () =>
  Object.fromEntries(all('SELECT key,value FROM settings').map(r => [r.key, r.value]))
);

ipcMain.handle('save-settings', (_, s) => {
  Object.entries(s).forEach(([k, v]) =>
    db.run('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)', [k, String(v ?? '')])
  );
  persist();
  return { success: true };
});

// ─── Upload shop logo ─────────────────────────────────────────────
ipcMain.handle('upload-shop-logo', async () => {
  const { filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Shop Logo',
    filters: [{ name: 'Images', extensions: ['png','jpg','jpeg','svg','webp'] }],
    properties: ['openFile'],
  });
  if (!filePaths || !filePaths[0]) return { success: false };
  const ext = path.extname(filePaths[0]).slice(1).toLowerCase();
  const mime = { png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', svg:'image/svg+xml', webp:'image/webp' }[ext] || 'image/png';
  const dataUrl = `data:${mime};base64,${fs.readFileSync(filePaths[0]).toString('base64')}`;
  db.run('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)', ['shop_logo', dataUrl]);
  persist();
  return { success: true, dataUrl };
});
ipcMain.handle('remove-shop-logo', () => {
  db.run('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)', ['shop_logo', '']);
  persist(); return { success: true };
});

// ─── Upload e-signature ───────────────────────────────────────────
ipcMain.handle('upload-esign', async () => {
  const { filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: 'Select E-Signature / Stamp Image',
    filters: [{ name: 'Images', extensions: ['png','jpg','jpeg','svg','webp'] }],
    properties: ['openFile'],
  });
  if (!filePaths || !filePaths[0]) return { success: false };
  const ext = path.extname(filePaths[0]).slice(1).toLowerCase();
  const mime = { png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', svg:'image/svg+xml', webp:'image/webp' }[ext] || 'image/png';
  const dataUrl = `data:${mime};base64,${fs.readFileSync(filePaths[0]).toString('base64')}`;
  db.run('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)', ['shop_esign', dataUrl]);
  persist();
  return { success: true, dataUrl };
});
ipcMain.handle('remove-esign', () => {
  db.run('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)', ['shop_esign', '']);
  persist(); return { success: true };
});

// ─── Customers ────────────────────────────────────────────────────
ipcMain.handle('get-customers', () => all('SELECT * FROM customers ORDER BY name'));
ipcMain.handle('add-customer', (_, c) => {
  db.run('INSERT INTO customers (name,phone,address,state,pincode) VALUES (?,?,?,?,?)',
    [c.name, c.phone||'', c.address||'', c.state||'Tamil Nadu', c.pincode||'']);
  const row = get('SELECT last_insert_rowid() as id');
  persist(); return { id: row?.id, ...c };
});
ipcMain.handle('update-customer', (_, c) => {
  db.run('UPDATE customers SET name=?,phone=?,address=?,state=?,pincode=? WHERE id=?',
    [c.name, c.phone||'', c.address||'', c.state||'Tamil Nadu', c.pincode||'', c.id]);
  persist(); return { success: true };
});
ipcMain.handle('delete-customer', (_, id) => { db.run('DELETE FROM customers WHERE id=?',[id]); persist(); return { success: true }; });

// ─── Invoice number ───────────────────────────────────────────────
ipcMain.handle('next-invoice-no', () => {
  const prefix = get("SELECT value FROM settings WHERE key='invoice_prefix'")?.value || 'INV';
  const last = get('SELECT invoice_no FROM sales ORDER BY id DESC LIMIT 1');
  if (!last) return `${prefix}-0001`;
  const num = parseInt(last.invoice_no.split('-').pop() || '0', 10) + 1;
  return `${prefix}-${String(num).padStart(4,'0')}`;
});
ipcMain.handle('check-invoice-no', (_, invoiceNo) => {
  const row = get('SELECT id FROM sales WHERE invoice_no=?', [invoiceNo]);
  return { exists: !!row };
});

// ─── Sales ────────────────────────────────────────────────────────
ipcMain.handle('get-sales', (_, filters = {}) => {
  let q = 'SELECT * FROM sales WHERE 1=1'; const p = [];
  if (filters.month)  { q += " AND strftime('%Y-%m',sale_date)=?"; p.push(filters.month); }
  if (filters.search) { q += ' AND (customer_name LIKE ? OR invoice_no LIKE ?)'; p.push(`%${filters.search}%`,`%${filters.search}%`); }
  q += ' ORDER BY sale_date DESC,id DESC';
  return all(q, p).map(r => ({ ...r, items: JSON.parse(r.items || '[]') }));
});

ipcMain.handle('add-sale', (_, s) => {
  const settings = Object.fromEntries(all('SELECT key,value FROM settings').map(r => [r.key, r.value]));
  const tax = getTaxDetailsForInvoice(s, settings);
  db.run(
    `INSERT INTO sales (
      invoice_no, customer_id, customer_name, customer_state, customer_pincode, customer_address,
      customer_gstin, customer_pan, customer_phone, hsn_code, transport_mode, vehicle_no,
      sale_date, items, silver_kg, subtotal, tax_amount,
      cgst_rate, sgst_rate, igst_rate, cgst_amount, sgst_amount, igst_amount, gst_type,
      total_amount, notes
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      s.invoice_no, s.customer_id||null, s.customer_name,
      s.customer_state||'Tamil Nadu', s.customer_pincode||'', s.customer_address||'',
      s.customer_gstin||'', s.customer_pan||'', s.customer_phone||'',
      s.hsn_code||'7106', s.transport_mode||'', s.vehicle_no||'',
      s.sale_date, JSON.stringify(s.items||[]), s.silver_kg,
      s.subtotal, tax.tax_amount,
      tax.cgst_rate, tax.sgst_rate, tax.igst_rate,
      tax.cgst_amount, tax.sgst_amount, tax.igst_amount, tax.gst_type,
      s.total_amount, s.notes||'',
    ]
  );
  const row = get('SELECT last_insert_rowid() as id');
  persist();
  return { id: row?.id, ...s, ...tax };
});

ipcMain.handle('delete-sale', (_, id) => { db.run('DELETE FROM sales WHERE id=?',[id]); persist(); return { success: true }; });

// ─── Expenses ─────────────────────────────────────────────────────
ipcMain.handle('get-expenses', (_, filters = {}) => {
  let q = 'SELECT * FROM expenses WHERE 1=1'; const p = [];
  if (filters.month) { q += " AND strftime('%Y-%m',expense_date)=?"; p.push(filters.month); }
  q += ' ORDER BY expense_date DESC,id DESC';
  return all(q, p);
});
ipcMain.handle('add-expense', (_, e) => {
  db.run('INSERT INTO expenses (expense_date,category,description,amount) VALUES (?,?,?,?)',
    [e.expense_date, e.category, e.description, e.amount]);
  const row = get('SELECT last_insert_rowid() as id');
  persist(); return { id: row?.id, ...e };
});
ipcMain.handle('delete-expense', (_, id) => { db.run('DELETE FROM expenses WHERE id=?',[id]); persist(); return { success: true }; });

// ─── Dashboard ────────────────────────────────────────────────────
ipcMain.handle('get-dashboard', (_, month) => {
  const rev = get("SELECT COALESCE(SUM(total_amount),0) as total, COALESCE(SUM(silver_kg),0) as kg FROM sales WHERE strftime('%Y-%m',sale_date)=?", [month]);
  const exp = get("SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE strftime('%Y-%m',expense_date)=?", [month]);
  const recentSales = all('SELECT * FROM sales ORDER BY id DESC LIMIT 5').map(r => ({ ...r, items: JSON.parse(r.items||'[]') }));
  const monthly = all("SELECT strftime('%Y-%m',sale_date) as month, SUM(total_amount) as revenue, SUM(silver_kg) as kg FROM sales GROUP BY month ORDER BY month DESC LIMIT 6");
  const expCat  = all("SELECT category, SUM(amount) as total FROM expenses WHERE strftime('%Y-%m',expense_date)=? GROUP BY category", [month]);
  return { revenue: rev?.total||0, silver_kg: rev?.kg||0, expenses: exp?.total||0, profit: (rev?.total||0)-(exp?.total||0), recentSales, monthly, expenseByCategory: expCat };
});

// ════════════════════════════════════════════════════════════════════
// INVOICE HTML — EVERY SINGLE TEXT COMES FROM SETTINGS
// ════════════════════════════════════════════════════════════════════
function buildInvoiceHTML(sale, st, opts = {}) {
  const { autoPrint = false } = opts;
  const tax = getTaxDetailsForInvoice(sale, st);

  const totalAmt  = Number(sale.total_amount || 0);
  const roundOff  = +(Math.round(totalAmt) - totalAmt).toFixed(2);
  const finalTotal = Math.round(totalAmt);

  // ── Pull every label from settings (with safe fallbacks) ─────────
  const L = {
    blessing:     st.inv_top_blessing    || '',
    docLabel:     st.inv_doc_label       || 'Tax Invoice',
    originalTag:  st.inv_original_tag    || 'Original For Buyer',
    jurisdiction: st.inv_jurisdiction    || (st.shop_state ? `Subject to ${st.shop_state} Jurisdiction` : ''),
    billType:     st.inv_bill_type       || 'CREDIT',
    transportDef: st.inv_transport_default || '',
    colSno:       st.inv_col_sno         || 'Sno',
    colPart:      st.inv_col_particulars || 'Particulars',
    colHsn:       st.inv_col_hsn         || 'HSN Code',
    colWeight:    st.inv_col_weight      || 'Weight',
    colWeightSub: st.inv_col_weight_sub  || 'Kg/Gram',
    colRate:      st.inv_col_rate        || 'Rate',
    colRateSub:   st.inv_col_rate_sub    || 'Per Kg.',
    colAmount:    st.inv_col_amount      || 'Amount',
    totalQty:     st.inv_label_total_qty || 'Total Qty',
    gross:        st.inv_label_gross     || 'Gross Value',
    cgstLbl:      st.inv_label_cgst      || 'CGST',
    sgstLbl:      st.inv_label_sgst      || 'SGST',
    igstLbl:      st.inv_label_igst      || 'IGST',
    roundoff:     st.inv_label_roundoff  || 'Round off',
    totalLbl:     st.inv_label_total     || 'TOTAL :',
    wordsLbl:     st.inv_label_words     || 'Total amount in words :',
    bankLbl:      st.inv_label_bank      || 'Bank details',
    forLbl:       st.inv_label_for       || 'For.',
    signLbl:      st.inv_label_sign      || 'Authorised Signatory.',
    propLbl:      st.inv_label_proprietor|| 'Proprietor :',
    transportLbl: st.inv_label_transport || 'Mode of Transport',
    vehicleLbl:   st.inv_label_vehicle   || 'Vehicle No',
    supplyLbl:    st.inv_label_supply    || 'Place of Supply',
    billNoLbl:    st.inv_label_bill_no   || 'Bill No :',
    billDateLbl:  st.inv_label_bill_date || 'Bill Date :',
    toLbl:        st.inv_label_to        || 'To.',
    gstinLbl:     st.inv_label_gstin_cust|| 'GSTIN',
    panLbl:       st.inv_label_pan       || 'PAN',
    mobileLbl:    st.inv_label_mobile    || 'Mobile no :',
  };

  // ── Transport mode: per-sale value first, then settings default ──
  const transportMode = sale.transport_mode || L.transportDef;
  const vehicleNo     = sale.vehicle_no || '';

  // ── Place of supply ───────────────────────────────────────────────
  const placeOfSupply = [sale.customer_state, sale.customer_pincode].filter(Boolean).join('-');

  // ── Item rows ─────────────────────────────────────────────────────
  const itemRows = (sale.items || []).map((it, i) => {
    const qty    = parseFloat(it.qty) || 0;
    const rate   = parseFloat(it.rate) || 0;
    const unit   = it.unit || 'g';
    const amt    = calcItemAmt(qty, unit, rate);
    const kgQty  = toKg(qty, unit);
    const pkgRate = rateToPerKg(rate, unit);
    return `<tr>
      <td class="sno">${i + 1}</td>
      <td class="particulars">${escapeHtml(it.name || '—')}</td>
      <td class="center">${escapeHtml(sale.hsn_code || it.hsn_code || '7106')}</td>
      <td class="right">${kgQty.toFixed(3)}</td>
      <td class="right">${pkgRate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
      <td class="right amount-cell">${amt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
    </tr>`;
  }).join('');

  // ── Spacer rows (fill table to min height) ────────────────────────
  const spacers = Array.from({ length: Math.max(0, 8 - (sale.items || []).length) },
    () => `<tr class="spacer-row"><td></td><td></td><td></td><td></td><td></td><td></td></tr>`
  ).join('');

  // ── Bank block builder ────────────────────────────────────────────
  const bankBlock = (name, branch, ac, ifsc) => {
    if (!name && !ac) return '';
    return `<div class="bank-entry">
      ${name   ? `<div><strong>BANK :</strong> ${escapeHtml(name)}</div>` : ''}
      ${branch ? `<div><strong>BRANCH :</strong> ${escapeHtml(branch)}</div>` : ''}
      ${ac     ? `<div><strong>AC/NO :</strong> ${escapeHtml(ac)}</div>` : ''}
      ${ifsc   ? `<div><strong>IFSC CODE :</strong> ${escapeHtml(ifsc)}</div>` : ''}
    </div>`;
  };

  const bank1Html = bankBlock(st.shop_bank_name, st.shop_bank_branch, st.shop_bank_ac, st.shop_bank_ifsc);
  const bank2Html = bankBlock(st.shop_bank2_name, st.shop_bank2_branch, st.shop_bank2_ac, st.shop_bank2_ifsc);

  const esignHtml = st.shop_esign
    ? `<img src="${st.shop_esign}" class="esign-img" alt="Signature"/>`
    : `<div class="esign-blank"></div>`;

  // ── GST rate label for title banner ──────────────────────────────
  const gstBannerTag = tax.igst_rate > 0
    ? `${L.igstLbl} ${tax.igst_rate}%`
    : `${L.cgstLbl} ${tax.cgst_rate}% + ${L.sgstLbl} ${tax.sgst_rate}%`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>${escapeHtml(L.docLabel)} ${escapeHtml(sale.invoice_no)}</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  @page{size:A4;margin:0}
  body{font-family:'Segoe UI',Arial,sans-serif;background:#fff;color:#111;font-size:12px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .page{width:210mm;min-height:297mm;margin:0 auto;background:#fff;display:flex;flex-direction:column;}

  /* ── HEADER ── */
  .header-wrap{position:relative;}
  .original-tag{position:absolute;top:10px;right:14px;font-size:10px;font-weight:700;color:#333;border:1px solid #999;padding:2px 8px;border-radius:2px;background:#fff;}
  .inv-header{text-align:center;border:2px solid #222;border-bottom:none;padding:10px 20px 8px;}
  .inv-blessing{font-size:11px;font-weight:600;color:#333;margin-bottom:2px;}
  .inv-doc-label{font-size:11px;font-weight:700;color:#333;margin-bottom:2px;}
  .inv-shop-name{font-size:30px;font-weight:900;color:#111;letter-spacing:1px;line-height:1.15;margin-bottom:3px;}
  .inv-tagline{font-size:11px;color:#333;margin-bottom:2px;}
  .inv-address{font-size:11px;color:#333;margin-bottom:2px;}
  .inv-jurisdiction{font-size:10.5px;color:#555;margin-bottom:4px;}
  .inv-gstin{font-size:12.5px;font-weight:800;color:#111;border-top:1.5px solid #222;padding-top:5px;margin-top:4px;}

  /* ── BILL INFO ROW ── */
  .bill-info-row{display:flex;align-items:stretch;border:2px solid #222;border-top:none;border-bottom:none;}
  .bill-cell{flex:1;padding:6px 12px;font-size:12px;font-weight:700;}
  .bill-cell.center{text-align:center;border-left:1.5px solid #999;border-right:1.5px solid #999;display:flex;align-items:center;justify-content:center;}
  .bill-cell.right{text-align:right;}

  /* ── CUSTOMER + SUPPLY ── */
  .cust-supply-row{display:flex;align-items:stretch;border:2px solid #222;border-top:none;border-bottom:none;}
  .cust-cell{flex:1.4;padding:8px 12px;border-right:1.5px solid #999;font-size:11.5px;line-height:1.7;}
  .to-label{font-size:10px;font-weight:700;color:#555;margin-bottom:2px;}
  .cust-name{font-size:13px;font-weight:800;color:#111;}
  .supply-cell{flex:1;padding:8px 12px;font-size:11.5px;line-height:1.9;}
  .sup-row{display:flex;gap:4px;}
  .sup-lbl{font-weight:700;white-space:nowrap;min-width:100px;}

  /* ── GSTIN/PAN/MOBILE ROW ── */
  .gpm-row{display:flex;gap:28px;border:2px solid #222;border-top:1.5px solid #999;border-bottom:none;padding:5px 12px;font-size:11.5px;}
  .gpm-item span{font-weight:700;}

  /* ── ITEMS TABLE ── */
  .items-wrap{border:2px solid #222;border-top:1.5px solid #666;border-bottom:none;}
  .items-table{width:100%;border-collapse:collapse;}
  .items-table thead tr{background:#f0f0f0;}
  .items-table th{padding:7px 8px;font-size:11px;font-weight:800;color:#111;text-transform:uppercase;letter-spacing:.3px;border-right:1px solid #ccc;border-bottom:2px solid #444;text-align:left;}
  .items-table th:last-child{border-right:none;}
  .items-table th.center{text-align:center;}
  .items-table th.right{text-align:right;}
  .items-table td{padding:7px 8px;font-size:12px;color:#111;border-right:1px solid #ddd;border-bottom:1px solid #ebebeb;vertical-align:top;}
  .items-table td:last-child{border-right:none;}
  .items-table td.sno{text-align:center;color:#666;width:30px;}
  .items-table td.particulars{font-weight:600;}
  .items-table td.center{text-align:center;}
  .items-table td.right{text-align:right;}
  .items-table td.amount-cell{font-weight:700;text-align:right;}
  .spacer-row td{height:20px;border-right:1px solid #ddd;border-bottom:none;}
  .spacer-row td:last-child{border-right:none;}
  .total-qty-row td{border-top:2px solid #444;border-bottom:none;padding:6px 8px;font-size:11.5px;font-weight:700;background:#fafafa;}

  /* ── BOTTOM SECTION ── */
  .bottom-section{border:2px solid #222;border-top:none;display:flex;flex-direction:column;}
  .words-totals-row{display:flex;align-items:stretch;border-bottom:1.5px solid #bbb;}
  .words-cell{flex:1.4;padding:8px 12px;border-right:1.5px solid #bbb;font-size:11.5px;}
  .words-label{font-weight:700;font-size:10.5px;color:#555;margin-bottom:3px;}
  .words-val{font-weight:700;color:#111;font-size:12px;font-style:italic;}
  .totals-cell{flex:1;font-size:11.5px;}
  .tot-line{display:flex;justify-content:space-between;padding:4px 12px;border-bottom:1px solid #ebebeb;}
  .tot-line:last-child{border-bottom:none;}
  .tot-lbl{color:#333;font-weight:500;}
  .tot-val{font-weight:600;color:#111;}
  .tot-grand{display:flex;justify-content:space-between;align-items:center;padding:7px 12px;background:#111;}
  .tot-grand .tot-lbl{color:#fff;font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.4px;}
  .tot-grand .tot-val{color:#f1c40f;font-size:19px;font-weight:900;}

  /* ── FOOTER: BANK + SIGN ── */
  .footer-row{display:flex;align-items:stretch;min-height:90px;}
  .bank-cell{flex:1.4;padding:10px 12px;border-right:1.5px solid #bbb;font-size:11px;line-height:1.8;display:flex;gap:22px;flex-wrap:wrap;align-items:flex-start;}
  .bank-header{font-size:11px;font-weight:800;color:#333;margin-bottom:4px;width:100%;}
  .bank-entry div{font-size:11px;line-height:1.7;}
  .sign-cell{flex:1;padding:10px 12px;display:flex;flex-direction:column;align-items:flex-end;justify-content:space-between;font-size:11px;}
  .sign-for{font-size:12px;font-weight:700;color:#111;text-align:right;}
  .esign-img{max-height:52px;max-width:140px;object-fit:contain;margin:4px 0;}
  .esign-blank{height:48px;width:130px;}
  .sign-label{font-size:10.5px;font-weight:700;color:#333;text-align:right;}
  .prop-label{font-size:10.5px;color:#555;text-align:right;}

  @media print{@page{size:A4;margin:0}body{margin:0}.page{width:210mm;min-height:297mm;}}
</style>
</head>
<body>
<div class="page">

  <!-- HEADER -->
  <div class="header-wrap">
    ${L.originalTag ? `<div class="original-tag">${escapeHtml(L.originalTag)}</div>` : ''}
    <div class="inv-header">
      ${L.blessing   ? `<div class="inv-blessing">${escapeHtml(L.blessing)}</div>` : ''}
      ${L.docLabel   ? `<div class="inv-doc-label">${escapeHtml(L.docLabel)}</div>` : ''}
      ${st.shop_logo
        ? `<img src="${st.shop_logo}" style="max-height:60px;max-width:200px;object-fit:contain;margin-bottom:4px;" alt="Logo"/>`
        : ''}
      <div class="inv-shop-name">${escapeHtml(st.shop_name || '')}</div>
      ${st.shop_tagline ? `<div class="inv-tagline">${escapeHtml(st.shop_tagline)}</div>` : ''}
      ${st.shop_address
        ? `<div class="inv-address">${escapeHtml(st.shop_address)}${st.shop_phone ? '; Mobile : ' + escapeHtml(st.shop_phone) : ''}</div>`
        : (st.shop_phone ? `<div class="inv-address">Mobile : ${escapeHtml(st.shop_phone)}</div>` : '')}
      ${L.jurisdiction ? `<div class="inv-jurisdiction">${escapeHtml(L.jurisdiction)}</div>` : ''}
      ${st.shop_gstin  ? `<div class="inv-gstin">GSTIN : ${escapeHtml(st.shop_gstin)}</div>` : ''}
    </div>
  </div>

  <!-- BILL INFO ROW -->
  <div class="bill-info-row">
    <div class="bill-cell">${escapeHtml(L.billNoLbl)} <strong>${escapeHtml(sale.invoice_no)}</strong></div>
    <div class="bill-cell center"><strong>${escapeHtml(L.billType)}</strong></div>
    <div class="bill-cell right">${escapeHtml(L.billDateLbl)} <strong>${escapeHtml(sale.sale_date)}</strong></div>
  </div>

  <!-- CUSTOMER + SUPPLY -->
  <div class="cust-supply-row">
    <div class="cust-cell">
      ${L.toLbl ? `<div class="to-label">${escapeHtml(L.toLbl)}</div>` : ''}
      <div class="cust-name">${escapeHtml(sale.customer_name)}</div>
      ${sale.customer_address ? `<div>${escapeHtml(sale.customer_address)}</div>` : ''}
      ${(sale.customer_state || sale.customer_pincode)
        ? `<div>${escapeHtml([sale.customer_state, sale.customer_pincode].filter(Boolean).join('-'))}</div>`
        : ''}
    </div>
    <div class="supply-cell">
      ${L.supplyLbl
        ? `<div class="sup-row"><span class="sup-lbl">${escapeHtml(L.supplyLbl)}</span><span>: ${escapeHtml(placeOfSupply)}</span></div>`
        : ''}
      ${sale.customer_state
        ? `<div class="sup-row"><span class="sup-lbl"></span><span>${escapeHtml(sale.customer_state)}</span></div>`
        : ''}
      ${L.transportLbl
        ? `<div class="sup-row" style="margin-top:3px"><span class="sup-lbl">${escapeHtml(L.transportLbl)}</span><span>: ${escapeHtml(transportMode)}</span></div>`
        : ''}
      ${L.vehicleLbl
        ? `<div class="sup-row"><span class="sup-lbl">${escapeHtml(L.vehicleLbl)}</span><span>: ${escapeHtml(vehicleNo)}</span></div>`
        : ''}
    </div>
  </div>

  <!-- GSTIN / PAN / MOBILE -->
  <div class="gpm-row">
    <div class="gpm-item"><span>${escapeHtml(L.gstinLbl)}</span> : ${escapeHtml(sale.customer_gstin || '')}</div>
    <div class="gpm-item"><span>${escapeHtml(L.panLbl)}</span> : ${escapeHtml(sale.customer_pan || '')}</div>
    <div class="gpm-item"><span>${escapeHtml(L.mobileLbl)}</span> ${escapeHtml(sale.customer_phone || '')}</div>
  </div>

  <!-- ITEMS TABLE -->
  <div class="items-wrap">
    <table class="items-table">
      <thead>
        <tr>
          <th class="center" style="width:30px">${escapeHtml(L.colSno)}</th>
          <th>${escapeHtml(L.colPart)}</th>
          <th class="center" style="width:72px">${escapeHtml(L.colHsn)}</th>
          <th class="right" style="width:82px">
            ${escapeHtml(L.colWeight)}<br>
            <span style="font-size:9.5px;font-weight:600;text-transform:none">${escapeHtml(L.colWeightSub)}</span>
          </th>
          <th class="right" style="width:92px">
            ${escapeHtml(L.colRate)}<br>
            <span style="font-size:9.5px;font-weight:600;text-transform:none">${escapeHtml(L.colRateSub)}</span>
          </th>
          <th class="right" style="width:88px">${escapeHtml(L.colAmount)}</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
        ${spacers}
        <tr class="total-qty-row">
          <td colspan="3" style="text-align:right;padding-right:10px">${escapeHtml(L.totalQty)}</td>
          <td class="right">${Number(sale.silver_kg).toFixed(3)}</td>
          <td></td>
          <td class="right"><strong>${escapeHtml(L.gross)} :</strong></td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- WORDS + TOTALS -->
  <div class="bottom-section">
    <div class="words-totals-row">
      <div class="words-cell">
        ${L.wordsLbl ? `<div class="words-label">${escapeHtml(L.wordsLbl)}</div>` : ''}
        <div class="words-val">${amountInWords(finalTotal)}</div>
      </div>
      <div class="totals-cell">
        <div class="tot-line"><span class="tot-lbl">${escapeHtml(L.gross)}</span><span class="tot-val">${Number(sale.subtotal).toLocaleString('en-IN',{minimumFractionDigits:2})}</span></div>
        <div class="tot-line"><span class="tot-lbl">${escapeHtml(L.cgstLbl)}</span><span class="tot-val">${Number(tax.cgst_amount).toLocaleString('en-IN',{minimumFractionDigits:2})}</span></div>
        <div class="tot-line"><span class="tot-lbl">${escapeHtml(L.sgstLbl)}</span><span class="tot-val">${Number(tax.sgst_amount).toLocaleString('en-IN',{minimumFractionDigits:2})}</span></div>
        <div class="tot-line"><span class="tot-lbl">${escapeHtml(L.igstLbl)}</span><span class="tot-val">${Number(tax.igst_amount).toLocaleString('en-IN',{minimumFractionDigits:2})}</span></div>
        <div class="tot-line"><span class="tot-lbl">${escapeHtml(L.roundoff)}</span><span class="tot-val">${roundOff.toFixed(2)}</span></div>
        <div class="tot-grand"><span class="tot-lbl">${escapeHtml(L.totalLbl)}</span><span class="tot-val">${finalTotal.toLocaleString('en-IN',{minimumFractionDigits:2})}</span></div>
      </div>
    </div>

    <!-- BANK + SIGNATURE -->
    <div class="footer-row">
      <div class="bank-cell">
        ${L.bankLbl ? `<div class="bank-header">${escapeHtml(L.bankLbl)}</div>` : ''}
        ${bank1Html}${bank2Html}
      </div>
      <div class="sign-cell">
        <div class="sign-for">${escapeHtml(L.forLbl)} ${escapeHtml(st.shop_name || '')}</div>
        ${esignHtml}
        <div style="text-align:right">
          ${L.signLbl  ? `<div class="sign-label">${escapeHtml(L.signLbl)}</div>` : ''}
          ${st.shop_proprietor
            ? `${L.propLbl ? `<div class="prop-label">${escapeHtml(L.propLbl)}</div>` : ''}<div class="sign-label">${escapeHtml(st.shop_proprietor)}</div>`
            : ''}
        </div>
      </div>
    </div>
  </div>

</div>
${autoPrint ? `<script>window.onload=function(){setTimeout(function(){window.print();window.onafterprint=function(){window.close();};},150);};<\/script>` : ''}
</body>
</html>`;
}

// ─── Direct print ─────────────────────────────────────────────────
ipcMain.handle('direct-print-invoice', async (_, sale) => {
  try {
    const st = Object.fromEntries(all('SELECT key,value FROM settings').map(r => [r.key, r.value]));
    const html = buildInvoiceHTML(sale, st, { autoPrint: true });
    const tmp  = path.join(app.getPath('temp'), `inv_${Date.now()}.html`);
    fs.writeFileSync(tmp, html, 'utf8');
    const pw = new BrowserWindow({ width: 860, height: 1100, show: false, webPreferences: { nodeIntegration: false, contextIsolation: true } });
    await pw.loadURL(`file://${tmp}`);
    await new Promise((resolve, reject) => {
      pw.webContents.print(
        { silent: false, printBackground: true, color: true, margins: { marginType: 'none' } },
        (success, reason) => {
          if (pw && !pw.isDestroyed()) pw.close();
          try { fs.unlinkSync(tmp); } catch (_) {}
          success ? resolve() : reject(new Error(reason || 'Print failed'));
        }
      );
    });
    return { success: true };
  } catch (err) { console.error('[print]', err); return { success: false, error: err.message }; }
});

// ─── Save as PDF ──────────────────────────────────────────────────
ipcMain.handle('save-invoice-pdf', async (_, sale) => {
  let pw = null; let tmp = null;
  try {
    if (!sale?.invoice_no) return { success: false, error: 'Invalid sale data' };
    const st = Object.fromEntries(all('SELECT key,value FROM settings').map(r => [r.key, r.value]));
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.focus();
    const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      title: 'Save Invoice as PDF',
      defaultPath: `Invoice-${sale.invoice_no}.pdf`,
      filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
    });
    if (canceled || !filePath) return { success: false, canceled: true };
    const html = buildInvoiceHTML(sale, st, { autoPrint: false });
    tmp = path.join(app.getPath('temp'), `inv_pdf_${Date.now()}.html`);
    fs.writeFileSync(tmp, html, 'utf8');
    pw = new BrowserWindow({ width: 794, height: 1123, show: false, webPreferences: { nodeIntegration: false, contextIsolation: true } });
    await pw.loadFile(tmp);
    if (pw.isDestroyed() || pw.webContents.isDestroyed()) throw new Error('PDF window closed');
    await new Promise(r => setTimeout(r, 500));
    const pdfData = await pw.webContents.printToPDF({ printBackground: true, pageSize: 'A4', marginsType: 0, landscape: false, displayHeaderFooter: false });
    fs.writeFileSync(filePath, pdfData);
    return { success: true, path: filePath };
  } catch (err) { console.error('[pdf]', err); return { success: false, error: err.message }; }
  finally {
    if (pw && !pw.isDestroyed()) pw.close();
    if (tmp) { try { fs.unlinkSync(tmp); } catch (_) {} }
  }
});

// ─── Save as HTML ─────────────────────────────────────────────────
ipcMain.handle('save-invoice-html', async (_, sale) => {
  try {
    if (!sale?.invoice_no) return { success: false, error: 'Invalid sale data' };
    const st = Object.fromEntries(all('SELECT key,value FROM settings').map(r => [r.key, r.value]));
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.focus();
    const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      defaultPath: `Invoice-${sale.invoice_no}.html`,
      filters: [{ name: 'HTML File', extensions: ['html'] }],
    });
    if (canceled || !filePath) return { success: false, canceled: true };
    fs.writeFileSync(filePath, buildInvoiceHTML(sale, st, { autoPrint: false }), 'utf8');
    return { success: true, path: filePath };
  } catch (err) { return { success: false, error: err.message }; }
});

// ─── Export month CSV ─────────────────────────────────────────────
ipcMain.handle('export-excel', async (_, { month }) => {
  const { filePath } = await dialog.showSaveDialog(mainWindow, { defaultPath: `Silver-Report-${month}.csv`, filters: [{ name: 'CSV', extensions: ['csv'] }] });
  if (!filePath) return { success: false };
  const sales    = all("SELECT * FROM sales WHERE strftime('%Y-%m',sale_date)=? ORDER BY sale_date", [month]);
  const expenses = all("SELECT * FROM expenses WHERE strftime('%Y-%m',expense_date)=? ORDER BY expense_date", [month]);
  const tR = sales.reduce((a,s)=>a+(s.total_amount||0),0);
  const tK = sales.reduce((a,s)=>a+(s.silver_kg||0),0);
  const tE = expenses.reduce((a,e)=>a+(e.amount||0),0);
  let csv = 'SALES\r\nInvoice No,Date,Customer,State,Pincode,Address,Silver KG,Subtotal,CGST Rate,SGST Rate,IGST Rate,CGST,SGST,IGST,Tax,Total\r\n';
  sales.forEach(s => { csv += `${s.invoice_no},${s.sale_date},${s.customer_name},${s.customer_state||''},${s.customer_pincode||''},"${s.customer_address||''}",${s.silver_kg},${s.subtotal},${s.cgst_rate||0},${s.sgst_rate||0},${s.igst_rate||0},${s.cgst_amount||0},${s.sgst_amount||0},${s.igst_amount||0},${s.tax_amount},${s.total_amount}\r\n`; });
  csv += '\r\nEXPENSES\r\nDate,Category,Description,Amount\r\n';
  expenses.forEach(e => { csv += `${e.expense_date},${e.category},"${e.description}",${e.amount}\r\n`; });
  csv += `\r\nSUMMARY\r\nRevenue,${tR.toFixed(2)}\r\nSilver KG,${tK.toFixed(3)}\r\nExpenses,${tE.toFixed(2)}\r\nProfit,${(tR-tE).toFixed(2)}\r\n`;
  fs.writeFileSync(filePath, '\uFEFF'+csv, 'utf8');
  return { success: true, path: filePath };
});

// ─── Export ALL data CSV ──────────────────────────────────────────
ipcMain.handle('export-all-data', async () => {
  const { filePath } = await dialog.showSaveDialog(mainWindow, { defaultPath: `SilverBilling-Export-${new Date().toISOString().slice(0,10)}.csv`, filters: [{ name: 'CSV File', extensions: ['csv'] }] });
  if (!filePath) return { success: false };
  const sales     = all('SELECT * FROM sales ORDER BY sale_date DESC');
  const expenses  = all('SELECT * FROM expenses ORDER BY expense_date DESC');
  const customers = all('SELECT * FROM customers ORDER BY name');
  const tR = sales.reduce((a,s)=>a+(s.total_amount||0),0);
  const tK = sales.reduce((a,s)=>a+(s.silver_kg||0),0);
  const tE = expenses.reduce((a,e)=>a+(e.amount||0),0);
  let csv = '===== SALES DATA =====\r\nInvoice No,Date,Customer Name,State,Pincode,Address,Silver (kg),Silver (g),Subtotal (Rs),CGST Rate,SGST Rate,IGST Rate,CGST (Rs),SGST (Rs),IGST (Rs),Tax (Rs),Total (Rs),GST Type,Notes\r\n';
  sales.forEach(s => { csv += `${s.invoice_no},${s.sale_date},${s.customer_name},${s.customer_state||''},${s.customer_pincode||''},"${s.customer_address||''}",${s.silver_kg},${(s.silver_kg*1000).toFixed(2)},${s.subtotal},${s.cgst_rate||0},${s.sgst_rate||0},${s.igst_rate||0},${s.cgst_amount||0},${s.sgst_amount||0},${s.igst_amount||0},${s.tax_amount},${s.total_amount},${s.gst_type||''},"${s.notes||''}"\r\n`; });
  csv += '\r\n===== EXPENSES DATA =====\r\nDate,Category,Description,Amount (Rs)\r\n';
  expenses.forEach(e => { csv += `${e.expense_date},${e.category},"${e.description}",${e.amount}\r\n`; });
  csv += '\r\n===== CUSTOMERS DATA =====\r\nName,Phone,Address,State,Pincode\r\n';
  customers.forEach(c => { csv += `${c.name},"${c.phone||''}","${c.address||''}","${c.state||''}","${c.pincode||''}"\r\n`; });
  csv += `\r\n===== SUMMARY =====\r\nTotal Sales,${sales.length}\r\nTotal Revenue,${tR.toFixed(2)}\r\nSilver Sold,${tK.toFixed(4)} kg (${(tK*1000).toFixed(2)} g)\r\nTotal Expenses,${tE.toFixed(2)}\r\nNet Profit,${(tR-tE).toFixed(2)}\r\nCustomers,${customers.length}\r\nExport Date,${new Date().toLocaleString()}\r\n`;
  fs.writeFileSync(filePath, '\uFEFF'+csv, 'utf8');
  return { success: true, path: filePath, counts: { sales: sales.length, expenses: expenses.length, customers: customers.length } };
});

// ─── Data counts ─────────────────────────────────────────────────
ipcMain.handle('get-data-counts', () => ({
  salesCount:    get('SELECT COUNT(*) as n FROM sales')?.n || 0,
  expensesCount: get('SELECT COUNT(*) as n FROM expenses')?.n || 0,
  customersCount:get('SELECT COUNT(*) as n FROM customers')?.n || 0,
  totalRev:      get('SELECT COALESCE(SUM(total_amount),0) as v FROM sales')?.v || 0,
  totalKg:       get('SELECT COALESCE(SUM(silver_kg),0) as v FROM sales')?.v || 0,
}));

// ─── Delete all data ─────────────────────────────────────────────
ipcMain.handle('delete-all-data', () => {
  db.run('DELETE FROM sales');
  db.run('DELETE FROM expenses');
  db.run('DELETE FROM customers');
  db.run("DELETE FROM sqlite_sequence WHERE name IN ('sales','expenses','customers')");
  persist();
  return { success: true };
});