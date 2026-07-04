/* ==========================================================================
   SIMPLECASH — app.js
   Logika utama SPA: routing, render dinamis, validasi form, alur pembayaran.
   ========================================================================== */

const state = {
  route: 'beranda',
  category: null,
  billContext: null, // { type, refId, name, info, amount, dueDate }
  spp: { nim: null, data: null, selectedIds: new Set() },
  pulsa: { provider: null, mode: 'pulsa', nominal: null, paket: null, phone: '' },
  payment: { step: 'methods', bank: null, context: null, timerInterval: null },
  balanceHidden: false,
};

const FAQ_LIST = [
  { q: 'Apakah aplikasi ini menggunakan uang sungguhan?', a: 'Tidak. SimpleCash adalah aplikasi simulasi untuk keperluan tugas kuliah. Semua saldo, tagihan, dan transaksi bersifat fiktif dan tersimpan di localStorage browser Anda.' },
  { q: 'Bagaimana cara mengetes fitur Bayar Tagihan?', a: 'Gunakan salah satu nomor pelanggan contoh, misalnya PLN 221011450662, PDAM 221011450662, atau Internet 221011450662, lalu tekan Cek Tagihan.' },
  { q: 'Bagaimana cara mengetes fitur Biaya Kuliah?', a: 'Masukkan salah satu NIM contoh: 221011450662, pada menu Biaya Kuliah.' },
  { q: 'Kenapa nomor HP saya ditolak saat isi pulsa?', a: 'Nomor harus terdiri dari 10-13 digit dan diawali 08. Pastikan juga nomor sesuai dengan provider yang dipilih.' },
  { q: 'Apakah struk pembayaran bisa dicetak?', a: 'Bisa. Setelah pembayaran berhasil, tekan tombol Cetak pada bukti pembayaran untuk mencetak atau menyimpan sebagai PDF melalui dialog cetak browser.' },
  { q: 'Bagaimana cara menghapus riwayat transaksi?', a: 'Buka menu Riwayat lalu tekan tombol Hapus Riwayat di kanan atas. Tindakan ini tidak dapat dibatalkan.' },
];

/* ==========================================================================
   INIT
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  renderBalance();
  renderRecentTransactions();
  renderProviderGrid();
  renderNominalGrid();
  renderPaketList();
  renderFaq();
  renderRiwayat('all');
  bindNavigation();
  bindBeranda();
  bindTagihan();
  bindSpp();
  bindPulsa();
  bindRiwayat();
  bindModals();
  route('beranda');
});

/* ==========================================================================
   ROUTING
   ========================================================================== */
const ROUTE_TITLES = {
  beranda: 'Beranda',
  tagihan: 'Bayar Tagihan',
  spp: 'Biaya Kuliah',
  pulsa: 'Isi Pulsa',
  riwayat: 'Riwayat Transaksi',
  profil: 'Profil',
  bantuan: 'Bantuan',
};

function route(name) {
  state.route = name;
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('is-active', v.dataset.view === name));
  document.querySelectorAll('.bottom-nav__item').forEach((b) => b.classList.toggle('is-active', b.dataset.route === name));
  document.querySelectorAll('.navlink').forEach((b) => b.classList.toggle('is-active', b.dataset.route === name));
  document.getElementById('topbar-page').textContent = ROUTE_TITLES[name] || 'SimpleCash';
  document.getElementById('content').scrollTo({ top: 0 });
  window.scrollTo({ top: 0 });
  if (name === 'riwayat') renderRiwayat(currentFilter());
}

function bindNavigation() {
  document.querySelectorAll('[data-route]').forEach((el) => {
    el.addEventListener('click', () => {
      const target = el.dataset.route;
      route(target);
      if (target === 'tagihan') {
        if (el.dataset.cat) {
          selectCategory(el.dataset.cat);
        } else {
          showCategoryPanel();
        }
      }
    });
  });
}

/* ==========================================================================
   BERANDA
   ========================================================================== */
function bindBeranda() {
  document.getElementById('btn-toggle-balance').addEventListener('click', (e) => {
    state.balanceHidden = !state.balanceHidden;
    renderBalance();
    const icon = e.currentTarget.querySelector('i');
    icon.className = state.balanceHidden ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
  });
}

function renderBalance() {
  const el = document.getElementById('balance-amount');
  el.textContent = state.balanceHidden ? 'Rp••••••••' : formatRupiah(getBalance());
}

function renderRecentTransactions() {
  const container = document.getElementById('beranda-recent');
  const list = getTransactions().slice(0, 3);
  if (list.length === 0) {
    container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-inbox"></i><p>Belum ada transaksi.</p></div>`;
    return;
  }
  container.innerHTML = list.map(trxItemHTML).join('');
}

/* ==========================================================================
   PAID-STATE HELPERS (menangani edge case "bayar tagihan yang sudah lunas")
   ========================================================================== */
