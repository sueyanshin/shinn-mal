/**
 * Pure calculation utilities for Shinn-Ml bill splitting.
 *
 * Core formula:
 * 1. Sum what each person paid -> total
 * 2. Divide total by people count -> perPersonShare
 * 3. Subtract each person's paid amount from share (and vice versa):
 *    - balance = paid - share  (> 0 means gets money back, < 0 means needs to pay)
 */

export const CURRENCIES = {
  MMK: { code: 'MMK', symbol: 'Ks', decimals: 0, presets: [500, 1000, 5000, 10000, 50000] },
  THB: { code: 'THB', symbol: '฿', decimals: 2, presets: [20, 50, 100, 500, 1000] },
  USD: { code: 'USD', symbol: '$', decimals: 2, presets: [5, 10, 20, 50, 100] },
  SGD: { code: 'SGD', symbol: 'S$', decimals: 2, presets: [5, 10, 20, 50, 100] },
};

/**
 * Round a numeric value to the requested decimal precision.
 * @param {number} value
 * @param {number} decimals
 * @returns {number}
 */
export function roundTo(value, decimals = 0) {
  const factor = 10 ** decimals;
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Compute total paid amount for a person from their item list or direct amount.
 * @param {{ items?: Array<{ amount: number|string }>, amount?: number|string }} person
 * @returns {number}
 */
export function getPersonPaidTotal(person) {
  if (Array.isArray(person.items) && person.items.length > 0) {
    return person.items.reduce((sum, item) => {
      const val = Number(item.amount);
      return sum + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);
  }
  const direct = Number(person.amount);
  return Number.isFinite(direct) && direct > 0 ? direct : 0;
}

/**
 * Compute normalized purchased items for a person from either flat items or legacy per-person items.
 * @param {{ id?: string|number, items?: Array<{ label?: string, amount: number|string }>, amount?: number|string }} person
 * @param {Array<{ id?: string, paidById?: string|number, label?: string, amount: number|string }>|null} flatItems
 * @param {number} decimals
 * @returns {Array<{ label: string, amount: number }>}
 */
export function getPersonItems(person, flatItems = null, decimals = 0) {
  if (Array.isArray(flatItems)) {
    const pid = String(person.id ?? '');
    return flatItems
      .filter((it) => String(it.paidById ?? '') === pid)
      .map((it) => ({
        label: typeof it.label === 'string' ? it.label.trim() : '',
        amount: roundTo(Number.isFinite(Number(it.amount)) && Number(it.amount) > 0 ? Number(it.amount) : 0, decimals),
      }))
      .filter((it) => it.amount > 0 || it.label.length > 0);
  }

  if (Array.isArray(person.items) && person.items.length > 0) {
    return person.items
      .map((it) => ({
        label: typeof it.label === 'string' ? it.label.trim() : '',
        amount: roundTo(Number.isFinite(Number(it.amount)) && Number(it.amount) > 0 ? Number(it.amount) : 0, decimals),
      }))
      .filter((it) => it.amount > 0 || it.label.length > 0);
  }

  const direct = Number(person.amount);
  if (Number.isFinite(direct) && direct > 0) {
    return [{ label: '', amount: roundTo(direct, decimals) }];
  }
  return [];
}

/**
 * Calculate equal-split results and minimal settlement transfers.
 * Supports both itemized flat lists (`options.items`) and per-person `items`/`amount`.
 *
 * @param {Array<{ id: string, name?: string, amount?: number, items?: Array<{ label?: string, amount: number }> }>} people
 * @param {{ decimals?: number, defaultNamePrefix?: string, items?: Array<{ id?: string, paidById: string, label?: string, amount: number|string }> }} options
 * @returns {{
 *   peopleCount: number,
 *   total: number,
 *   perPerson: number,
 *   breakdown: Array<{
 *     id: string,
 *     index: number,
 *     displayName: string,
 *     hasCustomName: boolean,
 *     items: Array<{ label: string, amount: number }>,
 *     paid: number,
 *     share: number,
 *     balance: number,
 *     owes: number,
 *     receives: number,
 *     status: 'receive' | 'pay' | 'settled'
 *   }>,
 *   transfers: Array<{ fromId: string, fromName: string, toId: string, toName: string, amount: number }>
 * }}
 */
export function calculateSplit(people, options = {}) {
  const { decimals = 0, defaultNamePrefix = 'Person', items = null } = options;
  const safePeople = Array.isArray(people) ? people : [];
  const peopleCount = safePeople.length;

  if (peopleCount === 0) {
    return {
      peopleCount: 0,
      total: 0,
      perPerson: 0,
      breakdown: [],
      transfers: [],
    };
  }

  const personItemsList = safePeople.map((p) => getPersonItems(p, items, decimals));
  const paidValues = personItemsList.map((list) =>
    roundTo(
      list.reduce((sum, it) => sum + (it.amount > 0 ? it.amount : 0), 0),
      decimals,
    ),
  );
  const total = roundTo(
    paidValues.reduce((acc, v) => acc + v, 0),
    decimals,
  );
  const rawPerPerson = total / peopleCount;
  const perPerson = roundTo(rawPerPerson, decimals);

  // Threshold below which rounding noise is treated as settled
  const epsilon = decimals === 0 ? 0.5 : 0.5 * 10 ** -decimals;

  const breakdown = safePeople.map((person, idx) => {
    const trimmedName = typeof person.name === 'string' ? person.name.trim() : '';
    const hasCustomName = trimmedName.length > 0;
    const displayName = hasCustomName ? trimmedName : `${defaultNamePrefix} ${idx + 1}`;
    const paid = paidValues[idx];
    // balance = paid - share: positive means person overpaid (gets back), negative means owes
    const rawBalance = paid - rawPerPerson;
    const balance = roundTo(rawBalance, decimals);

    let status = 'settled';
    if (balance > epsilon) {
      status = 'receive';
    } else if (balance < -epsilon) {
      status = 'pay';
    }

    return {
      id: String(person.id ?? idx + 1),
      index: idx,
      displayName,
      hasCustomName,
      items: personItemsList[idx],
      paid,
      share: perPerson,
      balance: status === 'settled' ? 0 : balance,
      owes: status === 'pay' ? roundTo(-rawBalance, decimals) : 0,
      receives: status === 'receive' ? roundTo(rawBalance, decimals) : 0,
      status,
    };
  });

  const transfers = computeSettlements(breakdown, decimals);

  return {
    peopleCount,
    total,
    perPerson,
    breakdown,
    transfers,
  };
}

/**
 * Greedy minimal-transfer algorithm matching largest debtors with largest creditors.
 * Uses unrounded residual balance semantics from breakdown.
 *
 * @param {Array<{ id: string, displayName: string, balance: number }>} breakdown
 * @param {number} decimals
 * @returns {Array<{ fromId: string, fromName: string, toId: string, toName: string, amount: number }>}
 */
export function computeSettlements(breakdown, decimals = 0) {
  const minUnit = decimals === 0 ? 1 : 10 ** -decimals;
  const epsilon = minUnit / 2;

  const creditors = breakdown
    .filter((b) => b.balance > epsilon)
    .map((b) => ({ id: b.id, name: b.displayName, remaining: b.balance }))
    .sort((a, b) => b.remaining - a.remaining);

  const debtors = breakdown
    .filter((b) => b.balance < -epsilon)
    .map((b) => ({ id: b.id, name: b.displayName, remaining: -b.balance }))
    .sort((a, b) => b.remaining - a.remaining);

  const transfers = [];
  let ci = 0;
  let di = 0;

  while (ci < creditors.length && di < debtors.length) {
    const creditor = creditors[ci];
    const debtor = debtors[di];
    const transferAmount = roundTo(Math.min(creditor.remaining, debtor.remaining), decimals);

    if (transferAmount >= minUnit - 1e-9) {
      transfers.push({
        fromId: debtor.id,
        fromName: debtor.name,
        toId: creditor.id,
        toName: creditor.name,
        amount: transferAmount,
      });
    }

    creditor.remaining = roundTo(creditor.remaining - transferAmount, decimals);
    debtor.remaining = roundTo(debtor.remaining - transferAmount, decimals);

    if (creditor.remaining <= epsilon) ci += 1;
    if (debtor.remaining <= epsilon) di += 1;
  }

  return transfers;
}
