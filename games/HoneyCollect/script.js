// Honey Collect — simple side-scroller: collect pollen, avoid enemies, deposit on platforms
(function(){
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let W = canvas.width = 800;
  let H = canvas.height = 480;

  const scoreEl = document.getElementById('score');
  const pollenEl = document.getElementById('pollen');
  const timerEl = document.getElementById('timer');
  const backBtn = document.getElementById('back');

  let timeRemaining = 120; // seconds
  let score = 0;
  let pollen = 0;
  let gameOver = false;
  let gameStartTime = 0;
  let totalPollenCollected = 0;
  const collectTimes = [];
  const avoidTimes = [];
  const depositTimes = [];

  // Player — will follow mouse / virtual cursor Y
  const player = { x: 120, y: H/2, w:34, h:24, follow: 0.18 };

  // Entities
  const flowers = []; // gives pollen when collided
  const enemies = []; // collision -> game over
  const platforms = []; // landing places to deposit pollen
  const hives = []; // moving hive(s)
  let captured = false; // whether input is captured (mouse hidden, bee controlled)
  let paused = false; // whether game is paused (when input released)

  let spawnTimer = 0;
  let enemyPassedCount = 0;

  function rand(min,max){return Math.random()*(max-min)+min}

  function spawnFlower(){
    // spawn lower area sometimes
    const y = rand(H*0.6, H-40);
    flowers.push({x: W+20, y, w:18, h:18});
  }
  function spawnEnemy(){
    const y = rand(40, H-60);
    enemies.push({x: W+40, y, w:40, h:24, vx: -3 - Math.random()*2});
  }
  function spawnPlatform(){
    const y = rand(80, H-120);
    platforms.push({x: W+60, y, w:80, h:14});
  }
  function spawnHive(){
    const y = rand(120, H-160);
    hives.push({x: W+80, y, w:64, h:96});
  }

  function rectsCollide(a,b){
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function update(dt){
    if (gameOver || paused) return;
    // INPUT: follow virtual mouse if present, otherwise real mouse
    let targetY = player.y;
    try {
      const rect = canvas.getBoundingClientRect();
      let cursor = null;
      if (window.VirtualMouse && window.VirtualMouse.isVirtualActive()) {
        const pos = window.VirtualMouse.getPosition();
        cursor = { x: pos.x, y: pos.y };
      }
      // fallback to real mouse position tracked via lastMouse
      if (!cursor && lastMouse.x !== undefined) {
        cursor = { x: lastMouse.x, y: lastMouse.y };
      }
      if (cursor) {
        // map client Y to canvas coordinates
        const relY = (cursor.y - rect.top) * (canvas.height / rect.height);
        targetY = relY - player.h/2;
      }

      // Smoothly follow target Y
      player.y += (targetY - player.y) * player.follow;
      // clamp to canvas
      player.y = Math.max(10, Math.min(H - player.h - 10, player.y));
    } catch (e) {
      // ignore mapping errors
    }

    // spawn logic
    spawnTimer += dt;
    if (spawnTimer > 900) {
      if (Math.random() < 0.5) spawnFlower();
      if (Math.random() < 0.4) spawnEnemy();
      if (Math.random() < 0.25) spawnPlatform();
      if (Math.random() < 0.08) spawnHive();
      spawnTimer = 0;
    }

    // update flowers
    for (let i = flowers.length-1; i >=0; i--){
      const f = flowers[i]; f.x -= 2.2;
      if (f.x + f.w < 0) flowers.splice(i,1);
      // collide with player
      const pbox = {x: player.x, y: player.y, w: player.w, h: player.h};
      if (rectsCollide(pbox, f)){
        pollen++; totalPollenCollected++; pollenEl.innerText = pollen;
        if (gameStartTime) collectTimes.push((Date.now() - gameStartTime)/1000);
        flowers.splice(i,1);
      }
    }

    // update enemies
    for (let i = enemies.length-1; i>=0; i--){
      const e = enemies[i]; e.x += e.vx;
      if (e.x + e.w < 0) { enemies.splice(i,1); score += 1; enemyPassedCount++; scoreEl.innerText = score; if (gameStartTime) avoidTimes.push((Date.now() - gameStartTime)/1000); }
      // collision -> game over
      const pbox = {x: player.x, y: player.y, w: player.w, h: player.h};
      if (rectsCollide(pbox, e)){
        endGame('hit');
      }
    }

    // update platforms
    for (let i = platforms.length-1; i>=0; i--){
      const pl = platforms[i]; pl.x -= 2.0;
      if (pl.x + pl.w < 0) platforms.splice(i,1);
    }
    // update hives (side-scrolling)
    for (let i = hives.length-1; i>=0; i--){
      const hb = hives[i]; hb.x -= 2.0;
      if (hb.x + hb.w < 0) hives.splice(i,1);
      // collision -> automatic deposit when bee hits hive
      const pbox = {x: player.x, y: player.y, w: player.w, h: player.h};
      if (rectsCollide(pbox, hb)){
        if (pollen > 0){
          score += pollen * 10;
          if (gameStartTime) depositTimes.push((Date.now() - gameStartTime)/1000);
          pollen = 0; pollenEl.innerText = pollen; scoreEl.innerText = score;
        }
      }
    }
  }

  function draw(){
    // clear
    ctx.clearRect(0,0,W,H);
    // background hills
    ctx.fillStyle = '#6abf6a';
    ctx.fillRect(0,H*0.6,W,H*0.4);

    // draw hives (deposit areas)
    hives.forEach(hb => {
      ctx.save();
      ctx.fillStyle = '#6b3b00';
      ctx.fillRect(hb.x, hb.y, hb.w, hb.h);
      ctx.fillStyle = '#ffd54a';
      ctx.beginPath(); ctx.ellipse(hb.x + hb.w/2, hb.y + hb.h/3, 10, 8, 0, 0, Math.PI*2); ctx.fill();
      ctx.restore();
    });

    // draw platforms
    platforms.forEach(pl=>{
      ctx.fillStyle = '#b07a00';
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(pl.x, pl.y-6, pl.w, 6);
    });

    // draw flowers
    flowers.forEach(f=>{
      ctx.fillStyle = '#fff0a8';
      ctx.beginPath(); ctx.ellipse(f.x+f.w/2, f.y+f.h/2, f.w, f.h, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle='#ff8c00'; ctx.fillRect(f.x+f.w/2-4, f.y+f.h/2-4,8,8);
    });

    // draw enemies
    enemies.forEach(e=>{
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.fillStyle = '#000'; ctx.fillRect(e.x+6, e.y+6, 8, 6);
    });

    // draw player (bee)
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.fillStyle = '#ffd700';
    ctx.beginPath(); ctx.ellipse(player.w/2, player.h/2, player.w/2, player.h/2, 0, 0, Math.PI*2); ctx.fill();
    // stripes
    ctx.fillStyle = '#222'; ctx.fillRect(6,6,12,6);
    ctx.restore();

    // HUD handled by DOM
  }

  let last = performance.now();
  function loop(now){
    const dt = now - last;
    last = now;
    update(dt);
    draw();
    if (!gameOver) requestAnimationFrame(loop);
  }

  function binCounts(timesArray, totalDuration, bins){
    const b = new Array(bins).fill(0);
    if (!timesArray || timesArray.length===0) return b;
    const dur = totalDuration || Math.max(...timesArray);
    timesArray.forEach(t => {
      const idx = Math.min(bins-1, Math.floor((t / dur) * bins));
      if (idx >=0) b[idx]++;
    });
    return b;
  }

  function endGame(reason){
    gameOver = true;
    const timePlayed = Math.round(((Date.now() - gameStartTime)/1000) || (120 - timeRemaining));

    const stats = {
      finalScore: score,
      pollenHeld: pollen,
      totalPollenCollected: totalPollenCollected,
      enemiesAvoided: enemyPassedCount,
      depositsMade: depositTimes.length,
      timePlayed: timePlayed
    };

    try { localStorage.setItem('gameStats_honey-collect', JSON.stringify(stats)); localStorage.setItem('lastGameStats', JSON.stringify(stats)); } catch(e){}

    const totalDur = Math.max(timePlayed, 10);
    const graphs = [
      { type: 'bar', label: 'Flowers collected (per segment)', data: binCounts(collectTimes, totalDur, 12), color: '#fff38a' },
      { type: 'bar', label: 'Enemies avoided (per segment)', data: binCounts(avoidTimes, totalDur, 12), color: '#ff8a8a' }
    ];

    if (window.GameEndReporter && typeof window.GameEndReporter.report === 'function'){
      window.GameEndReporter.report('honey-collect', stats, graphs, { title: 'Honey Collect — Results' });
    } else {
      setTimeout(()=>{ alert('Game over: ' + (reason==='hit' ? 'Hit enemy' : 'Time up') + '\nScore: '+score); window.location.href='../../index.html'; }, 200);
    }
  }

  function startTimer(){
    const t = setInterval(()=>{
      if (gameOver){ clearInterval(t); return; }
      timeRemaining--;
      timerEl.innerText = timeRemaining;
      if (timeRemaining <= 0){ clearInterval(t); endGame('time'); }
    },1000);
  }

  // controls: drop pollen (D key). Vertical movement follows mouse/gyro.
  document.addEventListener('keydown',(e)=>{
    if (e.key === 'd' || e.key === 'D') { // drop pollen if on platform
      // check overlap with any platform
      for (let i=0;i<platforms.length;i++){
        const pl = platforms[i];
        const pbox = {x: player.x, y: player.y, w: player.w, h: player.h};
        const plbox = {x: pl.x, y: pl.y-6, w: pl.w, h: 20};
        if (rectsCollide(pbox, plbox) && pollen>0){
          // deposit
          score += pollen * 10;
          if (gameStartTime) depositTimes.push((Date.now() - gameStartTime)/1000);
          pollen = 0; pollenEl.innerText = pollen; scoreEl.innerText = score; break;
        }
      }
    }
  });
  // Handle clicks on the canvas (mouse or synthesized gyro clicks)
  // Clicking a hive toggles input capture: when captured, hide the virtual cursor
  // and let the gyro/mouse control the bee. Clicking again releases capture
  // and pauses the game (no longer affecting the bee).
  canvas.addEventListener('click', (e)=>{
    try {
      const rect = canvas.getBoundingClientRect();
      const cx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const cy = (e.clientY - rect.top) * (canvas.height / rect.height);
      // If click within any hive area -> toggle capture/pause
      for (let i=0;i<hives.length;i++){
        const hb = hives[i];
        if (cx >= hb.x && cx <= hb.x + hb.w && cy >= hb.y && cy <= hb.y + hb.h){
          const sysCursor = document.getElementById('system-cursor');
          if (!captured){
            // capture input: hide system cursor and resume game
            captured = true; paused = false;
            if (sysCursor) sysCursor.style.display = 'none';
          } else {
            // release: unhide cursor and pause game
            captured = false; paused = true;
            if (sysCursor) sysCursor.style.display = '';
          }
          break;
        }
      }
    } catch (err) { /* ignore */ }
  });
  // track real mouse position for fallback mapping
  const lastMouse = {};
  document.addEventListener('mousemove', (e)=>{ lastMouse.x = e.clientX; lastMouse.y = e.clientY; });
  backBtn.addEventListener('click', ()=>{ window.location.href='../../index.html'; });

  // responsive canvas
  window.addEventListener('resize', ()=>{
    const ratio = 800/480;
    const maxW = Math.min(window.innerWidth-40, 900);
    const newW = Math.max(400, maxW);
    const newH = Math.round(newW / ratio);
    canvas.style.width = newW + 'px';
    canvas.style.height = newH + 'px';
  });

  // Start
  gameStartTime = Date.now();
  last = performance.now();
  requestAnimationFrame(loop);
  startTimer();
  // start unpaused
  paused = false;
})();
