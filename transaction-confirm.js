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
  document.head.appendChild(style);

  const overlay = document.createElement('div');
  overlay.className = 'tx-confirm-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `<section class="tx-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="txConfirmTitle" aria-describedby="txConfirmMessage"><h2 id="txConfirmTitle">Konfirmasi transaksi</h2><p id="txConfirmMessage"></p><div id="txConfirmDetails" class="tx-confirm-details" aria-label="Ringkasan data transaksi"></div><label class="tx-confirm-check"><input type="checkbox" id="txConfirmCheck"><span>Saya sudah memeriksa dan memastikan data transaksi ini akurat.</span></label><div class="tx-confirm-actions"><button type="button" data-tx-cancel>Periksa kembali</button><button type="button" class="tx-confirm-continue" data-tx-continue disabled>Lanjutkan transaksi</button></div></section>`;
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
    const seen = new Set();
    controls.slice(0, 40).forEach(function (control) {
      const row = control.closest('tr');
      const group = control.closest('.form-group, .field');
      let label = control.labels && control.labels.length ? control.labels[0].textContent : '';
      if (!label && group) { const labelNode = group.querySelector('label'); if (labelNode) label = labelNode.textContent; }
      if (!label && row) { const cells = Array.from(row.children); const index = Array.from(control.parentElement.children).indexOf(control); label = cells[0] ? cells[0].textContent : ''; }
      label = String(label || control.getAttribute('aria-label') || control.placeholder || control.name || control.id || 'Isian').replace(/\s+/g, ' ').trim();
      if (control.type === 'checkbox' || control.type === 'radio') label += ' · Ya';
      const value = control.tagName === 'SELECT' ? (control.selectedOptions[0] ? control.selectedOptions[0].textContent.trim() : control.value) : control.value.trim();
      const key = label + '\u0000' + value;
      if (seen.has(key)) return;
      seen.add(key);
      const card = document.createElement('div'); card.className = 'tx-confirm-detail';
      const title = document.createElement('span'); title.className = 'tx-confirm-detail-label'; title.textContent = label;
      const content = document.createElement('span'); content.className = 'tx-confirm-detail-value'; content.textContent = value;
      card.append(title, content); detailsContainer.appendChild(card);
    });
    if (!controls.length) { const empty = document.createElement('div'); empty.className = 'tx-confirm-details-empty'; empty.textContent = 'Tinjau isian formulir sebelum melanjutkan.'; detailsContainer.appendChild(empty); }
    if (controls.length > 40) { const more = document.createElement('div'); more.className = 'tx-confirm-details-empty'; more.textContent = `Menampilkan 40 dari ${controls.length} isian. Periksa detail lainnya pada formulir.`; detailsContainer.appendChild(more); }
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
    overlay.hidden = true;
    pendingAction = null;
    action();
  });
  overlay.addEventListener('click', function (event) {
    if (event.target === overlay) closeDialog();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !overlay.hidden) closeDialog();
  });

  document.addEventListener('submit', function (event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.dataset.txConfirmed === '1') {
      delete form.dataset.txConfirmed;
      return;
    }
    if (/^(loginForm|formGantiPassword)$/i.test(form.id || '')) return;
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
    if (button.type === 'submit') return; // Submit forms are checked at the submit event.
    if (confirmedButtons.has(button)) {
      confirmedButtons.delete(button);
      return;
    }
    const label = [button.innerText, button.value, button.getAttribute('aria-label'), button.title].filter(Boolean).join(' ');
    if (!actionWords.test(label)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    askConfirmation(function () {
      confirmedButtons.add(button);
      button.click();
    });
  }, true);
})();
