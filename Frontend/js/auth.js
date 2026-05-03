document.addEventListener('DOMContentLoaded', () => {
    // Si ya hay sesión, ir al dashboard
    if (localStorage.getItem('token')) {
        window.location.href = 'dashboard.html';
        return;
    }

    // Toggle entre Login y Registro
    document.getElementById('showRegister').addEventListener('click', e => {
        e.preventDefault();
        document.getElementById('loginCard').classList.add('hidden');
        document.getElementById('registerCard').classList.remove('hidden');
    });
    document.getElementById('showLogin').addEventListener('click', e => {
        e.preventDefault();
        document.getElementById('registerCard').classList.add('hidden');
        document.getElementById('loginCard').classList.remove('hidden');
    });

    // Login
    document.getElementById('loginForm').addEventListener('submit', async e => {
        e.preventDefault();
        const errEl = document.getElementById('loginError');
        errEl.classList.add('hidden');

        const btn = e.target.querySelector('button[type=submit]');
        btn.disabled = true;
        btn.textContent = 'Ingresando...';

        try {
            const res = await fetch(`${API_BASE}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email:    document.getElementById('email').value,
                    password: document.getElementById('password').value
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Error al iniciar sesión');

            localStorage.setItem('token',  data.token);
            localStorage.setItem('name',   data.name);
            localStorage.setItem('role',   data.role);
            localStorage.setItem('userId', data.userId);
            window.location.href = 'dashboard.html';
        } catch (err) {
            errEl.textContent = err.message;
            errEl.classList.remove('hidden');
            btn.disabled = false;
            btn.textContent = 'Iniciar Sesión';
        }
    });

    // Registro
    document.getElementById('registerForm').addEventListener('submit', async e => {
        e.preventDefault();
        const errEl = document.getElementById('regError');
        errEl.classList.add('hidden');

        const btn = e.target.querySelector('button[type=submit]');
        btn.disabled = true;
        btn.textContent = 'Registrando...';

        try {
            const res = await fetch(`${API_BASE}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name:     document.getElementById('regName').value,
                    email:    document.getElementById('regEmail').value,
                    password: document.getElementById('regPassword').value
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Error al registrarse');

            localStorage.setItem('token',  data.token);
            localStorage.setItem('name',   data.name);
            localStorage.setItem('role',   data.role);
            localStorage.setItem('userId', data.userId);
            window.location.href = 'dashboard.html';
        } catch (err) {
            errEl.textContent = err.message;
            errEl.classList.remove('hidden');
            btn.disabled = false;
            btn.textContent = 'Registrarse';
        }
    });
});