function getPaidRefs() {
  try {
    return JSON.parse(localStorage.getItem('simplecash_paid_refs')) || [];
  } catch (e) {
    return [];
  }
}
function isRefPaid(type, refId) {
  return getPaidRefs().includes(`${type}:${refId}`);
}
function markRefPaid(type, refId) {
  const list = getPaidRefs();
  const key = `${type}:${refId}`;
  if (!list.includes(key)) {
    list.push(key);
    localStorage.setItem('simplecash_paid_refs', JSON.stringify(list));
  }
}
function getSppPaidMap() {
  try {
    return JSON.parse(localStorage.getItem('simplecash_spp_paid')) || {};
  } catch (e) {
    return {};
  }
}
function markSppItemsPaid(nim, ids) {
  const map = getSppPaidMap();
  map[nim] = Array.from(new Set([...(map[nim] || []), ...ids]));
  localStorage.setItem('simplecash_spp_paid', JSON.stringify(map));
}
function isSppItemPaid(nim, itemId, baseStatus) {
  if (baseStatus === 'paid') return true;
  const map = getSppPaidMap();
  return (map[nim] || []).includes(itemId);
}

/* ==========================================================================
   TAGIHAN (PLN, PDAM, Internet, Seminar)
   ========================================================================== */
function bindTagihan() {
  document.querySelectorAll('.category-card').forEach((btn) => {
    btn.addEventListener('click', () => selectCategory(btn.dataset.cat));
  });
  document.getElementById('tagihan-back').addEventListener('click', showCategoryPanel);

  const input = document.getElementById('tagihan-input');
  input.addEventListener('input', () => clearFieldError('tagihan-input', 'tagihan-error'));

  document.getElementById('tagihan-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const meta = billCategoryMeta[state.category];
    const val = input.value.trim();
    if (!meta.pattern.test(val)) {
      showFieldError('tagihan-input', 'tagihan-error', `Format tidak valid. ${meta.hint}.`);
      return;
    }
    await checkBill(state.category, val);
  });
}

function showCategoryPanel() {
  document.getElementById('tagihan-category-panel').hidden = false;
  document.getElementById('tagihan-form-panel').hidden = true;
  state.category = null;
}

function selectCategory(cat) {
  state.category = cat;
  const meta = billCategoryMeta[cat];
  document.getElementById('tagihan-category-panel').hidden = true;
  document.getElementById('tagihan-form-panel').hidden = false;
  document.getElementById('tagihan-form-title').textContent = meta.title;
  document.getElementById('tagihan-form-icon').innerHTML = `<i class="fa-solid ${meta.icon}"></i>`;
  const input = document.getElementById('tagihan-input');
  input.placeholder = meta.placeholder;
  input.value = '';
  document.getElementById('tagihan-hint').textContent = meta.hint;
  document.getElementById('tagihan-result').innerHTML = '';
  clearFieldError('tagihan-input', 'tagihan-error');
  setTimeout(() => input.focus(), 50);
}

async function checkBill(cat, refId) {
  const btn = document.getElementById('tagihan-submit');
  setButtonLoading(btn, true);
  await delay(1100);
  setButtonLoading(btn, false);

  const record = billData[cat][refId];
  const resultBox = document.getElementById('tagihan-result');

  if (!record) {
    resultBox.innerHTML = `<div class="not-found-box"><i class="fa-solid fa-circle-exclamation"></i> Nomor pelanggan tidak ditemukan. Periksa kembali nomor yang Anda masukkan.</div>`;
    showToast('Nomor pelanggan tidak ditemukan', 'error');
    return;
  }

  const total = record.amount + (record.penalty || 0);
  const paid = isRefPaid(cat, refId);

  resultBox.innerHTML = `
    <div class="bill-detail">
      <div class="bill-detail__row"><span>Nama Pelanggan</span><span>${record.name}</span></div>
      <div class="bill-detail__row"><span>${cat === 'seminar' ? 'Keterangan' : 'Alamat / Info'}</span><span>${record.info}</span></div>
      <div class="bill-detail__row"><span>Periode</span><span>${record.period}</span></div>
      <div class="bill-detail__row"><span>Tagihan Pokok</span><span>${formatRupiah(record.amount)}</span></div>
      ${record.penalty ? `<div class="bill-detail__row"><span>Denda</span><span>${formatRupiah(record.penalty)}</span></div>` : ''}
      <div class="bill-detail__total"><span>Total Bayar</span><strong>${formatRupiah(total)}</strong></div>
      <div class="bill-detail__due"><i class="fa-regular fa-clock"></i> Jatuh tempo: ${formatDate(record.dueDate)}</div>
      ${
        paid
          ? `<div class="not-found-box" style="background:var(--color-success-bg);color:var(--color-success);">
             <i class="fa-solid fa-circle-check"></i> Tagihan ini sudah lunas.
           </div>`
          : `<button class="btn btn--primary btn--block" id="tagihan-pay-btn">Bayar Sekarang</button>`
      }
    </div>`;

  if (!paid) {
    document.getElementById('tagihan-pay-btn').addEventListener('click', () => {
      openPaymentModal({
        type: cat,
        refId,
        name: record.name,
        desc: `${billCategoryMeta[cat].title} • ${record.period}`,
        amount: total,
      });
    });
  }
}

