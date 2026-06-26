const historyElement = document.getElementById('history');
const currentElement = document.getElementById('current');
const historyToggle = document.getElementById('history-toggle');
const buttons = document.querySelectorAll('.button');

let expression = '';
let result = null;
let historyVisible = true;
let previousExpression = '';
let calculationHistory = [];
const HISTORY_KEY = 'calculatorHistory';

const operators = ['+', '-', '*', '/'];

function updateDisplay() {
  currentElement.textContent = expression || '0';
  const displayHistory = previousExpression ? `${previousExpression} = ${result}` : '';
  historyElement.textContent = displayHistory;
}

function sanitizeExpression(expr) {
  return expr.replace(/×/g, '*').replace(/÷/g, '/');
}

function calculate(expr) {
  try {
    const sanitized = sanitizeExpression(expr);
    const value = Function(`"use strict"; return (${sanitized})`)();
    return Number.isFinite(value) ? parseFloat(value.toPrecision(12)) : 'Error';
  } catch {
    return 'Error';
  }
}

function addInput(value) {
  // Clear previous result when starting new calculation with a digit
  if (previousExpression && !expression && /^[0-9]$/.test(value)) {
    previousExpression = '';
    result = null;
  }

  const lastChar = expression.slice(-1);
  if (operators.includes(value)) {
    if (!expression || operators.includes(lastChar)) {
      if (value === '-') {
        expression += value;
      }
      return;
    }
  }

  if (value === '.' && lastChar === '.') return;

  expression += value;
  if (!operators.includes(value)) {
    const preview = calculate(expression);
    result = preview === 'Error' ? null : preview;
  }
  updateDisplay();
}

function clearAll() {
  expression = '';
  result = null;
  previousExpression = '';
  updateDisplay();
}

function trimExpression(expr) {
  let trimmed = expr;
  while (operators.includes(trimmed.slice(-1)) && trimmed.length > 1) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed;
}

function displayError() {
  currentElement.textContent = 'Error';
  historyElement.textContent = '';
  expression = '';
  result = null;
  previousExpression = '';
}

function applyUnaryOperation(action) {
  if (!expression) return;
  const trimmed = trimExpression(expression);
  if (!trimmed) return;
  const preview = calculate(trimmed);
  if (preview === 'Error') {
    displayError();
    return;
  }

  switch (action) {
    case 'percent':
      expression = String(parseFloat((preview / 100).toPrecision(12)));
      break;
    case 'inverse':
      if (preview === 0) {
        displayError();
        return;
      }
      expression = String(parseFloat((1 / preview).toPrecision(12)));
      break;
    case 'square':
      expression = String(parseFloat((preview * preview).toPrecision(12)));
      break;
    case 'sqrt':
      if (preview < 0) {
        displayError();
        return;
      }
      expression = String(parseFloat(Math.sqrt(preview).toPrecision(12)));
      break;
    default:
      return;
  }

  result = null;
  updateDisplay();
}

function backspace() {
  expression = expression.slice(0, -1);
  if (expression) {
    const preview = calculate(expression);
    result = preview === 'Error' ? null : preview;
  } else {
    result = null;
  }
  updateDisplay();
}

function evaluate() {
  if (!expression) return;
  const preview = calculate(expression);
  if (preview === 'Error') {
    currentElement.textContent = 'Error';
    result = null;
    previousExpression = '';
    expression = '';
    historyElement.textContent = '';
    return;
  }
  previousExpression = expression;
  result = preview;
  addToHistory(previousExpression, result);
  expression = String(preview);
  updateDisplay();
}

function loadHistory() {
  const stored = localStorage.getItem(HISTORY_KEY);
  calculationHistory = stored ? JSON.parse(stored) : [];
}

function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(calculationHistory));
}

function addToHistory(expr, res) {
  calculationHistory.unshift({
    expression: expr,
    result: res,
    timestamp: new Date().toLocaleTimeString()
  });
  if (calculationHistory.length > 50) {
    calculationHistory.pop();
  }
  saveHistory();
}

function renderHistoryModal() {
  const historyList = document.getElementById('history-list');
  if (calculationHistory.length === 0) {
    historyList.innerHTML = '<div class="history-empty">No calculations yet</div>';
    return;
  }
  historyList.innerHTML = calculationHistory
    .map((item, idx) => {
      return '<div class="history-item" data-index="' + idx + '">' +
             '<div class="history-item-calc">' + item.expression + '</div>' +
             '<div class="history-item-result">= ' + item.result + '</div>' +
             '<div style="font-size: 0.8rem; color: var(--muted); margin-top: 4px;">' + item.timestamp + '</div>' +
             '</div>';
    })
    .join('');

  historyList.querySelectorAll('.history-item').forEach(item => {
    item.addEventListener('click', () => {
      const idx = item.dataset.index;
      const calc = calculationHistory[idx];
      expression = String(calc.result);
      previousExpression = calc.expression;
      result = calc.result;
      closeHistoryModal();
      updateDisplay();
    });
  });
}

function openHistoryModal() {
  const modal = document.getElementById('history-modal');
  modal.classList.remove('hidden');
  renderHistoryModal();
}

function closeHistoryModal() {
  const modal = document.getElementById('history-modal');
  modal.classList.add('hidden');
}

historyToggle.addEventListener('click', () => {
  openHistoryModal();
});

buttons.forEach(button => {
  button.addEventListener('click', () => {
    const value = button.dataset.value;
    const action = button.dataset.action;

    if (action === 'clear') {
      clearAll();
      return;
    }
    if (action === 'backspace') {
      backspace();
      return;
    }
    if (action === 'equals') {
      evaluate();
      return;
    }
    if (action === 'percent' || action === 'inverse' || action === 'square' || action === 'sqrt') {
      applyUnaryOperation(action);
      return;
    }
    if (value) {
      addInput(value);
    }
  });
});

window.addEventListener('keydown', event => {
  const { key } = event;
  if (key === 'Enter' || key === '=') {
    event.preventDefault();
    evaluate();
  } else if (key === 'Backspace') {
    event.preventDefault();
    backspace();
  } else if (key === 'Escape') {
    clearAll();
  } else if (/^[0-9.]$/.test(key)) {
    event.preventDefault();
    addInput(key);
  } else if (['+', '-', '*', '/'].includes(key)) {
    event.preventDefault();
    addInput(key);
  } else if (key === '%') {
    event.preventDefault();
    applyUnaryOperation('percent');
  } else if (key.toLowerCase() === 'i') {
    event.preventDefault();
    applyUnaryOperation('inverse');
  } else if (key.toLowerCase() === 's') {
    event.preventDefault();
    applyUnaryOperation('square');
  } else if (key.toLowerCase() === 'r') {
    event.preventDefault();
    applyUnaryOperation('sqrt');
  }
});

const historyCloseBtn = document.getElementById('history-close');
const historyClearBtn = document.getElementById('history-clear');
const historyModal = document.getElementById('history-modal');

historyCloseBtn.addEventListener('click', closeHistoryModal);

historyClearBtn.addEventListener('click', () => {
  calculationHistory = [];
  saveHistory();
  renderHistoryModal();
});

historyModal.addEventListener('click', (e) => {
  if (e.target === historyModal) {
    closeHistoryModal();
  }
});

loadHistory();
updateDisplay();
