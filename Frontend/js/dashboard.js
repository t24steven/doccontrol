let allDocuments = [];

document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth()) return;

    // Nombre de usuario en navbar
    document.getElementById('userName').textContent = localStorage.getItem('name') || '';
    document.getElementById('logoutBtn').addEventListener('click', logout);

    // Cargar documentos
    await loadDocuments();

    // Búsqueda en tiempo real
    document.getElementById('searchInput').addEventListener('input', e => {
        const q = e.target.value.toLowerCase();
        const filtered = allDocuments.filter(d =>
            d.name.toLowerCase().includes(q) ||
            (d.description || '').toLowerCase().includes(q)
        );
        renderDocuments(filtered);
    });

    // Modal: Nuevo documento
    const modal      = document.getElementById('newDocModal');
    const closeModal = () => modal.classList.add('hidden');

    document.getElementById('newDocBtn').addEventListener('click', () =>
        modal.classList.remove('hidden'));
    document.getElementById('closeModal').addEventListener('click', closeModal);
    document.getElementById('cancelModal').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

    // Crear documento
    document.getElementById('newDocForm').addEventListener('submit', async e => {
        e.preventDefault();
        const btn = e.target.querySelector('button[type=submit]');
        btn.disabled = true;
        btn.textContent = 'Creando...';

        try {
            const name    = document.getElementById('docName').value.trim();
            const desc    = document.getElementById('docDesc').value.trim();
            const file    = document.getElementById('docFile').files[0];
            const comment = document.getElementById('docComment').value.trim();

            // 1. Crear documento (sin archivo)
            const doc = await api.post('/documents', { name, description: desc });
            if (!doc || !doc.id) throw new Error('No se pudo crear el documento');

            // 2. Si hay archivo, subir la versión inicial
            if (file) {
                const form = new FormData();
                form.append('file', file);
                form.append('comment', comment || 'Versión inicial');
                await api.postForm(`/documents/${doc.id}/versions`, form);
            }

            showToast('Documento creado correctamente');
            closeModal();
            e.target.reset();
            await loadDocuments();
        } catch (err) {
            showToast(err.message || 'Error al crear', 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = 'Crear';
        }
    });
});

async function loadDocuments() {
    const grid = document.getElementById('documentsGrid');
    grid.innerHTML = '<div class="loading">Cargando documentos...</div>';
    try {
        allDocuments = await api.get('/documents') || [];
        renderDocuments(allDocuments);
    } catch {
        grid.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><p>Error al cargar documentos</p></div>';
    }
}

function renderDocuments(docs) {
    const grid = document.getElementById('documentsGrid');
    if (!docs.length) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1">
            <div class="empty-icon">📂</div>
            <p>No hay documentos todavía.<br>¡Crea el primero!</p>
          </div>`;
        return;
    }

    grid.innerHTML = docs.map(d => `
      <div class="doc-card" onclick="window.location='document.html?id=${d.id}'">
        <div class="doc-card-icon">${getFileIcon(d.currentMime)}</div>
        <h3 title="${d.name}">${d.name}</h3>
        <p>${d.description || 'Sin descripción'}</p>
        <div class="doc-card-meta">
          <span class="version-badge">v${d.currentVersionNumber ?? '—'} · ${d.versionCount} versión${d.versionCount !== 1 ? 'es' : ''}</span>
          <span class="doc-card-date">${formatDate(d.createdAt)}</span>
        </div>
      </div>
    `).join('');
}