/* ==========================================================================
   SPP — Biaya Kuliah
   ========================================================================== */
function bindSpp() {
  const nimInput = document.getElementById('spp-nim-input');
  nimInput.addEventListener('input', () => clearFieldError('spp-nim-input', 'spp-error'));

  document.getElementById('spp-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nim = nimInput.value.trim();
    if (!/^\d{8,12}$/.test(nim)) {
      showFieldError('spp-nim-input', 'spp-error', 'NIM harus 8-12 digit angka.');
      return;
    }
    const btn = document.getElementById('spp-submit');
    setButtonLoading(btn, true);
    await delay(1000);
    setButtonLoading(btn, false);

    const data = sppData[nim];
    if (!data) {
      showFieldError('spp-nim-input', 'spp-error', 'NIM tidak terdaftar dalam sistem.');
      showToast('NIM tidak ditemukan', 'error');
      return;
    }
    state.spp.nim = nim;
    state.spp.data = data;
    state.spp.selectedIds = new Set();
    renderSppList();
    document.getElementById('spp-input-panel').hidden = true;
    document.getElementById('spp-list-panel').hidden = false;
  });

  document.getElementById('spp-back').addEventListener('click', () => {
    document.getElementById('spp-input-panel').hidden = false;
    document.getElementById('spp-list-panel').hidden = true;
  });

  document.getElementById('spp-select-all').addEventListener('click', () => {
    const { nim, data } = state.spp;
    data.items.forEach((it) => {
      if (!isSppItemPaid(nim, it.id, it.status)) state.spp.selectedIds.add(it.id);
    });
    renderSppList();
  });

  document.getElementById('spp-pay-btn').addEventListener('click', () => {
    const { nim, data, selectedIds } = state.spp;
    const items = data.items.filter((it) => selectedIds.has(it.id));
    if (items.length === 0) return;
    const total = items.reduce((sum, it) => sum + it.amount, 0);
    openPaymentModal({
      type: 'spp',
      refId: nim,
      name: data.name,
      desc: `${items.length} item cicilan • ${data.semester}`,
      amount: total,
      sppItemIds: items.map((it) => it.id),
    });
  });

  const kodeInput = document.getElementById('kode-input');
  kodeInput.addEventListener('input', () => clearFieldError('kode-input', 'kode-error'));
  document.getElementById('kode-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const kode = kodeInput.value.trim();
    if (!/^\d{6,20}$/.test(kode)) {
      showFieldError('kode-input', 'kode-error', 'Masukkan kode tagihan yang valid.');
      return;
    }
    const rec = kodeTagihanData[kode];
    const box = document.getElementById('kode-result');
    if (!rec) {
      box.innerHTML = `<div class="not-found-box">Kode tagihan tidak ditemukan.</div>`;
      return;
    }
    box.innerHTML = `
      <div class="bill-detail" style="margin-top:10px;">
        <div class="bill-detail__row"><span>Kode</span><span>${kode}</span></div>
        <div class="bill-detail__row"><span>Keterangan</span><span>${rec.desc}</span></div>
        <div class="bill-detail__row"><span>Semester</span><span>${rec.semester}</span></div>
        <div class="bill-detail__row"><span>Jumlah</span><span>${formatRupiah(rec.amount)}</span></div>
        <div class="bill-detail__row"><span>Status</span><span>${rec.status === 'paid' ? 'Lunas' : 'Belum Lunas'}</span></div>
      </div>`;
  });
}

function renderSppList() {
  const { nim, data, selectedIds } = state.spp;
  document.getElementById('spp-mhs-name').textContent = data.name;
  document.getElementById('spp-mhs-prodi').textContent = data.prodi;
  document.getElementById('spp-mhs-semester').textContent = data.semester;

  const container = document.getElementById('spp-items');
  container.innerHTML = data.items
    .map((it) => {
      const paid = isSppItemPaid(nim, it.id, it.status);
      const checked = selectedIds.has(it.id);
      return `
      <label class="spp-item ${paid ? 'is-paid' : ''}">
        <input type="checkbox" class="spp-item__checkbox" data-id="${it.id}" ${paid ? 'disabled' : ''} ${checked ? 'checked' : ''} />
        <div class="spp-item__mid">
          <div class="spp-item__desc">${it.desc}</div>
          <div class="spp-item__status" style="color:${paid ? 'var(--color-success)' : 'var(--color-accent-dark)'}">${paid ? 'Lunas' : 'Belum Lunas'}</div>
        </div>
        <div class="spp-item__amount">${formatRupiah(it.amount)}</div>
      </label>`;
    })
    .join('');

  container.querySelectorAll('.spp-item__checkbox').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = Number(cb.dataset.id);
      if (cb.checked) state.spp.selectedIds.add(id);
      else state.spp.selectedIds.delete(id);
      updateSppSummary();
    });
  });
  updateSppSummary();
}

