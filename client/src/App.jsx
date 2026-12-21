import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  FilePlus2,
  FileText,
  LayoutDashboard,
  LoaderCircle,
  Menu,
  Plus,
  ReceiptText,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react';

import {
  addBill as storeBill,
  addExpense as storeExpense,
  loadRecords,
  removeExpense as removeStoredExpense,
} from './storage.js';

const CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Other'];
const CATEGORY_ICONS = {
  Food: '🍜',
  Transport: '🚗',
  Shopping: '🛍️',
  Bills: '🧾',
  Health: '💊',
  Other: '✨',
};
const DEFAULT_BANK_DETAILS = {
  accountHolder: '',
  bankName: '',
  accountNumber: '',
  ifscCode: '',
  upiId: '',
};

function currency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function dateLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function shipmentTotals(shipments = []) {
  return shipments.reduce(
    (totals, shipment) => {
      const weight = Number(shipment.weight) || 0;
      totals.weight += weight;
      totals.freight += weight * (Number(shipment.rate) || 0);
      return totals;
    },
    { weight: 0, freight: 0 },
  );
}

function App() {
  const [page, setPage] = useState('overview');
  const [expenses, setExpenses] = useState([]);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState('');
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState('');

  const refresh = useCallback(() => {
    setLoading(true);
    setStorageError('');
    try {
      const records = loadRecords();
      setExpenses(records.expenses);
      setBills(records.bills);
    } catch (error) {
      setStorageError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(''), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const totals = useMemo(() => {
    const spent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const billed = bills.reduce(
      (sum, bill) => sum + shipmentTotals(bill.shipments).freight + bill.gst - bill.advance,
      0,
    );
    return { spent, billed, entries: expenses.length + bills.length };
  }, [bills, expenses]);

  const transactions = useMemo(
    () =>
      [
        ...expenses.map((expense) => ({ kind: 'expense', createdAt: expense.createdAt, item: expense })),
        ...bills.map((bill) => ({ kind: 'bill', createdAt: bill.createdAt, item: bill })),
      ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [bills, expenses],
  );

  function addExpense(values) {
    const expense = storeExpense(values);
    setExpenses((current) => [expense, ...current]);
    setShowExpenseModal(false);
    setNotice('Expense saved successfully.');
  }

  function deleteExpense(id) {
    if (!window.confirm('Delete this expense from your history?')) return;
    try {
      setExpenses(removeStoredExpense(id));
      setNotice('Expense deleted.');
    } catch (error) {
      setStorageError(error.message);
    }
  }

  function saveBill(values) {
    const bill = storeBill(values);
    setBills((current) => [bill, ...current]);
    setPage('history');
    setNotice('Freight bill saved successfully.');
  }

  function navigate(nextPage) {
    setPage(nextPage);
    setMobileNavOpen(false);
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); navigate('overview'); }}>
          <span className="brand-mark"><ChartNoAxesCombined size={21} strokeWidth={2.3} /></span>
          <span>penny<span className="brand-accent">wise</span></span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          <NavButton active={page === 'overview'} icon={<LayoutDashboard size={18} />} onClick={() => navigate('overview')}>
            Overview
          </NavButton>
          <NavButton active={page === 'history' || page === 'new-bill'} icon={<ReceiptText size={18} />} onClick={() => navigate('history')}>
            Transactions
            <span className="nav-count">{totals.entries}</span>
          </NavButton>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon"><CircleHelp size={17} /></span>
            <strong>Need a hand?</strong>
            <span>Keep your finances in focus.</span>
            <button type="button" className="help-link" onClick={() => setNotice('Your records are saved in this browser.')}>
              Learn more <ArrowRight size={14} />
            </button>
          </div>
          <div className="profile-card">
            <div className="avatar">LT</div>
            <div className="profile-info"><strong>My workspace</strong><span>Personal account</span></div>
            <ChevronDown size={16} className="muted-icon" />
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button type="button" className="icon-button mobile-menu" aria-label="Toggle navigation" onClick={() => setMobileNavOpen((open) => !open)}>
            <Menu size={20} />
          </button>
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{page === 'overview' ? 'Overview' : page === 'new-bill' ? 'New freight bill' : 'Transactions'}</strong></div>
          <div className="topbar-actions">
            <span className="secure-label"><ShieldCheck size={15} /> Saved in this browser</span>
            <button type="button" className="icon-button" aria-label="Settings" onClick={() => setNotice('Workspace settings are coming soon.')}>
              <Settings size={18} />
            </button>
          </div>
        </header>

        <main className="page-content">
          {storageError && (
            <div className="alert alert-error" role="alert">
              <span><strong>Could not access local records.</strong> {storageError}</span>
              <button type="button" className="text-button" onClick={() => void refresh()}>Retry</button>
            </div>
          )}

          {page === 'overview' ? (
            <Overview
              loading={loading}
              totals={totals}
              expenses={expenses}
              bills={bills}
              transactions={transactions}
              onAddExpense={() => setShowExpenseModal(true)}
              onCreateBill={() => navigate('new-bill')}
              onViewHistory={() => navigate('history')}
              onDeleteExpense={deleteExpense}
              onPrintBill={printBill}
            />
          ) : page === 'new-bill' ? (
            <BillForm onCancel={() => navigate('history')} onSave={saveBill} />
          ) : (
            <History
              loading={loading}
              transactions={transactions}
              onAddExpense={() => setShowExpenseModal(true)}
              onCreateBill={() => navigate('new-bill')}
              onDeleteExpense={deleteExpense}
              onPrintBill={printBill}
            />
          )}
        </main>
      </div>

      {showExpenseModal && <ExpenseModal onClose={() => setShowExpenseModal(false)} onSave={addExpense} />}
      {notice && <div className="toast" role="status"><Check size={17} />{notice}<button type="button" aria-label="Dismiss" onClick={() => setNotice('')}><X size={15} /></button></div>}
    </div>
  );
}

function NavButton({ active, icon, onClick, children }) {
  return (
    <button type="button" className={`nav-item ${active ? 'nav-item-active' : ''}`} onClick={onClick}>
      {icon}<span>{children}</span>
    </button>
  );
}

function Overview({ loading, totals, expenses, bills, transactions, onAddExpense, onCreateBill, onViewHistory, onDeleteExpense, onPrintBill }) {
  const spendByCategory = expenses.reduce((map, expense) => {
    map[expense.category] = (map[expense.category] || 0) + expense.amount;
    return map;
  }, {});
  const categories = Object.entries(spendByCategory).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const maxCategory = Math.max(...categories.map(([, amount]) => amount), 1);
  const firstName = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow">{firstName} <span className="wave">✦</span></div>
          <h1>Your money, <span className="text-accent">in good shape.</span></h1>
          <p className="page-subtitle">A clear view of your expenses and freight bills.</p>
        </div>
        <div className="welcome-actions">
          <button type="button" className="button button-secondary" onClick={onAddExpense}><Plus size={17} /> Add expense</button>
          <button type="button" className="button button-primary" onClick={onCreateBill}><FilePlus2 size={17} /> New freight bill</button>
        </div>
      </section>

      <section className="stats-grid" aria-label="Financial summary">
        <StatCard label="Total expenses" value={currency(totals.spent)} change={`${expenses.length} recorded`} icon={<ArrowUpRight size={18} />} tone="green" />
        <StatCard label="Freight net payable" value={currency(totals.billed)} change={`${bills.length} saved bills`} icon={<Truck size={18} />} tone="blue" />
        <StatCard label="All records" value={totals.entries.toLocaleString('en-IN')} change="Expenses + bills" icon={<FileText size={18} />} tone="orange" />
      </section>

      <section className="overview-grid">
        <div className="panel recent-panel">
          <div className="panel-heading">
            <div><h2>Recent activity</h2><p>Your latest expenses and freight bills</p></div>
            <button type="button" className="link-button" onClick={onViewHistory}>View all <ArrowRight size={15} /></button>
          </div>
          {loading ? <LoadingState /> : transactions.length === 0 ? <EmptyState title="A fresh start" message="Add an expense or create a freight bill to see it here." /> : (
            <div className="activity-list">
              {transactions.slice(0, 5).map((transaction) => (
                <TransactionRow
                  key={`${transaction.kind}-${transaction.item._id}`}
                  transaction={transaction}
                  onDeleteExpense={onDeleteExpense}
                  onPrintBill={onPrintBill}
                />
              ))}
            </div>
          )}
        </div>

        <div className="panel category-panel">
          <div className="panel-heading">
            <div><h2>Spending breakdown</h2><p>By expense category</p></div>
            <span className="quiet-icon"><Wallet size={17} /></span>
          </div>
          {loading ? <LoadingState /> : categories.length === 0 ? <EmptyState title="Nothing to chart" message="Your expense categories will show up once you add expenses." /> : (
            <div className="category-list">
              {categories.map(([category, amount]) => (
                <div className="category-item" key={category}>
                  <div className="category-meta"><span><span className="category-emoji">{CATEGORY_ICONS[category]}</span>{category}</span><strong>{currency(amount)}</strong></div>
                  <div className="progress-track"><span style={{ width: `${Math.max((amount / maxCategory) * 100, 4)}%` }} /></div>
                </div>
              ))}
              <div className="category-total"><span>Total tracked</span><strong>{currency(totals.spent)}</strong></div>
            </div>
          )}
        </div>
      </section>
      <section className="reassurance"><span className="reassurance-icon"><ShieldCheck size={18} /></span><span><strong>Records stay in this browser.</strong> They are stored on this device and aren’t synced to other devices.</span></section>
    </>
  );
}

