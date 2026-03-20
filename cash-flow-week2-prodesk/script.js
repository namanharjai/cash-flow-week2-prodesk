const STORAGE_KEY = 'cash-flow-prodesk-week2';
const BASE_CURRENCY = 'INR';
const AVAILABLE_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'JPY'];
const LOCALES = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
  AED: 'en-AE',
  JPY: 'ja-JP'
};

const elements = {
  salaryForm: document.getElementById('salaryForm'),
  expenseForm: document.getElementById('expenseForm'),
  salaryInput: document.getElementById('salaryInput'),
  expenseNameInput: document.getElementById('expenseNameInput'),
  expenseAmountInput: document.getElementById('expenseAmountInput'),
  salaryValue: document.getElementById('salaryValue'),
  expensesValue: document.getElementById('expensesValue'),
  balanceValue: document.getElementById('balanceValue'),
  expenseCount: document.getElementById('expenseCount'),
  expenseList: document.getElementById('expenseList'),
  formMessage: document.getElementById('formMessage'),
  budgetAlert: document.getElementById('budgetAlert'),
  alertText: document.getElementById('alertText'),
  currencySelect: document.getElementById('currencySelect'),
  rateBadge: document.getElementById('rateBadge'),
  downloadReportBtn: document.getElementById('downloadReportBtn'),
  clearAllBtn: document.getElementById('clearAllBtn')
};

const state = {
  salaryBase: 0,
  expenses: [],
  displayCurrency: BASE_CURRENCY,
  rateToDisplay: 1,
  chart: null
};

function boot() {
  loadFromStorage();
  bindEvents();
  updateConversionRate(state.displayCurrency).then(() => {
    render();
    hydrateInputsForCurrentCurrency();
  });
}

function bindEvents() {
  elements.salaryForm.addEventListener('submit', handleSalarySubmit);
  elements.expenseForm.addEventListener('submit', handleExpenseSubmit);
  elements.expenseList.addEventListener('click', handleExpenseActions);
  elements.currencySelect.addEventListener('change', handleCurrencyChange);
  elements.downloadReportBtn.addEventListener('click', exportPdfReport);
  elements.clearAllBtn.addEventListener('click', clearAllData);
}

function loadFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    elements.currencySelect.value = BASE_CURRENCY;
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    state.salaryBase = Number(parsed.salaryBase) || 0;
    state.expenses = Array.isArray(parsed.expenses) ? parsed.expenses : [];
    state.displayCurrency = AVAILABLE_CURRENCIES.includes(parsed.displayCurrency) ? parsed.displayCurrency : BASE_CURRENCY;
    elements.currencySelect.value = state.displayCurrency;
  } catch (error) {
    console.error('Failed to parse saved data.', error);
    localStorage.removeItem(STORAGE_KEY);
  }
}

function saveToStorage() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      salaryBase: state.salaryBase,
      expenses: state.expenses,
      displayCurrency: state.displayCurrency
    })
  );
}

async function handleCurrencyChange(event) {
  const nextCurrency = event.target.value;
  await updateConversionRate(nextCurrency);
  saveToStorage();
  hydrateInputsForCurrentCurrency();
  render();
}

async function updateConversionRate(currency) {
  state.displayCurrency = currency;

  if (currency === BASE_CURRENCY) {
    state.rateToDisplay = 1;
    elements.rateBadge.textContent = `1 ${BASE_CURRENCY} = 1 ${BASE_CURRENCY}`;
    return;
  }

  try {
    const response = await fetch(`https://api.frankfurter.dev/v1/latest?base=${BASE_CURRENCY}&symbols=${currency}`);
    if (!response.ok) {
      throw new Error('Currency service is unavailable.');
    }

    const data = await response.json();
    const nextRate = Number(data?.rates?.[currency]);
    if (!nextRate) {
      throw new Error('Could not read currency rate.');
    }

    state.rateToDisplay = nextRate;
    elements.rateBadge.textContent = `1 ${BASE_CURRENCY} = ${nextRate.toFixed(4)} ${currency}`;
  } catch (error) {
    console.error(error);
    state.displayCurrency = BASE_CURRENCY;
    state.rateToDisplay = 1;
    elements.currencySelect.value = BASE_CURRENCY;
    elements.rateBadge.textContent = `1 ${BASE_CURRENCY} = 1 ${BASE_CURRENCY}`;
    setMessage('Could not load live exchange rates, so the tracker fell back to INR.', 'error');
  }
}

