// mouse.js — handles virtual cursor driven by WebSocket gyro data
// If no websocket input appears, the real mouse controls the cursor.
(function(){
    // NOTE: All UI elements that are clickable with the physical mouse
    // should also be clickable via the gyro/virtual mouse. We synthesize
    // native `click` events at the virtual cursor position when a virtual
    // button press is received so existing handlers receive them.
    const CURSOR_ID = 'system-cursor';
    let cursor = document.getElementById(CURSOR_ID);
    if (!cursor) {
        cursor = document.createElement('div');
        cursor.id = CURSOR_ID;
        cursor.className = 'cursor';
        document.body.appendChild(cursor);
    }

    // State
    let useVirtualInput = false;
    let inputX = 0, inputY = 0; // normalized values from websocket (-1..1)
    let cursorX = window.innerWidth/2, cursorY = window.innerHeight/2;
    let smoothing = 0.5;

    // Real mouse fallback
    let lastRealMouse = {x: cursorX, y: cursorY};
    function onRealMouseMove(e){
        // Always track real mouse position for fallback
        lastRealMouse.x = e.clientX;
        lastRealMouse.y = e.clientY;
        // Update cursor directly if no virtual input
        if (!useVirtualInput) {
            cursorX = e.clientX;
            cursorY = e.clientY;
        }
    }
    document.addEventListener('mousemove', onRealMouseMove);

    // Virtual click listener: we will emit a CustomEvent 'virtualclick'
    let lastBtnState = false;

    // WebSocket connection
    const gateway = `ws://${window.location.hostname}/ws`;
    let websocket;
    function initWebSocket(){
        try {
            websocket = new WebSocket(gateway);
        } catch(e){
            console.warn('WebSocket init failed', e); return;
        }
        websocket.onopen = () => console.log('mouse.js websocket connected');
        websocket.onclose = () => setTimeout(initWebSocket, 2000);
        websocket.onmessage = (evt) => {
            try {
                const data = JSON.parse(evt.data);
                if (data.gyroX !== undefined) {
                    useVirtualInput = true;
                    // Map incoming gyro to a [-1..1] range (assume device already centered)
                    inputX = data.gyroX; // caller uses mapping system-wide
                    inputY = data.gyroZ !== undefined ? data.gyroZ : (data.gyroY || 0);
                }
                if (data.btn !== undefined) {
                    const btn = !!data.btn;
                    if (btn && !lastBtnState) {
                        const ev = new CustomEvent('virtualclick');
                        document.dispatchEvent(ev);
                        // Also synthesize a native MouseEvent at the virtual cursor
                        // position so existing `click` handlers on elements work.
                        try {
                            const el = document.elementFromPoint(cursorX, cursorY);
                            if (el) {
                                const clickEv = new MouseEvent('click', {
                                    view: window,
                                    bubbles: true,
                                    cancelable: true,
                                    clientX: Math.round(cursorX),
                                    clientY: Math.round(cursorY)
                                });
                                el.dispatchEvent(clickEv);
                            }
                        } catch (e) { /* ignore */ }
                    }
                    lastBtnState = btn;
                }

            } catch (e) { /* ignore parse errors */ }
        };
    }

    // Start trying websocket — harmless if not used
    window.addEventListener('load', initWebSocket);

    function updatePosition(){
        // If virtual input active, map normalized input to screen coordinates
        if (useVirtualInput) {
            const TOTAL_ANGLE_X = 90;
            const TOTAL_ANGLE_Y = 55;
            let pixelsPerDegreeX = window.innerWidth / TOTAL_ANGLE_X;
            let pixelsPerDegreeY = window.innerHeight / TOTAL_ANGLE_Y;
            const targetX = (window.innerWidth / 2) + (inputX * pixelsPerDegreeX);
            const targetY = (window.innerHeight / 2) + (inputY * pixelsPerDegreeY);
            cursorX += (targetX - cursorX) * smoothing;
            cursorY += (targetY - cursorY) * smoothing;
        } else {
            // small smoothing to follow real mouse nicely
            cursorX += (lastRealMouse.x - cursorX) * 0.6;
            cursorY += (lastRealMouse.y - cursorY) * 0.6;
        }

        // Clamp
        cursorX = Math.max(0, Math.min(window.innerWidth, cursorX));
        cursorY = Math.max(0, Math.min(window.innerHeight, cursorY));

        cursor.style.left = cursorX + 'px';
        cursor.style.top = cursorY + 'px';

        requestAnimationFrame(updatePosition);
    }
    requestAnimationFrame(updatePosition);

    // Expose useful info for other scripts
    window.VirtualMouse = {
        isVirtualActive: () => useVirtualInput,
        getPosition: () => ({x: cursorX, y: cursorY}),
        resetToRealMouse: () => { useVirtualInput = false; }
    };
})();
