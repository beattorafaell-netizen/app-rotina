/**
 * =============================================
 * PÁGINA: Metas
 * Funcionalidades:
 *   - Criar meta com data de conclusão e passos
 *   - Marcar/desmarcar passos individualmente
 *   - Conclusão automática quando todos passos marcados
 *   - Verificação de prazo vencido
 *   - Excluir meta
 * =============================================
 */

Pages.Goals = {
  /**
   * Renderiza a página de metas.
   */
  render() {
    const main  = document.getElementById('main-content');
    const goals = Storage.getGoals();

    // Verifica metas com prazo vencido que ainda não foram concluídas
    Pages.Goals.verificarPrazos(goals);

    const ativas    = goals.filter(g => !g.concluida);
    const concluidas = goals.filter(g => g.concluida);

    main.innerHTML = `
      <div class="section-header">
        <div>
          <div class="page-title">🎯 Metas</div>
          <div class="page-sub">${ativas.length} ativas · ${concluidas.length} concluídas</div>
        </div>
        <button class="btn btn-primary" onclick="Pages.Goals.abrirModal()">+ Nova Meta</button>
      </div>

      <!-- METAS ATIVAS -->
      ${ativas.length === 0
        ? `<div class="empty-state"><div class="empty-icon">🎯</div><div class="empty-text">Nenhuma meta ativa. Crie sua primeira meta!</div></div>`
        : `<div class="grid-auto">
            ${ativas.map(g => Pages.Goals.renderCard(g)).join('')}
          </div>`
      }

      <!-- METAS CONCLUÍDAS -->
      ${concluidas.length > 0 ? `
        <hr class="divider">
        <div class="section-title mb-16">🏆 Concluídas</div>
        <div class="grid-auto">
          ${concluidas.map(g => Pages.Goals.renderCard(g)).join('')}
        </div>
      ` : ''}
    `;
  },

  /**
   * Renderiza o card de uma meta com seus passos.
   * @param {Object} g - objeto da meta
   * @returns {string} HTML do card
   */
  renderCard(g) {
    const passosTotal    = g.passos?.length || 0;
    const passosConcluidos = g.passos?.filter(p => p.concluido).length || 0;
    const progresso      = passosTotal > 0 ? Math.floor((passosConcluidos / passosTotal) * 100) : 0;
    const prazoVencido   = !g.concluida && dataPassou(g.dataFim);

    return `
      <div class="goal-card ${g.concluida ? '' : prazoVencido ? 'border-danger' : ''}">
        <div class="goal-header">
          <div>
            <div class="goal-name">${g.nome}</div>
            ${g.concluida
              ? `<div class="badge badge-green mt-8">✅ Concluída</div>`
              : prazoVencido
                ? `<div class="badge badge-red mt-8">⚠️ Prazo vencido</div>`
                : `<div class="badge badge-purple mt-8">Em andamento</div>`
            }
          </div>
          ${!g.concluida
            ? `<button class="btn btn-ghost btn-sm btn-icon" onclick="Pages.Goals.excluir('${g.id}')" title="Excluir">🗑️</button>`
            : ''
          }
        </div>

        <!-- Barra de progresso dos passos -->
        ${passosTotal > 0 ? `
          <div class="flex items-center gap-8 mb-8">
            <div class="progress-bar-wrap" style="flex:1">
              <div class="progress-bar-fill" style="width:${progresso}%"></div>
            </div>
            <span class="text-sm">${passosConcluidos}/${passosTotal}</span>
          </div>
        ` : ''}

        <!-- Passos -->
        ${passosTotal > 0 ? `
          <div class="goal-steps">
            ${g.passos.map(p => `
              <label class="check-wrap ${p.concluido ? 'done' : ''}">
                <input type="checkbox" ${p.concluido ? 'checked' : ''} ${g.concluida ? 'disabled' : ''}
                  onchange="Pages.Goals.togglePasso('${g.id}', '${p.id}')">
                <div class="check-box"></div>
                <span class="check-text">${p.texto}</span>
              </label>
            `).join('')}
          </div>
        ` : `<div class="text-sm">Sem passos definidos.</div>`}

        <!-- Datas -->
        <div class="goal-date">
          📅 Início: ${formatDate(g.dataInicio)}
          ${g.dataFim ? ` · Prazo: ${formatDate(g.dataFim)}` : ''}
          ${g.concluida ? ` · Concluída: ${formatDate(g.dataConclusao)}` : ''}
        </div>

        <!-- Recompensa -->
        <div class="pts-tag mt-8">+${Engine.PONTOS.META} XP ao concluir</div>

        <!-- Botão de concluir manual (se prazo vencido ou sem passos) -->
        ${!g.concluida && (prazoVencido || passosTotal === 0)
          ? `<button class="btn btn-success btn-sm mt-16 w-full" onclick="Pages.Goals.concluirManual('${g.id}')">
              🎯 Marcar como Concluída
            </button>`
          : ''
        }
      </div>
    `;
  },

  /**
   * Alterna o estado (marcado/desmarcado) de um passo de uma meta.
   * @param {string} metaId - ID da meta
   * @param {string} passoId - ID do passo
   */
  togglePasso(metaId, passoId) {
    const res = Engine.togglePassoMeta(metaId, passoId);
    if (res.concluida) {
      showToast(res.msg, 'gold');
    }
    setTimeout(refreshPage, 200);
  },

  /**
   * Conclui uma meta manualmente (quando prazo venceu ou não tem passos).
   * @param {string} id - ID da meta
   */
  concluirManual(id) {
    if (!confirm('Marcar esta meta como concluída?')) return;
    const res = Engine.concluirMeta(id);
    showToast(res.msg, 'gold');
    refreshPage();
  },

  /**
   * Exclui uma meta.
   * @param {string} id - ID da meta
   */
  excluir(id) {
    if (!confirm('Excluir esta meta?')) return;
    Storage.deleteGoal(id);
    showToast('Meta excluída', 'success');
    refreshPage();
  },

  /**
   * Verifica metas com prazo vencido e pergunta ao usuário se foram concluídas.
   * Só pergunta uma vez por meta (marca que já foi perguntado).
   * @param {Array} goals - lista de metas
   */
  verificarPrazos(goals) {
    const vencidas = goals.filter(g => !g.concluida && !g.perguntado && dataPassou(g.dataFim));
    vencidas.forEach(g => {
      // Marca como perguntado para não perguntar de novo
      Storage.updateGoal(g.id, { perguntado: true });
      // Pergunta após a renderização
      setTimeout(() => {
        if (confirm(`🎯 A meta "${g.nome}" venceu em ${formatDate(g.dataFim)}.\nVocê conseguiu completá-la?`)) {
          Engine.concluirMeta(g.id);
          showToast('🎯 Parabéns! Meta concluída!', 'gold');
          refreshPage();
        }
      }, 300);
    });
  },

  /**
   * Abre o modal de criação de nova meta.
   * Permite adicionar múltiplos passos dinamicamente.
   */
  abrirModal() {
    openModal('Nova Meta', `
      <div class="form-group">
        <label class="form-label">Nome da Meta</label>
        <input class="input" id="goal-nome" placeholder="Ex: Aprender JavaScript" maxlength="100" autofocus>
      </div>

      <div class="form-group">
        <label class="form-label">Prazo (data de conclusão)</label>
        <input class="input" id="goal-datafim" type="date" min="${Storage.today()}">
      </div>

      <div class="form-group">
        <label class="form-label">Passos (opcional)</label>
        <div id="goal-passos-list"></div>
        <button class="btn btn-ghost btn-sm mt-8" type="button" onclick="Pages.Goals.adicionarPasso()">
          + Adicionar passo
        </button>
      </div>

      <button class="btn btn-primary w-full mt-8" onclick="Pages.Goals.salvar()">
        🎯 Criar Meta (+${Engine.PONTOS.META} XP ao concluir)
      </button>
    `);
  },

  /**
   * Adiciona um campo de passo no modal.
   */
  adicionarPasso() {
    const list = document.getElementById('goal-passos-list');
    if (!list) return;
    const idx = list.children.length;
    const div = document.createElement('div');
    div.className = 'flex gap-8 mb-8';
    div.innerHTML = `
      <input class="input goal-passo-input" placeholder="Descreva o passo..." maxlength="80">
      <button class="btn btn-ghost btn-sm btn-icon" type="button" onclick="this.parentElement.remove()">✕</button>
    `;
    list.appendChild(div);
  },

  /**
   * Salva a nova meta criada no modal.
   */
  salvar() {
    const nome    = document.getElementById('goal-nome')?.value?.trim();
    const dataFim = document.getElementById('goal-datafim')?.value;

    if (!nome) { showToast('Digite o nome da meta!', 'error'); return; }

    // Coleta passos preenchidos
    const passosInputs = document.querySelectorAll('.goal-passo-input');
    const passos = Array.from(passosInputs)
      .map(i => i.value.trim())
      .filter(t => t.length > 0)
      .map(texto => ({ texto }));

    Storage.addGoal({ nome, dataFim: dataFim || null, passos });
    closeModal();
    showToast('Meta criada! 🎯', 'success');
    refreshPage();
  },
};
