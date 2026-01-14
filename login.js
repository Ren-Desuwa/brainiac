// login.js — standalone login logic, uses mouse.js for cursor behavior
(function(){
    const ESP32_API = 'http://192.168.4.1';
    const AUTH_API = 'http://localhost:3000/auth';

    function init() {
        const loginForm = document.getElementById('login-form');
        if (!loginForm) return;
        const def = document.getElementById('default-account');
        if (def && def.value === '') def.value = 'Player 1';
        const errorEl = document.getElementById('login-error');

        loginForm.addEventListener('submit', async (ev)=>{
            ev.preventDefault(); errorEl.innerText = '';
            const user = document.getElementById('username').value.trim();
            const pass = document.getElementById('password').value;
            const defaultAccount = def ? def.value.trim() : '';
            if (!user || !pass) { errorEl.innerText = 'Please enter username and password.'; return; }

            try {
                try {
                    await fetch(ESP32_API + '/handshake', {
                        method: 'POST', headers: {'Content-Type':'application/json'},
                        body: JSON.stringify({username: user}), mode: 'no-cors'
                    });
                } catch(e){ console.warn('ESP32 handshake failed', e); }

                const resp = await fetch(AUTH_API, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({username:user,password:pass,defaultAccount})});
                if (!resp.ok) { const text = await resp.text().catch(()=>null); errorEl.innerText = text || 'Authentication failed.'; return; }
                const data = await resp.json();
                if (data && data.user) {
                    localStorage.setItem('authUser', JSON.stringify(data.user));
                    window.location.href = 'index.html';
                } else {
                    errorEl.innerText = data.message || 'Invalid response from auth server.';
                }

            } catch(err) { console.error(err); errorEl.innerText = 'Network or server error during authentication.'; }
        });

        // Allow click / virtualclick to focus fields naturally
        document.addEventListener('virtualclick', ()=>{
            const active = document.activeElement;
            if (active && active.tagName === 'INPUT') return;
            document.getElementById('username').focus();
        });
    }

    window.addEventListener('load', init);
})();
