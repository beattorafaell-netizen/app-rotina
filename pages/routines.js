/**
 * =============================================
 * PÁGINA: Rotinas
 * Funcionalidades:
 *   - Criar rotina própria com passos
 *   - Rotinas sugeridas prontas para criar com 1 clique
 *   - Marcar passos individualmente
 *   - Streak por rotina
 *   - Conclusão automática ao marcar todos os passos
 * =============================================
 */

Pages.Routines = {

  /**
   * Rotinas sugeridas pré-configuradas.
   * O usuário pode criá-las com 1 clique.
   */
  SUGESTOES: [
    {
      nome: '🌅 Rotina da Manhã',
      passos: ['Beber água', 'Alongamento 5 min', 'Tomar banho', 'Café da manhã', 'Planejar o dia'],
    },
    {
      nome: '📚 Rotina de Estudo',
      passos: ['Desligar celular', 'Revisar anotações anteriores', 'Estudar por 25 min (Pomodoro)', 'Pausa de 5 min', 'Resumir o que aprendeu'],
    },
    {
      nome: '🌙 Rotina da Noite',
      passos: ['Desligar telas', 'Ler por 15 min', 'Anotar 3 coisas boas do dia', 'Preparar para amanhã', 'Dormir no horário'],
    },
    {
      nome: '💪 Rotina Saudável',
      passos: ['Beber 2L de água', 'Exercitar por 30 min', 'Comer frutas', 'Meditar 5 min', 'Dormir 8h'],
    },
  ],

  /**
   * Renderiza a página de rotinas.
   */
  render() {
    const main     = document.getElementById('main-content');
    const routines = Storage.getRoutines();

    // IDs de rotinas sugeridas já criadas (para não mostrar botão de criar novamente)
    const nomesCriados = routines.map(r => r.nome);

    main.innerHTML = `
      <div class="section-header">
        <div>
          <div class="page-title">🔄 Rotinas</div>
          <div class="page-sub">${routines.length} rotinas cadastradas</div>
        </div>
        <button class="btn btn-primary" onclick="Pages.Routines.abrirModal()">+ Nova Rotina</button>
      </div>

      <!-- ROTINAS SUGERIDAS -->
      <div class="section-title mb-16">✨ Sugestões Rápidas</div>
      <div class="grid-auto mb-16">
        ${Pages.Routines.SUGESTOES.map(s => {
          const jaCriada = nomesCriados.includes(s.nome);
          return `
            <div class="card" style="opacity:${jaCriada ? '.5' : '1'}">
              <div style="font-weight:700;margin-bottom:6px">${s.nome}</div>
              <div class="text-sm mb-16">${s.passos.length} passos · <span class="pts-tag">+${Engine.PONTOS.ROTINA} XP</span></div>
              <div class="text-sm mb-16" style="color:var(--text3)">${s.passos.slice(0, 3).join(' · ')}${s.passos.length > 3 ? '...' : ''}</div>
              ${jaCriada
                ? `<button class="btn btn-ghost btn-sm" disabled>✅ Já criada</button>`
                : `<button class="btn btn-success btn-sm" onclick="Pages.Routines.criarSugerida('${encodeURIComponent(JSON.stringify(s))}')">
                    + Usar esta rotina
                  </button>`
              }
            </div>
          `;
        }).join('')}
      </div>

      <hr class="divider">

      <!-- MINHAS ROTINAS -->
      <div class="section-title mb-16">📋 Minhas Rotinas</div>
      ${routines.length === 0
        ? `<div class="empty-state"><div class="empty-icon">🔄</div><div class="empty-text">Nenhuma rotina ainda. Crie uma ou use uma sugestão acima!</div></div>`
        : `<div class="grid-auto">
            ${routines.map(r => Pages.Routines.renderCard(r)).join('')}
          </div>`
      }
    `;
  },

  /**
   * Renderiza o card de uma rotina.
   * @param {Object} r - objeto da rotina
   * @returns {string} HTML do card
   */
  renderCard(r) {
    const passosTotal      = r.passos?.length || 0;
    const passosConcluidos = r.passos?.filter(p => p.concluido).length || 0;
    const concluindaHoje   = r.ultimaConclusao === Storage.today();
    const progresso        = passosTotal > 0 ? Math.floor((passosConcluidos / passosTotal) * 100) : 0;

    return `
      <div class="routine-card">
        <div class="routine-header">
          <div>
            <div class="routine-name">${r.nome}</div>
            <div class="flex gap-8 mt-8" style="flex-wrap:wrap">
              ${concluindaHoje
                ? `<div class="badge badge-green">✅ Concluída hoje</div>`
                : `<div class="badge badge-purple">Em andamento</div>`
              }
              <div class="streak-badge">🔥 ${r.streak || 0} dias</div>
            </div>
          </div>
          <button class="btn btn-ghost btn-sm btn-icon" onclick="Pages.Routines.excluir('${r.id}')" title="Excluir">🗑️</button>
        </div>

        <!-- Progresso -->
        <div class="flex items-center gap-8 mb-12">
          <div class="progress-bar-wrap" style="flex:1">
            <div class="progress-bar-fill" style="width:${progresso}%"></div>
          </div>
          <span class="text-sm">${passosConcluidos}/${passosTotal}</span>
        </div>

        <!-- Passos -->
        <div class="routine-steps">
          ${r.passos.map(p => `
            <label class="check-wrap ${p.concluido ? 'done' : ''}">
              <input type="checkbox" ${p.concluido ? 'checked' : ''} ${concluindaHoje ? 'disabled' : ''}
                onchange="Pages.Routines.togglePasso('${r.id}', '${p.id}')">
              <div class="check-box"></div>
              <span class="check-text">${p.texto}</span>
            </label>
          `).join('')}
        </div>

        <div class="pts-tag mt-16">+${Engine.PONTOS.ROTINA} XP ao concluir todos</div>
      </div>
    `;
  },

  /**
   * Alterna o estado de um passo de uma rotina.
   * @param {string} rotinaId - ID da rotina
   * @param {string} passoId - ID do passo
   */
  togglePasso(rotinaId, passoId) {
    const res = Engine.togglePassoRotina(rotinaId, passoId);
    if (res.concluida) {
      showToast(res.msg, 'gold');
    }
    setTimeout(refreshPage, 200);
  },

  /**
   * Cria uma rotina a partir das sugestões pré-configuradas.
   * @param {string} encodedData - JSON da sugestão codificado em URL
   */
  criarSugerida(encodedData) {
    const sugestao = JSON.parse(decodeURIComponent(encodedData));
    Storage.addRoutine({
      nome: sugestao.nome,
      passos: sugestao.passos.map(p => ({ texto: p })),
    });
    showToast(`Rotina "${sugestao.nome}" criada! 🔄`, 'success');
    refreshPage();
  },

  /**
   * Exclui uma rotina.
   * @param {string} id - ID da rotina
   */
  excluir(id) {
    if (!confirm('Excluir esta rotina?')) return;
    Storage.deleteRoutine(id);
    showToast('Rotina excluída', 'success');
    refreshPage();
  },

  /**
   * Abre o modal para criar uma rotina personalizada.
   */
  abrirModal() {
    openModal('Nova Rotina', `
      <div class="form-group">
        <label class="form-label">Nome da Rotina</label>
        <input class="input" id="rot-nome" placeholder="Ex: Minha Rotina de Produtividade" maxlength="80" autofocus>
      </div>

      <div class="form-group">
        <label class="form-label">Passos da Rotina</label>
        <div id="rot-passos-list">
          <!-- campos adicionados dinamicamente -->
        </div>
        <button class="btn btn-ghost btn-sm mt-8" type="button" onclick="Pages.Routines.adicionarPassoModal()">
          + Adicionar passo
        </button>
      </div>

      <button class="btn btn-primary w-full mt-8" onclick="Pages.Routines.salvar()">
        🔄 Criar Rotina
      </button>
    `);

    // Adiciona 3 campos de passo por padrão
    Pages.Routines.adicionarPassoModal();
    Pages.Routines.adicionarPassoModal();
    Pages.Routines.adicionarPassoModal();
  },

  /**
   * Adiciona um campo de passo no modal.
   */
  adicionarPassoModal() {
    const list = document.getElementById('rot-passos-list');
    if (!list) return;
    const div = document.createElement('div');
    div.className = 'flex gap-8 mb-8';
    div.innerHTML = `
      <input class="input rot-passo-input" placeholder="Descreva o passo..." maxlength="80">
      <button class="btn btn-ghost btn-sm btn-icon" type="button" onclick="this.parentElement.remove()">✕</button>
    `;
    list.appendChild(div);
  },

  /**
   * Salva a nova rotina criada no modal.
   */
  salvar() {
    const nome = document.getElementById('rot-nome')?.value?.trim();
    if (!nome) { showToast('Digite o nome da rotina!', 'error'); return; }

    const passosInputs = document.querySelectorAll('.rot-passo-input');
    const passos = Array.from(passosInputs)
      .map(i => i.value.trim())
      .filter(t => t.length > 0)
      .map(texto => ({ texto }));

    if (passos.length === 0) { showToast('Adicione pelo menos 1 passo!', 'error'); return; }

    Storage.addRoutine({ nome, passos });
    closeModal();
    showToast('Rotina criada! 🔄', 'success');
    refreshPage();
  },
};
