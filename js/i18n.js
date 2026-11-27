/**
 * Bilingual translations (Burmese & English) and formatting helpers.
 */

export const TRANSLATIONS = {
  my: {
    appName: 'ရှင်းမယ်',
    appSubtitle: 'သူငယ်ချင်းတွေ စိုက်ငွေ အလွယ်တကူ ရှင်းလင်းတွက်ချက်စက်',
    step1Badge: 'အဆင့် ၁',
    step1Title: 'လူဦးရေ ရွေးချယ်ပါ',
    step1Hint: 'စုစုပေါင်း ပါဝင်မည့် သူငယ်ချင်း အရေအတွက်ကို ထည့်ပါ (အနည်းဆုံး ၂ ဦး)',
    peopleUnit: 'ဦး',
    customCountLabel: 'ကိုယ်တိုင်ရိုက်ထည့်ရန်',
    step2Badge: 'အဆင့် ၂',
    step2Title: 'ဝယ်တဲ့ ပစ္စည်းအလိုက် ထည့်သွင်းပါ',
    step2Hint: 'နာမည် (ထည့်လိုကထည့်) ကို အပေါ်တွင်ပြင်နိုင်ပြီး အောက်တွင် ဝယ်သူ + ပစ္စည်းအမည် + ငွေပမာဏ တို့ကို တစ်ခုချင်း ထည့်ပါ',
    namesOptionalTitle: 'ပါဝင်သူ နာမည်များ (ထည့်လိုကထည့်ပါ)',
    defaultPersonPrefix: 'User',
    namePlaceholder: 'နာမည် (ထည့်လိုကထည့်)',
    viewByItem: 'ပစ္စည်းအလိုက်',
    viewByPerson: 'လူအလိုက်',
    buyerColLabel: 'ဝယ်သူ',
    itemColLabel: 'ပစ္စည်း / အကြောင်းအရာ',
    amountColLabel: 'ငွေပမာဏ',
    paidLabel: 'စိုက်ထားငွေ',
    addAmountChipHint: 'အမြန်ထပ်ပေါင်းရန်',
    clearAmount: 'ရှင်းမည်',
    addItemBtn: '+ ပစ္စည်းထပ်ထည့်မည်',
    addRowBtn: '+ ပစ္စည်းအသစ် ထပ်ထည့်မည်',
    itemLabelPlaceholder: 'ဥပမာ - shampoo / breakfast / egg',
    removeItemTitle: 'ဖယ်ရှားမည်',
    noItemLabelFallback: 'အသုံးစရိတ်',
    itemsCountWord: 'ခု',
    resetAll: 'အစကပြန်စမည်',
    step3Badge: 'အဆင့် ၃',
    step3Title: 'တွက်ချက်မှု ရလဒ်',
    totalSpentLabel: 'စုစုပေါင်း စိုက်ငွေ',
    perPersonLabel: 'တစ်ဦးကျသင့်ငွေ',
    formulaHintPrefix: 'တွက်ချက်ပုံ —',
    formulaText: 'စုစုပေါင်း ÷ {count} ဦး = {share} − တစ်ဦးချင်း စိုက်ငွေ',
    personBreakdownTitle: 'တစ်ဦးချင်း ရှင်းတမ်း',
    paidShort: 'စိုက်ငွေ',
    shareShort: 'ကျသင့်ငွေ',
    getBackBadge: 'ပြန်ရမည်',
    needPayBadge: 'ထပ်ပေးရမည်',
    settledBadge: 'ကိုက်ညီပြီး',
    transfersTitle: 'ဘယ်သူက ဘယ်သူ့ကို ရှင်းပေးရမလဲ',
    paysWord: 'က',
    toWord: 'သို့',
    payActionWord: 'ပေးရမည်',
    allEvenText: 'အားလုံး စိုက်ငွေ တူညီနေပါပြီ — ထပ်ရှင်းရန် မလိုပါ။',
    enterAmountsPrompt: 'တွက်ချက်မှုကြည့်ရန် တစ်ဦးဦး၏ စိုက်ငွေကို ထည့်ပေးပါ။',
    copySummary: 'စာရင်း Copy ကူးမည်',
    copiedToast: 'စာရင်းကို Copy ကူးပြီးပါပြီ!',
    saveSectionTitle: 'ရက်စွဲဖြင့် သိမ်းဆည်းမည်',
    dateLabel: 'ရက်စွဲ',
    titleLabel: 'မှတ်ချက် / ခေါင်းစဉ် (ထည့်လိုကထည့်)',
    titlePlaceholder: 'ဥပမာ - သူငယ်ချင်းများ ညစာ / ကော်ဖီဆိုင်',
    saveBtn: 'ရက်စွဲဖြင့် သိမ်းမည်',
    updateBtn: 'ပြင်ဆင်သိမ်းဆည်းမည်',
    cancelEditBtn: 'အသစ်အနေနဲ့လုပ်မည်',
    savedToast: 'စာရင်းသိမ်းဆည်းပြီးပါပြီ!',
    updatedToast: 'စာရင်းပြင်ဆင်ပြီးပါပြီ!',
    deletedToast: 'စာရင်းဖျက်ပြီးပါပြီ',
    historyTitle: 'ရက်စွဲအလိုက် သိမ်းထားသော စာရင်းများ',
    filterDateLabel: 'ရက်စွဲစစ်ရန်',
    allDatesBtn: 'အားလုံး',
    searchPlaceholder: 'ခေါင်းစဉ် သို့မဟုတ် နာမည် ရှာရန်...',
    emptyHistoryTitle: 'သိမ်းထားသော စာရင်း မရှိသေးပါ',
    emptyHistoryHint: 'အပေါ်တွင် တွက်ချက်ပြီး ရက်စွဲရွေး၍ သိမ်းဆည်းနိုင်ပါသည်။',
    loadBillBtn: 'ပြန်ဖွင့်မည်',
    markSettled: 'ရှင်းပြီး',
    markUnsettled: 'မရှင်းရသေး',
    deleteBillBtn: 'ဖျက်မည်',
    untitledBill: 'ခေါင်းစဉ်မဲ့ စာရင်း',
    peopleWord: 'ဦး',
    dayTotalWord: 'နေ့စဉ်စုစုပေါင်း',
    editingBanner: 'သိမ်းထားသော စာရင်းကို ပြင်ဆင်နေပါသည်',
    currencyLabel: 'ငွေကြေး',
    modeSimple: 'စုစုပေါင်းငွေ',
    modeDetailed: 'ခွဲထည့်မည်',
  },
  en: {
    appName: 'Shinn-Mal',
    appSubtitle: 'Split shared expenses fairly with friends in seconds',
    step1Badge: 'Step 1',
    step1Title: 'Number of People',
    step1Hint: 'Choose how many friends are splitting the bill (minimum 2)',
    peopleUnit: 'people',
    customCountLabel: 'Custom count',
    step2Badge: 'Step 2',
    step2Title: 'Add Purchases by Item',
    step2Hint: 'Pick who paid, enter the item name (e.g. shampoo, breakfast, egg), and enter or tap the amount',
    namesOptionalTitle: 'Names (Optional)',
    defaultPersonPrefix: 'User',
    namePlaceholder: 'Name (optional)',
    viewByItem: 'By Item',
    viewByPerson: 'By Person',
    buyerColLabel: 'Buyer',
    itemColLabel: 'Item / Note',
    amountColLabel: 'Amount',
    paidLabel: 'Amount Paid',
    addAmountChipHint: 'Quick add',
    clearAmount: 'Clear',
    addItemBtn: '+ Add item',
    addRowBtn: '+ Add another item',
    itemLabelPlaceholder: 'e.g. shampoo / breakfast / egg',
    removeItemTitle: 'Remove item',
    noItemLabelFallback: 'Expense',
    itemsCountWord: 'items',
    resetAll: 'Reset',
    step3Badge: 'Step 3',
    step3Title: 'Split Summary',
    totalSpentLabel: 'Total Paid',
    perPersonLabel: 'Per Person Share',
    formulaHintPrefix: 'Formula —',
    formulaText: 'Total ÷ {count} = {share} − Amount Paid',
    personBreakdownTitle: 'Per-Person Breakdown',
    paidShort: 'Paid',
    shareShort: 'Share',
    getBackBadge: 'Gets back',
    needPayBadge: 'Needs to pay',
    settledBadge: 'Settled',
    transfersTitle: 'Who Pays Whom',
    paysWord: 'pays',
    toWord: '→',
    payActionWord: '',
    allEvenText: 'Everyone paid an equal share — no transfers needed!',
    enterAmountsPrompt: 'Enter at least one amount to see the settlement breakdown.',
    copySummary: 'Copy Summary',
    copiedToast: 'Summary copied to clipboard!',
    saveSectionTitle: 'Save by Date',
    dateLabel: 'Date',
    titleLabel: 'Title / Note (optional)',
    titlePlaceholder: 'e.g. Friday Dinner / Coffee Run',
    saveBtn: 'Save by Date',
    updateBtn: 'Update Saved Bill',
    cancelEditBtn: 'New Bill',
    savedToast: 'Bill saved by date!',
    updatedToast: 'Saved bill updated!',
    deletedToast: 'Saved bill deleted',
    historyTitle: 'Saved Bills by Date',
    filterDateLabel: 'Filter by date',
    allDatesBtn: 'All',
    searchPlaceholder: 'Search by title or person...',
    emptyHistoryTitle: 'No saved bills yet',
    emptyHistoryHint: 'Calculate a split above and save it under any date.',
    loadBillBtn: 'Load / Edit',
    markSettled: 'Settled',
    markUnsettled: 'Pending',
    deleteBillBtn: 'Delete',
    untitledBill: 'Untitled Expense',
    peopleWord: 'people',
    dayTotalWord: 'Day total',
    editingBanner: 'Editing saved bill',
    currencyLabel: 'Currency',
    modeSimple: 'Single total',
    modeDetailed: 'Itemized',
  },
};

/**
 * Format numeric amount with locale commas and currency symbol.
 * @param {number} amount
 * @param {{ symbol: string, decimals: number }} currencyConfig
 * @returns {string}
 */
export function formatMoney(amount, currencyConfig) {
  const num = Number(amount) || 0;
  const formatted = num.toLocaleString('en-US', {
    minimumFractionDigits: currencyConfig.decimals,
    maximumFractionDigits: currencyConfig.decimals,
  });
  if (currencyConfig.symbol === 'Ks') {
    return `${formatted} Ks`;
  }
  return `${currencyConfig.symbol}${formatted}`;
}

/**
 * Format YYYY-MM-DD date string into a readable label.
 * @param {string} dateStr
 * @param {'my'|'en'} lang
 * @returns {string}
 */
export function formatDateLabel(dateStr, lang = 'my') {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  const locale = lang === 'my' ? 'my-MM' : 'en-US';
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(dt);
  } catch {
    return dateStr;
  }
}

/**
 * Get today's local date in YYYY-MM-DD format.
 * @returns {string}
 */
export function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
