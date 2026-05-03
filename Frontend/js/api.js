const API_BASE = 'http://localhost:5000/api';

const api = {
    get token() { return localStorage.getItem('token'); },

    _headers(isForm = false) {
        const h = { Authorization: `Bearer ${this.token}` };
        if (!isForm) h['Content-Type'] = 'application/json';
        return h;
    },

    async _req(method, path, body = null, isForm = false) {
        const opts = { method, headers: this._headers(isForm) };
        if (body) opts.body = isForm ? body : JSON.stringify(body);
        const res = await fetch(API_BASE + path, opts);
        if (res.status === 401) { logout(); return null; }
        const ct = res.headers.get('content-type') || '';
        return ct.includes('application/json') ? res.json() : res;
    },

    get:      (path)       => api._req('GET',    path),
    post:     (path, body) => api._req('POST',   path, body),
    postForm: (path, form) => api._req('POST',   path, form, true),
    del:      (path)       => api._req('DELETE', path),
};

// Utilidades globales
function formatFileSize(bytes) {
    if (bytes < 1024)       return bytes + ' B';
    if (bytes < 1048576)    return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
}

function formatDate(iso) {
    return new Date(iso).toLocaleString('es-MX', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

function getFileIcon(mime) {
    if (!mime) return '📄';
    if (mime.includes('pdf'))   return '📕';
    if (mime.includes('word') || mime.includes('document')) return '📘';
    if (mime.includes('sheet') || mime.includes('excel'))   return '📗';
    if (mime.includes('image')) return '🖼️';
    if (mime.includes('zip') || mime.includes('compressed')) return '🗜️';
    return '📄';
}

function logout() {
    localStorage.clear();
    window.location.href = 'index.html';
}

function showToast(msg, type = 'success') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = (type === 'success' ? '✅ ' : '❌ ') + msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
}

function requireAuth() {
    if (!localStorage.getItem('token')) {
        window.location.href = 'index.html';
        return false;
    }
    return true;
}