function updateSppSummary() {
  const { data, selectedIds } = state.spp;
  const items = data.items.filter((it) => selectedIds.has(it.id));
  const total = items.reduce((s, it) => s + it.amount, 0);
  const summary = document.getElementById('spp-summary');
  if (items.length === 0) {
    summary.hidden = true;
    return;
  }
  summary.hidden = false;
  document.getElementById('spp-total').textContent = formatRupiah(total);
}

/* ==========================================================================
   PULSA & PAKET DATA
   ========================================================================== */
function renderProviderGrid() {
  const grid = document.getElementById('provider-grid');
  grid.innerHTML = providerList
    .map(
      (p) => `
    <button class="provider-card" data-code="${p.code}">
      <span class="provider-card__logo" style="background:${p.color}">${p.name.charAt(0)}</span>
      <span>${p.name}</span>
    </button>`,
    )
    .join('');
}

function renderNominalGrid() {
  const grid = document.getElementById('pulsa-nominal-panel');
  const chips = pulsaNominal.map((n) => `<button type="button" class="nominal-chip" data-nominal="${n}">${formatRupiah(n)}</button>`).join('');
  grid.innerHTML = chips + `<button type="button" class="nominal-chip" data-nominal="custom">Nominal Lain</button>`;
}

function renderPaketList() {
  const list = document.getElementById('paket-panel');
  list.innerHTML = paketDataList
    .map(
      (p, i) => `
    <button type="button" class="paket-item" data-index="${i}">
      <span>${p.name}</span><span>${formatRupiah(p.price)}</span>
    </button>`,
    )
    .join('');
}

function bindPulsa() {
  document.getElementById('provider-grid').addEventListener('click', (e) => {
    const card = e.target.closest('.provider-card');
    if (!card) return;
    const provider = providerList.find((p) => p.code === card.dataset.code);
    selectProvider(provider);
  });

  const phoneInput = document.getElementById('pulsa-phone-input');
  phoneInput.addEventListener(
    'input',
    debounce(() => {
      clearFieldError('pulsa-phone-input', 'pulsa-phone-error');
      validatePulsaForm();
    }, 200),
  );

  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((t) => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      const mode = tab.dataset.tab;
      state.pulsa.mode = mode;
      document.getElementById('pulsa-nominal-panel').hidden = mode !== 'pulsa';
      document.getElementById('paket-panel').hidden = mode !== 'paket';
      document.getElementById('custom-nominal-field').hidden = true;
      state.pulsa.nominal = null;
      state.pulsa.paket = null;
      document.querySelectorAll('.nominal-chip, .paket-item').forEach((el) => el.classList.remove('is-active'));
      validatePulsaForm();
    });
  });

  document.getElementById('pulsa-nominal-panel').addEventListener('click', (e) => {
    const chip = e.target.closest('.nominal-chip');
    if (!chip) return;
    document.querySelectorAll('.nominal-chip').forEach((c) => c.classList.remove('is-active'));
    chip.classList.add('is-active');
    const customField = document.getElementById('custom-nominal-field');
    if (chip.dataset.nominal === 'custom') {
      customField.hidden = false;
      state.pulsa.nominal = null;
      document.getElementById('custom-nominal-input').focus();
    } else {
      customField.hidden = true;
      state.pulsa.nominal = Number(chip.dataset.nominal);
    }
    validatePulsaForm();
  });

  document.getElementById('custom-nominal-input').addEventListener('input', (e) => {
    const val = Number(e.target.value);
    state.pulsa.nominal = val >= 5000 ? val : null;
    validatePulsaForm();
  });

  document.getElementById('paket-panel').addEventListener('click', (e) => {
    const item = e.target.closest('.paket-item');
    if (!item) return;
    document.querySelectorAll('.paket-item').forEach((c) => c.classList.remove('is-active'));
    item.classList.add('is-active');
    state.pulsa.paket = paketDataList[Number(item.dataset.index)];
    validatePulsaForm();
  });

  document.getElementById('pulsa-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const phone = phoneInput.value.trim();
    if (!/^08\d{8,11}$/.test(phone)) {
      showFieldError('pulsa-phone-input', 'pulsa-phone-error', 'Nomor HP tidak valid. Gunakan 10-13 digit diawali 08.');
      return;
    }
    const isPaket = state.pulsa.mode === 'paket';
    const amount = isPaket ? state.pulsa.paket.price : state.pulsa.nominal;
    const desc = isPaket ? state.pulsa.paket.name : `Pulsa ${formatRupiah(amount)}`;
    openPaymentModal({
      type: 'pulsa',
      refId: phone,
      name: state.pulsa.provider.name,
      desc: `${state.pulsa.provider.name} • ${desc}`,
      amount,
    });
  });
}

function selectProvider(provider) {
  state.pulsa.provider = provider;
  document.querySelectorAll('.provider-card').forEach((c) => c.classList.toggle('is-active', c.dataset.code === provider.code));
  document.getElementById('pulsa-form-card').hidden = false;
  document.getElementById('pulsa-provider-name').textContent = provider.name;
  document.getElementById('pulsa-provider-icon').innerHTML =
    `<span style="display:inline-flex;width:22px;height:22px;border-radius:50%;background:${provider.color};color:#fff;align-items:center;justify-content:center;font-size:11px;font-weight:700;">${provider.name.charAt(0)}</span>`;
  document.getElementById('pulsa-form-card').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  validatePulsaForm();
}

