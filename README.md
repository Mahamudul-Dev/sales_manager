# Shop Ledger

Desktop app (Electron + React) for tracking a shop's sales, expenses and investments.

- **Dashboard**: profit or loss for today, this week, this month and this year, all-time totals, return on investment and payback progress.
- **Calendar**: month view with each day shaded blue for profit or red for loss. A year view shows the 12 months. Click a day to see its entries or add new ones.
- **Reports**: weekly, monthly and yearly analysis with comparison to the previous period, charts, best and worst periods, an expense and sales breakdown by category, and a period table.
- **Entries**: list of all records with search, filters, edit and delete.
- **Settings**: currency, the day the week starts on, JSON backup and restore, and CSV export for Excel.

Profit = Sales − Expenses. Investments are tracked separately and are not counted as expenses.

## Run

```bash
npm install
npm run dev     # development, with hot reload
npm start       # build and run the production version
npm run dist    # build a Windows installer and a portable .exe in release/
```

Data is saved automatically to `%APPDATA%/Shop Ledger/shop-data.json` (Settings shows the exact path), and the previous version is kept in `shop-data.backup.json`.
