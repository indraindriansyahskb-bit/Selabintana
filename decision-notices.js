(function () {
  window.mountDecisionNotices = function ({fetchNotices, openTicket, account}) {
    const panel = document.getElementById('decisionNotices');
    if (!panel) return () => {};
    const cards = panel.querySelector('[data-decision-items]');
    const refresh = panel.querySelector('[data-decision-refresh]');
    const storageKey = 'selabintana:decision-read:' + account.toLowerCase() + ':' + location.pathname;
    let dismissed = [];
    try { dismissed = JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch (_) {}
    if (!Array.isArray(dismissed)) dismissed = [];
    let loading;

    function render(rows) {
      cards.replaceChildren();
      for (const row of rows) {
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
          try { await openTicket(row.id); }
          catch (_) { message.textContent = 'Tiket belum bisa dibuka. Coba lagi.'; }
          finally { open.disabled = false; }
        });
        card.append(title,message,open);
        if (!row.revision) {
          const seen = document.createElement('button');
          seen.type = 'button';
          seen.className = 'btn btn-outline';
          seen.textContent = 'Tandai Dibaca';
          seen.addEventListener('click', () => {
            dismissed = [...dismissed.filter(id => id !== key), key].slice(-500);
            try { localStorage.setItem(storageKey, JSON.stringify(dismissed)); } catch (_) {}
            render(rows);
          });
          card.appendChild(seen);
        }
        cards.appendChild(card);
      }
      panel.hidden = !cards.childElementCount;
    }

    function sync(afterChange = false) {
      if (loading) return afterChange === true ? loading.then(() => sync()) : loading;
      loading = Promise.resolve().then(fetchNotices).then(json => {
        if (json.status === 'success' && Array.isArray(json.data)) render(json.data);
      }).catch(() => {}).finally(() => { loading = null; });
      return loading;
    }
    refresh.addEventListener('click', sync);
    window.addEventListener('focus', sync);
    window.setInterval(() => { if (!document.hidden) sync(); }, 90000);
    sync();
    return sync;
  };
})();
