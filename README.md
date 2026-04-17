# Silver Billing — Desktop App

Local billing software for silver shops. Electron + React + SQLite (sql.js).
Works fully OFFLINE. No internet needed. No Visual Studio needed.

---

## ✅ Requirements

- **Node.js v18 or v20** (recommended) — https://nodejs.org/en/download
  ⚠ Do NOT use Node.js v22 or v24. Download v20 LTS.
- That's it. Nothing else to install.

---

## 🚀 Run the App (3 commands)

Open Command Prompt or PowerShell in the project folder, then:

```
npm install
npm start
```

The app window opens automatically. Done!

---

## 📦 Build .exe Installer

```
npm run build
npm run electron-build
```

Installer will be in the `dist/` folder.

---

## 💾 Data Location (auto backup this file)

Windows: `C:\Users\<YourName>\AppData\Roaming\silver-billing\silver_billing.db`

---

## Features
- New invoice with items (grams × rate), auto tax calc, save as HTML (printable)
- Track sales, expenses, customers
- Monthly reports: Revenue, Silver KG sold, Expenses, Profit
- Export report as CSV (opens in Excel)
- All data stored locally on PC