function handleSalarySubmit(event) {
  event.preventDefault();
  const displayAmount = Number(elements.salaryInput.value);

  if (!Number.isFinite(displayAmount) || displayAmount <= 0) {
    setMessage('Please enter a valid salary greater than 0.', 'error');
    return;
  }

  state.salaryBase = convertDisplayToBase(displayAmount);
  saveToStorage();
  render();
  setMessage('Salary updated successfully.', 'success');
  elements.salaryForm.reset();
}

function handleExpenseSubmit(event) {
  event.preventDefault();
  const name = elements.expenseNameInput.value.trim();
  const displayAmount = Number(elements.expenseAmountInput.value);

  if (state.salaryBase <= 0) {
    setMessage('Set your salary first so the tracker can calculate the remaining balance.', 'error');
    return;
  }

  if (!name) {
    setMessage('Expense name cannot be empty.', 'error');
    return;
  }

  if (!Number.isFinite(displayAmount) || displayAmount <= 0) {
    setMessage('Expense amount must be a number greater than 0.', 'error');
    return;
  }

  state.expenses.unshift({
    id: crypto.randomUUID(),
    name,
    amountBase: convertDisplayToBase(displayAmount),
    createdAt: new Date().toISOString()
  });

  saveToStorage();
  render();
  setMessage('Expense added successfully.', 'success');
  elements.expenseForm.reset();
}

function handleExpenseActions(event) {
  const button = event.target.closest('[data-delete-id]');
  if (!button) {
    return;
  }

  const expenseId = button.dataset.deleteId;
  state.expenses = state.expenses.filter((expense) => expense.id !== expenseId);
  saveToStorage();
  render();
  setMessage('Expense removed.', 'success');
}

function clearAllData() {
  const shouldClear = window.confirm('This will remove your salary, expense list, and saved data. Continue?');
  if (!shouldClear) {
    return;
  }

  state.salaryBase = 0;
  state.expenses = [];
  state.displayCurrency = BASE_CURRENCY;
  state.rateToDisplay = 1;
  localStorage.removeItem(STORAGE_KEY);
  elements.currencySelect.value = BASE_CURRENCY;
  elements.salaryForm.reset();
  elements.expenseForm.reset();
  render();
  setMessage('All saved data has been cleared.', 'success');
}

function render() {
  const totals = getTotals();

  elements.salaryValue.textContent = formatMoney(totals.salaryDisplay);
  elements.expensesValue.textContent = formatMoney(totals.expensesDisplay);
  elements.balanceValue.textContent = formatMoney(totals.balanceDisplay);
  elements.expenseCount.textContent = `${state.expenses.length} ${state.expenses.length === 1 ? 'item' : 'items'}`;

  renderExpenseList();
  renderBudgetAlert(totals);
  renderChart(totals);
}

function renderExpenseList() {
  if (!state.expenses.length) {
    elements.expenseList.innerHTML = `
      <div class="expense-empty">
        No expenses added yet. Start with rent, groceries, subscriptions, or your next coffee run.
      </div>
    `;
    return;
  }

  elements.expenseList.innerHTML = state.expenses
    .map((expense) => {
      const date = new Date(expense.createdAt).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      return `
        <article class="expense-item">
          <div class="expense-meta">
            <p class="expense-name">${escapeHtml(expense.name)}</p>
            <p class="expense-date">Added on ${date}</p>
          </div>
          <div class="expense-amount">${formatMoney(convertBaseToDisplay(expense.amountBase))}</div>
          <button class="delete-btn" type="button" data-delete-id="${expense.id}" aria-label="Delete ${escapeHtml(expense.name)}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M3 6h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              <path d="M8 6V4h8v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              <path d="M19 6l-1 14H6L5 6" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
              <path d="M10 11v5M14 11v5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </button>
        </article>
      `;
    })
    .join('');
}

function renderBudgetAlert(totals) {
  const thresholdBase = state.salaryBase * 0.1;
  const isLow = state.salaryBase > 0 && totals.balanceBase < thresholdBase;
  const balanceCard = document.querySelector('.balance-card');

  balanceCard.classList.toggle('is-low', isLow);
  elements.budgetAlert.classList.toggle('hidden', !isLow);

  if (!isLow) {
    return;
  }

  if (totals.balanceBase < 0) {
    elements.alertText.textContent = 'You have gone over budget. Consider removing or reducing some expenses.';
  } else {
    elements.alertText.textContent = 'Your remaining balance is below 10% of your salary.';
  }
}