function validatePulsaForm() {
  const phone = document.getElementById('pulsa-phone-input').value.trim();
  const phoneOk = /^08\d{8,11}$/.test(phone);
  const amountOk = state.pulsa.mode === 'paket' ? !!state.pulsa.paket : !!state.pulsa.nominal;
  const providerOk = !!state.pulsa.provider;
  document.getElementById('pulsa-submit').disabled = !(phoneOk && amountOk && providerOk);

  // Auto-deteksi kesesuaian provider berdasarkan prefix nomor HP
  const hint = document.getElementById('pulsa-hint');
  if (phone.length >= 4 && state.pulsa.provider) {
    const detected = detectProvider(phone);
    if (detected && detected.code !== state.pulsa.provider.code) {
      hint.innerHTML = `Nomor ini biasanya milik <strong>${detected.name}</strong>, bukan ${state.pulsa.provider.name}. Anda tetap bisa melanjutkan.`;
      hint.style.color = 'var(--color-accent-dark)';
      return;
    }
  }
  hint.textContent = '10-13 digit, diawali 08';
  hint.style.color = 'var(--color-text-muted)';
}

/* ==========================================================================
   RIWAYAT TRANSAKSI
   ========================================================================== */
function currentFilter() {
  const active = document.querySelector('.pill.is-active');
  return active ? active.dataset.filter : 'all';
}

function bindRiwayat() {
  document.getElementById('filter-pills').addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    document.querySelectorAll('.pill').forEach((p) => p.classList.remove('is-active'));
    pill.classList.add('is-active');
    renderRiwayat(pill.dataset.filter);
  });

  document.getElementById('btn-clear-history').addEventListener('click', () => {
    if (getTransactions().length === 0) {
      showToast('Riwayat sudah kosong', 'info');
      return;
    }
    const confirmed = window.confirm('Hapus semua riwayat transaksi? Tindakan ini tidak dapat dibatalkan.');
    if (confirmed) {
      clearTransactions();
      renderRiwayat(currentFilter());
      renderRecentTransactions();
      showToast('Riwayat transaksi dihapus', 'success');
    }
  });
}

