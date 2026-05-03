let docId       = null;
let currentVersionId = null;
let pendingRestoreId = null;

document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth()) return;

    const params = new URLSearchParams(window.location.search);
    docId = parseInt(params.get('id'));
    if (!docId) { window.location.href = 'dashboard.html'; return; }

    document.getElementById('userName').textContent = localStorage.getItem('name') || '';
    document.getElementById('logoutBtn').addEventListener('click', logout);

    await loadDocument();
    await loadVersions();
    setupUploadModal();
    setupRestoreModal();
});

// ──────────────────────────────────────────
// Cargar encabezado del documento
// ──────────────────────────────────────────
async function loadDocument() {
    const doc = await api.get(`/documents/${docId}`);
    if (!doc) { window.location.href = 'dashboard.html'; return; }

    document.title = `DocControl – ${doc.name}`;
    document.getElementById('docName').textContent        = doc.name;
    document.getElementById('docDescription').textContent = doc.description || '';
    document.getElementById('docCreator').textContent     = `👤 ${doc.creatorName}`;
    document.getElementById('docCreatedAt').textContent   = `📅 ${formatDate(doc.createdAt)}`;
    document.getElementById('currentVersion').textContent =
        doc.currentVersionNumber ? `Versión actual: v${doc.currentVersionNumber}` : 'Sin versiones';
}

// ──────────────────────────────────────────
// Historial de versiones
// ──────────────────────────────────────────
async function loadVersions() {
    const container = document.getElementById('versionsTable');
    container.innerHTML = '<div class="loading">Cargando historial...</div>';

    const versions = await api.get(`/documents/${docId}/versions`) || [];
    if (!versions.length) {
        container.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon">📭</div>
            <p>Aún no hay versiones. Sube el primer archivo.</p>
          </div>`;
        return;
    }

    // La primera de la lista es la más reciente (ORDER BY DESC)
    currentVersionId = versions[0]?.id;
    const role = localStorage.getItem('role');

    // Actualizar contador en el header
    const countEl = document.getElementById('versionsCount');
    if (countEl) countEl.textContent = `${versions.length} versión${versions.length !== 1 ? 'es' : ''}`;

    container.innerHTML = `
      <table class="versions-table">
        <thead>
          <tr>
            <th>Versión</th>
            <th>Archivo</th>
            <th>Tamaño</th>
            <th>Comentario</th>
            <th>Subido por</th>
            <th>Fecha</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          ${versions.map((v, idx) => {
            const isCurrent = idx === 0;
            return `
            <tr>
              <td>
                <span class="version-number">v${v.versionNumber}</span>
                ${isCurrent ? '<span class="current-tag">actual</span>' : ''}
              </td>
              <td>${getFileIcon(v.mimeType)} ${v.fileName}</td>
              <td class="file-size">${formatFileSize(v.fileSize)}</td>
              <td>${v.comment || '—'}</td>
              <td>${v.creatorName}</td>
              <td>${formatDate(v.createdAt)}</td>
              <td>
                <div class="actions-cell">
                  <button class="btn btn-sm btn-outline" onclick="downloadVersion(${v.id}, '${v.fileName}')">
                    ⬇ Descargar
                  </button>
                  ${!isCurrent ? `
                    <button class="btn btn-sm btn-warning" onclick="openRestoreModal(${v.id}, ${v.versionNumber})">
                      ♻ Restaurar
                    </button>` : ''}
                  ${role === 'admin' && isCurrent ? `
                    <button class="btn btn-sm btn-danger" onclick="deleteDocument()">
                      🗑 Eliminar doc
                    </button>` : ''}
                </div>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>`;
}

// ──────────────────────────────────────────
// Descargar versión
// ──────────────────────────────────────────
async function downloadVersion(versionId, fileName) {
    try {
        const res = await api.get(`/documents/versions/${versionId}/download`);
        if (!res || !res.ok) { showToast('No se pudo descargar', 'error'); return; }
        const blob = await res.blob();
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a');
        a.href     = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
    } catch {
        showToast('Error al descargar', 'error');
    }
}

// ──────────────────────────────────────────
// Modal: Subir nueva versión
// ──────────────────────────────────────────
function setupUploadModal() {
    const modal = document.getElementById('uploadModal');
    const close = () => modal.classList.add('hidden');

    document.getElementById('uploadVersionBtn').addEventListener('click', () =>
        modal.classList.remove('hidden'));
    document.getElementById('closeUploadModal').addEventListener('click', close);
    document.getElementById('cancelUpload').addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });

    document.getElementById('uploadForm').addEventListener('submit', async e => {
        e.preventDefault();
        const btn     = document.getElementById('uploadSubmit');
        const file    = document.getElementById('versionFile').files[0];
        const comment = document.getElementById('versionComment').value.trim();
        if (!file) { showToast('Selecciona un archivo', 'error'); return; }

        btn.disabled    = true;
        btn.textContent = 'Subiendo...';

        try {
            const form = new FormData();
            form.append('file', file);
            form.append('comment', comment);
            await api.postForm(`/documents/${docId}/versions`, form);

            showToast('Nueva versión subida correctamente');
            close();
            e.target.reset();
            await loadDocument();
            await loadVersions();
        } catch {
            showToast('Error al subir la versión', 'error');
        } finally {
            btn.disabled    = false;
            btn.textContent = 'Subir';
        }
    });
}

// ──────────────────────────────────────────
// Modal: Confirmar restauración
// ──────────────────────────────────────────
function setupRestoreModal() {
    const modal = document.getElementById('restoreModal');
    const close = () => { modal.classList.add('hidden'); pendingRestoreId = null; };

    document.getElementById('closeRestoreModal').addEventListener('click', close);
    document.getElementById('cancelRestore').addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });

    document.getElementById('confirmRestore').addEventListener('click', async () => {
        if (!pendingRestoreId) return;
        const btn = document.getElementById('confirmRestore');
        btn.disabled    = true;
        btn.textContent = 'Restaurando...';
        try {
            await api.post(`/documents/versions/${pendingRestoreId}/restore`);
            showToast('Versión restaurada correctamente');
            close();
            await loadDocument();
            await loadVersions();
        } catch {
            showToast('Error al restaurar', 'error');
        } finally {
            btn.disabled    = false;
            btn.textContent = 'Restaurar';
        }
    });
}

function openRestoreModal(versionId, versionNumber) {
    pendingRestoreId = versionId;
    document.getElementById('restoreLabel').textContent = `versión ${versionNumber}`;
    document.getElementById('restoreModal').classList.remove('hidden');
}

// ──────────────────────────────────────────
// Eliminar documento (solo admin)
// ──────────────────────────────────────────
async function deleteDocument() {
    if (!confirm('¿Eliminar este documento y todas sus versiones permanentemente?')) return;
    try {
        await api.del(`/documents/${docId}`);
        showToast('Documento eliminado');
        setTimeout(() => window.location.href = 'dashboard.html', 1000);
    } catch {
        showToast('Error al eliminar', 'error');
    }
}