function renderChart(totals) {
  const ctx = document.getElementById('budgetChart');
  if (!ctx) {
    return;
  }

  if (state.chart) {
    state.chart.destroy();
  }

  state.chart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Remaining Balance', 'Total Expenses'],
      datasets: [
        {
          data: [Math.max(totals.balanceDisplay, 0), Math.max(totals.expensesDisplay, 0.01)],
          backgroundColor: ['#2563eb', '#ef4444'],
          borderColor: ['#ffffff', '#ffffff'],
          borderWidth: 3,
          hoverOffset: 8
        }
      ]
    },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            boxWidth: 14,
            usePointStyle: true,
            padding: 18,
            font: {
              family: 'Inter',
              weight: '600'
            }
          }
        },
        tooltip: {
          callbacks: {
            label(context) {
              return `${context.label}: ${formatMoney(context.raw)}`;
            }
          }
        }
      }
    }
  });
}

function getTotals() {
  const expensesBase = state.expenses.reduce((sum, expense) => sum + Number(expense.amountBase || 0), 0);
  const balanceBase = state.salaryBase - expensesBase;

  return {
    salaryBase: state.salaryBase,
    expensesBase,
    balanceBase,
    salaryDisplay: convertBaseToDisplay(state.salaryBase),
    expensesDisplay: convertBaseToDisplay(expensesBase),
    balanceDisplay: convertBaseToDisplay(balanceBase)
  };
}

function convertBaseToDisplay(amountBase) {
  return Number(amountBase) * state.rateToDisplay;
}

function convertDisplayToBase(amountDisplay) {
  return Number(amountDisplay) / state.rateToDisplay;
}

function formatMoney(value) {
  return new Intl.NumberFormat(LOCALES[state.displayCurrency] || 'en-IN', {
    style: 'currency',
    currency: state.displayCurrency,
    maximumFractionDigits: 2
  }).format(Number(value) || 0);
}

function hydrateInputsForCurrentCurrency() {
  elements.salaryInput.placeholder = `Enter salary in ${state.displayCurrency}`;
  elements.expenseAmountInput.placeholder = `Enter amount in ${state.displayCurrency}`;
}

function setMessage(message, type) {
  elements.formMessage.textContent = message;
  elements.formMessage.className = `form-message ${type}`;
}

function exportPdfReport() {
  const { jsPDF } = window.jspdf || {};
  if (!jsPDF) {
    setMessage('PDF library did not load correctly. Refresh and try again.', 'error');
    return;
  }

  const totals = getTotals();
  const doc = new jsPDF();
  let y = 18;

  doc.setFontSize(18);
  doc.text('Cash-Flow Report', 14, y);
  y += 8;

  doc.setFontSize(11);
  doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 14, y);
  y += 8;
  doc.text(`Display Currency: ${state.displayCurrency}`, 14, y);
  y += 8;
  doc.text(`Base Currency: ${BASE_CURRENCY}`, 14, y);
  y += 10;

  doc.setFontSize(12);
  doc.text(`Total Salary: ${formatMoneyForPdf(totals.salaryDisplay)}`, 14, y);
  y += 8;
  doc.text(`Total Expenses: ${formatMoneyForPdf(totals.expensesDisplay)}`, 14, y);
  y += 8;
  doc.text(`Remaining Balance: ${formatMoneyForPdf(totals.balanceDisplay)}`, 14, y);
  y += 12;

  doc.setFontSize(13);
  doc.text('Expense List', 14, y);
  y += 8;
  doc.setFontSize(11);

  if (!state.expenses.length) {
    doc.text('No expenses recorded.', 14, y);
  } else {
    state.expenses.forEach((expense, index) => {
      const line = `${index + 1}. ${sanitizePdfText(expense.name)} - ${formatMoneyForPdf(convertBaseToDisplay(expense.amountBase))}`;
      const wrapped = doc.splitTextToSize(line, 180);

      if (y + wrapped.length * 7 > 280) {
        doc.addPage();
        y = 18;
      }

      doc.text(wrapped, 14, y);
      y += wrapped.length * 7;
    });
  }

  doc.save('cash-flow-report.pdf');
  setMessage('PDF report downloaded.', 'success');
}

function formatMoneyForPdf(value) {
  return `${state.displayCurrency} ${Number(value).toFixed(2)}`;
}

function sanitizePdfText(value) {
  return String(value).replace(/[^\x00-\x7F]/g, '');
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

boot();