function StatCard({ label, value, change, icon, tone }) {
  return (
    <article className="stat-card">
      <div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}>{icon}</span></div>
      <div className="stat-value">{value}</div>
      <div className="stat-change">{change}</div>
    </article>
  );
}

function History({ loading, transactions, onAddExpense, onCreateBill, onDeleteExpense, onPrintBill }) {
  const [filter, setFilter] = useState('All records');
  const [search, setSearch] = useState('');
  const visible = transactions.filter(({ kind, item }) => {
    const matchesFilter = filter === 'All records' || (filter === 'Expenses' && kind === 'expense') || (filter === 'Freight bills' && kind === 'bill');
    const searchable = kind === 'expense' ? `${item.title} ${item.category}` : `${item.invoiceNumber} ${item.company} ${item.material}`;
    return matchesFilter && searchable.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <>
      <section className="welcome-row history-title-row">
        <div><div className="eyebrow">YOUR RECORDS</div><h1>Transactions</h1><p className="page-subtitle">Expenses and freight bills saved to your workspace.</p></div>
        <div className="welcome-actions">
          <button type="button" className="button button-secondary" onClick={onAddExpense}><Plus size={17} /> Add expense</button>
          <button type="button" className="button button-primary" onClick={onCreateBill}><FilePlus2 size={17} /> New freight bill</button>
        </div>
      </section>
      <section className="panel history-panel">
        <div className="history-toolbar">
          <div className="filter-tabs" role="tablist" aria-label="Filter transaction type">
            {['All records', 'Expenses', 'Freight bills'].map((name) => <button type="button" role="tab" aria-selected={filter === name} className={filter === name ? 'filter-active' : ''} onClick={() => setFilter(name)} key={name}>{name}</button>)}
          </div>
          <label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records" aria-label="Search records" /></label>
        </div>
        <div className="table-head"><span>DESCRIPTION</span><span>TYPE</span><span>DATE</span><span>AMOUNT</span><span>ACTION</span></div>
        {loading ? <LoadingState /> : visible.length === 0 ? <EmptyState title={transactions.length ? 'No matching records' : 'No records yet'} message={transactions.length ? 'Try another search or filter.' : 'Add an expense or create a freight bill to get started.'} /> : (
          <div className="history-list">
            {visible.map((transaction) => <TransactionRow key={`${transaction.kind}-${transaction.item._id}`} transaction={transaction} onDeleteExpense={onDeleteExpense} onPrintBill={onPrintBill} compact />)}
          </div>
        )}
      </section>
    </>
  );
}

function TransactionRow({ transaction, onDeleteExpense, onPrintBill, compact = false }) {
  const { kind, item } = transaction;
  const isExpense = kind === 'expense';
  const totals = isExpense ? null : shipmentTotals(item.shipments);
  const amount = isExpense ? item.amount : totals.freight + item.gst - item.advance;
  const title = isExpense ? item.title : item.invoiceNumber;
  const subtitle = isExpense ? item.category : item.company;
  const icon = isExpense ? CATEGORY_ICONS[item.category] || '✨' : '🚚';

  return (
    <div className={`transaction-row ${compact ? 'transaction-row-compact' : ''}`}>
      <span className={`transaction-icon ${isExpense ? 'expense-icon' : 'bill-icon'}`}>{icon}</span>
      <div className="transaction-description"><strong>{title}</strong><span>{subtitle}</span></div>
      <span className={`type-pill ${isExpense ? 'type-expense' : 'type-bill'}`}>{isExpense ? 'Expense' : 'Freight bill'}</span>
      <span className="transaction-date">{dateLabel(item.createdAt)}</span>
      <strong className={`transaction-amount ${isExpense ? 'amount-spent' : ''}`}>{isExpense ? '−' : ''}{currency(amount)}</strong>
      <div className="transaction-action">
        {isExpense ? (
          <button type="button" className="row-action danger-action" aria-label={`Delete ${title}`} onClick={() => onDeleteExpense(item._id)}><Trash2 size={16} /></button>
        ) : (
          <button type="button" className="row-action" aria-label={`Print freight bill ${title}`} onClick={() => onPrintBill(item)}><FileText size={16} /></button>
        )}
      </div>
    </div>
  );
}

function ExpenseModal({ onClose, onSave }) {
  const [form, setForm] = useState({ title: '', amount: '', category: 'Other' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave({ ...form, amount: Number(form.amount) });
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="expense-modal-title">
        <div className="modal-heading"><div><span className="eyebrow">QUICK ENTRY</span><h2 id="expense-modal-title">Add an expense</h2></div><button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={19} /></button></div>
        <form className="form-stack" onSubmit={submit}>
          <Field label="Expense name" required value={form.title} onChange={(title) => setForm((current) => ({ ...current, title }))} placeholder="e.g. Office supplies" />
          <div className="form-grid form-grid-two">
            <Field label="Amount (₹)" required type="number" min="0.01" step="0.01" value={form.amount} onChange={(amount) => setForm((current) => ({ ...current, amount }))} placeholder="0.00" />
            <label className="field"><span>Category</span><select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? <LoaderCircle className="spin" size={17} /> : <Plus size={17} />} Save expense</button></div>
        </form>
      </section>
    </div>
  );
}

function BillForm({ onCancel, onSave }) {
  const [form, setForm] = useState({
    company: '',
    material: '',
    loadingPoint: '',
    invoiceNumber: '',
    invoiceDate: new Date().toISOString().slice(0, 10),
    vehicles: '',
    billingMonth: new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
    shipments: [newShipment()],
    gst: '0',
    advance: '0',
    bankDetails: DEFAULT_BANK_DETAILS,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const totals = shipmentTotals(form.shipments);
  const netPayable = totals.freight + (Number(form.gst) || 0) - (Number(form.advance) || 0);

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function changeShipment(index, field, value) {
    setForm((current) => ({
      ...current,
      shipments: current.shipments.map((shipment, shipmentIndex) => shipmentIndex === index ? { ...shipment, [field]: value } : shipment),
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      ...form,
      gst: Number(form.gst) || 0,
      advance: Number(form.advance) || 0,
      shipments: form.shipments.map((shipment) => ({
        ...shipment,
        weight: Number(shipment.weight),
        rate: Number(shipment.rate),
      })),
    };
    try {
      await onSave(payload);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className="welcome-row form-title-row">
        <div><button type="button" className="back-link" onClick={onCancel}><ArrowDownLeft size={15} /> Back to transactions</button><div className="eyebrow">FREIGHT STATEMENT</div><h1>Create a new bill</h1><p className="page-subtitle">Enter the billing and shipment details below.</p></div>
      </section>
      <form className="bill-form" onSubmit={submit}>
        <section className="panel form-panel">
          <div className="form-section-heading"><span className="section-icon"><FileText size={18} /></span><div><h2>Bill details</h2><p>Company and invoice information</p></div></div>
          <div className="form-grid form-grid-two">
            <Field label="Billed to (company)" required value={form.company} onChange={(value) => change('company', value)} placeholder="Company name" />
            <Field label="Material / nature" required value={form.material} onChange={(value) => change('material', value)} placeholder="Type of goods" />
            <Field label="Loading point" required value={form.loadingPoint} onChange={(value) => change('loadingPoint', value)} placeholder="Loading location" />
            <Field label="Invoice number" required value={form.invoiceNumber} onChange={(value) => change('invoiceNumber', value)} placeholder="e.g. INV-001" />
            <Field label="Invoice date" required type="date" value={form.invoiceDate} onChange={(value) => change('invoiceDate', value)} />
            <Field label="Statement period" value={form.billingMonth} onChange={(value) => change('billingMonth', value)} placeholder="e.g. December 2026" />
            <Field label="Vehicles" value={form.vehicles} onChange={(value) => change('vehicles', value)} placeholder="Vehicle numbers covered by this bill" />
          </div>
        </section>

        <section className="panel form-panel">
          <div className="form-section-heading shipment-section-heading"><span className="section-icon"><Truck size={18} /></span><div><h2>Shipment details</h2><p>Freight is calculated from weight × rate.</p></div><button type="button" className="button button-secondary button-small" onClick={() => change('shipments', [...form.shipments, newShipment()])}><Plus size={15} /> Add shipment</button></div>
          <div className="shipment-list">
            {form.shipments.map((shipment, index) => (
              <div className="shipment-entry" key={shipment.id}>
                <div className="shipment-entry-heading"><strong>Shipment {index + 1}</strong>{form.shipments.length > 1 && <button type="button" className="remove-link" onClick={() => change('shipments', form.shipments.filter((item) => item.id !== shipment.id))}><X size={14} /> Remove</button>}</div>
                <div className="form-grid form-grid-three">
                  <Field label="Date" required type="date" value={shipment.date} onChange={(value) => changeShipment(index, 'date', value)} />
                  <Field label="Vehicle number" required value={shipment.vehicleNumber} onChange={(value) => changeShipment(index, 'vehicleNumber', value)} placeholder="Vehicle number" />
                  <Field label="Challan number" required value={shipment.challanNumber} onChange={(value) => changeShipment(index, 'challanNumber', value)} placeholder="Challan number" />
                  <Field label="Destination / unloading site" required value={shipment.destination} onChange={(value) => changeShipment(index, 'destination', value)} placeholder="Destination" />
                  <Field label="Weight (MT)" required type="number" min="0.001" step="0.001" value={shipment.weight} onChange={(value) => changeShipment(index, 'weight', value)} placeholder="0.000" />
                  <Field label="Rate (₹ / MT)" required type="number" min="0.01" step="0.01" value={shipment.rate} onChange={(value) => changeShipment(index, 'rate', value)} placeholder="0.00" />
                </div>
                <div className="shipment-amount">Shipment amount <strong>{currency((Number(shipment.weight) || 0) * (Number(shipment.rate) || 0))}</strong></div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel form-panel">
          <div className="form-section-heading"><span className="section-icon"><Banknote size={18} /></span><div><h2>Invoice summary</h2><p>Review the totals and payment details.</p></div></div>
          <div className="bill-summary-lines">
            <div><span>Total net weight</span><strong>{totals.weight.toFixed(3)} MT</strong></div>
            <div><span>Total freight amount</span><strong>{currency(totals.freight)}</strong></div>
          </div>
          <div className="form-grid form-grid-two form-summary-inputs">
            <Field label="GST (RCM applicable)" type="number" min="0" step="0.01" value={form.gst} onChange={(value) => change('gst', value)} />
            <Field label="Advance / diesel" type="number" min="0" step="0.01" value={form.advance} onChange={(value) => change('advance', value)} />
          </div>
          <details className="bank-details">
            <summary>Bank transfer details <span>Optional — add to printed bill</span></summary>
            <div className="form-grid form-grid-two">
              <Field label="Account holder" value={form.bankDetails.accountHolder} onChange={(value) => change('bankDetails', { ...form.bankDetails, accountHolder: value })} />
              <Field label="Bank name" value={form.bankDetails.bankName} onChange={(value) => change('bankDetails', { ...form.bankDetails, bankName: value })} />
              <Field label="Account number" value={form.bankDetails.accountNumber} onChange={(value) => change('bankDetails', { ...form.bankDetails, accountNumber: value })} />
              <Field label="IFSC code" value={form.bankDetails.ifscCode} onChange={(value) => change('bankDetails', { ...form.bankDetails, ifscCode: value })} />
              <Field label="UPI ID" value={form.bankDetails.upiId} onChange={(value) => change('bankDetails', { ...form.bankDetails, upiId: value })} />
            </div>
          </details>
          <div className="net-payable"><div><span>NET PAYABLE</span><small>Freight + GST − advance</small></div><strong>{currency(netPayable)}</strong></div>
        </section>

        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="bill-form-actions"><button type="button" className="button button-secondary" onClick={onCancel}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? <LoaderCircle className="spin" size={17} /> : <Check size={17} />} Save bill</button></div>
      </form>
    </>
  );
}

function Field({ label, value, onChange, type = 'text', placeholder, required = false, ...props }) {
  return (
    <label className="field">
      <span>{label}{required && <i aria-hidden="true"> *</i>}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} {...props} />
    </label>
  );
}

function newShipment() {
  return { id: `${Date.now()}-${Math.random()}`, date: '', vehicleNumber: '', challanNumber: '', destination: '', weight: '', rate: '' };
}

function LoadingState() {
  return <div className="loading-state"><LoaderCircle className="spin" size={20} />Loading records…</div>;
}

function EmptyState({ title, message }) {
  return <div className="empty-state"><span className="empty-state-icon"><Clock3 size={21} /></span><strong>{title}</strong><span>{message}</span></div>;
}

function printBill(bill) {
  const safe = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
  const totals = shipmentTotals(bill.shipments);
  const rows = bill.shipments.map((shipment, index) => `
    <tr><td>${index + 1}</td><td>${safe(shipment.date)}</td><td>${safe(shipment.vehicleNumber)}</td>
    <td>${safe(shipment.challanNumber)}</td><td>${safe(shipment.destination)}</td>
    <td class="num">${Number(shipment.weight).toFixed(3)}</td><td class="num">${currency(shipment.rate)}</td>
    <td class="num">${currency(shipment.weight * shipment.rate)}</td></tr>`).join('');
  const summary = [
    ['Total net weight', `${totals.weight.toFixed(3)} MT`],
    ['Total freight', currency(totals.freight)],
    ['GST (RCM applicable)', currency(bill.gst)],
    ['Advance / diesel', currency(bill.advance)],
    ['Net payable', currency(totals.freight + bill.gst - bill.advance)],
  ];
  const bank = Object.entries({
    'Account holder': bill.bankDetails?.accountHolder,
    'Bank': bill.bankDetails?.bankName,
    'Account number': bill.bankDetails?.accountNumber,
    'IFSC code': bill.bankDetails?.ifscCode,
    'UPI ID': bill.bankDetails?.upiId,
  }).filter(([, value]) => value);
  const popup = window.open('', '_blank');
  if (!popup) {
    window.alert('Allow pop-ups to print the freight bill.');
    return;
  }
  popup.opener = null;
  popup.document.write(`<!doctype html><html><head><title>Freight bill ${safe(bill.invoiceNumber)}</title><style>
    body{font:12px Arial,sans-serif;color:#17221b;margin:28px}h1{text-align:center;background:#e8f4eb;padding:15px;font-size:20px}
    .meta{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:18px 0}.meta div,.summary div,.bank div{padding:7px;border:1px solid #dce5de}
    table{width:100%;border-collapse:collapse;margin:15px 0}th,td{border:1px solid #cbd5ce;padding:7px;text-align:left}th{background:#e8f4eb}.num{text-align:right}
    .footer{display:grid;grid-template-columns:1fr 1fr;gap:20px}.footer h2{font-size:13px}.summary div{display:flex;justify-content:space-between}
    @media print{body{margin:12mm}}
  </style></head><body><h1>FREIGHT STATEMENT</h1>
    <div class="meta"><div><b>Billed to:</b> ${safe(bill.company)}</div><div><b>Invoice:</b> ${safe(bill.invoiceNumber)}</div>
    <div><b>Material:</b> ${safe(bill.material)}</div><div><b>Date:</b> ${safe(dateLabel(bill.invoiceDate))}</div>
    <div><b>Loading point:</b> ${safe(bill.loadingPoint)}</div><div><b>Period:</b> ${safe(bill.billingMonth)}</div></div>
    <table><thead><tr><th>#</th><th>Date</th><th>Vehicle</th><th>Challan</th><th>Destination</th><th>Weight (MT)</th><th>Rate</th><th>Amount</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="footer"><section><h2>BANK TRANSFER DETAILS</h2><div class="bank">${bank.map(([label, value]) => `<div><b>${safe(label)}:</b> ${safe(value)}</div>`).join('') || '<div>No bank details added</div>'}</div></section>
    <section><h2>INVOICE SUMMARY</h2><div class="summary">${summary.map(([label, value]) => `<div><span>${safe(label)}</span><b>${safe(value)}</b></div>`).join('')}</div></section></div>
    <script>window.onload=()=>window.print()</script></body></html>`);
  popup.document.close();
}

export default App;
