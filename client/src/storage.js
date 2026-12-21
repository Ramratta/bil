const EXPENSES_KEY = 'pennywise.expenses.v1';
const BILLS_KEY = 'pennywise.bills.v1';
const CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Other'];

function isRecord(value) {
  return typeof value === 'object' && value !== null;
}

function isValidDate(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isExpense(value) {
  return (
    isRecord(value) &&
    typeof value._id === 'string' &&
    typeof value.title === 'string' &&
    Number.isFinite(value.amount) &&
    value.amount > 0 &&
    CATEGORIES.includes(value.category) &&
    isValidDate(value.createdAt)
  );
}

function isShipment(value) {
  return (
    isRecord(value) &&
    typeof value.date === 'string' &&
    typeof value.vehicleNumber === 'string' &&
    typeof value.challanNumber === 'string' &&
    typeof value.destination === 'string' &&
    Number.isFinite(value.weight) &&
    value.weight > 0 &&
    Number.isFinite(value.rate) &&
    value.rate > 0
  );
}

function isBill(value) {
  return (
    isRecord(value) &&
    typeof value._id === 'string' &&
    typeof value.company === 'string' &&
    typeof value.material === 'string' &&
    typeof value.loadingPoint === 'string' &&
    typeof value.invoiceNumber === 'string' &&
    typeof value.invoiceDate === 'string' &&
    Array.isArray(value.shipments) &&
    value.shipments.length > 0 &&
    value.shipments.every(isShipment) &&
    Number.isFinite(value.gst) &&
    Number.isFinite(value.advance) &&
    isValidDate(value.createdAt)
  );
}

function readList(key, validate, label) {
  let serialized;
  try {
    serialized = window.localStorage.getItem(key);
  } catch (error) {
    throw new Error(`Could not access browser storage: ${error.message}`);
  }

  if (serialized === null) return [];

  let records;
  try {
    records = JSON.parse(serialized);
  } catch {
    throw new Error(`Saved ${label} data is not valid JSON. It has not been overwritten.`);
  }

  if (!Array.isArray(records) || !records.every(validate)) {
    throw new Error(`Saved ${label} data has an invalid format. It has not been overwritten.`);
  }
  return records;
}

function writeList(key, records, label) {
  try {
    window.localStorage.setItem(key, JSON.stringify(records));
  } catch (error) {
    throw new Error(`Could not save ${label} in this browser: ${error.message}`);
  }
}

function newId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function loadRecords() {
  return {
    expenses: readList(EXPENSES_KEY, isExpense, 'expense'),
    bills: readList(BILLS_KEY, isBill, 'bill'),
  };
}

export function addExpense(values) {
  const expenses = readList(EXPENSES_KEY, isExpense, 'expense');
  const expense = {
    _id: newId(),
    title: values.title.trim(),
    amount: Number(values.amount),
    category: values.category,
    createdAt: new Date().toISOString(),
  };

  if (!expense.title || !Number.isFinite(expense.amount) || expense.amount <= 0 || !CATEGORIES.includes(expense.category)) {
    throw new Error('Enter a valid expense name, amount, and category.');
  }

  const nextExpenses = [expense, ...expenses];
  writeList(EXPENSES_KEY, nextExpenses, 'expense');
  return expense;
}

export function removeExpense(id) {
  const expenses = readList(EXPENSES_KEY, isExpense, 'expense');
  const nextExpenses = expenses.filter((expense) => expense._id !== id);
  if (nextExpenses.length === expenses.length) {
    throw new Error('This expense is no longer in browser storage.');
  }
  writeList(EXPENSES_KEY, nextExpenses, 'expense');
  return nextExpenses;
}

export function addBill(values) {
  const bills = readList(BILLS_KEY, isBill, 'bill');
  const bill = {
    ...values,
    _id: newId(),
    shipments: values.shipments.map((shipment) => ({
      date: shipment.date,
      vehicleNumber: shipment.vehicleNumber.trim(),
      challanNumber: shipment.challanNumber.trim(),
      destination: shipment.destination.trim(),
      weight: Number(shipment.weight),
      rate: Number(shipment.rate),
    })),
    gst: Number(values.gst) || 0,
    advance: Number(values.advance) || 0,
    createdAt: new Date().toISOString(),
  };

  if (
    !bill.company.trim() ||
    !bill.material.trim() ||
    !bill.loadingPoint.trim() ||
    !bill.invoiceNumber.trim() ||
    bill.shipments.length === 0 ||
    !bill.shipments.every(isShipment) ||
    !Number.isFinite(bill.gst) ||
    bill.gst < 0 ||
    !Number.isFinite(bill.advance) ||
    bill.advance < 0
  ) {
    throw new Error('Complete the bill details and enter valid shipment, GST, and advance values.');
  }

  const nextBills = [bill, ...bills];
  writeList(BILLS_KEY, nextBills, 'bill');
  return bill;
}
