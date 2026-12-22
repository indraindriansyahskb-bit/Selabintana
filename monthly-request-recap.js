(function () {
  'use strict';

  window.mountMonthlyRequestRecap = function ({role, module, nav, panels, request, buttonClass, onOpen}) {
    if (String(role || '').toUpperCase() !== 'ADMIN') return null;
    const menu = document.querySelector(nav);
    if (!menu) return null;
    const title = {Barang:'Permintaan Barang', Perbaikan:'Permintaan Perbaikan', Proposal:'Proposal Permintaan'}[module];
    const fields = [
      ['unit','Unit/Farm'], ['akun','Akun pemohon'], ['diajukan','Pengajuan'],
      ['acc','ACC bulan ini'], ['revisi','Revisi bulan ini'], ['ditolak','Ditolak dari pengajuan'],
      ['selesai','Selesai dari pengajuan'], ['selesaiBulan','Selesai bulan ini'], ['ditolakBulan','Ditolak bulan ini']
    ];
    if (module === 'Perbaikan') fields.push(['mutasiAset','Mutasi aset'], ['sparepart','Pemakaian sparepart'], ['sparepartKembali','Pengembalian sparepart']);

    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = buttonClass;
    tab.innerHTML = '<i class="fa-solid fa-chart-column" aria-hidden="true"></i> Rekap Bulanan';
    tab.setAttribute('aria-controls','monthlyRequestRecapPanel');
    tab.addEventListener('click',onOpen);
    menu.appendChild(tab);

    const panel = document.createElement('section');
    panel.id = 'monthlyRequestRecapPanel';
    panel.className = module === 'Barang' ? 'erp-card' : 'card';
    panel.hidden = true;
    panel.style.cssText = 'margin-bottom:16px';
    panel.innerHTML = '<div style="padding:18px;border-bottom:1px solid #dbe5dd"><h2 style="font-size:16px;margin:0;color:#285c40">Rekap Bulanan '+title+'</h2></div><div style="padding:18px"><p style="margin:0 0 14px;color:#53685d">Pengajuan pada bulan terpilih, status terkini dan keputusan pada bulan tersebut.</p><div style="display:flex;align-items:end;gap:10px;flex-wrap:wrap;margin-bottom:14px"><label style="display:grid;gap:5px">Bulan<input type="month" aria-label="Bulan rekap" style="min-height:36px;padding:6px 10px;border:1px solid #b9ccbf;border-radius:6px"></label><button type="button" class="btn btn-primary primary" data-show>Tampilkan</button><button type="button" class="btn btn-outline" data-export disabled>Ekspor CSV</button></div><div class="erp-table-responsive" style="overflow:auto" role="region" aria-live="polite" data-result></div></div>';
    menu.after(panel);

    const month = panel.querySelector('input');
    const result = panel.querySelector('[data-result]');
    const show = panel.querySelector('[data-show]');
    const exportButton = panel.querySelector('[data-export]');
    month.value = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit'}).format(new Date());
    let rows = [], loadedMonth = '', generation = 0;

    function reset() {
      generation++;
      rows = [];
      loadedMonth = '';
      exportButton.disabled = true;
      show.disabled = false;
      result.textContent = 'Pilih bulan lalu klik Tampilkan.';
    }
    function render() {
      if (!rows.length) {
        result.textContent = 'Tidak ada aktivitas pada bulan tersebut.';
        return;
      }
      const table = document.createElement('table');
      table.className = 'erp-table';
      table.style.cssText = 'width:100%;border-collapse:collapse;font-size:12px';
      const head = table.createTHead().insertRow();
      fields.forEach(([,label]) => {
        const th = document.createElement('th');
        th.textContent = label;
        th.scope = 'col';
        th.style.cssText = 'padding:9px;border:1px solid #dbe5dd;background:#edf4ef;color:#285c40';
        head.appendChild(th);
      });
      const body = table.createTBody();
      rows.forEach(row => {
        const tr = body.insertRow();
        fields.forEach(([key]) => {
          const td = tr.insertCell();
          td.textContent = row[key] ?? 0;
          td.style.cssText = 'padding:9px;border:1px solid #dbe5dd';
        });
      });
      result.replaceChildren(table);
    }
    async function load() {
      if (!month.value || show.disabled) return;
      const selected = month.value, operation = ++generation;
      rows = [];
      loadedMonth = '';
      show.disabled = true;
      exportButton.disabled = true;
      result.textContent = 'Memuat rekap…';
      try {
        const response = await request({action:'getMonthlyRequestRecap',month:selected,recapModule:module});
        if (operation !== generation) return;
        if (response.status !== 'success') throw Error(response.message || 'Rekap gagal dimuat.');
        rows = (response.data || []).filter(row => row.modul === module);
        loadedMonth = selected;
        render();
        exportButton.disabled = !rows.length;
      } catch (error) {
        if (operation === generation) result.textContent = error.message || 'Rekap gagal dimuat.';
      } finally {
        if (operation === generation) show.disabled = false;
      }
    }
    function exportCsv() {
      if (!rows.length || loadedMonth !== month.value) return;
      const cell = value => '"' + String(value ?? '').replace(/^[=+@-]/,"'$&").replace(/"/g,'""') + '"';
      const csv = [fields.map(([,label]) => cell(label)).join(','), ...rows.map(row => fields.map(([key]) => cell(row[key])).join(','))].join('\r\n');
      const url = URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8;'}));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Rekap-'+module+'-'+loadedMonth+'.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url),1000);
    }
    month.addEventListener('change',reset);
    show.addEventListener('click',load);
    exportButton.addEventListener('click',exportCsv);
    reset();
    return {
      open() {
        panels.forEach(id => { document.getElementById(id).hidden = true; });
        menu.querySelectorAll('button').forEach(button => {
          button.classList.toggle('active',button === tab);
          button.removeAttribute('aria-current');
        });
        tab.setAttribute('aria-current','page');
        panel.hidden = false;
        return true;
      },
      close() {
        panel.hidden = true;
        tab.classList.remove('active');
        tab.removeAttribute('aria-current');
      }
    };
  };
})();
