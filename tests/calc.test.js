import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateSplit, getPersonPaidTotal, roundTo } from '../js/calc.js';
import {
  saveBill,
  loadBills,
  deleteBill,
  toggleBillSettled,
  groupBillsByDate,
} from '../js/storage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

test('calculateSplit splits 3 friends paid amounts equally and computes balances', () => {
  const people = [
    { id: '1', name: 'Aung', items: [{ amount: 15000 }] },
    { id: '2', name: '', items: [{ amount: 10000 }] },
    { id: '3', name: 'Kyaw', items: [{ amount: 5000 }] },
  ];

  const result = calculateSplit(people, { decimals: 0, defaultNamePrefix: 'Person' });

  assert.equal(result.peopleCount, 3);
  assert.equal(result.total, 30000);
  assert.equal(result.perPerson, 10000);

  // Aung paid 15000 vs share 10000 -> gets back 5000
  assert.equal(result.breakdown[0].displayName, 'Aung');
  assert.equal(result.breakdown[0].status, 'receive');
  assert.equal(result.breakdown[0].receives, 5000);

  // Person 2 (optional name omitted) paid 10000 -> settled
  assert.equal(result.breakdown[1].displayName, 'Person 2');
  assert.equal(result.breakdown[1].status, 'settled');
  assert.equal(result.breakdown[1].balance, 0);

  // Kyaw paid 5000 vs share 10000 -> owes 5000
  assert.equal(result.breakdown[2].status, 'pay');
  assert.equal(result.breakdown[2].owes, 5000);

  assert.deepEqual(result.transfers, [
    { fromId: '3', fromName: 'Kyaw', toId: '1', toName: 'Aung', amount: 5000 },
  ]);
});

test('calculateSplit aggregates multiple items per person and produces minimal transfers', () => {
  const people = [
    { id: 'a', name: 'Su', items: [{ label: 'Food', amount: 24000 }, { label: 'Drinks', amount: 6000 }] },
    { id: 'b', name: 'Min', items: [{ amount: 0 }] },
    { id: 'c', name: 'Hla', items: [{ amount: 0 }] },
  ];

  assert.equal(getPersonPaidTotal(people[0]), 30000);
  const result = calculateSplit(people, { decimals: 0 });

  assert.equal(result.total, 30000);
  assert.equal(result.perPerson, 10000);
  assert.equal(result.transfers.length, 2);
  assert.equal(result.transfers[0].toName, 'Su');
  assert.equal(result.transfers[0].amount, 10000);
  assert.equal(result.transfers[1].toName, 'Su');
  assert.equal(result.transfers[1].amount, 10000);
});

test('calculateSplit handles 2-decimal currencies accurately', () => {
  const people = [
    { id: '1', name: 'Alice', amount: 45.5 },
    { id: '2', name: 'Bob', amount: 14.5 },
  ];

  const result = calculateSplit(people, { decimals: 2 });
  assert.equal(result.total, 60);
  assert.equal(result.perPerson, 30);
  assert.equal(roundTo(result.breakdown[0].receives, 2), 15.5);
  assert.equal(roundTo(result.breakdown[1].owes, 2), 15.5);
  assert.deepEqual(result.transfers, [
    { fromId: '2', fromName: 'Bob', toId: '1', toName: 'Alice', amount: 15.5 },
  ]);
});

test('storage saves, updates, toggles settled, filters by date, and deletes bills', () => {
  const storage = createMemoryStorage();

  saveBill(
    {
      id: 'bill-1',
      date: '2026-11-26',
      title: 'Coffee',
      currency: 'MMK',
      peopleCount: 3,
      people: [{ id: '1', name: 'Aung', items: [{ amount: 9000 }] }],
      total: 9000,
      perPerson: 3000,
      transfers: [],
    },
    storage,
  );

  saveBill(
    {
      id: 'bill-2',
      date: '2026-11-27',
      title: 'Hotpot Dinner',
      currency: 'MMK',
      peopleCount: 3,
      people: [{ id: '1', name: 'Su', items: [{ amount: 30000 }] }],
      total: 30000,
      perPerson: 10000,
      transfers: [],
    },
    storage,
  );

  let bills = loadBills(storage);
  assert.equal(bills.length, 2);
  // Newest date first
  assert.equal(bills[0].id, 'bill-2');

  // Group by date
  const allGroups = groupBillsByDate(bills);
  assert.equal(allGroups.length, 2);
  assert.equal(allGroups[0].date, '2026-11-27');
  assert.equal(allGroups[0].dayTotal, 30000);

  // Filter by specific date
  const nov26Only = groupBillsByDate(bills, { date: '2026-11-26' });
  assert.equal(nov26Only.length, 1);
  assert.equal(nov26Only[0].bills[0].title, 'Coffee');

  // Search by person name
  const searchSu = groupBillsByDate(bills, { query: 'su' });
  assert.equal(searchSu.length, 1);
  assert.equal(searchSu[0].bills[0].id, 'bill-2');

  // Toggle settled
  bills = toggleBillSettled('bill-2', storage);
  assert.equal(bills.find((b) => b.id === 'bill-2').settled, true);

  // Delete
  bills = deleteBill('bill-1', storage);
  assert.equal(bills.length, 1);
});

