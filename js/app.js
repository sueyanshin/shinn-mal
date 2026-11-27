import { CURRENCIES, calculateSplit, roundTo } from './calc.js';
import { TRANSLATIONS, formatMoney, formatDateLabel, getTodayDateString } from './i18n.js';
import { loadBills, saveBill, deleteBill, toggleBillSettled, groupBillsByDate } from './storage.js';

const MIN_PEOPLE = 2;
const MAX_PEOPLE = 50;

function createPerson(index) {
  return {
    id: `p_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    name: '',
  };
}

function createInitialPeople(count = 3) {
  return Array.from({ length: count }, (_, idx) => createPerson(idx + 1));
}

function createExpenseItem(paidById, label = '', amount = '') {
  return {
    id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    paidById: String(paidById),
    label,
    amount,
  };
}

function createInitialItems(people) {
  if (!people.length) return [];
  return [
    createExpenseItem(people[0].id),
    createExpenseItem(people[Math.min(1, people.length - 1)].id),
    createExpenseItem(people[0].id),
  ];
}

const initialPeople = createInitialPeople(3);

const state = {
  lang: 'my',
  currency: 'MMK',
  entryMode: 'item', // 'item' | 'person'
  peopleCount: 3,
  people: initialPeople,
  items: createInitialItems(initialPeople),
  date: getTodayDateString(),
  title: '',
  editingBillId: null,
  filterDate: '',
  searchQuery: '',
  bills: loadBills(),
};

const els = {
  brandTitle: document.getElementById('brandTitle'),
  brandSubtitle: document.getElementById('brandSubtitle'),
  currencyLabel: document.getElementById('currencyLabel'),
  currencySelect: document.getElementById('currencySelect'),
  langBtns: document.querySelectorAll('.lang-btn'),
  editingBanner: document.getElementById('editingBanner'),
  editingBannerText: document.getElementById('editingBannerText'),
  cancelEditBtn: document.getElementById('cancelEditBtn'),
  step1Badge: document.getElementById('step1Badge'),
  step1Title: document.getElementById('step1Title'),
  step1Hint: document.getElementById('step1Hint'),
  resetAllBtn: document.getElementById('resetAllBtn'),
  presetCounts: document.getElementById('presetCounts'),
  decreasePeopleBtn: document.getElementById('decreasePeopleBtn'),
  increasePeopleBtn: document.getElementById('increasePeopleBtn'),
  peopleCountInput: document.getElementById('peopleCountInput'),
  peopleUnitLabel: document.getElementById('peopleUnitLabel'),
  namesOptionalTitle: document.getElementById('namesOptionalTitle'),
  peopleNamesGrid: document.getElementById('peopleNamesGrid'),
  step2Badge: document.getElementById('step2Badge'),
  step2Title: document.getElementById('step2Title'),
  step2Hint: document.getElementById('step2Hint'),
  modeByItemBtn: document.getElementById('modeByItemBtn'),
  modeByPersonBtn: document.getElementById('modeByPersonBtn'),
  itemsLedger: document.getElementById('itemsLedger'),
  peopleList: document.getElementById('peopleList'),
  addGlobalItemBtn: document.getElementById('addGlobalItemBtn'),
  step3Badge: document.getElementById('step3Badge'),
  step3Title: document.getElementById('step3Title'),
  copySummaryBtn: document.getElementById('copySummaryBtn'),
  totalSpentLabel: document.getElementById('totalSpentLabel'),
  totalSpentValue: document.getElementById('totalSpentValue'),
  perPersonLabel: document.getElementById('perPersonLabel'),
  perPersonValue: document.getElementById('perPersonValue'),
  formulaHintPrefix: document.getElementById('formulaHintPrefix'),
  formulaText: document.getElementById('formulaText'),
  personBreakdownTitle: document.getElementById('personBreakdownTitle'),
  breakdownList: document.getElementById('breakdownList'),
  transfersTitle: document.getElementById('transfersTitle'),
  transfersList: document.getElementById('transfersList'),
  saveBillForm: document.getElementById('saveBillForm'),
  saveSectionTitle: document.getElementById('saveSectionTitle'),
  dateLabel: document.getElementById('dateLabel'),
  billDateInput: document.getElementById('billDateInput'),
  titleLabel: document.getElementById('titleLabel'),
  billTitleInput: document.getElementById('billTitleInput'),
  saveBillBtn: document.getElementById('saveBillBtn'),
  historyTitle: document.getElementById('historyTitle'),
  filterDateLabel: document.getElementById('filterDateLabel'),
  filterDateInput: document.getElementById('filterDateInput'),
  clearDateFilterBtn: document.getElementById('clearDateFilterBtn'),
  searchHistoryInput: document.getElementById('searchHistoryInput'),
  historyContainer: document.getElementById('historyContainer'),
  toast: document.getElementById('toast'),
};

let toastTimer = null;

function t(key) {
  return TRANSLATIONS[state.lang][key] ?? key;
}

function getCurrency() {
  return CURRENCIES[state.currency] || CURRENCIES.MMK;
}

function getPersonDisplayName(person, idx) {
  const trimmed = typeof person.name === 'string' ? person.name.trim() : '';
  return trimmed.length > 0 ? trimmed : `${t('defaultPersonPrefix')} ${idx + 1}`;
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 2400);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getPersonPaidAmount(personId) {
  const currency = getCurrency();
  const sum = state.items.reduce((acc, it) => {
    if (String(it.paidById) !== String(personId)) return acc;
    const val = Number(it.amount);
    return acc + (Number.isFinite(val) && val > 0 ? val : 0);
  }, 0);
  return roundTo(sum, currency.decimals);
}

function setPeopleCount(nextCount) {
  const clamped = Math.max(MIN_PEOPLE, Math.min(MAX_PEOPLE, Number(nextCount) || MIN_PEOPLE));
  state.peopleCount = clamped;

  if (state.people.length < clamped) {
    for (let i = state.people.length; i < clamped; i += 1) {
      state.people.push(createPerson(i + 1));
    }
  } else if (state.people.length > clamped) {
    state.people = state.people.slice(0, clamped);
    const validIds = new Set(state.people.map((p) => String(p.id)));
    const fallbackId = String(state.people[0].id);
    state.items = state.items
      .filter((it) => {
        if (validIds.has(String(it.paidById))) return true;
        // Keep non-empty items by reassigning to User 1; drop blank rows of removed people
        const hasContent = (Number(it.amount) || 0) > 0 || (it.label || '').trim().length > 0;
        return hasContent;
      })
      .map((it) => (validIds.has(String(it.paidById)) ? it : { ...it, paidById: fallbackId }));

    if (state.items.length === 0) {
      state.items = [createExpenseItem(fallbackId)];
    }
  }

  syncCountControls();
  renderPeopleNamesGrid();
  renderEntryView();
  renderResults();
}

function syncCountControls() {
  els.peopleCountInput.value = String(state.peopleCount);
  els.presetCounts.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.count) === state.peopleCount);
  });
}

function applyTranslations() {
  document.documentElement.lang = state.lang;
  els.brandTitle.innerHTML =
    state.lang === 'my'
      ? 'ရှင်းမယ် <span class="brand-en">Shinn-Ml</span>'
      : 'Shinn-Ml <span class="brand-en">ရှင်းမယ်</span>';
  els.brandSubtitle.textContent = t('appSubtitle');
  els.currencyLabel.textContent = t('currencyLabel');
  els.editingBannerText.textContent = t('editingBanner');
  els.cancelEditBtn.textContent = t('cancelEditBtn');
  els.step1Badge.textContent = t('step1Badge');
  els.step1Title.textContent = t('step1Title');
  els.step1Hint.textContent = t('step1Hint');
  els.resetAllBtn.textContent = t('resetAll');
  els.peopleUnitLabel.textContent = t('peopleUnit');
  els.namesOptionalTitle.textContent = t('namesOptionalTitle');
  els.step2Badge.textContent = t('step2Badge');
  els.step2Title.textContent = t('step2Title');
  els.step2Hint.textContent = t('step2Hint');
  els.modeByItemBtn.textContent = t('viewByItem');
  els.modeByPersonBtn.textContent = t('viewByPerson');
  els.addGlobalItemBtn.textContent = t('addRowBtn');
  els.step3Badge.textContent = t('step3Badge');
  els.step3Title.textContent = t('step3Title');
  els.copySummaryBtn.textContent = t('copySummary');
  els.totalSpentLabel.textContent = t('totalSpentLabel');
  els.perPersonLabel.textContent = t('perPersonLabel');
  els.formulaHintPrefix.textContent = t('formulaHintPrefix');
  els.personBreakdownTitle.textContent = t('personBreakdownTitle');
  els.transfersTitle.textContent = t('transfersTitle');
  els.saveSectionTitle.textContent = t('saveSectionTitle');
  els.dateLabel.textContent = t('dateLabel');
  els.titleLabel.textContent = t('titleLabel');
  els.billTitleInput.placeholder = t('titlePlaceholder');
  els.saveBillBtn.textContent = state.editingBillId ? t('updateBtn') : t('saveBtn');
  els.historyTitle.textContent = t('historyTitle');
  els.filterDateLabel.textContent = t('filterDateLabel');
  els.clearDateFilterBtn.textContent = t('allDatesBtn');
  els.searchHistoryInput.placeholder = t('searchPlaceholder');

  els.langBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === state.lang);
  });
}

function renderPeopleNamesGrid() {
  const currency = getCurrency();
  const prefix = t('defaultPersonPrefix');

  els.peopleNamesGrid.innerHTML = state.people
    .map((person, idx) => {
      const paid = getPersonPaidAmount(person.id);
      return `
        <div class="person-name-chip">
          <span class="person-avatar-sm">${idx + 1}</span>
          <input
            type="text"
            class="person-chip-input"
            data-action="person-name"
            data-person-index="${idx}"
            value="${escapeHtml(person.name)}"
            placeholder="${escapeHtml(`${prefix} ${idx + 1}`)}"
            maxlength="40"
            aria-label="${escapeHtml(`${prefix} ${idx + 1} ${t('namePlaceholder')}`)}"
          />
          <span class="person-chip-total tabular-nums" id="nameChipTotal_${idx}">
            ${escapeHtml(formatMoney(paid, currency))}
          </span>
        </div>
      `;
    })
    .join('');
}

function syncBuyerSelectLabels() {
  const selects = els.itemsLedger.querySelectorAll('.buyer-select');
  selects.forEach((select) => {
    const selectedVal = select.value;
    Array.from(select.options).forEach((opt, idx) => {
      if (state.people[idx]) {
        opt.textContent = getPersonDisplayName(state.people[idx], idx);
      }
    });
    select.value = selectedVal;
  });

  if (state.entryMode === 'person') {
    state.people.forEach((person, idx) => {
      const nameEl = document.getElementById(`personCardDisplayName_${idx}`);
      if (nameEl) {
        nameEl.textContent = getPersonDisplayName(person, idx);
      }
    });
  }
}

function syncPersonSubtotals() {
  const currency = getCurrency();
  state.people.forEach((person, idx) => {
    const paid = getPersonPaidAmount(person.id);
    const formatted = formatMoney(paid, currency);
    const chipTotal = document.getElementById(`nameChipTotal_${idx}`);
    if (chipTotal) chipTotal.textContent = formatted;
    const cardTotal = document.getElementById(`personTotal_${idx}`);
    if (cardTotal) cardTotal.textContent = formatted;
  });
}

function renderEntryView() {
  const isItemMode = state.entryMode === 'item';
  els.modeByItemBtn.classList.toggle('active', isItemMode);
  els.modeByPersonBtn.classList.toggle('active', !isItemMode);
  els.itemsLedger.classList.toggle('hidden', !isItemMode);
  els.peopleList.classList.toggle('hidden', isItemMode);
  els.addGlobalItemBtn.classList.toggle('hidden', !isItemMode);

  if (isItemMode) {
    renderItemsLedger();
  } else {
    renderPeopleList();
  }
}

function renderItemsLedger() {
  const currency = getCurrency();

  els.itemsLedger.innerHTML = state.items
    .map((item, idx) => {
      const buyerOptions = state.people
        .map(
          (person, pIdx) => `
          <option value="${escapeHtml(person.id)}" ${String(person.id) === String(item.paidById) ? 'selected' : ''}>
            ${escapeHtml(getPersonDisplayName(person, pIdx))}
          </option>
        `,
        )
        .join('');

      const chipsHtml = currency.presets
        .map(
          (val) => `
          <button
            type="button"
            class="chip-btn tabular-nums"
            data-item-action="quick-add-item"
            data-item-id="${escapeHtml(item.id)}"
            data-amount="${val}"
          >+${val.toLocaleString('en-US')}</button>
        `,
        )
        .join('');

      const canRemove = state.items.length > 1;

      return `
        <div class="item-entry-card" data-item-id="${escapeHtml(item.id)}">
          <div class="item-entry-grid">
            <select
              class="buyer-select"
              data-item-action="change-buyer"
              data-item-id="${escapeHtml(item.id)}"
              aria-label="${escapeHtml(t('buyerColLabel'))}"
            >
              ${buyerOptions}
            </select>

            <input
              type="text"
              class="item-label-input"
              data-item-action="edit-label"
              data-item-id="${escapeHtml(item.id)}"
              value="${escapeHtml(item.label || '')}"
              placeholder="${escapeHtml(t('itemLabelPlaceholder'))}"
              maxlength="60"
              aria-label="${escapeHtml(t('itemColLabel'))}"
            />

            <div class="amount-input-group">
              <span class="currency-tag">${escapeHtml(currency.symbol)}</span>
              <input
                type="number"
                min="0"
                step="${currency.decimals === 0 ? '1' : '0.01'}"
                inputmode="decimal"
                class="person-amount-input tabular-nums"
                data-item-action="edit-amount"
                data-item-id="${escapeHtml(item.id)}"
                data-item-index="${idx}"
                value="${escapeHtml(item.amount)}"
                placeholder="0"
                aria-label="${escapeHtml(t('amountColLabel'))}"
              />
            </div>

            ${
              canRemove
                ? `<button
                    type="button"
                    class="remove-item-btn"
                    data-item-action="remove-item"
                    data-item-id="${escapeHtml(item.id)}"
                    title="${escapeHtml(t('removeItemTitle'))}"
                    aria-label="${escapeHtml(t('removeItemTitle'))}"
                  >×</button>`
                : '<span></span>'
            }
          </div>

          <div class="item-entry-chips">
            <div class="quick-chips">
              ${chipsHtml}
              <button
                type="button"
                class="chip-btn chip-clear"
                data-item-action="clear-item-amount"
                data-item-id="${escapeHtml(item.id)}"
              >${escapeHtml(t('clearAmount'))}</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderPeopleList() {
  const currency = getCurrency();

  els.peopleList.innerHTML = state.people
    .map((person, pIndex) => {
      const personItems = state.items.filter((it) => String(it.paidById) === String(person.id));
      const paidTotal = getPersonPaidAmount(person.id);

      const itemsHtml =
        personItems.length > 0
          ? personItems
              .map(
                (item) => `
              <div class="person-item-row">
                <input
                  type="text"
                  class="item-label-input"
                  data-item-action="edit-label"
                  data-item-id="${escapeHtml(item.id)}"
                  value="${escapeHtml(item.label || '')}"
                  placeholder="${escapeHtml(t('itemLabelPlaceholder'))}"
                  maxlength="60"
                />
                <div class="amount-input-group compact">
                  <span class="currency-tag">${escapeHtml(currency.symbol)}</span>
                  <input
                    type="number"
                    min="0"
                    step="${currency.decimals === 0 ? '1' : '0.01'}"
                    inputmode="decimal"
                    class="person-amount-input tabular-nums"
                    data-item-action="edit-amount"
                    data-item-id="${escapeHtml(item.id)}"
                    value="${escapeHtml(item.amount)}"
                    placeholder="0"
                  />
                </div>
                <button
                  type="button"
                  class="remove-item-btn"
                  data-item-action="remove-item"
                  data-item-id="${escapeHtml(item.id)}"
                  title="${escapeHtml(t('removeItemTitle'))}"
                  aria-label="${escapeHtml(t('removeItemTitle'))}"
                >×</button>
              </div>
            `,
              )
              .join('')
          : `<div class="empty-note">${escapeHtml(t('enterAmountsPrompt'))}</div>`;

      return `
        <div class="person-card" data-person-index="${pIndex}">
          <div class="person-top-row">
            <div class="person-avatar">${pIndex + 1}</div>
            <strong id="personCardDisplayName_${pIndex}" style="flex:1">${escapeHtml(getPersonDisplayName(person, pIndex))}</strong>
            <span class="person-total-badge tabular-nums" id="personTotal_${pIndex}">
              ${escapeHtml(formatMoney(paidTotal, currency))}
            </span>
          </div>

          <div class="person-items-list">
            ${itemsHtml}
          </div>

          <div class="person-actions-row">
            <button
              type="button"
              class="add-item-link"
              data-person-action="add-person-item"
              data-person-id="${escapeHtml(person.id)}"
            >${escapeHtml(t('addItemBtn'))}</button>
          </div>
        </div>
      `;
    })
    .join('');
}

function getSplitResult() {
  const currency = getCurrency();
  return calculateSplit(state.people, {
    decimals: currency.decimals,
    defaultNamePrefix: t('defaultPersonPrefix'),
    items: state.items,
  });
}

function renderResults() {
  const currency = getCurrency();
  const result = getSplitResult();

  els.totalSpentValue.textContent = formatMoney(result.total, currency);
  els.perPersonValue.textContent = formatMoney(result.perPerson, currency);
  els.formulaText.textContent = t('formulaText')
    .replace('{count}', String(result.peopleCount))
    .replace('{share}', formatMoney(result.perPerson, currency));

  // Breakdown per person (including their purchased items)
  els.breakdownList.innerHTML = result.breakdown
    .map((entry) => {
      let badgeClass = 'status-settled';
      let badgeText = t('settledBadge');

      if (entry.status === 'receive') {
        badgeClass = 'status-receive';
        badgeText = `${t('getBackBadge')} +${formatMoney(entry.receives, currency)}`;
      } else if (entry.status === 'pay') {
        badgeClass = 'status-pay';
        badgeText = `${t('needPayBadge')} ${formatMoney(entry.owes, currency)}`;
      }

      const itemPills =
        entry.items && entry.items.length > 0
          ? `<div class="breakdown-items-pills">
              ${entry.items
                .map((it) => {
                  const lbl = it.label || t('noItemLabelFallback');
                  return `<span class="breakdown-item-tag tabular-nums">${escapeHtml(lbl)}: ${escapeHtml(formatMoney(it.amount, currency))}</span>`;
                })
                .join('')}
            </div>`
          : '';

      return `
        <div class="breakdown-row">
          <div class="breakdown-info">
            <div class="breakdown-name">${escapeHtml(entry.displayName)}</div>
            <div class="breakdown-sub tabular-nums">
              ${escapeHtml(t('paidShort'))}: ${escapeHtml(formatMoney(entry.paid, currency))}
              · ${escapeHtml(t('shareShort'))}: ${escapeHtml(formatMoney(entry.share, currency))}
            </div>
            ${itemPills}
          </div>
          <span class="status-pill tabular-nums ${badgeClass}">${escapeHtml(badgeText)}</span>
        </div>
      `;
    })
    .join('');

  // Who pays whom
  if (result.total === 0) {
    els.transfersList.innerHTML = `<div class="empty-note">${escapeHtml(t('enterAmountsPrompt'))}</div>`;
  } else if (result.transfers.length === 0) {
    els.transfersList.innerHTML = `<div class="empty-note">${escapeHtml(t('allEvenText'))}</div>`;
  } else {
    els.transfersList.innerHTML = result.transfers
      .map(
        (tr) => `
        <div class="transfer-item">
          <div class="transfer-parties">
            <span class="transfer-from">${escapeHtml(tr.fromName)}</span>
            <span class="transfer-arrow">${escapeHtml(t('paysWord'))}</span>
            <span class="transfer-arrow">${escapeHtml(t('toWord'))}</span>
            <span class="transfer-to">${escapeHtml(tr.toName)}</span>
            ${t('payActionWord') ? `<span class="transfer-arrow">${escapeHtml(t('payActionWord'))}</span>` : ''}
          </div>
          <span class="transfer-amount tabular-nums">${escapeHtml(formatMoney(tr.amount, currency))}</span>
        </div>
      `,
      )
      .join('');
  }

  els.editingBanner.classList.toggle('hidden', !state.editingBillId);
  els.saveBillBtn.textContent = state.editingBillId ? t('updateBtn') : t('saveBtn');
}

function buildSummaryText(billOrCurrent) {
  const currency = CURRENCIES[billOrCurrent.currency] || getCurrency();
  const prefix = t('defaultPersonPrefix');
  const split = calculateSplit(billOrCurrent.people, {
    decimals: currency.decimals,
    defaultNamePrefix: prefix,
    items: Array.isArray(billOrCurrent.items) && billOrCurrent.items.length > 0 ? billOrCurrent.items : null,
  });

  const title = billOrCurrent.title ? ` (${billOrCurrent.title})` : '';
  const lines = [
    `🧾 ${t('appName')}${title} — ${billOrCurrent.date}`,
    `${t('totalSpentLabel')}: ${formatMoney(split.total, currency)}`,
    `${t('perPersonLabel')} (${split.peopleCount} ${t('peopleUnit')}): ${formatMoney(split.perPerson, currency)}`,
    '',
    ...split.breakdown.map((b) => {
      const status =
        b.status === 'receive'
          ? `${t('getBackBadge')} +${formatMoney(b.receives, currency)}`
          : b.status === 'pay'
            ? `${t('needPayBadge')} ${formatMoney(b.owes, currency)}`
            : t('settledBadge');
      const itemsText =
        b.items && b.items.length > 0
          ? ` (${b.items.map((it) => `${it.label || t('noItemLabelFallback')} ${formatMoney(it.amount, currency)}`).join(', ')})`
          : '';
      return `• ${b.displayName}: ${t('paidShort')} ${formatMoney(b.paid, currency)}${itemsText} → ${status}`;
    }),
  ];

  if (split.transfers.length > 0) {
    lines.push('', `💸 ${t('transfersTitle')}:`);
    for (const tr of split.transfers) {
      lines.push(`• ${tr.fromName} → ${tr.toName}: ${formatMoney(tr.amount, currency)}`);
    }
  }

  return lines.join('\n');
}

async function copyText(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  textarea.remove();
}

function renderHistory() {
  const groups = groupBillsByDate(state.bills, {
    date: state.filterDate,
    query: state.searchQuery,
  });

  if (groups.length === 0) {
    els.historyContainer.innerHTML = `
      <div class="empty-history">
        <strong>${escapeHtml(t('emptyHistoryTitle'))}</strong>
        <span>${escapeHtml(t('emptyHistoryHint'))}</span>
      </div>
    `;
    return;
  }

  els.historyContainer.innerHTML = groups
    .map((group) => {
      const firstCurrency = CURRENCIES[group.bills[0]?.currency] || CURRENCIES.MMK;
      const sameCurrency = group.bills.every((b) => b.currency === firstCurrency.code);
      const daySummary = sameCurrency
        ? `${t('dayTotalWord')}: ${formatMoney(group.dayTotal, firstCurrency)}`
        : `${group.bills.length} bills`;

      const billsHtml = group.bills
        .map((bill) => {
          const cur = CURRENCIES[bill.currency] || CURRENCIES.MMK;
          const title = bill.title || t('untitledBill');
          const namesPreview = Array.isArray(bill.people)
            ? bill.people
                .map((p, idx) => (p.name && p.name.trim() ? p.name.trim() : `${t('defaultPersonPrefix')} ${idx + 1}`))
                .join(', ')
            : '';

          const itemsCount = Array.isArray(bill.items)
            ? bill.items.filter((it) => (Number(it.amount) || 0) > 0 || (it.label || '').trim()).length
            : 0;

          return `
            <div class="history-bill-item ${bill.settled ? 'is-settled' : ''}">
              <div class="history-bill-main">
                <div class="history-bill-title-row">
                  <span class="history-bill-title">${escapeHtml(title)}</span>
                  <button
                    type="button"
                    class="settled-toggle-btn ${bill.settled ? 'done' : ''}"
                    data-history-action="toggle-settled"
                    data-bill-id="${escapeHtml(bill.id)}"
                  >${escapeHtml(bill.settled ? t('markSettled') : t('markUnsettled'))}</button>
                </div>
                <div class="history-bill-meta tabular-nums">
                  ${bill.peopleCount} ${escapeHtml(t('peopleWord'))}
                  ${itemsCount > 0 ? `· ${itemsCount} ${escapeHtml(t('itemsCountWord'))}` : ''}
                  · ${escapeHtml(t('totalSpentLabel'))}: <strong>${escapeHtml(formatMoney(bill.total, cur))}</strong>
                  · ${escapeHtml(t('perPersonLabel'))}: ${escapeHtml(formatMoney(bill.perPerson, cur))}
                  ${namesPreview ? `· ${escapeHtml(namesPreview)}` : ''}
                </div>
              </div>
              <div class="history-bill-actions">
                <button
                  type="button"
                  class="btn btn-ghost btn-sm"
                  data-history-action="copy"
                  data-bill-id="${escapeHtml(bill.id)}"
                >Copy</button>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-history-action="load"
                  data-bill-id="${escapeHtml(bill.id)}"
                >${escapeHtml(t('loadBillBtn'))}</button>
                <button
                  type="button"
                  class="btn btn-danger-ghost btn-sm"
                  data-history-action="delete"
                  data-bill-id="${escapeHtml(bill.id)}"
                >${escapeHtml(t('deleteBillBtn'))}</button>
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <div class="date-group">
          <div class="date-group-header">
            <span>📅 ${escapeHtml(formatDateLabel(group.date, state.lang))} (${escapeHtml(group.date)})</span>
            <span class="date-group-total tabular-nums">${escapeHtml(daySummary)}</span>
          </div>
          <div class="history-bill-list">${billsHtml}</div>
        </div>
      `;
    })
    .join('');
}

function resetCalculator(keepDate = true) {
  state.editingBillId = null;
  state.peopleCount = 3;
  state.people = createInitialPeople(3);
  state.items = createInitialItems(state.people);
  state.title = '';
  if (!keepDate) {
    state.date = getTodayDateString();
  }
  els.billDateInput.value = state.date;
  els.billTitleInput.value = '';
  syncCountControls();
  renderPeopleNamesGrid();
  renderEntryView();
  renderResults();
}

function handleItemInput(e) {
  const target = e.target;
  const action = target.dataset.itemAction;
  if (!action) return;

  const itemId = target.dataset.itemId;
  const item = state.items.find((it) => String(it.id) === String(itemId));
  if (!item) return;

  if (action === 'edit-label') {
    item.label = target.value;
    renderResults();
  } else if (action === 'edit-amount') {
    item.amount = target.value;
    syncPersonSubtotals();
    renderResults();
  } else if (action === 'change-buyer') {
    item.paidById = target.value;
    syncPersonSubtotals();
    renderResults();
  }
}

function handleItemClick(e) {
  const btn = e.target.closest('[data-item-action]');
  if (!btn || btn.tagName === 'INPUT' || btn.tagName === 'SELECT') return;

  const action = btn.dataset.itemAction;
  const itemId = btn.dataset.itemId;
  const itemIdx = state.items.findIndex((it) => String(it.id) === String(itemId));
  if (itemIdx < 0) return;

  if (action === 'quick-add-item') {
    const addVal = Number(btn.dataset.amount) || 0;
    const current = Number(state.items[itemIdx].amount) || 0;
    state.items[itemIdx].amount = String(roundTo(current + addVal, getCurrency().decimals));
    syncPersonSubtotals();
    renderEntryView();
    renderResults();
  } else if (action === 'clear-item-amount') {
    state.items[itemIdx].amount = '';
    syncPersonSubtotals();
    renderEntryView();
    renderResults();
  } else if (action === 'remove-item') {
    if (state.items.length > 1) {
      state.items.splice(itemIdx, 1);
    } else {
      state.items[0].label = '';
      state.items[0].amount = '';
    }
    syncPersonSubtotals();
    renderEntryView();
    renderResults();
  }
}

function attachEvents() {
  // Language switch
  els.langBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lang = btn.dataset.lang;
      applyTranslations();
      renderPeopleNamesGrid();
      renderEntryView();
      renderResults();
      renderHistory();
    });
  });

  // Currency switch
  els.currencySelect.addEventListener('change', (e) => {
    state.currency = e.target.value;
    renderPeopleNamesGrid();
    renderEntryView();
    renderResults();
  });

  // Step 1: Presets & stepper
  els.presetCounts.addEventListener('click', (e) => {
    const btn = e.target.closest('.preset-btn');
    if (!btn) return;
    setPeopleCount(Number(btn.dataset.count));
  });

  els.decreasePeopleBtn.addEventListener('click', () => {
    setPeopleCount(state.peopleCount - 1);
  });

  els.increasePeopleBtn.addEventListener('click', () => {
    setPeopleCount(state.peopleCount + 1);
  });

  els.peopleCountInput.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    if (Number.isFinite(val) && val >= MIN_PEOPLE && val <= MAX_PEOPLE) {
      setPeopleCount(val);
    }
  });

  els.peopleCountInput.addEventListener('blur', () => {
    setPeopleCount(els.peopleCountInput.value);
  });

  els.resetAllBtn.addEventListener('click', () => {
    resetCalculator(false);
  });

  els.cancelEditBtn.addEventListener('click', () => {
    resetCalculator(false);
  });

  // Optional names editing without re-rendering input grid
  els.peopleNamesGrid.addEventListener('input', (e) => {
    const target = e.target;
    if (target.dataset.action !== 'person-name') return;
    const pIndex = Number(target.dataset.personIndex);
    if (!state.people[pIndex]) return;
    state.people[pIndex].name = target.value;
    syncBuyerSelectLabels();
    renderResults();
  });

  // Step 2: Mode switch
  [els.modeByItemBtn, els.modeByPersonBtn].forEach((btn) => {
    btn.addEventListener('click', () => {
      state.entryMode = btn.dataset.mode;
      renderEntryView();
    });
  });

  // Add item button (By Item mode)
  els.addGlobalItemBtn.addEventListener('click', () => {
    const lastBuyer = state.items[state.items.length - 1]?.paidById || state.people[0].id;
    const newItem = createExpenseItem(lastBuyer);
    state.items.push(newItem);
    renderEntryView();
    const labelInput = els.itemsLedger.querySelector(
      `[data-item-action="edit-label"][data-item-id="${newItem.id}"]`,
    );
    if (labelInput) labelInput.focus();
  });

  // Item ledger events
  els.itemsLedger.addEventListener('input', handleItemInput);
  els.itemsLedger.addEventListener('change', handleItemInput);
  els.itemsLedger.addEventListener('click', handleItemClick);
  els.itemsLedger.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.dataset.itemAction === 'edit-amount') {
      e.preventDefault();
      els.addGlobalItemBtn.click();
    }
  });

  // By Person view events
  els.peopleList.addEventListener('input', handleItemInput);
  els.peopleList.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-person-action="add-person-item"]');
    if (addBtn) {
      const personId = addBtn.dataset.personId;
      state.items.push(createExpenseItem(personId));
      renderEntryView();
      return;
    }
    handleItemClick(e);
  });

  // Copy summary
  els.copySummaryBtn.addEventListener('click', async () => {
    const text = buildSummaryText({
      date: els.billDateInput.value || state.date,
      title: els.billTitleInput.value.trim(),
      currency: state.currency,
      people: state.people,
      items: state.items,
    });
    await copyText(text);
    showToast(t('copiedToast'));
  });

  // Save by date
  els.saveBillForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const dateVal = els.billDateInput.value || getTodayDateString();
    const titleVal = els.billTitleInput.value.trim();
    const result = getSplitResult();

    const wasEditing = Boolean(state.editingBillId);
    const serializedPeople = state.people.map((p) => ({
      id: p.id,
      name: p.name.trim(),
    }));
    const serializedItems = state.items.map((it) => ({
      id: it.id,
      paidById: String(it.paidById),
      label: (it.label || '').trim(),
      amount: Number(it.amount) > 0 ? Number(it.amount) : 0,
    }));

    state.bills = saveBill({
      id: state.editingBillId || undefined,
      date: dateVal,
      title: titleVal,
      currency: state.currency,
      peopleCount: result.peopleCount,
      people: serializedPeople,
      items: serializedItems,
      total: result.total,
      perPerson: result.perPerson,
      transfers: result.transfers,
    });

    state.date = dateVal;
    state.editingBillId = null;
    els.billTitleInput.value = '';
    renderResults();
    renderHistory();
    showToast(wasEditing ? t('updatedToast') : t('savedToast'));
  });

  // History filters
  els.filterDateInput.addEventListener('change', (e) => {
    state.filterDate = e.target.value;
    renderHistory();
  });

  els.clearDateFilterBtn.addEventListener('click', () => {
    state.filterDate = '';
    els.filterDateInput.value = '';
    renderHistory();
  });

  els.searchHistoryInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderHistory();
  });

  // History actions
  els.historyContainer.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-history-action]');
    if (!btn) return;

    const action = btn.dataset.historyAction;
    const billId = btn.dataset.billId;
    const targetBill = state.bills.find((b) => b.id === billId);
    if (!targetBill) return;

    if (action === 'toggle-settled') {
      state.bills = toggleBillSettled(billId);
      renderHistory();
    } else if (action === 'delete') {
      if (state.editingBillId === billId) {
        state.editingBillId = null;
      }
      state.bills = deleteBill(billId);
      renderResults();
      renderHistory();
      showToast(t('deletedToast'));
    } else if (action === 'copy') {
      await copyText(buildSummaryText(targetBill));
      showToast(t('copiedToast'));
    } else if (action === 'load') {
      state.editingBillId = targetBill.id;
      state.currency = targetBill.currency || 'MMK';
      els.currencySelect.value = state.currency;
      state.date = targetBill.date || getTodayDateString();
      els.billDateInput.value = state.date;
      state.title = targetBill.title || '';
      els.billTitleInput.value = state.title;

      const loadedPeople = Array.isArray(targetBill.people)
        ? targetBill.people.map((p, idx) => ({
            id: String(p.id || `p_${Date.now()}_${idx}`),
            name: p.name || '',
          }))
        : createInitialPeople(targetBill.peopleCount || 3);

      let loadedItems = [];
      if (Array.isArray(targetBill.items) && targetBill.items.length > 0) {
        loadedItems = targetBill.items.map((it) => ({
          id: it.id || `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          paidById: String(it.paidById || loadedPeople[0].id),
          label: it.label || '',
          amount: it.amount > 0 ? String(it.amount) : '',
        }));
      } else if (Array.isArray(targetBill.people)) {
        // Backward compatibility with v1 per-person saved bills
        targetBill.people.forEach((p, idx) => {
          const pid = String(loadedPeople[idx]?.id || loadedPeople[0].id);
          if (Array.isArray(p.items)) {
            p.items.forEach((it) => {
              if ((Number(it.amount) || 0) > 0 || (it.label || '').trim()) {
                loadedItems.push(createExpenseItem(pid, it.label || '', it.amount > 0 ? String(it.amount) : ''));
              }
            });
          }
        });
      }

      if (loadedItems.length === 0 && loadedPeople.length > 0) {
        loadedItems = [createExpenseItem(loadedPeople[0].id)];
      }

      state.people = loadedPeople;
      state.peopleCount = loadedPeople.length;
      state.items = loadedItems;

      syncCountControls();
      renderPeopleNamesGrid();
      renderEntryView();
      renderResults();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

function init() {
  els.billDateInput.value = state.date;
  els.currencySelect.value = state.currency;
  applyTranslations();
  syncCountControls();
  renderPeopleNamesGrid();
  renderEntryView();
  renderResults();
  renderHistory();
  attachEvents();
}

init();
