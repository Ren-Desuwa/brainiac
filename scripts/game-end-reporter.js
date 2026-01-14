// game-end-reporter.js — Unified end-game reporting UI
(function(){
  function createModal(){
    const modal = document.createElement('div');
    modal.className = 'ger-modal';
    modal.style.position = 'fixed';
    modal.style.left = '0';
    modal.style.top = '0';
    modal.style.width = '100%';
    modal.style.height = '100%';
    modal.style.display = 'block';
    modal.style.background = '';
    modal.style.zIndex = 10000;

    const panel = document.createElement('div');
    panel.style.width = '100%';
    panel.style.height = '100%';
    panel.style.overflow = 'auto';
    panel.style.background = '#071018';
    panel.style.color = '#fff';
    panel.style.borderRadius = '0';
    panel.style.padding = '18px 24px';
    panel.style.boxShadow = 'none';
    panel.style.display = 'flex';
    panel.style.flexDirection = 'column';

    modal.appendChild(panel);
    return {modal, panel};
  }

  function drawBarChart(canvas, data, color){
    const ctx = canvas.getContext('2d');
    const w = canvas.width; const h = canvas.height; ctx.clearRect(0,0,w,h);
    if (!data || data.length === 0) return;
    const max = Math.max(...data);
    const barW = w / data.length;
    ctx.fillStyle = color || '#00ff88';
    data.forEach((v,i)=>{
      const bw = Math.max(2, barW*0.8);
      const bh = (v / max) * (h - 20);
      const x = i * barW + (barW - bw)/2;
      const y = h - bh;
      ctx.fillRect(x, y, bw, bh);
    });
  }

  function drawLineChart(canvas, data, color){
    const ctx = canvas.getContext('2d');
    const w = canvas.width; const h = canvas.height; ctx.clearRect(0,0,w,h);
    if (!data || data.length === 0) return;
    const max = Math.max(...data);
    ctx.strokeStyle = color || '#00a2ff'; ctx.lineWidth = 2; ctx.beginPath();
    data.forEach((v,i)=>{
      const x = (i / Math.max(1, data.length-1)) * w;
      const y = h - (v / max) * (h - 10);
      if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    });
    ctx.stroke();
  }

  function drawHistogram(canvas, data, bins=10, color){
    if (!data || data.length===0) return;
    const min = Math.min(...data); const max = Math.max(...data);
    const range = (max - min) || 1;
    const counts = new Array(bins).fill(0);
    data.forEach(v => {
      const idx = Math.min(bins-1, Math.floor(((v - min) / range) * bins));
      counts[idx]++;
    });
    drawBarChart(canvas, counts, color || '#ffd54a');
  }

  function makeStatRow(key, val){
    const row = document.createElement('div');
    row.style.display = 'flex'; row.style.justifyContent = 'space-between';
    row.style.padding = '6px 10px'; row.style.borderBottom = '1px solid rgba(255,255,255,0.04)';
    const k = document.createElement('div'); k.textContent = key; k.style.opacity = '0.85';
    const v = document.createElement('div'); v.textContent = val; v.style.fontWeight = '700';
    row.appendChild(k); row.appendChild(v);
    return row;
  }

  window.GameEndReporter = {
    report(gameId, stats, graphs, opts){
      try {
        // Save to localStorage for dashboard compatibility
        const storageKey = `gameStats_${gameId}`;
        const payload = Object.assign({}, stats, { gameId });
        localStorage.setItem(storageKey, JSON.stringify(payload));
        localStorage.setItem('lastGameStats', JSON.stringify(payload));

        const { modal, panel } = createModal();

        const header = document.createElement('div'); header.style.display='flex'; header.style.alignItems='center';
        const title = document.createElement('h2'); title.textContent = (opts && opts.title) || gameId; title.style.margin='0'; title.style.flex='1';
        const closeBtn = document.createElement('button'); closeBtn.textContent = 'Close';
        closeBtn.style.marginLeft = '12px'; closeBtn.style.padding = '6px 10px'; closeBtn.style.border='none';
        closeBtn.style.background='#1f2937'; closeBtn.style.color='#fff'; closeBtn.style.borderRadius='6px';
        header.appendChild(title); header.appendChild(closeBtn);
        panel.appendChild(header);

        const grid = document.createElement('div'); grid.style.display='grid'; grid.style.gridTemplateColumns='repeat(2,1fr)'; grid.style.gap='12px'; grid.style.marginTop='12px';

        // Left: numeric stats
        const left = document.createElement('div'); left.style.background='rgba(255,255,255,0.02)'; left.style.padding='12px'; left.style.borderRadius='6px';
        const statsKeys = Object.keys(stats || {}).slice(0,12);
        statsKeys.forEach(k => left.appendChild(makeStatRow(k, stats[k])));

        // Right: graphs
        const right = document.createElement('div'); right.style.display='flex'; right.style.flexDirection='column'; right.style.gap='12px';
        (graphs || []).slice(0,2).forEach(g => {
          const box = document.createElement('div'); box.style.background='rgba(255,255,255,0.02)'; box.style.padding='8px'; box.style.borderRadius='6px';
          const h = document.createElement('div'); h.textContent = g.label || g.type; h.style.marginBottom='6px'; h.style.opacity='0.9';
          const canvas = document.createElement('canvas'); canvas.width = 800; canvas.height = 220; canvas.style.width='100%'; canvas.style.height='160px';
          box.appendChild(h); box.appendChild(canvas); right.appendChild(box);
          // draw based on type
          if (g.type === 'bar') drawBarChart(canvas, g.data || [], g.color);
          else if (g.type === 'line') drawLineChart(canvas, g.data || [], g.color);
          else if (g.type === 'hist') drawHistogram(canvas, g.data || [], g.bins||12, g.color);
          else drawLineChart(canvas, g.data || [], g.color);
        });

        grid.appendChild(left); grid.appendChild(right);
        panel.appendChild(grid);

        // actions
        const actions = document.createElement('div'); actions.style.display='flex'; actions.style.gap='8px'; actions.style.marginTop='12px';
        const back = document.createElement('button'); back.textContent = 'Back to Hub'; back.style.padding='8px 12px'; back.style.border='none'; back.style.borderRadius='6px'; back.style.background='#2563eb'; back.style.color='#fff';
        const download = document.createElement('button'); download.textContent='Download JSON'; download.style.padding='8px 12px'; download.style.border='none'; download.style.borderRadius='6px'; download.style.background='#111827'; download.style.color='#fff';
        actions.appendChild(back); actions.appendChild(download); panel.appendChild(actions);

        document.body.appendChild(modal);

        closeBtn.addEventListener('click', ()=>{ document.body.removeChild(modal); if (opts && opts.onClose) opts.onClose(); });
        back.addEventListener('click', ()=>{ window.location.href = (opts && opts.backHref) || '../../index.html'; });
        download.addEventListener('click', ()=>{
          const blob = new Blob([JSON.stringify({gameId, stats, graphs},null,2)], {type:'application/json'});
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = url; a.download = `${gameId}-results.json`; a.click(); URL.revokeObjectURL(url);
        });

      } catch (e){ console.warn('GameEndReporter error', e); }
    }
  };

})();