test('calculateSplit handles itemized expenses across multiple entries per user', () => {
  const people = [
    { id: 'u1', name: '' },
    { id: 'u2', name: '' },
    { id: 'u3', name: '' },
  ];
  const items = [
    { id: 'i1', paidById: 'u1', label: 'shampoo', amount: 1000 },
    { id: 'i2', paidById: 'u2', label: 'breakfast', amount: 12000 },
    { id: 'i3', paidById: 'u1', label: 'egg', amount: 3000 },
  ];

  const result = calculateSplit(people, {
    decimals: 0,
    defaultNamePrefix: 'User',
    items,
  });

  // Total = 1000 + 12000 + 3000 = 16000; 16000 / 3 = 5333
  assert.equal(result.total, 16000);
  assert.equal(result.perPerson, 5333);

  // User 1 paid 4000 (shampoo 1000 + egg 3000)
  assert.equal(result.breakdown[0].displayName, 'User 1');
  assert.equal(result.breakdown[0].paid, 4000);
  assert.deepEqual(result.breakdown[0].items, [
    { label: 'shampoo', amount: 1000 },
    { label: 'egg', amount: 3000 },
  ]);
  assert.equal(result.breakdown[0].status, 'pay');
  assert.equal(result.breakdown[0].owes, 1333);

  // User 2 paid 12000 (breakfast 12000)
  assert.equal(result.breakdown[1].displayName, 'User 2');
  assert.equal(result.breakdown[1].paid, 12000);
  assert.equal(result.breakdown[1].status, 'receive');
  assert.equal(result.breakdown[1].receives, 6667);

  // User 3 paid 0
  assert.equal(result.breakdown[2].displayName, 'User 3');
  assert.equal(result.breakdown[2].paid, 0);
  assert.equal(result.breakdown[2].status, 'pay');
  assert.equal(result.breakdown[2].owes, 5333);

  // Transfers: User 3 pays 5333 -> User 2, User 1 pays 1333 -> User 2
  assert.deepEqual(result.transfers, [
    { fromId: 'u3', fromName: 'User 3', toId: 'u2', toName: 'User 2', amount: 5333 },
    { fromId: 'u1', fromName: 'User 1', toId: 'u2', toName: 'User 2', amount: 1333 },
  ]);
});

test('storage persists flat items and allows searching by item label', () => {
  const storage = createMemoryStorage();
  saveBill(
    {
      id: 'bill-items-1',
      date: '2026-11-27',
      title: 'Morning Market',
      currency: 'MMK',
      peopleCount: 3,
      people: [
        { id: 'u1', name: 'User 1' },
        { id: 'u2', name: 'User 2' },
        { id: 'u3', name: 'User 3' },
      ],
      items: [
        { id: 'i1', paidById: 'u1', label: 'shampoo', amount: 1000 },
        { id: 'i2', paidById: 'u2', label: 'breakfast', amount: 12000 },
        { id: 'i3', paidById: 'u1', label: 'egg', amount: 3000 },
      ],
      total: 16000,
      perPerson: 5333,
      transfers: [],
    },
    storage,
  );

  const bills = loadBills(storage);
  assert.equal(bills[0].items.length, 3);
  const foundByShampoo = groupBillsByDate(bills, { query: 'shampoo' });
  assert.equal(foundByShampoo.length, 1);
  assert.equal(foundByShampoo[0].bills[0].id, 'bill-items-1');
});

