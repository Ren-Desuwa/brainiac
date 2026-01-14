// system.js — Dashboard system: loads and renders games from games.json
(function(){
    const GAMES_JSON = './games/games.json';

    async function loadGames() {
        try {
            const response = await fetch(GAMES_JSON);
            if (!response.ok) throw new Error(`Failed to load games: ${response.statusText}`);
            return await response.json();
        } catch (error) {
            console.error('Error loading games:', error);
            return [];
        }
    }

    function createGameTile(game) {
        const tile = document.createElement('div');
        tile.className = 'tile interactable';
        if (game.locked) {
            tile.classList.add('locked');
        }
        tile.setAttribute('data-game', game.id);
        tile.setAttribute('data-path', game.path);

        const img = document.createElement('div');
        img.className = 'tile-img';
        if (game.image) {
            img.style.backgroundImage = `url('${game.image}')`;
        } else {
            img.style.background = 'linear-gradient(45deg, #333, #222)';
        }
        tile.appendChild(img);

        const info = document.createElement('div');
        info.className = 'tile-info';

        const title = document.createElement('div');
        title.className = 'game-title';
        title.innerText = game.title;
        info.appendChild(title);

        if (!game.locked) {
            const prompt = document.createElement('div');
            prompt.className = 'start-prompt';
            prompt.innerHTML = '<div class="x-btn">X</div><span>Start</span>';
            info.appendChild(prompt);
        } else {
            const locked = document.createElement('div');
            locked.className = 'start-prompt';
            locked.innerText = game.description || 'Locked';
            info.appendChild(locked);
        }

        tile.appendChild(info);
        return tile;
    }

    async function renderGames() {
        const ribbon = document.querySelector('.game-ribbon');
        const grid = document.querySelector('.game-grid');
        if (!ribbon && !grid) return;

        const games = await loadGames();
        // Clear the ribbon but do not populate it in dashboard view
        // (Games are shown in the Games tab grid only)
        if (ribbon) {
            ribbon.innerHTML = '';
        }

        if (grid) {
            grid.innerHTML = '';
            games.forEach(game => {
                const tile = createGameTile(game);
                grid.appendChild(tile);
            });
        }
    }

    // Tab switching
    function initTabs() {
        const tabBtns = document.querySelectorAll('.tab-btn');
        const tabContents = document.querySelectorAll('.tab-content');

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.getAttribute('data-tab');
                
                tabBtns.forEach(b => b.classList.remove('active'));
                tabContents.forEach(c => c.classList.remove('active'));
                
                btn.classList.add('active');
                document.getElementById(`${tabName}-tab`).classList.add('active');
            });
        });
    }

    // Game tabs (per-game stats filtering)
    async function initGameTabs() {
        const gameTabsContainer = document.querySelector('.game-tabs');
        if (!gameTabsContainer) return;

        const games = await loadGames();
        gameTabsContainer.innerHTML = '';
        
        games.forEach((game, index) => {
            const btn = document.createElement('button');
            btn.className = 'game-tab-btn';
            if (index === 0) btn.classList.add('active');
            btn.setAttribute('data-game-id', game.id);
            btn.innerText = game.title;
            
            btn.addEventListener('click', () => {
                const gameTabBtns = document.querySelectorAll('.game-tab-btn');
                gameTabBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                // Update stats display for this game
                if (window.DashboardStats) {
                    window.DashboardStats.updateStatsForGame(game.id);
                }
            });
            
            gameTabsContainer.appendChild(btn);
        });
    }

    window.addEventListener('load', () => {
        renderGames();
        initTabs();
        initGameTabs();
    });
    
    window.GameSystem = { loadGames, renderGames, initGameTabs };
})();
