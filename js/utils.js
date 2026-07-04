/* ==========================================================================
   SIMPLECASH — utils.js
   Fungsi bantu: format rupiah, localStorage, toast, generator VA/kode.
   ========================================================================== */

const STORAGE_KEYS = {
  TRANSACTIONS: "simplecash_transactions",
  BALANCE: "simplecash_balance",
  THEME: "simplecash_theme",
};

/* ---------- Format ---------- */
function formatRupiah(num) {
  return "Rp" + Number(num || 0).toLocaleString("id-ID");
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
}

function formatDateTime(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) +
    " • " + d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

function pad(num, len) {
  return String(num).padStart(len, "0");
}

function randomDigits(len) {
  let s = "";
  for (let i = 0; i < len; i++) s += Math.floor(Math.random() * 10);
  return s;
}

function generateVA(bankCode) {
  const prefixMap = { BCA: "3901", BNI: "8808", MANDIRI: "8900", BRI: "2600" };
  return (prefixMap[bankCode] || "0000") + randomDigits(10);
}

function generateTrxId() {
  const now = new Date();
  return "TRX" + now.getFullYear() + pad(now.getMonth() + 1, 2) + pad(now.getDate(), 2) + randomDigits(6);
}

function generateTellerCode() {
  return "PB" + randomDigits(9);
}

/* ---------- LocalStorage ---------- */
function getTransactions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)) || [];
  } catch (e) {
    return [];
  }
}

function saveTransaction(trx) {
  const list = getTransactions();
  list.unshift(trx);
  localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(list));
}

function clearTransactions() {
  localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
}

function getBalance() {
  const b = localStorage.getItem(STORAGE_KEYS.BALANCE);
  if (b === null) {
    const initial = 2500000;
    localStorage.setItem(STORAGE_KEYS.BALANCE, initial);
    return initial;
  }
  return Number(b);
}

function setBalance(val) {
  localStorage.setItem(STORAGE_KEYS.BALANCE, val);
}

function deductBalance(amount) {
  const bal = getBalance();
  const newBal = Math.max(bal - amount, 0);
  setBalance(newBal);
  return newBal;
}

/* ---------- Toast Notification ---------- */
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const icons = {
    success: "fa-circle-check",
    error: "fa-circle-exclamation",
    info: "fa-circle-info",
  };
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span>${message}</span>`;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("toast--show"));
  setTimeout(() => {
    toast.classList.remove("toast--show");
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

/* ---------- Simulasi delay jaringan ---------- */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ---------- Debounce kecil untuk validasi realtime ---------- */
function debounce(fn, wait = 300) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}
