// game-manager.js — Handles game launching and navigation
(function(){
    const cursor = document.getElementById('system-cursor');
    let selectedGameId = null;

    // Hub interaction detection
    function handleHubInteractions() {
        const elements = document.querySelectorAll('.interactable');
        let found = false;
        if (!cursor) return;

        const cRect = cursor.getBoundingClientRect();
        elements.forEach(el => {
            const eRect = el.getBoundingClientRect();
            if (
                cRect.right > eRect.left &&
                cRect.left < eRect.right &&
                cRect.bottom > eRect.top &&
                cRect.top < eRect.bottom
            ) {
                el.classList.add('hovered');
                selectedGameId = el.getAttribute('data-game');
                found = true;
            } else {
                el.classList.remove('hovered');
            }
        });

        if (!found) selectedGameId = null;
    }

    // Animation loop
    function loop() {
        handleHubInteractions();
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    // Launch game
    function launchGame() {
        if (!selectedGameId || selectedGameId === 'none') return;

        const tile = document.querySelector(`[data-game="${selectedGameId}"]`);
        if (!tile) return;

        const path = tile.getAttribute('data-path');
        if (path && path !== '#') {
            window.location.href = path;
        }
    }

    // Event listeners
    document.addEventListener('click', launchGame);
    document.addEventListener('virtualclick', launchGame);

    window.GameManager = { launchGame, selectedGameId: () => selectedGameId };
})();
