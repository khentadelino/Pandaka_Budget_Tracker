// ─── State ────────────────────────────────────────────────────────────────
let transactions = JSON.parse(localStorage.getItem("pandaka_txs") || "[]");
let currentType = "income";
let currentFilter = "all";

// ─── Init ─────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("date").value = new Date()
    .toISOString()
    .split("T")[0];
  render();
});

// ─── Helpers ─────────────────────────────────────────────────────────────
const save = () =>
  localStorage.setItem("pandaka_txs", JSON.stringify(transactions));
const shake = (id) => {
  const el = document.getElementById(id);
  el.classList.add("shake");
  setTimeout(() => el.classList.remove("shake"), 400);
};
const formatCurrency = (val) => {
  const abs = Math.abs(val).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
  });
  return (val < 0 ? "-₱" : "₱") + abs;
};
const categoryEmoji = (cat) =>
  ({
    Food: "🍜",
    Transport: "🚌",
    Housing: "🏠",
    Utilities: "💡",
    Entertainment: "🎮",
    Health: "💊",
    Shopping: "🛍️",
    Other: "📦",
    Salary: "💼",
    Freelance: "💻",
    Business: "📈",
    Investment: "💰",
    Gift: "🎁",
  })[cat] || "💸";

// ─── Type Toggle ─────────────────────────────────────────────────────────
function setType(type) {
  currentType = type;
  document.getElementById("btn-income").className =
    "type-btn" + (type === "income" ? " active-income" : "");
  document.getElementById("btn-expense").className =
    "type-btn" + (type === "expense" ? " active-expense" : "");

  const categories =
    type === "income"
      ? ["Salary", "Freelance", "Business", "Investment", "Gift", "Other"]
      : [
          "Food",
          "Transport",
          "Housing",
          "Utilities",
          "Entertainment",
          "Health",
          "Shopping",
          "Other",
        ];
  document.getElementById("category").innerHTML = categories
    .map((c) => `<option>${c}</option>`)
    .join("");
}

// ─── Filter ──────────────────────────────────────────────────────────────
function setFilter(filter, btn) {
  currentFilter = filter;
  document
    .querySelectorAll(".filter-btn")
    .forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  renderList();
}

// ─── Add Transaction ─────────────────────────────────────────────────────
function addTransaction() {
  const desc = document.getElementById("desc").value.trim();
  const amount = parseFloat(document.getElementById("amount").value);
  const date = document.getElementById("date").value;
  const category = document.getElementById("category").value;

  if (!desc) return shake("desc");
  if (!amount || amount <= 0) return shake("amount");
  if (!date) return shake("date");

  transactions.unshift({
    id: Date.now(),
    type: currentType,
    desc,
    category,
    amount,
    date,
  });
  save();
  render();

  document.getElementById("desc").value = "";
  document.getElementById("amount").value = "";

  setTimeout(
    () => document.querySelector(".tx-item")?.classList.add("pop-in"),
    10,
  );
}

// ─── Delete ──────────────────────────────────────────────────────────────
function deleteTransaction(id) {
  const item = document.querySelector(`[data-id="${id}"]`);
  if (!item) return;
  item.classList.add("fade-out");
  setTimeout(() => {
    transactions = transactions.filter((t) => t.id !== id);
    save();
    render();
  }, 300);
}

// ─── Render ──────────────────────────────────────────────────────────────
function render() {
  renderSummary();
  renderList();
}

function renderSummary() {
  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const expenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);
  const balance = income - expenses;

  [
    ".card__amount--income",
    ".card__amount--expenses",
    ".card__amount--balance",
  ].forEach((sel, i) => animateValue(sel, [income, expenses, balance][i]));

  document
    .querySelector(".summary__card--balance")
    .classList.toggle("negative", balance < 0);
}

function animateValue(selector, value) {
  const el = document.querySelector(selector);
  if (!el) return;
  const formatted = formatCurrency(value);
  if (el.textContent !== formatted) {
    el.classList.add("update-flash");
    el.textContent = formatted;
    setTimeout(() => el.classList.remove("update-flash"), 400);
  }
}

function renderList() {
  const list = document.getElementById("tx-list");
  let filtered =
    currentFilter === "all"
      ? transactions
      : transactions.filter((t) => t.type === currentFilter);

  if (!filtered.length) {
    list.innerHTML = `<div class="empty-state"><div class="empty-panda"></div><p>No transactions yet.<br>Add one above!</p></div>`;
    return;
  }

  const groups = filtered.reduce((acc, tx) => {
    (acc[tx.date] ||= []).push(tx);
    return acc;
  }, {});

  list.innerHTML = Object.keys(groups)
    .sort((a, b) => b.localeCompare(a))
    .map(
      (date) => `
      <div class="tx-group">
        <div class="tx-date-header">${formatDate(date)}</div>
        ${groups[date].map(txHTML).join("")}
      </div>`,
    )
    .join("");
}

function txHTML(tx) {
  const sign = tx.type === "income" ? "+" : "-";
  const cls = tx.type === "income" ? "tx-income" : "tx-expense";
  return `
    <div class="tx-item ${cls}" data-id="${tx.id}">
      <div class="tx-emoji">${categoryEmoji(tx.category)}</div>
      <div class="tx-info">
        <span class="tx-desc">${tx.desc}</span>
        <span class="tx-cat">${tx.category}</span>
      </div>
      <div class="tx-amount ${cls}">${sign}${formatCurrency(tx.amount)}</div>
      <button class="tx-delete" onclick="deleteTransaction(${tx.id})" title="Delete">×</button>
    </div>`;
}

function formatDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
  if (dateStr === today) return "Today";
  if (dateStr === yesterday) return "Yesterday";
  return d.toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function showAddForm() {
  const form = document.getElementById("add-form");
  form.style.display = "block"; // show the form
}

function hideAddForm() {
  const form = document.getElementById("add-form");
  form.style.display = "none"; // hide the form
}
