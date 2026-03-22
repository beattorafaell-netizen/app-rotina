/**
 * =============================================
 * PÁGINA: Recompensas
 * Funcionalidades:
 *   - Recompensas sugeridas (criar com 1 clique)
 *   - Criar recompensa personalizada
 *   - Usar recompensa (desconta XP)
 *   - Excluir recompensa
 * =============================================
 */

Pages.Rewards = {

  /**
   * Recompensas sugeridas pré-definidas.
   * Representam recompensas comuns de auto-cuidado e lazer.
   */
  SUGESTOES: [
    { nome: '🎮 Jogar 1 hora',          custo: 50,  icone: '🎮' },
    { nome: '🎬 Assistir um filme',      custo: 40,  icone: '🎬' },
    { nome: '🍫 Comer chocolate',        custo: 20,  icone: '🍫' },
    { nome: '📱 Redes sociais 30 min',   custo: 30,  icone: '📱' },
    { nome: '😴 Descanso livre',         custo: 25,  icone: '😴' },
    { nome: '🛍️ Comprar algo pequeno',   custo: 100, icone: '🛍️' },
  ],

  /**
   * Renderiza a página de recompensas.
   */
  render() {
    const main    = document.getElementById('main-content');
    const rewards = Storage.getRewards();
    const player  = Storage.getPlayer();

    // Quais sugestões já foram criadas
    const nomesCriados = rewards.map(r => r.nome);

    main.innerHTML = `
      <div class="section-header">
        <div>
          <div class="page-title">🎁 Recompensas</div>
          <div class="page-sub">Seu saldo: <span style="color:var(--accent4);font-weight:700">⚡ ${player.xp} XP</span></div>
        </div>
        <button class="btn btn-primary" onclick="Pages.Rewards.abrirModal()">+ Criar Recompensa</button>
      </div>

      <!-- SUGESTÕES PRONTAS -->
      <div class="section-title mb-16">✨ Sugestões Rápidas</div>
      <div class="grid-auto mb-16">
        ${Pages.Rewards.SUGESTOES.map(s => {
          const jaCriada = nomesCriados.includes(s.nome);
          const podeUsar = player.xp >= s.custo;
          return `
            <div class="reward-card" style="opacity:${jaCriada ? '.5' : '1'}">
              <div class="reward-icon">${s.icone}</div>
              <div class="reward-name">${s.nome}</div>
              <div class="reward-cost">⚡ ${s.custo} XP</div>
              ${jaCriada
                ? `<button class="btn btn-ghost btn-sm" disabled>✅ Adicionada</button>`
                : `<button class="btn btn-success btn-sm" onclick="Pages.Rewards.criarSugerida('${encodeURIComponent(JSON.stringify(s))}')">
                    + Adicionar
                  </button>`
              }
            </div>
          `;
        }).join('')}
      </div>

      <hr class="divider">

      <!-- MINHAS RECOMPENSAS -->
      <div class="section-title mb-16">🎁 Minhas Recompensas</div>
      ${rewards.length === 0
        ? `<div class="empty-state"><div class="empty-icon">🎁</div><div class="empty-text">Nenhuma recompensa ainda. Adicione uma acima!</div></div>`
        : `<div class="grid-auto">
            ${rewards.map(r => Pages.Rewards.renderCard(r, player.xp)).join('')}
          </div>`
      }
    `;
  },

  /**
   * Renderiza o card de uma recompensa.
   * @param {Object} r - objeto da recompensa
   * @param {number} xpAtual - XP atual do jogador (para verificar se pode usar)
   * @returns {string} HTML do card
   */
  renderCard(r, xpAtual) {
    const podeUsar = xpAtual >= r.custo;

    return `
      <div class="reward-card">
        <div class="reward-icon">${r.icone || '🎁'}</div>
        <div class="reward-name">${r.nome}</div>
        <div class="reward-cost">⚡ ${r.custo} XP</div>
        ${r.vezes_usada > 0
          ? `<div class="text-sm">Usado ${r.vezes_usada}x</div>`
          : ''
        }
        <div class="reward-actions">
          <button class="btn ${podeUsar ? 'btn-primary' : 'btn-ghost'} btn-sm"
            ${!podeUsar ? 'disabled title="XP insuficiente"' : ''}
            onclick="Pages.Rewards.usar('${r.id}')">
            ${podeUsar ? '🎁 Usar' : `⚡ Faltam ${r.custo - xpAtual} XP`}
          </button>
          <button class="btn btn-ghost btn-sm btn-icon" onclick="Pages.Rewards.excluir('${r.id}')" title="Excluir">🗑️</button>
        </div>
      </div>
    `;
  },

  /**
   * Usa uma recompensa (desconta XP do jogador).
   * @param {string} id - ID da recompensa
   */
  usar(id) {
    const rewards = Storage.getRewards();
    const r = rewards.find(x => x.id === id);
    if (!r) return;

    if (!confirm(`Usar "${r.nome}" por ${r.custo} XP?`)) return;

    const res = Engine.usarRecompensa(id);
    showToast(res.msg, res.ok ? 'gold' : 'error');
    if (res.ok) refreshPage();
  },

  /**
   * Cria uma recompensa sugerida.
   * @param {string} encodedData - JSON da sugestão codificado em URL
   */
  criarSugerida(encodedData) {
    const s = JSON.parse(decodeURIComponent(encodedData));
    Storage.addReward({ nome: s.nome, custo: s.custo, icone: s.icone });
    showToast(`"${s.nome}" adicionada! 🎁`, 'success');
    refreshPage();
  },

  /**
   * Exclui uma recompensa.
   * @param {string} id - ID da recompensa
   */
  excluir(id) {
    if (!confirm('Excluir esta recompensa?')) return;
    Storage.deleteReward(id);
    showToast('Recompensa excluída', 'success');
    refreshPage();
  },

  /**
   * Abre o modal para criar uma recompensa personalizada.
   */
  abrirModal() {
    openModal('Nova Recompensa', `
      <div class="form-group">
        <label class="form-label">Nome da Recompensa</label>
        <input class="input" id="rew-nome" placeholder="Ex: Jogar video game" maxlength="80" autofocus>
      </div>

      <div class="form-group">
        <label class="form-label">Ícone (emoji)</label>
        <input class="input" id="rew-icone" placeholder="🎮" maxlength="4" style="font-size:1.5rem;text-align:center">
      </div>

      <div class="form-group">
        <label class="form-label">Custo em XP</label>
        <input class="input" id="rew-custo" type="number" min="5" max="9999" value="50" placeholder="50">
        <div class="text-sm" style="margin-top:4px">Seu XP atual: ${Storage.getPlayer().xp} ⚡</div>
      </div>

      <button class="btn btn-primary w-full mt-8" onclick="Pages.Rewards.salvar()">
        🎁 Criar Recompensa
      </button>
    `);
  },

  /**
   * Salva uma nova recompensa criada no modal.
   */
  salvar() {
    const nome  = document.getElementById('rew-nome')?.value?.trim();
    const icone = document.getElementById('rew-icone')?.value?.trim() || '🎁';
    const custo = parseInt(document.getElementById('rew-custo')?.value || '50');

    if (!nome)      { showToast('Digite o nome da recompensa!', 'error'); return; }
    if (custo < 5)  { showToast('O custo mínimo é 5 XP.', 'error'); return; }

    Storage.addReward({ nome, icone, custo });
    closeModal();
    showToast('Recompensa criada! 🎁', 'success');
    refreshPage();
  },
};
