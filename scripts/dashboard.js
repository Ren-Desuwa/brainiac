// dashboard.js — Dashboard-specific logic: clock and user data
(function(){
    // Clock
    function updateClock() {
        const el = document.getElementById('clock');
        if (!el) return;
        const now = new Date();
        el.innerText = now.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
    }
    setInterval(updateClock, 1000);
    updateClock();

    // Apply stored user data or use default
    function applyUserData() {
        const nameEl = document.querySelector('.user-name');
        const avatarEl = document.querySelector('.avatar img');
        
        let userName = 'controller(1)';
        const stored = localStorage.getItem('authUser');
        if (stored) {
            try {
                const user = JSON.parse(stored);
                if (user.name) userName = user.name;
            } catch(e) {
                console.warn('Failed parsing user data', e);
            }
        }

        if (nameEl) nameEl.innerText = userName;
        if (avatarEl) {
            avatarEl.src = 'assets/profile-placeholder.svg';
            avatarEl.alt = userName;
        }
    }

    // Update stats with per-game data or placeholder
    function updateStatsForGame(gameId) {
        const storageKey = `gameStats_${gameId}`;
        const gameStats = localStorage.getItem(storageKey) || localStorage.getItem('lastGameStats');
        
        if (gameStats) {
            try {
                const stats = JSON.parse(gameStats);
                document.getElementById('dashboard-score').innerText = stats.score || '0';
                document.getElementById('dashboard-highscore').innerText = stats.highscore || '1,250';
                document.getElementById('dashboard-avgtime').innerText = stats.avgTime || '0.8s';
                
                // Update progress bar based on avg time (lower is better)
                const avgTime = parseFloat(stats.avgTime) || 0.8;
                const targetTime = 0.5;
                const currentTime = Math.max(avgTime, 0.3);
                const progress = Math.min(((targetTime / currentTime) * 100), 100);
                document.getElementById('progress-fill').style.width = progress + '%';
                document.getElementById('progress-current').innerText = currentTime.toFixed(2) + 's';
                document.getElementById('progress-target').innerText = targetTime + 's';
            } catch(e) {
                console.warn('Failed parsing game stats', e);
            }
        }
    }

    // Backwards compatibility: calls updateStatsForGame with first game
    function updateStats() {
        const activeTab = document.querySelector('.game-tab-btn.active');
        if (activeTab) {
            const gameId = activeTab.getAttribute('data-game-id');
            updateStatsForGame(gameId);
        }
    }

    window.addEventListener('load', () => {
        applyUserData();
        updateStats();
        // Update stats every 5 seconds
        setInterval(updateStats, 5000);
    });
    
    window.DashboardStats = { updateStatsForGame, updateStats };
})();