function renderRiwayat(filter) {
  const all = getTransactions();
  const filtered = filter === 'all' ? all : all.filter((t) => t.type === filter);
  const list = document.getElementById('riwayat-list');
  const empty = document.getElementById('riwayat-empty');
  if (filtered.length === 0) {
    list.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  list.innerHTML = filtered.map(trxItemHTML).join('');
  list.querySelectorAll('.trx-item').forEach((el) => {
    el.addEventListener('click', () => {
      const trx = all.find((t) => t.id === el.dataset.id);
      if (trx) renderReceipt(trx, false);
    });
  });
}

const CATEGORY_ICON = { pln: 'fa-bolt', pdam: 'fa-droplet', internet: 'fa-wifi', seminar: 'fa-users', spp: 'fa-graduation-cap', pulsa: 'fa-signal' };
const CATEGORY_LABEL = { pln: 'Listrik', pdam: 'PDAM', internet: 'Internet', seminar: 'Seminar', spp: 'Biaya Kuliah', pulsa: 'Isi Pulsa' };

function trxItemHTML(trx) {
  return `
    <div class="trx-item" data-id="${trx.id}" role="button" tabindex="0">
      <div class="trx-item__icon"><i class="fa-solid ${CATEGORY_ICON[trx.type] || 'fa-receipt'}"></i></div>
      <div class="trx-item__mid">
        <div class="trx-item__title">${CATEGORY_LABEL[trx.type] || trx.type} — ${trx.desc}</div>
        <div class="trx-item__sub">${formatDateTime(trx.timestamp)}</div>
      </div>
      <div>
        <div class="trx-item__amount">${formatRupiah(trx.amount)}</div>
        <span class="trx-item__status status-success">Berhasil</span>
      </div>
    </div>`;
}

/* ==========================================================================
   ALUR PEMBAYARAN (Modal 3 Metode: VA, QRIS, Teller)
   ========================================================================== */
function bindModals() {
  document.getElementById('payment-modal-close').addEventListener('click', closePaymentModal);
  document.getElementById('receipt-modal-close').addEventListener('click', () => {
    document.getElementById('receipt-modal').hidden = true;
  });
}

function openPaymentModal(context) {
  state.payment.context = context;
  state.payment.step = 'methods';
  state.payment.bank = null;
  document.getElementById('payment-modal-title').textContent = 'Pilih Metode Pembayaran';
  renderPaymentStep();
  document.getElementById('payment-modal').hidden = false;
}

function closePaymentModal() {
  document.getElementById('payment-modal').hidden = true;
  clearInterval(state.payment.timerInterval);
}

function renderPaymentStep() {
  const body = document.getElementById('payment-modal-body');
  const ctx = state.payment.context;
  const step = state.payment.step;

  if (step === 'methods') {
    body.innerHTML = `
      <div class="pay-summary">
        <div class="pay-summary__row"><span>${ctx.name}</span><span></span></div>
        <div class="pay-summary__row"><span>${ctx.desc}</span><span></span></div>
        <div class="pay-summary__row total"><span>Total Bayar</span><span>${formatRupiah(ctx.amount)}</span></div>
      </div>
      <div class="method-list">
        <button class="method-option" data-method="va">
          <span class="method-option__icon"><i class="fa-solid fa-building-columns"></i></span>
          <span><span class="method-option__title" style="display:block;">Virtual Account</span><span class="method-option__sub">Transfer via ATM / m-Banking</span></span>
          <i class="fa-solid fa-chevron-right"></i>
        </button>
        <button class="method-option" data-method="qris">
          <span class="method-option__icon"><i class="fa-solid fa-qrcode"></i></span>
          <span><span class="method-option__title" style="display:block;">QRIS</span><span class="method-option__sub">Scan dengan e-wallet apa saja</span></span>
          <i class="fa-solid fa-chevron-right"></i>
        </button>
        <button class="method-option" data-method="teller">
          <span class="method-option__icon"><i class="fa-solid fa-store"></i></span>
          <span><span class="method-option__title" style="display:block;">Bayar di Teller / Kasir</span><span class="method-option__sub">Alfamart, Indomaret, Kantor Pos</span></span>
          <i class="fa-solid fa-chevron-right"></i>
        </button>
      </div>`;
    body.querySelectorAll('.method-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const method = btn.dataset.method;
        if (method === 'va') {
          state.payment.step = 'va-banks';
          renderPaymentStep();
        }
        if (method === 'qris') {
          state.payment.step = 'qris';
          renderPaymentStep();
        }
        if (method === 'teller') {
          state.payment.step = 'teller';
          renderPaymentStep();
        }
      });
    });
    return;
  }

  if (step === 'va-banks') {
    document.getElementById('payment-modal-title').textContent = 'Pilih Bank';
    body.innerHTML = `
      <button class="back-inline" id="modal-back"><i class="fa-solid fa-arrow-left"></i> Kembali</button>
      <div class="method-list">
        ${BANK_LIST.map(
          (b) => `
          <button class="method-option" data-bank="${b.code}">
            <span class="method-option__icon"><i class="fa-solid fa-building-columns"></i></span>
            <span><span class="method-option__title" style="display:block;">${b.code}</span><span class="method-option__sub">${b.name}</span></span>
            <i class="fa-solid fa-chevron-right"></i>
          </button>`,
        ).join('')}
      </div>`;
    document.getElementById('modal-back').addEventListener('click', () => {
      state.payment.step = 'methods';
      renderPaymentStep();
      document.getElementById('payment-modal-title').textContent = 'Pilih Metode Pembayaran';
    });
    body.querySelectorAll('[data-bank]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.payment.bank = btn.dataset.bank;
        state.payment.step = 'va-detail';
        renderPaymentStep();
      });
    });
    return;
  }

  if (step === 'va-detail') {
    document.getElementById('payment-modal-title').textContent = 'Virtual Account';
    const bank = state.payment.bank;
    const vaNumber = ctx.vaNumber || (ctx.vaNumber = generateVA(bank));
    body.innerHTML = `
      <button class="back-inline" id="modal-back"><i class="fa-solid fa-arrow-left"></i> Ganti Bank</button>
      <div class="va-box">
        <div class="va-box__bank">Bank ${bank}</div>
        <div class="va-box__number">${vaNumber}</div>
        <button id="copy-va">Salin Nomor <i class="fa-regular fa-copy"></i></button>
      </div>
      <ol class="va-steps">
        <li>Buka aplikasi m-Banking atau kunjungi ATM ${bank}.</li>
        <li>Pilih menu Transfer / Bayar &rarr; Virtual Account.</li>
        <li>Masukkan nomor Virtual Account di atas.</li>
        <li>Periksa detail tagihan, lalu konfirmasi pembayaran.</li>
      </ol>
      <div class="pay-summary">
        <div class="pay-summary__row total"><span>Total Bayar</span><span>${formatRupiah(ctx.amount)}</span></div>
      </div>
      <button class="btn btn--primary btn--block" id="btn-confirm-pay">Bayar Sekarang</button>`;
    document.getElementById('modal-back').addEventListener('click', () => {
      state.payment.step = 'va-banks';
      renderPaymentStep();
    });
    document.getElementById('copy-va').addEventListener('click', () => {
      navigator.clipboard?.writeText(vaNumber).catch(() => {});
      showToast('Nomor VA disalin', 'success');
    });
    document.getElementById('btn-confirm-pay').addEventListener('click', (e) => processPayment(e.currentTarget, 'Virtual Account ' + bank, vaNumber));
    return;
  }

  if (step === 'qris') {
    document.getElementById('payment-modal-title').textContent = 'QRIS';
    body.innerHTML = `
      <button class="back-inline" id="modal-back"><i class="fa-solid fa-arrow-left"></i> Kembali</button>
      <div class="qris-box">
        <div class="qris-box__code" id="qris-code"></div>
        <div class="qris-timer" id="qris-timer">05:00</div>
        <p class="hint">Scan kode QR menggunakan aplikasi e-wallet atau m-Banking apa pun</p>
      </div>
      <div class="pay-summary">
        <div class="pay-summary__row total"><span>Total Bayar</span><span>${formatRupiah(ctx.amount)}</span></div>
      </div>
      <button class="btn btn--primary btn--block" id="btn-confirm-pay">Saya Sudah Bayar</button>`;
    document.getElementById('modal-back').addEventListener('click', () => {
      clearInterval(state.payment.timerInterval);
      state.payment.step = 'methods';
      renderPaymentStep();
      document.getElementById('payment-modal-title').textContent = 'Pilih Metode Pembayaran';
    });

    const qrPayload = `SIMPLECASH|${ctx.type}|${ctx.refId}|${ctx.amount}|${generateTrxId()}`;
    if (window.QRCode) {
      new QRCode(document.getElementById('qris-code'), { text: qrPayload, width: 160, height: 160, colorDark: '#0F5C56' });
    } else {
      document.getElementById('qris-code').innerHTML = `<div style="width:160px;height:160px;display:flex;align-items:center;justify-content:center;background:#eee;color:#999;font-size:12px;">QR tidak dapat dimuat (offline)</div>`;
    }

    let secondsLeft = 300;
    const timerEl = document.getElementById('qris-timer');
    clearInterval(state.payment.timerInterval);
    state.payment.timerInterval = setInterval(() => {
      secondsLeft--;
      const m = Math.floor(secondsLeft / 60),
        s = secondsLeft % 60;
      timerEl.textContent = `${pad(m, 2)}:${pad(s, 2)}`;
      if (secondsLeft <= 0) {
        clearInterval(state.payment.timerInterval);
        timerEl.textContent = 'Kedaluwarsa';
        document.getElementById('btn-confirm-pay').disabled = true;
        showToast('Kode QRIS kedaluwarsa, silakan ulangi', 'error');
      }
    }, 1000);

    document.getElementById('btn-confirm-pay').addEventListener('click', (e) => {
      clearInterval(state.payment.timerInterval);
      processPayment(e.currentTarget, 'QRIS', qrPayload.slice(-12));
    });
    return;
  }

  if (step === 'teller') {
    document.getElementById('payment-modal-title').textContent = 'Bayar di Teller / Kasir';
    const code = ctx.tellerCode || (ctx.tellerCode = generateTellerCode());
    body.innerHTML = `
      <button class="back-inline" id="modal-back"><i class="fa-solid fa-arrow-left"></i> Kembali</button>
      <div class="teller-code">
        <span>Kode Pembayaran</span>
        <strong>${code}</strong>
      </div>
      <p style="font-size:12.5px;color:var(--color-text-muted);margin-bottom:8px;">Tunjukkan kode ini ke kasir di salah satu lokasi berikut:</p>
      ${TELLER_LOCATIONS.map(
        (loc) => `
        <div class="teller-location">
          <i class="fa-solid fa-location-dot"></i>
          <div><strong>${loc.name}</strong><span>${loc.city} • Jam operasional: ${loc.hours}</span></div>
        </div>`,
      ).join('')}
      <div class="pay-summary" style="margin-top:14px;">
        <div class="pay-summary__row total"><span>Total Bayar</span><span>${formatRupiah(ctx.amount)}</span></div>
      </div>
      <button class="btn btn--primary btn--block" id="btn-confirm-pay">Bayar Sekarang</button>`;
    document.getElementById('modal-back').addEventListener('click', () => {
      state.payment.step = 'methods';
      renderPaymentStep();
      document.getElementById('payment-modal-title').textContent = 'Pilih Metode Pembayaran';
    });
    document.getElementById('btn-confirm-pay').addEventListener('click', (e) => processPayment(e.currentTarget, 'Teller / Kasir', code));
    return;
  }
}

