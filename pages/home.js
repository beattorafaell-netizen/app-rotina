/**
 * =============================================
 * PÁGINA: Home (Início)
 * Exibe um resumo geral de todas as atividades:
 *   - Nível e XP do jogador
 *   - Estatísticas rápidas
 *   - Tarefas de hoje
 *   - Hábitos pendentes
 * =============================================
 */

const Pages = window.Pages || {};

Pages.Home = {
  /**
   * Renderiza a página Home no #main-content.
   * Lê dados do Storage e do Engine para montar o resumo.
   */
  render() {
    const main = document.getElementById('main-content');
    const stats = Engine.getEstatisticas();
    const nivel = stats.nivel;
    const player = Storage.getPlayer();

    // Calcula XP necessário para exibir no hero
    const xpNoNivel    = nivel.xpMax ? player.xp - nivel.xpMin : player.xp - nivel.xpMin;
    const xpParaProx   = nivel.xpMax ? nivel.xpMax - nivel.xpMin : null;

    // Tarefas de hoje (não concluídas)
    const tarefasPendentes = Storage.getTasks().filter(t => !t.concluida).slice(0, 5);

    // Hábitos para fazer hoje
    const habitosPendentes = Storage.getHabits()
      .filter(h => Engine.habitoDeveMarcarHoje(h) && !Engine.habitoMarcadoHoje(h))
      .slice(0, 5);

    main.innerHTML = `
      <div class="page-title">Olá! 👋</div>
      <div class="page-sub">Aqui está seu resumo de hoje, ${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}.</div>

      <!-- HERO: NÍVEL E XP -->
      <div class="level-hero">
        <div class="level-circle">${nivel.nivel}</div>
        <div class="level-info">
          <div class="level-name">${nivel.nome}</div>
          <div class="level-xp-text">
            ${nivel.xpMax
              ? `${xpNoNivel} / ${xpParaProx} XP para o próximo nível`
              : '🏆 Nível máximo atingido!'
            }
          </div>
          <div class="progress-bar-wrap">
            <div class="progress-bar-fill" style="width: ${nivel.progresso}%"></div>
          </div>
        </div>
        <div>
          <div class="badge badge-gold">⚡ ${player.xp} XP total</div>
          <div class="streak-badge mt-8">🔥 ${player.streakGeral} dias seguidos</div>
        </div>
      </div>

      <!-- ESTATÍSTICAS RÁPIDAS -->
      <div class="home-stats">
        <div class="stat-card">
          <div class="stat-icon">✅</div>
          <div class="stat-value">${stats.tarefasHoje}/${stats.tarefasTotal}</div>
          <div class="stat-label">Tarefas hoje</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">🔥</div>
          <div class="stat-value">${stats.habitosHoje}/${stats.habitosTotal}</div>
          <div class="stat-label">Hábitos hoje</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">🎯</div>
          <div class="stat-value">${stats.metasConcluidas}/${stats.metasTotal}</div>
          <div class="stat-label">Metas</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">🔥</div>
          <div class="stat-value">${player.streakGeral}</div>
          <div class="stat-label">Dias seguidos</div>
        </div>
      </div>

      <!-- TAREFAS PENDENTES HOJE -->
      <div class="section-header">
        <div class="section-title">📋 Tarefas Pendentes</div>
        <button class="btn btn-ghost btn-sm" onclick="navigateTo('tasks')">Ver todas</button>
      </div>
      <div id="home-tasks">
        ${tarefasPendentes.length === 0
          ? `<div class="empty-state"><div class="empty-icon">🎉</div><div class="empty-text">Nenhuma tarefa pendente!</div></div>`
          : tarefasPendentes.map(t => `
            <div class="card mb-8 flex items-center gap-12" style="cursor:pointer" onclick="Pages.Home.concluirTarefaHome('${t.id}', this)">
              <div class="check-box" id="chk-home-${t.id}"></div>
              <div style="flex:1">
                <div style="font-weight:600;font-size:.9rem">${t.titulo}</div>
                <div class="text-sm">${t.tipo === 'diaria' ? '🔁 Diária' : '📅 Hoje'} • <span class="pts-tag">+${t.pontos || 10} XP</span></div>
              </div>
            </div>
          `).join('')
        }
      </div>

      <hr class="divider">

      <!-- HÁBITOS PENDENTES HOJE -->
      <div class="section-header">
        <div class="section-title">🔥 Hábitos de Hoje</div>
        <button class="btn btn-ghost btn-sm" onclick="navigateTo('habits')">Ver todos</button>
      </div>
      ${habitosPendentes.length === 0
        ? `<div class="empty-state"><div class="empty-icon">✨</div><div class="empty-text">Todos os hábitos de hoje concluídos!</div></div>`
        : `<div class="grid-auto">
            ${habitosPendentes.map(h => `
              <div class="habit-card">
                <div class="habit-info">
                  <div class="habit-name">${h.nome}</div>
                  <div class="habit-freq">🔥 Streak: ${h.streak} dias</div>
                </div>
                <button class="btn btn-success btn-sm" onclick="Pages.Home.marcarHabitoHome('${h.id}', this)">
                  Marcar ✓
                </button>
              </div>
            `).join('')}
          </div>`
      }
    `;
  },

  /**
   * Conclui uma tarefa a partir da Home.
   * @param {string} id - ID da tarefa
   * @param {HTMLElement} el - elemento clicado (para feedback visual)
   */
  concluirTarefaHome(id, el) {
    const res = Engine.concluirTarefa(id);
    if (res.ok) {
      el.style.opacity = '0.4';
      el.style.pointerEvents = 'none';
      el.querySelector('.check-box').innerHTML = '✓';
      el.querySelector('.check-box').style.background = 'var(--accent2)';
      showToast(`✅ ${res.msg}`, 'success');
    } else {
      showToast(res.msg, 'error');
    }
  },

  /**
   * Marca um hábito como feito a partir da Home.
   * @param {string} id - ID do hábito
   * @param {HTMLElement} btn - botão clicado
   */
  marcarHabitoHome(id, btn) {
    const res = Engine.marcarHabito(id);
    if (res.ok) {
      const card = btn.closest('.habit-card');
      card.style.opacity = '0.4';
      btn.disabled = true;
      btn.textContent = '✓ Feito';
      showToast(`🔥 ${res.msg}`, 'success');
    } else {
      showToast(res.msg, 'error');
    }
  },
};
