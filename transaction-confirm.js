(function () {
  'use strict';

  if (window.__transactionConfirmInstalled) return;
  window.__transactionConfirmInstalled = true;

  const message = 'Sudah sesuai dengan kondisi di lapangan? Pastikan seluruh data sudah akurat sebelum melanjutkan.';
  const style = document.createElement('style');
  style.textContent = `
    .tx-confirm-overlay{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(10,25,17,.58)}
    .tx-confirm-overlay[hidden]{display:none!important}
    .tx-confirm-dialog{width:min(560px,100%);max-height:min(88vh,760px);overflow:auto;padding:22px;border:1px solid #dce6dc;border-radius:16px;background:#fff;color:#24382d;box-shadow:0 22px 70px rgba(0,0,0,.28);font:14px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
    .tx-confirm-dialog h2{margin:0 0 10px;color:#20553d;font-size:17px;line-height:1.35}
    .tx-confirm-dialog p{margin:0 0 17px;color:#43584a;font-size:13px}
    .tx-confirm-check{display:flex;align-items:flex-start;gap:10px;margin:0 0 20px;padding:12px;border:1px solid #dce6dc;border-radius:9px;background:#f5f8f4;font-size:12px;cursor:pointer}
    .tx-confirm-check input{width:17px;height:17px;margin:1px 0 0;flex:0 0 auto;accent-color:#216542}
    .tx-confirm-details{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:-4px 0 17px;max-height:250px;overflow:auto;padding:2px}
    .tx-confirm-details[hidden]{display:none}
    .tx-confirm-detail{min-width:0;padding:9px 10px;border:1px solid #e3ebe5;border-radius:8px;background:#fbfdfb}
    .tx-confirm-detail-label{display:block;margin-bottom:3px;color:#64766a;font-size:10px;font-weight:800;letter-spacing:.35px;text-transform:uppercase}
    .tx-confirm-detail-value{display:block;overflow-wrap:anywhere;color:#24382d;font-size:12px;font-weight:650;white-space:pre-wrap}
    .tx-confirm-details-empty{grid-column:1/-1;padding:10px;color:#64766a;font-size:12px}
    .tx-confirm-actions{display:flex;justify-content:flex-end;gap:9px}
    .tx-confirm-actions button{min-height:39px;padding:8px 13px;border:1px solid #cbd8cd;border-radius:8px;background:#fff;color:#284333;font:700 12px system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer}
    .tx-confirm-actions .tx-confirm-continue{border-color:#216542;background:#216542;color:white}
    .tx-confirm-actions .tx-confirm-continue:disabled{opacity:.48;cursor:not-allowed}
    @media(max-width:480px){.tx-confirm-dialog{padding:18px}.tx-confirm-actions button{flex:1}.tx-confirm-details{grid-template-columns:1fr}}
  `;
  style.textContent += `
    .tx-confirm-overlay:not([hidden]){animation:tx-fade .16s ease-out both}
    .tx-confirm-overlay:not([hidden]) .tx-confirm-dialog{animation:tx-enter .23s cubic-bezier(.2,.75,.3,1) both}
    .tx-confirm-symbol{display:grid;place-items:center;width:42px;height:42px;margin-bottom:14px;border-radius:14px;background:#e7f3e9;color:#216542;font-size:23px}
    .erp-read-progress{position:fixed;inset:0 0 auto;z-index:9998;pointer-events:none;height:3px;background:#dcebe1;color:#24583d;font:600 12px system-ui,sans-serif}
    .erp-read-progress::before{content:'';display:block;height:3px;width:28%;background:#43865e;animation:erp-read-slide 1.1s ease-in-out infinite alternate}
    .erp-read-progress span{position:absolute;right:10px;top:5px;background:#eef7f0;border:1px solid #d0e4d5;border-radius:6px;padding:4px 8px}
    .erp-read-progress[hidden],.tx-feedback-stack[hidden]{display:none!important}
    [data-erp-activity]{position:relative}
    [data-erp-activity]::after{content:'';display:inline-block;width:.75em;height:.75em;margin-inline-start:.35em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:tx-spin .75s linear infinite;vertical-align:middle}
    @keyframes erp-read-slide{from{transform:translateX(0)}to{transform:translateX(257%)}}
    @media(prefers-reduced-motion:reduce){.erp-read-progress::before,[data-erp-activity]::after{animation:none}}
    @media print{.erp-read-progress{display:none!important}}
    .tx-feedback-stack{position:fixed;z-index:10020;top:50%;left:50%;transform:translate(-50%,-50%);width:min(420px,calc(100vw - 32px));max-height:75vh;overflow:auto;display:grid;gap:8px;pointer-events:none}
    .tx-feedback-card{pointer-events:auto;display:grid;grid-template-columns:34px minmax(0,1fr) auto;align-items:start;gap:10px;padding:12px;background:#fff;border:1px solid #d7e4db;border-left:4px solid #327452;border-radius:12px;box-shadow:0 10px 35px rgba(19,54,35,.17);font:14px/1.45 system-ui,sans-serif;color:#23382b;animation:tx-enter .24s ease-out both}
    .tx-feedback-card[data-state="error"]{border-left-color:#af3434}
    .tx-feedback-card[data-state="unknown"]{border-left-color:#a66b1a}
    .tx-feedback-card strong,.tx-feedback-card small{display:block;overflow-wrap:anywhere}
    .tx-feedback-card[hidden],.tx-feedback-card small[hidden]{display:none!important}
    .tx-feedback-card small{margin-top:3px;color:#53665b;white-space:pre-line;max-height:8rem;overflow:auto}
    .tx-feedback-icon{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#e9f5ec;color:#216542;font-weight:800}
    [data-state="error"] .tx-feedback-icon{background:#fff0ef;color:#a52d2d}
    [data-state="unknown"] .tx-feedback-icon{background:#fff3db;color:#83510c}
    [data-state="busy"] .tx-feedback-icon::before{content:'';width:15px;height:15px;border:2px solid #b8d8c2;border-top-color:#246241;border-radius:50%;animation:tx-spin .75s linear infinite}
    .tx-feedback-close{border:0;background:transparent;color:#436052;cursor:pointer;border-radius:5px;min-width:30px;min-height:30px;font:22px/1 system-ui;padding:0}
    .tx-feedback-close:hover{background:#edf4ef}
    @keyframes tx-fade{from{opacity:0}to{opacity:1}}
    @keyframes tx-enter{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:none}}
    @keyframes tx-spin{to{transform:rotate(360deg)}}
    @media screen {
      .erp-card,.erp-panel,.module{border-radius:12px;box-shadow:0 4px 14px rgba(20,58,36,.06)}
      .erp-card-header{background:linear-gradient(110deg,#fff,#f3f8f4);border-radius:12px 12px 0 0}
      .erp-filter-bar{border-radius:10px}
      .erp-table-responsive{scrollbar-color:#a6bcb0 #eef4f0}
      .erp-table-responsive tbody tr:hover,.erp-table-responsive tbody tr:focus-within{background-color:#ecf6ef}
      .btn,.erp-menu-item{transition:box-shadow .16s ease,background-color .16s ease,border-color .16s ease}
      .btn:not(:disabled):hover,.erp-menu-item:hover{box-shadow:0 2px 8px rgba(20,58,36,.14)}
      :is(.btn,.erp-menu-item,.module,.tx-confirm-dialog button,.tx-feedback-close):focus-visible{outline:2px solid #397b55;outline-offset:3px}
    }
    @media (prefers-reduced-motion:reduce){.tx-confirm-overlay,.tx-confirm-dialog,.tx-feedback-card,.tx-feedback-icon::before{animation:none!important}.btn,.erp-menu-item{transition:none}}
    @media print{.tx-confirm-overlay,.tx-feedback-stack{display:none!important}}
  `;
  document.head.appendChild(style);

  const overlay = document.createElement('div');
  overlay.className = 'tx-confirm-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `<section class="tx-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="txConfirmTitle" aria-describedby="txConfirmMessage"><div class="tx-confirm-symbol" aria-hidden="true">✓</div><h2 id="txConfirmTitle">Konfirmasi transaksi</h2><p id="txConfirmMessage"></p><div id="txConfirmDetails" class="tx-confirm-details" aria-label="Ringkasan data transaksi"></div><label class="tx-confirm-check"><input type="checkbox" id="txConfirmCheck"><span>Saya sudah memeriksa dan memastikan data transaksi ini akurat.</span></label><div class="tx-confirm-actions"><button type="button" data-tx-cancel>Periksa kembali</button><button type="button" class="tx-confirm-continue" data-tx-continue disabled>Lanjutkan transaksi</button></div></section>`;
  overlay.querySelector('#txConfirmMessage').textContent = message;
  document.body.appendChild(overlay);

  const checkbox = overlay.querySelector('#txConfirmCheck');
  const continueButton = overlay.querySelector('[data-tx-continue]');
  const cancelButton = overlay.querySelector('[data-tx-cancel]');
  const detailsContainer = overlay.querySelector('#txConfirmDetails');
  const confirmedButtons = new WeakSet();
  let pendingAction = null;
  let lastFocused = null;

  function closeDialog() {
    overlay.hidden = true;
    if (overlay.parentElement !== document.body) {
      document.body.appendChild(overlay);
      overlay.style.cssText = '';
    }
    pendingAction = null;
    if (lastFocused && lastFocused.isConnected) lastFocused.focus();
  }

  function renderFormSummary(form) {
    detailsContainer.replaceChildren();
    if (!(form instanceof HTMLFormElement)) { detailsContainer.hidden = true; return; }
    detailsContainer.hidden = false;
    const controls = Array.from(form.querySelectorAll('input,select,textarea')).filter(function (control) {
      if (control.disabled || /^(hidden|button|submit|reset|file|password)$/i.test(control.type || '')) return false;
      if (control.type === 'checkbox' || control.type === 'radio') return control.checked;
      if (control.type === 'date' && !control.value) return false;
      if (!control.value.trim()) return false;
      if (control.closest('[hidden], [style*="display: none"], [style*="display:none"]')) return false;
      return true;
    });
    controls.forEach(function (control) {
      const row = control.closest('tr');
      const group = control.closest('.form-group, .field, .erp-filter-group');
      let label = control.labels && control.labels.length ? control.labels[0].textContent : '';
      if (!label && group) { const labelNode = group.querySelector('label'); if (labelNode) label = labelNode.textContent; }
      if (!label && row) {
        const cell = control.closest('td');
        const headings = row.closest('table')?.tHead?.rows[0]?.cells;
        label = control.getAttribute('aria-label') || (cell && headings?.[cell.cellIndex]?.textContent) || '';
      }
      const item = control.closest('.item-box, .bulk-feed-item-card, .pen-extra-row');
      if (item) {
        const position = [...item.parentElement.children].filter(node => node.classList.contains(item.classList[0])).indexOf(item);
        const number = position + (item.classList.contains('pen-extra-row') ? 2 : 1);
        label = `Barang ${number} · ${label || control.placeholder || 'Isian'}`;
      }
      label = String(label || control.getAttribute('aria-label') || control.placeholder || control.name || control.id || 'Isian').replace(/\s+/g, ' ').trim();
      if (control.type === 'checkbox' || control.type === 'radio') label += ' · Ya';
      const value = control.tagName === 'SELECT' ? (control.selectedOptions[0] ? control.selectedOptions[0].textContent.trim() : control.value) : control.value.trim();
      const card = document.createElement('div'); card.className = 'tx-confirm-detail';
      const title = document.createElement('span'); title.className = 'tx-confirm-detail-label'; title.textContent = label;
      const content = document.createElement('span'); content.className = 'tx-confirm-detail-value'; content.textContent = value;
      card.append(title, content); detailsContainer.appendChild(card);
    });
    if (!controls.length) { const empty = document.createElement('div'); empty.className = 'tx-confirm-details-empty'; empty.textContent = 'Tinjau isian formulir sebelum melanjutkan.'; detailsContainer.appendChild(empty); }
  }

  function askConfirmation(action, form) {
    pendingAction = action;
    renderFormSummary(form);
    lastFocused = document.activeElement;
    const activeDialog = lastFocused && lastFocused.closest ? lastFocused.closest('dialog[open]') : null;
    if (activeDialog) {
      activeDialog.appendChild(overlay);
      overlay.style.cssText = 'position:absolute;inset:0;z-index:2147483647;box-sizing:border-box;';
    } else {
      if (overlay.parentElement !== document.body) document.body.appendChild(overlay);
      overlay.style.cssText = '';
    }
    checkbox.checked = false;
    continueButton.disabled = true;
    overlay.hidden = false;
    checkbox.focus();
  }

  checkbox.addEventListener('change', function () {
    continueButton.disabled = !checkbox.checked;
  });
  cancelButton.addEventListener('click', closeDialog);
  continueButton.addEventListener('click', function () {
    if (!checkbox.checked || typeof pendingAction !== 'function') return;
    const action = pendingAction;
    closeDialog();
    action();
  });
  overlay.addEventListener('click', function (event) {
    if (event.target === overlay) closeDialog();
  });
  document.addEventListener('keydown', function (event) {
    if (overlay.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeDialog();
    } else if (event.key === 'Tab') {
      const active = [checkbox, cancelButton, continueButton].filter(control => !control.disabled);
      const edge = event.shiftKey ? active[0] : active.at(-1);
      if (document.activeElement === edge) {
        event.preventDefault();
        (event.shiftKey ? active.at(-1) : active[0]).focus();
      }
    }
  }, true);

  document.addEventListener('submit', function (event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.dataset.erpSaving === '1') { event.preventDefault(); event.stopImmediatePropagation(); return; }
    if (form.dataset.txConfirmed === '1') {
      delete form.dataset.txConfirmed;
      return;
    }
    if (form.hasAttribute('data-tx-skip') || /^(loginForm|formGantiPassword)$/i.test(form.id || '')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const submitter = event.submitter;
    askConfirmation(function () {
      form.dataset.txConfirmed = '1';
      if (typeof form.requestSubmit === 'function') {
        if (submitter && submitter.isConnected) form.requestSubmit(submitter);
        else form.requestSubmit();
      } else {
        delete form.dataset.txConfirmed;
        window.alert('Browser ini belum mendukung konfirmasi transaksi. Perbarui browser lalu coba lagi.');
      }
    }, form);
  }, true);

  const actionWords = /\b(simpan|kirim|submit|catat|setujui|acc|tolak|upload|unggah|batalkan|batal acc|hapus|mutasi|koreksi|nonaktifkan|aktifkan|terima|konfirmasi|buat akun|tambah unit|tambah gudang)\b/i;
  document.addEventListener('click', function (event) {
    const button = event.target.closest && event.target.closest('button, input[type="button"], input[type="submit"]');
    if (!button || button.disabled || button.dataset.txConfirmControl === '1') return;
    if (button.dataset.erpActivity === 'write') { event.preventDefault(); event.stopImmediatePropagation(); return; }
    if (button.type === 'submit') return; // Submit forms are checked at the submit event.
    if (confirmedButtons.has(button)) {
      confirmedButtons.delete(button);
      return;
    }
    const label = [button.innerText, button.value, button.getAttribute('aria-label'), button.title].filter(Boolean).join(' ');
    if (button.hasAttribute('data-tx-skip') || (document.body.hasAttribute('data-tx-explicit') && !button.hasAttribute('data-tx-confirm'))) return;
    if (!button.hasAttribute('data-tx-confirm')) {
      if (button.closest('.stock-section-nav,.portal-tabs,.tabs,.admin-management-tabs,.report-tabs,.module-submenu,.production-menu')) return;
      const handler = button.getAttribute('onclick') || '';
      if (button.getAttribute('role') === 'tab' || /^\s*(?:switchTab|showTab|bukaModal|tutupModal)\s*\(/.test(handler)) return;
      if (!actionWords.test(label)) return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    askConfirmation(function () {
      confirmedButtons.add(button);
      button.click();
    }, button.form);
  }, true);


  function installTransactionFeedback() {
    const originalFetch = window.fetch;
    if (typeof originalFetch !== 'function') return;
    const readLabels = {getCentralDispatchOptions: 'Memuat tiket dan stok pengiriman', getPendingTransfers: 'Memuat antrean mutasi', getStokBarang: 'Memuat data stok', getMasterBarang: 'Memuat master barang', getRiwayat: 'Memuat riwayat permintaan'};
    const excluded = /^(get|validate|login|logout|check|list|load|search|refresh|verify|export|download)/i;
    const silentReads = new Set(['getApplicantDecisionNotices','validateSession','getStockDateEntryMode']);
    const actionLabels = {
      prosesPenerimaanBarang: 'Penerimaan barang', prosesPemakaianBarang: 'Pemakaian barang',
      prosesPemakaianBarangBulk: 'Pemakaian beberapa barang', mutasiAntarGudangSatuUnit: 'Mutasi antar gudang',
      ajukanTransferAntarUnit: 'Mutasi antar unit', konfirmasiTerimaTransfer: 'Penerimaan mutasi',
      mergeDuplicateStockByMaster: 'Penggabungan stok', convertDuplicateStockUnits: 'Konversi satuan',
      approveStocktake: 'Persetujuan stok opname', koreksiStok: 'Koreksi stok', koreksiStokBulk: 'Saldo awal stok',
      saveProductionDaily: 'Laporan produksi harian', addProductionPeriods: 'Periode pemeliharaan',
      advanceProductionPhase: 'Perubahan fase pemeliharaan', addMasterKandang: 'Master kandang',
      submitPermintaan: 'Permintaan barang', saveEmployeeLetter: 'Surat karyawan',
      submitPermintaanPerbaikan: 'Pengajuan', editPermintaanPerbaikan: 'Perubahan pengajuan',
      uploadFotoPerbaikan: 'Unggah foto', gantiFotoPerbaikan: 'Penggantian foto',
      createCentralDispatch: 'Pengiriman berdasarkan tiket', prosesAccAdminMutasi: 'Keputusan mutasi',
      adminKonfirmasi: 'Keputusan permintaan barang', teknisiKonfirmasi: 'Keputusan Kepala Teknisi',
      editPermintaan: 'Revisi permintaan barang', updateStatusPerbaikan: 'Tindak lanjut pengajuan',
      uploadDokumenPerbaikan: 'Unggah PDF pengajuan', uploadPdfTiket: 'Unggah PDF permintaan',
      catatPemenuhanItem: 'Pemenuhan permintaan', runStockIntegrityCheck: 'Pemeriksaan stok',
      changePassword: 'Perubahan kata sandi', hapusTransaksiStok: 'Pembatalan transaksi stok'
    };

    const stack = document.createElement('div');
    stack.className = 'tx-feedback-stack';
    const readProgress = document.createElement('div');
    readProgress.className = 'erp-read-progress';
    readProgress.hidden = true;
    readProgress.setAttribute('role', 'status');
    readProgress.appendChild(document.createElement('span'));
    document.body.append(stack, readProgress);
    const pending = new Map(), reading = new Map(), controlCounts = new WeakMap();
    let busyCard, busyTimer, outcome, readTimer, actionSource, navigationOperation;
    let sourceSequence = 0;
    function rememberSource(button, form) {
      const sequence = ++sourceSequence;
      actionSource = {button, form};
      // A click can perform local validation without issuing an API request.
      queueMicrotask(() => { if (sourceSequence === sequence) actionSource = undefined; });
    }
    document.addEventListener('click', event => {
      const button = event.target.closest?.('button, input[type="button"], input[type="submit"]');
      if (button && !button.disabled) rememberSource(button, button.form);
    }, true);
    document.addEventListener('submit', event => rememberSource(event.submitter, event.target), true);
    function markControl(source, write) {
      const button = source?.button, form = source?.form;
      if (!button) return () => {};
      let count = controlCounts.get(button);
      if (!count) { count = {read:0, write:0, busy:button.getAttribute('aria-busy')}; controlCounts.set(button,count); }
      const key = write ? 'write' : 'read';
      count[key]++;
      const render = () => {
        if (count.write || count.read) {
          button.dataset.erpActivity = count.write ? 'write' : 'read';
          button.setAttribute('aria-busy','true');
        } else {
          delete button.dataset.erpActivity;
          if (count.busy === null) button.removeAttribute('aria-busy');
          else button.setAttribute('aria-busy',count.busy);
          controlCounts.delete(button);
        }
      };
      if (write && form) form.dataset.erpSaving = '1';
      render();
      return () => {
        count[key]--;
        if (write && form && !count.write) delete form.dataset.erpSaving;
        render();
      };
    }
    function showInActiveLayer() {
      const host = document.querySelector('dialog[open]') || document.body;
      if (stack.parentElement !== host) host.appendChild(stack);
      stack.hidden = !overlay.hidden;
    }
    document.addEventListener('close', () => queueMicrotask(showInActiveLayer), true);
    new MutationObserver(showInActiveLayer).observe(overlay,{attributes:true,attributeFilter:['hidden']});
    showInActiveLayer();
    function updateReading() {
      if (!reading.size) {
        clearTimeout(readTimer);
        readTimer = undefined;
        readProgress.hidden = true;
        return;
      }
      const label = [...reading.values()].at(-1);
      readProgress.firstElementChild.textContent = label;
      if (!readProgress.hidden || readTimer !== undefined) return;
      readTimer = setTimeout(() => {
        readTimer = undefined;
        readProgress.hidden = !reading.size;
      }, 180);
    }
    function trackReading(label, source) {
      const operation = Symbol(label);
      const release = markControl(source,false);
      reading.set(operation,label);
      updateReading();
      return () => {
        if (!reading.delete(operation)) return;
        release();
        updateReading();
      };
    }

    function makeCard(state, title, detail) {
      const card = document.createElement('div');
      card.className = 'tx-feedback-card';
      card.dataset.state = state;
      const message = document.createElement('div');
      message.setAttribute('role', state === 'error' || state === 'unknown' ? 'alert' : 'status');
      const heading = document.createElement('strong');
      heading.textContent = title;
      const description = document.createElement('small');
      description.textContent = detail;
      description.hidden = !detail;
      message.append(heading, description);
      const icon = document.createElement('span');
      icon.className = 'tx-feedback-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = state === 'busy' ? '' : state === 'success' ? '✓' : '!';
      card.append(icon, message);
      return card;
    }

    function updateBusy() {
      showInActiveLayer();
      if (!pending.size) {
        clearTimeout(busyTimer);
        busyTimer = undefined;
        busyCard?.remove();
        busyCard = undefined;
        if (outcome) outcome.card.hidden = false;
        return;
      }
      if (busyCard) {
        busyCard.querySelector('small').textContent = pending.size === 1 ? [...pending.values()][0] : pending.size + ' proses berjalan';
        return;
      }
      if (busyTimer !== undefined) return;
      busyTimer = setTimeout(() => {
        busyTimer = undefined;
        if (!pending.size) return;
        if (outcome) outcome.card.hidden = true;
        busyCard = makeCard('busy', 'Sedang diproses', [...pending.values()].at(-1));
        stack.appendChild(busyCard);
        updateBusy();
      }, 450);
    }

    function notify(state, label, detail, lookup, apiResult = false) {
      showInActiveLayer();
      if (!apiResult && outcome?.apiResult && Date.now()-outcome.updated < 1800) {
        // The page usually repeats the same response after its request resolves.
        if (outcome.state === state || outcome.state === 'unknown') {
          const description = outcome.card.querySelector('small');
          const extra = String(detail || '').trim();
          if (outcome.state !== 'unknown' && extra && !description.textContent.includes(extra) && (!description.textContent || !extra.includes(description.textContent))) {
            description.textContent += (description.textContent ? '\n' : '')+extra;
            description.hidden = false;
          }
          return;
        }
      }
      if (outcome?.state === 'unknown' && state === 'success') return;
      outcome?.dismiss();
      const title = state === 'success' ? label : state === 'error' ? label : 'Status penyimpanan belum terkonfirmasi';
      const card = makeCard(state, title, String(detail || '').slice(0, 900));
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'tx-feedback-close';
      close.dataset.txConfirmControl = '1';
      close.setAttribute('aria-label', 'Tutup notifikasi');
      close.textContent = '×';
      let timer;
      const dismiss = () => { clearTimeout(timer); card.remove(); if(outcome?.card===card)outcome=undefined; };
      close.addEventListener('click', dismiss);
      if (state === 'unknown' && lookup) {
        const check = document.createElement('button');
        check.type = 'button';
        check.className = 'btn btn-outline';
        check.dataset.txConfirmControl = '1';
        check.textContent = 'Cek Status';
        card.querySelector('div').appendChild(check);
        check.addEventListener('click', async () => {
          check.disabled = true;
          const details = card.querySelector('small');
          details.textContent = 'Memeriksa ID ' + lookup.id;
          try {
            const response = await originalFetch.call(window, lookup.input, {
              method:'POST', headers:{'Content-Type':'text/plain;charset=UTF-8'},
              body:JSON.stringify({action:'getStockTransactionStatus', idTransaksi:lookup.id, token:lookup.token})
            });
            const data = await response.json();
            if (data.status !== 'success') throw new Error(data.message || 'Status gagal diperiksa.');
            const audit = Number(data.audit || 0), journal = Number(data.journal || 0);
            details.textContent = lookup.id + ' · ' + (audit || journal ?
              'Catatan ditemukan. ' + audit + ' audit, ' + journal + ' jurnal yang dapat diakses. Cocokkan dengan transaksi Anda.' :
              'Belum ditemukan catatan yang dapat diakses. Cek kembali sebelum mengulang.');
          } catch (error) {
            details.textContent = lookup.id + ' · ' + (error.message || 'Status belum dapat diperiksa.');
          } finally { check.disabled = false; }
        });
      }
      card.appendChild(close);
      outcome = {card,dismiss,state,apiResult,updated:Date.now()};
      card.hidden = Boolean(busyCard);
      stack.insertBefore(card, busyCard || null);
      if (state === 'success') {
        const restart = () => { clearTimeout(timer); timer = setTimeout(dismiss, 8500); };
        card.addEventListener('pointerenter', () => clearTimeout(timer));
        card.addEventListener('pointerleave', restart);
        card.addEventListener('focusin', () => clearTimeout(timer));
        card.addEventListener('focusout', restart);
        restart();
      }
    }

    function transactionAction(input, init) {
      
      try {
        const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href);
        if (url.hostname !== 'script.google.com' || !url.pathname.startsWith('/macros/s/')) return '';
        const match = typeof init?.body === 'string' && init.body.match(/"action"\s*:\s*"([A-Za-z][A-Za-z0-9_]*)"/);
        return match ? match[1] : url.searchParams.get('action') || '';
      } catch (_) { return ''; }
    }

    function resultDetail(action,payload,result) {
      const detail = [result.message];
      const id = result.nomorSuratJalan || result.idTransaksi || result.kodeTiket || result.id || payload.idTransaksi;
      if (id && !String(result.message || '').includes(id)) detail.push('Referensi '+id);
      if (Number.isFinite(result.saldoSebelum) && Number.isFinite(result.saldoSesudah)) {
        const format = new Intl.NumberFormat('id-ID',{maximumFractionDigits:8});
        detail.push('Saldo '+format.format(result.saldoSebelum)+' → '+format.format(result.saldoSesudah));
      }
      let next = '';
      const decision = payload.statusPermintaan || payload.status || '';
      if (['submitPermintaan','editPermintaan','submitPermintaanPerbaikan','editPermintaanPerbaikan'].includes(action)) next = 'Cetak formulir, lengkapi tanda tangan, lalu unggah PDF dari tiket yang sama.';
      if (action === 'teknisiKonfirmasi' && decision === 'ACC') next = 'Unggah PDF bertanda tangan Kepala Teknisi untuk melanjutkan ke Admin.';
      if (action === 'updateStatusPerbaikan' && payload.stage === 'TERIMA_BAGIAN') next = 'Buka detail tiket untuk memilih ACC, revisi, atau tolak.';
      if (action === 'updateStatusPerbaikan' && payload.stage === 'TEKNISI' && decision === 'ACC') next = 'Unggah PDF bertanda tangan Kepala Bagian untuk meneruskan ke General Manager.';
      if (action === 'updateStatusPerbaikan' && payload.stage === 'ADMIN' && decision === 'ACC') next = 'Pantau pelaksanaan di Daftar Progres.';
      if (action === 'adminKonfirmasi' && decision === 'ACC') next = 'Pantau pemenuhan dan penerimaan farm di Riwayat Permintaan.';
      if (action === 'uploadDokumenPerbaikan' && result.statusPermintaan === 'PENDING_ADMIN') next = 'Tiket menunggu keputusan General Manager.';
      if (action === 'createCentralDispatch') next = 'Buka surat jalan. Gudang tujuan mengonfirmasi setelah barang tiba.';
      if (action === 'saveProductionDaily') next = 'Hasil pencatatan dapat ditinjau di Report & Grafik.';
      if (action === 'saveEmployeeLetter') next = 'Surat tersimpan dapat dicetak kembali dari riwayat.';
      if (next) detail.push(next);
      return detail.filter(Boolean).join('\n');
    }
    window.erpFeedback = {
      message(message, state = 'success') {
        if (!message || /^(menyimpan|sedang memproses|sedang menyimpan|memuat)(?:\s|…)/i.test(message)) return;
        notify(state, state === 'error' ? 'Perlu perhatian' : 'Informasi', message);
      },
      dismissSuccess() { if (outcome?.state === 'success') outcome.dismiss(); }
    };
    window.fetch = function (input, init) {
      const action = transactionAction(input, init);
      if (!action || silentReads.has(action)) return originalFetch.call(window,input,init);
      const source = actionSource;
      const readOnly = excluded.test(action);
      const label = readOnly ? readLabels[action] || 'Memuat data…' : actionLabels[action] || 'Transaksi';
      const operation = Symbol(action);
      let payload = {};
      if (!readOnly) { try { payload=JSON.parse(init.body); } catch (_) {} }
      const release = readOnly ? trackReading(label,source) : markControl(source,true);
      if (!readOnly) {
        if (!pending.size && outcome?.state !== 'unknown') outcome?.dismiss();
        pending.set(operation,label);
        updateBusy();
      }
      let finished = false;
      const finish = (response,result) => {
        if (finished) return;
        finished = true;
        release();
        if (readOnly) return;
        pending.delete(operation);
        updateBusy();
        if (response?.ok && result?.status === 'success') {
          window.dispatchEvent(new CustomEvent('erp:transaction-saved',{detail:{action}}));
          notify('success',label+' berhasil',resultDetail(action,payload,result),null,true);
        } else if (result?.status === 'error') {
          notify('error',label+' gagal',result.message || 'Periksa isian dan coba lagi.',null,true);
        } else {
          const id = payload.idTransaksi || (action === 'createCentralDispatch' && payload.operationId ? 'SJ-'+payload.operationId : '');
          const lookup = id && payload.token && /(?:^|\/)stock(?:\.html)?\/?$/.test(location.pathname) ? {input,id,token:payload.token} : null;
          notify('unknown',label,(id ? 'Referensi '+id+' · ' : '')+'Periksa riwayat sebelum mengirim ulang. Pertahankan isian yang sama jika perlu mencoba lagi.',lookup,true);
        }
      };
      let request;
      try { request = originalFetch.call(window,input,init); }
      catch(error) { finish(); throw error; }
      return request.then(response => {
        const parseJson = response.json.bind(response);
        const parseText = response.text.bind(response);
        const cleanup = setTimeout(() => finish(), 30000);
        response.json = () => parseJson().then(result => {
          clearTimeout(cleanup);
          finish(response,result);
          return result;
        }, error => { clearTimeout(cleanup); finish(); throw error; });
        response.text = () => parseText().then(result => {
          clearTimeout(cleanup);
          if (readOnly) finish();
          else { try { finish(response,JSON.parse(result)); } catch (_) { finish(); } }
          return result;
        }, error => { clearTimeout(cleanup); finish(); throw error; });
        return response;
      }, error => { finish(); throw error; });
    };
    document.addEventListener('click', event => {
      const link = event.target.closest?.('a[href]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.download || (link.target && link.target !== '_self')) return;
      const target = new URL(link.href,location.href);
      if (target.origin !== location.origin || target.pathname === location.pathname) return;
      navigationOperation?.();
      const finish = trackReading('Membuka halaman…');
      navigationOperation = finish;
      setTimeout(finish,15000);
    });
    window.addEventListener('pageshow', () => navigationOperation?.());
    window.transactionFeedbackInstalled = true;
  }

  installTransactionFeedback();
})();

// Shared document evidence rendered from a persisted transaction or decision.
window.documentStampHtml = function(id, actor, time, pendingLabel) {
  const escape = value => String(value == null ? '' : value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  if (!id || !time) return '<div style="font:10px/1.35 Arial,sans-serif;color:#64748b;margin-top:4px">'+escape(pendingLabel||'Belum tercatat di sistem')+'</div>';
  return '<div style="font:10px/1.35 Arial,sans-serif;color:#24583d;margin-top:4px;overflow-wrap:anywhere"><b>ID: '+escape(id)+'</b><br>'+escape(actor||'-')+'<br>'+escape(time)+' WIB</div>';
};