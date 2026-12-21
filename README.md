# Pennywise Expense Tracker

A browser-based expense tracker and freight-bill manager built with React and Vite. Expenses and bills are saved in the browser's `localStorage`; no MongoDB or data API is used.

## Features

- Responsive dashboard with expense totals, freight net payable, and recent activity.
- Add and delete categorized expenses.
- Create freight bills with invoice and shipment details, live freight calculations, GST, and advance.
- Optionally add bank transfer details to a bill.
- Search and filter the combined transaction history.
- Print or save freight bills as PDF through the browser's print dialog.

## Run locally

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## Production

```bash
npm run build
npm start
```

The Express server serves the built website. Set `PORT` in the hosting environment if needed.

## Local data behavior

- Bills and expenses stay in the local storage of the current browser profile on this device.
- Reopen the same website origin in that browser to see saved records. A different domain, protocol, or port has separate browser storage.
- Data is not synchronized to other devices. Clearing the browser's site data or changing browsers can remove or hide these records.
- Saved data from the old mobile app is not automatically transferred to the website.

## Project structure

- `client/` — React + Vite website and browser storage.
- `server/` — Express static server for the production website build.