async function processPayment(btnEl, methodLabel, methodRef) {
  const ctx = state.payment.context;
  const balance = getBalance();

  if (balance < ctx.amount) {
    showToast('Saldo tidak mencukupi untuk transaksi ini', 'error');
    return;
  }

  closePaymentModal();
  document.getElementById('loading-modal').hidden = false;
  document.getElementById('loading-text').textContent = 'Memproses pembayaran...';
  await delay(1400);
  document.getElementById('loading-modal').hidden = true;

  deductBalance(ctx.amount);

  const trx = {
    id: generateTrxId(),
    type: ctx.type,
    refId: ctx.refId,
    name: ctx.name,
    desc: ctx.desc,
    amount: ctx.amount,
    method: methodLabel,
    methodRef,
    status: 'success',
    timestamp: Date.now(),
  };
  saveTransaction(trx);

  if (ctx.type === 'spp' && ctx.sppItemIds) {
    markSppItemsPaid(ctx.refId, ctx.sppItemIds);
  } else if (ctx.type !== 'pulsa') {
    markRefPaid(ctx.type, ctx.refId);
  }

  renderBalance();
  renderRecentTransactions();
  if (state.route === 'riwayat') renderRiwayat(currentFilter());

  // Reset panel terkait supaya mencerminkan status lunas terbaru
  if (ctx.type === 'spp' && state.spp.data) {
    state.spp.selectedIds = new Set();
    renderSppList();
  }
  if (ctx.type !== 'spp' && ctx.type !== 'pulsa' && state.category === ctx.type) {
    checkBill(ctx.type, ctx.refId);
  }
  if (ctx.type === 'pulsa') {
    document.getElementById('pulsa-form').reset();
    state.pulsa.nominal = null;
    state.pulsa.paket = null;
    document.querySelectorAll('.nominal-chip, .paket-item').forEach((el) => el.classList.remove('is-active'));
    validatePulsaForm();
  }

  showToast('Pembayaran berhasil', 'success');
  renderReceipt(trx, true);
}

