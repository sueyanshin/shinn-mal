/**
 * Storage layer for saving and managing bills by date.
 * Accepts an optional Storage-like object for clean testing in Node.
 */

export const STORAGE_KEY = 'shinn_ml_bills_v1';

function getDefaultStorage() {
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

/**
 * Generate a unique ID for a saved bill record.
 * @returns {string}
 */
export function createBillId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `bill_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Load all saved bills sorted newest date first, then newest updatedAt first.
 * @param {Storage|null} storage
 * @returns {Array<object>}
 */
export function loadBills(storage = getDefaultStorage()) {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortBills(parsed);
  } catch {
    return [];
  }
}

/**
 * Persist bills array to storage.
 * @param {Array<object>} bills
 * @param {Storage|null} storage
 */
function persistBills(bills, storage = getDefaultStorage()) {
  if (!storage) return;
  storage.setItem(STORAGE_KEY, JSON.stringify(bills));
}

/**
 * Sort bills descending by date (YYYY-MM-DD), then updatedAt descending.
 * @param {Array<object>} bills
 * @returns {Array<object>}
 */
export function sortBills(bills) {
  return [...bills].sort((a, b) => {
    const dateCompare = String(b.date || '').localeCompare(String(a.date || ''));
    if (dateCompare !== 0) return dateCompare;
    return Number(b.updatedAt || b.createdAt || 0) - Number(a.updatedAt || a.createdAt || 0);
  });
}

/**
 * Save or update a bill entry by date.
 * @param {object} billData
 * @param {Storage|null} storage
 * @returns {Array<object>} Updated sorted bills list
 */
export function saveBill(billData, storage = getDefaultStorage()) {
  const bills = loadBills(storage);
  const now = Date.now();
  const id = billData.id || createBillId();
  const existingIndex = bills.findIndex((b) => b.id === id);

  const record = {
    id,
    date: billData.date,
    title: typeof billData.title === 'string' ? billData.title.trim() : '',
    currency: billData.currency || 'MMK',
    peopleCount: Number(billData.peopleCount) || 0,
    people: Array.isArray(billData.people) ? billData.people : [],
    items: Array.isArray(billData.items) ? billData.items : [],
    total: Number(billData.total) || 0,
    perPerson: Number(billData.perPerson) || 0,
    transfers: Array.isArray(billData.transfers) ? billData.transfers : [],
    settled: Boolean(billData.settled),
    createdAt: existingIndex >= 0 ? bills[existingIndex].createdAt : now,
    updatedAt: now,
  };

  if (existingIndex >= 0) {
    bills[existingIndex] = record;
  } else {
    bills.push(record);
  }

  const sorted = sortBills(bills);
  persistBills(sorted, storage);
  return sorted;
}

/**
 * Delete a saved bill by ID.
 * @param {string} id
 * @param {Storage|null} storage
 * @returns {Array<object>}
 */
export function deleteBill(id, storage = getDefaultStorage()) {
  const bills = loadBills(storage).filter((b) => b.id !== id);
  persistBills(bills, storage);
  return bills;
}

/**
 * Toggle settled state of a saved bill.
 * @param {string} id
 * @param {Storage|null} storage
 * @returns {Array<object>}
 */
export function toggleBillSettled(id, storage = getDefaultStorage()) {
  const bills = loadBills(storage).map((b) =>
    b.id === id ? { ...b, settled: !b.settled, updatedAt: Date.now() } : b,
  );
  persistBills(bills, storage);
  return bills;
}

/**
 * Group bills by date string (YYYY-MM-DD), preserving descending date order.
 * Also supports optional date filter and search query (matches title or person name).
 * @param {Array<object>} bills
 * @param {{ date?: string, query?: string }} filters
 * @returns {Array<{ date: string, bills: Array<object>, dayTotal: number }>}
 */
export function groupBillsByDate(bills, filters = {}) {
  const { date = '', query = '' } = filters;
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = sortBills(bills).filter((bill) => {
    if (date && bill.date !== date) return false;
    if (!normalizedQuery) return true;
    const titleMatch = (bill.title || '').toLowerCase().includes(normalizedQuery);
    const peopleMatch = Array.isArray(bill.people)
      ? bill.people.some((p) => (p.name || '').toLowerCase().includes(normalizedQuery))
      : false;
    const itemsMatch = Array.isArray(bill.items)
      ? bill.items.some((it) => (it.label || '').toLowerCase().includes(normalizedQuery))
      : false;
    return titleMatch || peopleMatch || itemsMatch;
  });

  const groupsMap = new Map();
  for (const bill of filtered) {
    const key = bill.date || 'Unknown';
    if (!groupsMap.has(key)) {
      groupsMap.set(key, { date: key, bills: [], dayTotal: 0 });
    }
    const group = groupsMap.get(key);
    group.bills.push(bill);
    group.dayTotal += Number(bill.total) || 0;
  }

  return Array.from(groupsMap.values());
}
