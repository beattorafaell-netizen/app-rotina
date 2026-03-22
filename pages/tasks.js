/**
 * =============================================
 * PÁGINA: Tarefas
 * Funcionalidades:
 *   - Listar tarefas (diárias e "apenas hoje")
 *   - Criar nova tarefa via modal
 *   - Marcar/desmarcar como concluída
 *   - Excluir tarefa
 *   - Reset automático tratado pelo Engine
 * =============================================
 */

Pages.Tasks = {
  /**
   * Renderiza a página de tarefas.
   * Separa tarefas em "concluídas" e "pendentes".
   */
  render() {
    const main = document.getElementById('main-content');
    const tasks = Storage.getTasks();

    // Separa por status
    const pendentes  = tasks.filter(t => !t.concluida);
    const concluidas = tasks.filter(t => t.concluida);

    main.innerHTML = `
      <div class="section-header">
        <div>
          <div class="page-title">✅ Tarefas</div>
          <div class="page-sub">${pendentes.length} pendentes · ${concluidas.length} concluídas</div>
        </div>
        <button class="btn btn-primary" onclick="Pages.Tasks.abrirModal()">
          + Nova Tarefa
        </button>
      </div>

      <!-- TAREFAS PENDENTES -->
      <div class="section-header mt-8">
        <div class="section-title">📋 Pendentes</div>
      </div>
      <div id="tasks-pendentes">
        ${pendentes.length === 0
          ? `<div class="empty-state"><div class="empty-icon">🎉</div><div class="empty-text">Nenhuma tarefa pendente! Que produtivo!</div></div>`
          : pendentes.map(t => Pages.Tasks.renderCard(t)).join('')
        }
      </div>

      <!-- TAREFAS CONCLUÍDAS -->
      ${concluidas.length > 0 ? `
        <hr class="divider">
        <div class="section-header">
          <div class="section-title">✅ Concluídas hoje</div>
        </div>
        <div>
          ${concluidas.map(t => Pages.Tasks.renderCard(t)).join('')}
        </div>
      ` : ''}
    `;
  },

  /**
   * Renderiza o card HTML de uma tarefa.
   * @param {Object} t - objeto de tarefa
   * @returns {string} HTML do card
   */
  renderCard(t) {
    return `
      <div class="card mb-8 flex items-center gap-12 ${t.concluida ? 'done-today' : ''}" style="opacity:${t.concluida ? '.55' : '1'}">
        <!-- Checkbox personalizado -->
        <label class="check-wrap ${t.concluida ? 'done' : ''}" style="margin:0;flex-shrink:0">
          <input type="checkbox" ${t.concluida ? 'checked' : ''}
            onchange="Pages.Tasks.toggleTarefa('${t.id}', this.checked)">
          <div class="check-box"></div>
        </label>

        <div style="flex:1;min-width:0">
          <div class="check-text ${t.concluida ? 'done' : ''}" style="font-weight:600;font-size:.95rem;${t.concluida ? 'text-decoration:line-through;color:var(--text3)' : ''}">${t.titulo}</div>
          <div class="flex gap-8 mt-8" style="flex-wrap:wrap">
            <span class="badge ${t.tipo === 'diaria' ? 'badge-purple' : 'badge-green'}">
              ${t.tipo === 'diaria' ? '🔁 Diária' : '📅 Apenas hoje'}
            </span>
            <span class="pts-tag">+${t.pontos || 10} XP</span>
            <span class="text-sm">${formatDate(t.dataCriacao)}</span>
          </div>
        </div>

        <!-- Botão excluir -->
        <button class="btn btn-ghost btn-sm btn-icon" onclick="Pages.Tasks.excluir('${t.id}')" title="Excluir">
          🗑️
        </button>
      </div>
    `;
  },

  /**
   * Marca ou desmarca uma tarefa como concluída.
   * @param {string} id - ID da tarefa
   * @param {boolean} checked - se foi marcada (true) ou desmarcada (false)
   */
  toggleTarefa(id, checked) {
    if (checked) {
      const res = Engine.concluirTarefa(id);
      showToast(res.ok ? `✅ +${Engine.PONTOS.TAREFA} XP!` : res.msg, res.ok ? 'success' : 'error');
    } else {
      Engine.desconcluirTarefa(id);
      showToast('Tarefa desmarcada', 'success');
    }
    // Pequeno delay para o checkbox animar antes de re-renderizar
    setTimeout(refreshPage, 200);
  },

  /**
   * Exclui uma tarefa após confirmação.
   * @param {string} id - ID da tarefa
   */
  excluir(id) {
    if (!confirm('Excluir esta tarefa?')) return;
    Storage.deleteTask(id);
    showToast('Tarefa excluída', 'success');
    refreshPage();
  },

  /**
   * Abre o modal de criação de nova tarefa.
   */
  abrirModal() {
    openModal('Nova Tarefa', `
      <div class="form-group">
        <label class="form-label">Título da Tarefa</label>
        <input class="input" id="task-titulo" placeholder="Ex: Estudar inglês por 30 min" maxlength="100" autofocus>
      </div>

      <div class="form-group">
        <label class="form-label">Tipo</label>
        <select class="select" id="task-tipo">
          <option value="diaria">🔁 Diária — aparece todo dia</option>
          <option value="hoje">📅 Apenas hoje — some amanhã</option>
        </select>
      </div>

      <div class="flex gap-8" style="margin-top:8px">
        <button class="btn btn-primary w-full" onclick="Pages.Tasks.salvar()">
          ✅ Criar Tarefa (+${Engine.PONTOS.TAREFA} XP ao concluir)
        </button>
      </div>
    `);
  },

  /**
   * Salva a nova tarefa criada no modal.
   * Valida campos antes de salvar.
   */
  salvar() {
    const titulo = document.getElementById('task-titulo')?.value?.trim();
    const tipo   = document.getElementById('task-tipo')?.value;

    // Validação
    if (!titulo) {
      showToast('Digite um título para a tarefa!', 'error');
      return;
    }

    // Cria a tarefa
    Storage.addTask({
      titulo,
      tipo,
      concluida: false,
      pontos: Engine.PONTOS.TAREFA,
    });

    closeModal();
    showToast('Tarefa criada! 📋', 'success');
    refreshPage();
  },
};
