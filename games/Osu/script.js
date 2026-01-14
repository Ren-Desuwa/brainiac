// Osu game logic with detailed stats tracking
(function(){
    const cursor = document.getElementById('system-cursor');
    const target = document.getElementById('target');
    const scoreEl = document.getElementById('score');
    const timerEl = document.getElementById('timer');
    const gameView = document.getElementById('game-view');
    const statsView = document.getElementById('stats-view');
    const backBtn = document.getElementById('back-btn');
    
    let score = 0;
    let timeRemaining = 90; // 90 seconds game
    let gameActive = true;

    // Click timing tracking
    let clickTimes = []; // timestamps of each click
    let clickDeltas = []; // time between consecutive clicks
    let gameStartTime = 0;

    function moveTargetRandomly(){
        if (!gameActive) return;
        const marginX = window.innerWidth * 0.10;
        const marginY = window.innerHeight * 0.10;
        const safeWidth = (window.innerWidth * 0.80) - 80;
        const safeHeight = (window.innerHeight * 0.80) - 80;
        const randomX = marginX + Math.random() * Math.max(0, safeWidth);
        const randomY = marginY + Math.random() * Math.max(0, safeHeight);
        target.style.left = randomX + 'px';
        target.style.top = randomY + 'px';
    }

    function checkCollision(){
        const cRect = cursor.getBoundingClientRect();
        const tRect = target.getBoundingClientRect();
        const cX = cRect.left + cRect.width/2;
        const cY = cRect.top + cRect.height/2;
        const tX = tRect.left + tRect.width/2;
        const tY = tRect.top + tRect.height/2;
        const dist = Math.hypot(cX - tX, cY - tY);
        return dist < 40 + (cRect.width/2);
    }

    function onClick(){
        if (!gameActive) return;
        if (checkCollision()){
            const now = Date.now();
            score++;
            scoreEl.innerText = score;
            
            // Track timing
            if (clickTimes.length > 0) {
                clickDeltas.push((now - clickTimes[clickTimes.length - 1]) / 1000);
            }
            clickTimes.push(now);
            
            moveTargetRandomly();
            if (cursor) cursor.style.transform = 'translate(-50%, -50%) scale(1.5)';
            setTimeout(()=>{ if (cursor) cursor.style.transform = 'translate(-50%, -50%) scale(1)'; }, 100);
        }
    }

    function startTimer(){
        const timerInterval = setInterval(() => {
            if (!gameActive) {
                clearInterval(timerInterval);
                return;
            }
            
            timeRemaining--;
            timerEl.innerText = timeRemaining;

            if (timeRemaining <= 10) {
                timerEl.parentElement.classList.add('warning');
            }

            if (timeRemaining <= 0) {
                clearInterval(timerInterval);
                endGame();
            }
        }, 1000);
    }

    function calculateStats() {
        const totalClicks = clickTimes.length;
        const avgTimeBetween = clickDeltas.length > 0 
            ? (clickDeltas.reduce((a,b) => a+b, 0) / clickDeltas.length).toFixed(2)
            : 0;
        const avgTimePerClick = totalClicks > 0 
            ? ((Date.now() - gameStartTime) / 1000 / totalClicks).toFixed(2)
            : 0;
        const fastestClick = clickDeltas.length > 0 
            ? Math.min(...clickDeltas).toFixed(2)
            : 0;
        const slowestClick = clickDeltas.length > 0 
            ? Math.max(...clickDeltas).toFixed(2)
            : 0;

        return {
            totalClicks,
            avgTimeBetween,
            avgTimePerClick,
            fastestClick,
            slowestClick
        };
    }

    function drawTimelineGraph() {
        const canvas = document.getElementById('timeline-graph');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        const padding = 50;

        // Clear canvas
        ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
        ctx.fillRect(0, 0, width, height);

        if (clickTimes.length < 2) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.font = '16px Arial';
            ctx.fillText('Not enough data', width/2 - 50, height/2);
            return;
        }

        // Draw axes
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padding, height - padding);
        ctx.lineTo(width - padding, height - padding);
        ctx.lineTo(width - padding, padding);
        ctx.stroke();

        // Draw grid and labels
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.font = '12px Arial';

        // Flip axes: X = click index, Y = time until next click (seconds)
        const deltas = clickDeltas.slice(); // seconds between clicks
        if (deltas.length === 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.font = '16px Arial';
            ctx.fillText('Not enough data', width/2 - 50, height/2);
            return;
        }

        const maxDelta = Math.max(...deltas);
        const maxIndex = deltas.length;

        // X axis ticks: click indices
        for (let i = 0; i <= maxIndex; i += Math.max(1, Math.ceil(maxIndex/10))) {
            const x = padding + (i / maxIndex) * (width - 2*padding);
            ctx.beginPath();
            ctx.moveTo(x, height - padding);
            ctx.lineTo(x, height - padding + 5);
            ctx.stroke();
            ctx.fillText(i, x - 6, height - padding + 20);
        }

        // Y axis ticks: time (seconds)
        for (let t = 0; t <= Math.ceil(maxDelta*10)/10; t += Math.max(0.1, Math.ceil(maxDelta/5*10)/10)) {
            const y = height - padding - (t / maxDelta) * (height - 2*padding);
            ctx.beginPath();
            ctx.moveTo(padding - 5, y);
            ctx.lineTo(padding, y);
            ctx.stroke();
            ctx.fillText(t.toFixed(1)+'s', padding - 45, y + 4);
        }

        // Plot bars for each click delta (height = time until next click)
        ctx.fillStyle = '#00ff88';
        const barWidth = (width - 2*padding) / maxIndex;
        deltas.forEach((delta, idx) => {
            const x = padding + idx * barWidth + barWidth*0.1;
            const barHeight = (delta / maxDelta) * (height - 2*padding);
            const y = height - padding - barHeight;
            ctx.fillRect(x, y, barWidth*0.8, barHeight);
        });
    }

    function drawDistributionGraph() {
        const canvas = document.getElementById('distribution-graph');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        const padding = 50;

        // Clear canvas
        ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
        ctx.fillRect(0, 0, width, height);

        if (clickDeltas.length === 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.font = '16px Arial';
            ctx.fillText('Not enough data', width/2 - 50, height/2);
            return;
        }

        // Create histogram bins
        const minDelta = Math.min(...clickDeltas);
        const maxDelta = Math.max(...clickDeltas);
        const bins = 10;
        const binWidth = (maxDelta - minDelta) / bins || 1;
        const histogram = new Array(bins).fill(0);

        clickDeltas.forEach(delta => {
            const binIdx = Math.min(Math.floor((delta - minDelta) / binWidth), bins - 1);
            histogram[binIdx]++;
        });

        // Draw axes
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padding, height - padding);
        ctx.lineTo(width - padding, height - padding);
        ctx.lineTo(width - padding, padding);
        ctx.stroke();

        // Draw bars
        ctx.fillStyle = '#00ff88';
        const maxCount = Math.max(...histogram);
        const barSpacing = (width - 2*padding) / bins;

        histogram.forEach((count, idx) => {
            const barHeight = (count / maxCount) * (height - 2*padding);
            const x = padding + idx * barSpacing + barSpacing * 0.1;
            const y = height - padding - barHeight;
            ctx.fillRect(x, y, barSpacing * 0.8, barHeight);
        });

        // Labels
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.font = '12px Arial';
        ctx.fillText('Click Time (seconds)', width/2 - 80, height - 10);
        ctx.save();
        ctx.translate(15, height/2);
        ctx.rotate(-Math.PI/2);
        ctx.fillText('Frequency', 0, 0);
        ctx.restore();
    }

    function endGame(){
        gameActive = false;
        target.style.display = 'none';
        const stats = calculateStats();

        // Save stats to localStorage for dashboard
            const gameData = {
                gameId: 'osu-game',
                score: score,
                highscore: Math.max(score, 1250),
                avgTime: stats.avgTimePerClick,
                totalClicks: stats.totalClicks,
                avgTimeBetween: stats.avgTimeBetween,
                fastestClick: stats.fastestClick,
                slowestClick: stats.slowestClick
            };

            // Also keep the old behaviour (localStorage) but use unified reporter UI
            localStorage.setItem('gameStats_osu-game', JSON.stringify(gameData));
            localStorage.setItem('lastGameStats', JSON.stringify(gameData));

            // Prepare graphs data
            const graphs = [
                { type: 'bar', label: 'Time between clicks (s)', data: clickDeltas, color: '#00ff88' },
                { type: 'hist', label: 'Distribution (s)', data: clickDeltas, bins: 12, color: '#ffd54a' }
            ];

            if (window.GameEndReporter && typeof window.GameEndReporter.report === 'function') {
                window.GameEndReporter.report('osu-game', gameData, graphs, { title: 'Osu — Results' });
            } else {
                // fallback: populate inline stats view and draw graphs
                document.getElementById('final-score').innerText = score;
                document.getElementById('total-clicks').innerText = stats.totalClicks;
                document.getElementById('avg-time-click').innerText = stats.avgTimePerClick + 's';
                document.getElementById('avg-time-between').innerText = stats.avgTimeBetween + 's';
                document.getElementById('fastest-click').innerText = stats.fastestClick + 's';
                document.getElementById('slowest-click').innerText = stats.slowestClick + 's';
                gameView.classList.remove('active');
                statsView.classList.add('active');
                setTimeout(() => { drawTimelineGraph(); drawDistributionGraph(); }, 100);
            }
    }

    // Event listeners
    document.addEventListener('click', onClick);
    document.addEventListener('virtualclick', onClick);

    document.addEventListener('keydown', (e)=>{
        if (e.key === 'Escape') {
            e.preventDefault();
            window.location.href = '../../index.html';
        }
    });

    backBtn.addEventListener('click', () => {
        window.location.href = '../../index.html';
    });

    window.addEventListener('load', ()=>{
        gameStartTime = Date.now();
        moveTargetRandomly();
        startTimer();
        score = 0;
        scoreEl.innerText = score;
    });
})();