/* ==========================================================================
   STRUK / BUKTI PEMBAYARAN
   ========================================================================== */
function renderReceipt(trx, isNew) {
  const body = document.getElementById('receipt-body');
  body.innerHTML = `
    <div class="struk">
      <div class="struk__brand">SIMPLECASH</div>
      <div class="struk__sub">Bukti Pembayaran Digital (Simulasi)</div>
      <hr />
      <div class="struk__row"><span>No. Transaksi</span><span>${trx.id}</span></div>
      <div class="struk__row"><span>Tanggal</span><span>${formatDateTime(trx.timestamp)}</span></div>
      <div class="struk__row"><span>Kategori</span><span>${CATEGORY_LABEL[trx.type] || trx.type}</span></div>
      <div class="struk__row"><span>Nama</span><span>${trx.name}</span></div>
      <div class="struk__row"><span>Keterangan</span><span>${trx.desc}</span></div>
      <div class="struk__row"><span>No. Referensi</span><span>${trx.refId}</span></div>
      <div class="struk__row"><span>Metode</span><span>${trx.method}</span></div>
      <div class="struk__row"><span>Ref. Metode</span><span>${trx.methodRef}</span></div>
      <hr />
      <div class="struk__total"><span>Total</span><span>${formatRupiah(trx.amount)}</span></div>
      <div class="struk__status"><span><i class="fa-solid fa-circle-check"></i> Pembayaran Berhasil</span></div>
      <div class="struk__id">Simpan struk ini sebagai bukti pembayaran Anda.</div>
    </div>
    <div class="receipt-actions">
      <button class="btn btn--ghost" id="btn-print-receipt"><i class="fa-solid fa-print"></i> Cetak</button>
      <button class="btn btn--primary" id="btn-close-receipt">Selesai</button>
    </div>`;
  document.getElementById('btn-print-receipt').addEventListener('click', () => window.print());
  document.getElementById('btn-close-receipt').addEventListener('click', () => {
    document.getElementById('receipt-modal').hidden = true;
  });
  document.getElementById('receipt-modal').hidden = false;
}

/* ==========================================================================
   FAQ
   ========================================================================== */
function renderFaq() {
  const list = document.getElementById('faq-list');
  list.innerHTML = FAQ_LIST.map(
    (f) => `
    <details class="faq-item">
      <summary>${f.q}</summary>
      <p>${f.a}</p>
    </details>`,
  ).join('');
}

/* ==========================================================================
   FORM HELPERS
   ========================================================================== */
function showFieldError(inputId, errorId, message) {
  document.getElementById(inputId).classList.add('has-error');
  const err = document.getElementById(errorId);
  err.textContent = message;
  err.classList.add('is-visible');
}
function clearFieldError(inputId, errorId) {
  document.getElementById(inputId).classList.remove('has-error');
  const err = document.getElementById(errorId);
  err.classList.remove('is-visible');
  err.textContent = '';
}
function setButtonLoading(btn, isLoading) {
  btn.disabled = isLoading;
  btn.classList.toggle('is-loading', isLoading);
}

/* ==========================================================================
   TEMA (Dark / Light)
   ========================================================================== */
function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  applyTheme(saved);
  document.getElementById('theme-toggle-desktop').addEventListener('click', toggleTheme);
  document.getElementById('theme-toggle-mobile').addEventListener('click', toggleTheme);
}
function applyTheme(mode) {
  document.documentElement.setAttribute('data-theme', mode);
  localStorage.setItem(STORAGE_KEYS.THEME, mode);
  const icon = mode === 'dark' ? 'fa-sun' : 'fa-moon';
  document.querySelectorAll('#theme-toggle-desktop i, #theme-toggle-mobile i').forEach((i) => {
    i.className = `fa-solid ${icon}`;
  });
  const desktopLabel = document.querySelector('#theme-toggle-desktop span:last-child');
  if (desktopLabel) desktopLabel.textContent = mode === 'dark' ? 'Mode Terang' : 'Mode Gelap';
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}
