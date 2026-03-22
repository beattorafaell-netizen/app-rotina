/**
 * =============================================
 * PÁGINA: Pontuação / Nível
 * Exibe:
 *   - XP total e nível atual
 *   - Barra de progresso para o próximo nível
 *   - Tabela de todos os níveis
 *   - Bônus de streak disponíveis
 *   - Histórico de eventos de XP
 * =============================================
 */

Pages.Score = {
  /**
   * Renderiza a página de pontuação.
   */
  render() {
    const main   = document.getElementById('main-content');
    const player = Storage.getPlayer();
    const nivel  = Engine.calcNivel(player.xp);
    const hist   = Storage.getHistory();

    // XP no nível atual e quanto falta para o próximo
    const xpNoNivel   = player.xp - nivel.xpMin;
    const xpParaProx  = nivel.xpMax ? nivel.xpMax - nivel.xpMin : null;

    main.innerHTML = `
      <div class="page-title">🏆 Pontuação</div>
      <div class="page-sub">Seu progresso e histórico de XP</div>

      <!-- CARD PRINCIPAL DE XP -->
      <div class="score-level-card">
        <div class="score-big">⚡ ${player.xp}</div>
        <div class="score-label" style="font-size:1rem;margin-bottom:16px">XP Total</div>

        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;justify-content:center">
          <div style="text-align:center">
            <div style="font-family:var(--font-title);font-size:2rem;font-weight:800;color:var(--accent)">${nivel.nivel}</div>
            <div style="font-size:.85rem;color:var(--text2)">Nível</div>
          </div>
          <div style="text-align:center">
            <div style="font-family:var(--font-title);font-size:1.3rem;font-weight:700;color:var(--text)">${nivel.nome}</div>
            <div style="font-size:.85rem;color:var(--text2)">Título</div>
          </div>
          <div style="text-align:center">
            <div style="font-family:var(--font-title);font-size:1.3rem;font-weight:700;color:var(--accent3)">${player.streakGeral} 🔥</div>
            <div style="font-size:.85rem;color:var(--text2)">Dias seguidos</div>
          </div>
        </div>

        ${nivel.xpMax ? `
          <div style="margin-top:20px">
            <div class="progress-bar-wrap" style="height:10px;margin-bottom:8px">
              <div class="progress-bar-fill" style="width:${nivel.progresso}%"></div>
            </div>
            <div style="font-size:.8rem;color:var(--text2)">
              ${xpNoNivel} / ${xpParaProx} XP para <strong>${Engine.NIVEIS.find(n => n.xpMin === nivel.xpMax)?.nome || 'Próximo Nível'}</strong>
            </div>
          </div>
        ` : `
          <div style="margin-top:16px;font-size:1rem;color:var(--accent4)">🏆 Você atingiu o nível máximo!</div>
        `}
      </div>

      <!-- TABELA DE NÍVEIS -->
      <div class="section-title mb-16">📊 Todos os Níveis</div>
      <div class="levels-grid mb-24">
        ${Engine.NIVEIS.map(n => {
          const isAtual = n.nivel === nivel.nivel;
          const isConcluido = player.xp >= n.xpMin;
          return `
            <div class="level-item ${isAtual ? 'current' : ''}">
              <div class="level-item-num">${n.nivel}</div>
              <div class="level-item-name">${n.nome}</div>
              <div class="level-item-xp">${n.xpMin} XP</div>
              ${isAtual ? `<div class="badge badge-gold mt-8" style="justify-content:center">✨ Atual</div>` : ''}
              ${!isAtual && isConcluido ? `<div class="badge badge-green mt-8" style="justify-content:center">✅</div>` : ''}
            </div>
          `;
        }).join('')}
      </div>

      <!-- BÔNUS DE STREAK -->
      <div class="section-title mb-16">🔥 Bônus de Sequência</div>
      <div class="grid-auto mb-24">
        ${Object.entries(Engine.BONUS_STREAK).map(([dias, pts]) => `
          <div class="card" style="${player.streakGeral >= parseInt(dias) ? 'border-color:var(--accent2)' : ''}">
            <div style="font-size:1.5rem;margin-bottom:6px">🔥</div>
            <div style="font-family:var(--font-title);font-size:1.1rem;font-weight:700">${dias} dias</div>
            <div class="pts-tag mt-8">+${pts} XP de bônus</div>
            ${player.streakGeral >= parseInt(dias)
              ? `<div class="badge badge-green mt-8">✅ Atingido!</div>`
              : `<div class="text-sm mt-8">${parseInt(dias) - player.streakGeral} dias faltando</div>`
            }
          </div>
        `).join('')}
      </div>

      <!-- SISTEMA DE PONTOS -->
      <div class="section-title mb-16">⚡ Como Ganhar XP</div>
      <div class="card mb-24">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          ${[
            { icone: '✅', acao: 'Concluir Tarefa',    pts: Engine.PONTOS.TAREFA },
            { icone: '🔥', acao: 'Marcar Hábito',      pts: Engine.PONTOS.HABITO },
            { icone: '🔄', acao: 'Completar Rotina',   pts: Engine.PONTOS.ROTINA },
            { icone: '🎯', acao: 'Concluir Meta',       pts: Engine.PONTOS.META   },
          ].map(({ icone, acao, pts }) => `
            <div class="flex items-center gap-8">
              <span style="font-size:1.2rem">${icone}</span>
              <div>
                <div style="font-size:.85rem;font-weight:500">${acao}</div>
                <div class="pts-tag">+${pts} XP</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- HISTÓRICO -->
      <div class="section-header">
        <div class="section-title">📜 Histórico de XP</div>
        ${hist.length > 0
          ? `<button class="btn btn-ghost btn-sm" onclick="Pages.Score.limparHistorico()">Limpar</button>`
          : ''
        }
      </div>
      ${hist.length === 0
        ? `<div class="empty-state"><div class="empty-icon">📜</div><div class="empty-text">Nenhuma atividade ainda. Complete tarefas para ver o histórico!</div></div>`
        : `<div class="history-list">
            ${hist.slice(0, 30).map(h => `
              <div class="history-item">
                <span>${h.descricao}</span>
                <span class="text-sm" style="color:var(--text3)">${h.data}</span>
                <span class="history-pts ${h.pts >= 0 ? 'pos' : 'neg'}">${h.pts >= 0 ? '+' : ''}${h.pts} XP</span>
              </div>
            `).join('')}
          </div>`
      }
    `;
  },

  /**
   * Limpa o histórico de XP após confirmação.
   */
  limparHistorico() {
    if (!confirm('Limpar o histórico de XP? (seu XP e nível não serão afetados)')) return;
    // Limpa apenas o histórico, não o XP do jogador
    localStorage.setItem('lxp_history', JSON.stringify([]));
    showToast('Histórico limpo', 'success');
    refreshPage();
  },
};
