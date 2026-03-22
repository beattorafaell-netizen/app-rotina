/**
 * =============================================
 * PÁGINA: Notas
 * Funcionalidades:
 *   - Criar notas livres com data
 *   - Visualizar lista em cards
 *   - Editar nota existente
 *   - Excluir nota
 * =============================================
 */

Pages.Notes = {
  /**
   * Renderiza a página de notas.
   * As notas são exibidas em ordem do mais recente para o mais antigo.
   */
  render() {
    const main  = document.getElementById('main-content');
    const notes = Storage.getNotes();

    main.innerHTML = `
      <div class="section-header">
        <div>
          <div class="page-title">📝 Notas</div>
          <div class="page-sub">${notes.length} nota${notes.length !== 1 ? 's' : ''} salva${notes.length !== 1 ? 's' : ''}</div>
        </div>
        <button class="btn btn-primary" onclick="Pages.Notes.abrirModal()">+ Nova Nota</button>
      </div>

      <!-- GRID DE NOTAS -->
      ${notes.length === 0
        ? `<div class="empty-state">
            <div class="empty-icon">📝</div>
            <div class="empty-text">Nenhuma nota ainda.<br>Escreva seus pensamentos, ideias ou lembretes!</div>
          </div>`
        : `<div class="grid-auto">
            ${notes.map(n => Pages.Notes.renderCard(n)).join('')}
          </div>`
      }
    `;
  },

  /**
   * Renderiza o card HTML de uma nota.
   * Limita a exibição a 200 caracteres com "ver mais" se necessário.
   * @param {Object} n - objeto da nota
   * @returns {string} HTML do card
   */
  renderCard(n) {
    const previewMax = 200;
    const textoCurto = n.texto.length > previewMax
      ? n.texto.substring(0, previewMax) + '...'
      : n.texto;

    // Paleta de cores aleatória para os cards (baseada no ID para ser consistente)
    const cores = ['#7c5cfc22', '#00e5a022', '#ff6b6b22', '#ffd93d22', '#667eea22'];
    const corIdx = n.id.charCodeAt(n.id.length - 1) % cores.length;
    const corBg  = cores[corIdx];

    return `
      <div class="note-card" style="border-top: 3px solid ${corBg.slice(0, 7)};">
        <div class="note-text">${textoCurto.replace(/\n/g, '<br>')}</div>
        ${n.texto.length > previewMax
          ? `<button class="btn btn-ghost btn-sm" onclick="Pages.Notes.verNota('${n.id}')">Ver completa →</button>`
          : ''
        }
        <div class="note-date">🕐 ${n.data}</div>
        <div class="note-actions">
          <button class="btn btn-ghost btn-sm" onclick="Pages.Notes.editarModal('${n.id}')">✏️ Editar</button>
          <button class="btn btn-ghost btn-sm" onclick="Pages.Notes.excluir('${n.id}')">🗑️ Excluir</button>
        </div>
      </div>
    `;
  },

  /**
   * Exibe a nota completa em um modal (para notas longas).
   * @param {string} id - ID da nota
   */
  verNota(id) {
    const nota = Storage.getNotes().find(n => n.id === id);
    if (!nota) return;

    openModal('📝 Nota Completa', `
      <div style="white-space:pre-wrap;line-height:1.7;color:var(--text);font-size:.9rem;">${nota.texto}</div>
      <div class="note-date mt-16">🕐 ${nota.data}</div>
      <div class="flex gap-8 mt-16">
        <button class="btn btn-ghost btn-sm" onclick="closeModal();Pages.Notes.editarModal('${id}')">✏️ Editar</button>
      </div>
    `);
  },

  /**
   * Abre modal para criar uma nova nota.
   */
  abrirModal() {
    openModal('Nova Nota', `
      <div class="form-group">
        <label class="form-label">Escreva sua nota</label>
        <textarea class="textarea" id="note-texto" placeholder="Pensamentos, ideias, lembretes, reflexões..."
          style="min-height:180px" autofocus></textarea>
      </div>
      <button class="btn btn-primary w-full" onclick="Pages.Notes.salvar()">
        💾 Salvar Nota
      </button>
    `);

    // Focus no textarea
    setTimeout(() => document.getElementById('note-texto')?.focus(), 100);
  },

  /**
   * Salva uma nova nota.
   */
  salvar() {
    const texto = document.getElementById('note-texto')?.value?.trim();
    if (!texto) { showToast('Digite algo na nota!', 'error'); return; }

    Storage.addNote(texto);
    closeModal();
    showToast('Nota salva! 📝', 'success');
    refreshPage();
  },

  /**
   * Abre modal para editar uma nota existente.
   * @param {string} id - ID da nota
   */
  editarModal(id) {
    const nota = Storage.getNotes().find(n => n.id === id);
    if (!nota) return;

    openModal('✏️ Editar Nota', `
      <div class="form-group">
        <label class="form-label">Texto da Nota</label>
        <textarea class="textarea" id="note-edit-texto" style="min-height:180px">${nota.texto}</textarea>
      </div>
      <div class="flex gap-8">
        <button class="btn btn-primary w-full" onclick="Pages.Notes.salvarEdicao('${id}')">
          💾 Salvar
        </button>
        <button class="btn btn-danger btn-sm" onclick="Pages.Notes.excluir('${id}');closeModal()">
          🗑️
        </button>
      </div>
    `);

    setTimeout(() => document.getElementById('note-edit-texto')?.focus(), 100);
  },

  /**
   * Salva a edição de uma nota.
   * @param {string} id - ID da nota
   */
  salvarEdicao(id) {
    const texto = document.getElementById('note-edit-texto')?.value?.trim();
    if (!texto) { showToast('A nota não pode ficar vazia!', 'error'); return; }

    Storage.updateNote(id, texto);
    closeModal();
    showToast('Nota atualizada! ✏️', 'success');
    refreshPage();
  },

  /**
   * Exclui uma nota após confirmação.
   * @param {string} id - ID da nota
   */
  excluir(id) {
    if (!confirm('Excluir esta nota?')) return;
    Storage.deleteNote(id);
    showToast('Nota excluída', 'success');
    refreshPage();
  },
};
