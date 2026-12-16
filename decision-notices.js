(function () {
  window.mountDecisionNotices = function ({fetchNotices, openTicket, account}) {
    const panel = document.getElementById('decisionNotices');
    if (!panel) return () => {};
    const toolbar = document.querySelector('.erp-topbar .module-shortcuts, .top .module-shortcuts');
    if (!toolbar) return () => {};
    const bell = document.createElement('button');
    bell.type = 'button';
    bell.className = 'btn btn-outline decision-bell';
    bell.setAttribute('aria-controls', panel.id);
    bell.setAttribute('aria-expanded', 'false');
    bell.innerHTML = '<i class="fa-solid fa-bell" aria-hidden="true"></i><span class="decision-count" hidden></span>';
    const badge = bell.querySelector('span');
    toolbar.insertAdjacentElement('afterend', bell);
    document.body.appendChild(panel);
    panel.classList.add('decision-popover');
    const style = document.createElement('style');
    style.textContent = `
      .decision-bell{position:relative;flex:none;color:#265b41;background:#fff;border:1px solid #d9e5dc;border-radius:8px;min-width:34px;min-height:34px}
      .decision-bell:focus-visible{outline:2px solid #508164;outline-offset:2px}
      .decision-count{position:absolute;top:-6px;right:-5px;min-width:17px;padding:0 3px;border-radius:12px;background:#a82d37;color:#fff;font:700 10px/17px system-ui;text-align:center}
      .decision-popover{position:fixed;z-index:9990;inset:auto;width:min(390px,calc(100vw - 20px));max-height:min(65vh,520px);overflow:auto;margin:0!important;box-sizing:border-box;background:#fff;color:#25382e;border:1px solid #d9e5dc;border-radius:12px;box-shadow:0 12px 32px #18382629}
      .decision-popover p{overflow-wrap:anywhere;white-space:pre-wrap}
      .decision-popover article button+button{margin-left:6px}
      @media print{.decision-bell,.decision-popover{display:none!important}}
    `;
    document.head.appendChild(style);

    function positionPanel() {
      const rect = bell.getBoundingClientRect();
      panel.style.top = Math.round(rect.bottom + 6) + 'px';
      panel.style.right = Math.max(10, Math.round(window.innerWidth - rect.right)) + 'px';
    }

    function setOpen(open, restoreFocus = false) {
      panel.hidden = !open;
      bell.setAttribute('aria-expanded', String(open));
      if (open) positionPanel();
      if (restoreFocus) bell.focus();
    }

    bell.addEventListener('click', () => {
      setOpen(panel.hidden);
      if (!panel.hidden) sync();
    });
    document.addEventListener('click', event => {
      if (!panel.hidden && !panel.contains(event.target) && !bell.contains(event.target)) setOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); setOpen(false, true); }
    });
    window.addEventListener('resize', () => { if (!panel.hidden) positionPanel(); });
    const cards = panel.querySelector('[data-decision-items]');
    const refresh = panel.querySelector('[data-decision-refresh]');
    const storageKey = 'selabintana:decision-read:' + account.toLowerCase() + ':' + location.pathname;
    let dismissed = [];
    try { dismissed = JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch (_) {}
    if (!Array.isArray(dismissed)) dismissed = [];
    let loading;
    let notices = [];

    function render() {
      cards.replaceChildren();
      for (const row of notices) {
        const key = JSON.stringify([row.id,row.version,row.note]);
        if (!row.revision && dismissed.includes(key)) continue;
        const card = document.createElement('article');
        card.style.cssText = 'padding:10px 0;border-top:1px solid #d9e5dc';
        const title = document.createElement('strong');
        title.textContent = (row.revision ? 'Perlu revisi' : 'Ditolak') + ' · ' + row.id;
        const message = document.createElement('p');
        message.textContent = row.title + ' — ' + (row.note ? row.from + ' · ' + row.note : 'Tidak ada catatan tambahan.');
        const open = document.createElement('button');
        open.type = 'button';
        open.className = 'btn btn-outline';
        open.textContent = 'Buka Tiket';
        open.addEventListener('click', async () => {
          open.disabled = true;
          try { await openTicket(row.id); setOpen(false); }
          catch (_) { message.textContent = 'Tiket belum bisa dibuka. Coba lagi.'; }
          finally { open.disabled = false; }
        });
        card.append(title,message,open);
        if (!row.revision) {
          const seen = document.createElement('button');
          seen.type = 'button';
          seen.className = 'btn btn-outline';
          seen.textContent = 'Tandai Sudah Dibaca';
          seen.addEventListener('click', () => {
            dismissed = [...dismissed.filter(id => id !== key), key].slice(-500);
            try { localStorage.setItem(storageKey, JSON.stringify(dismissed)); } catch (_) {}
            render();
          });
          card.appendChild(seen);
        }
        cards.appendChild(card);
      }
      const count = cards.childElementCount;
      badge.textContent = count > 99 ? '99+' : String(count);
      badge.hidden = count === 0;
      bell.setAttribute('aria-label', count ? 'Notifikasi, ' + count + ' catatan permintaan' : 'Notifikasi, tidak ada catatan');
      bell.title = 'Notifikasi permintaan';
      if (!count) cards.textContent = 'Belum ada catatan revisi atau penolakan.';

    }

    function sync(afterChange = false) {
      if (loading) return afterChange === true ? loading.then(() => sync()) : loading;
      loading = Promise.resolve().then(fetchNotices).then(json => {
        if (json.status === 'success' && Array.isArray(json.data)) {
          notices = json.data;
          render();
        }
        else if (!cards.childElementCount) cards.textContent = 'Notifikasi belum dapat dimuat.';
      }).catch(() => {
        if (!cards.childElementCount) cards.textContent = 'Notifikasi belum dapat dimuat. Coba muat ulang.';
      }).finally(() => { loading = null; });
      return loading;
    }
    bell.setAttribute('aria-label', 'Notifikasi permintaan');
    cards.textContent = 'Memuat notifikasi…';
    refresh.addEventListener('click', sync);
    window.addEventListener('focus', sync);
    window.setInterval(() => { if (!document.hidden) sync(); }, 90000);
    sync();
    return sync;
  };
})();
