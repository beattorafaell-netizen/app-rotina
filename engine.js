/**
 * =============================================
 * MÓDULO: engine.js
 * Responsabilidade: Toda a lógica do jogo
 *   - Sistema de pontuação (XP)
 *   - Sistema de níveis
 *   - Sequências (streaks)
 *   - Reset diário
 *   - Validações de hábitos/rotinas
 *   - Bônus de streak
 * =============================================
 */

const Engine = (() => {

  /**
   * TABELA DE PONTOS POR AÇÃO
   * Centralizada aqui para facilitar balanceamento do jogo.
   */
  const PONTOS = {
    TAREFA:   10,   // concluir uma tarefa
    HABITO:    5,   // marcar um hábito no dia
    ROTINA:   15,   // completar todos os passos de uma rotina
    META:     50,   // concluir uma meta
  };

  /**
   * BÔNUS DE STREAK GERAL
   * Pontos extras dados quando o usuário mantém uma sequência.
   */
  const BONUS_STREAK = {
    3:   15,   // 3 dias seguidos → +15 XP
    7:   30,   // 7 dias seguidos → +30 XP
    15:  60,   // 15 dias seguidos → +60 XP
    30: 120,   // 30 dias seguidos → +120 XP
  };

  /**
   * SISTEMA DE NÍVEIS
   * Cada nível tem um nome e o XP mínimo para atingi-lo.
   * Para adicionar novos níveis, basta estender este array.
   */
  const NIVEIS = [
    { nivel: 1, nome: 'Iniciante',    xpMin: 0    },
    { nivel: 2, nome: 'Aprendiz',     xpMin: 100  },
    { nivel: 3, nome: 'Focado',       xpMin: 250  },
    { nivel: 4, nome: 'Dedicado',     xpMin: 500  },
    { nivel: 5, nome: 'Mestre',       xpMin: 1000 },
  ];

  /**
   * Retorna os dados do nível atual baseado no XP.
   * @param {number} xp - XP atual do jogador
   * @returns {{ nivel, nome, xpMin, xpMax, progresso }}
   *   - nivel: número do nível atual
   *   - nome: nome do nível
   *   - xpMin: XP mínimo para este nível
   *   - xpMax: XP necessário para o próximo nível (null se máximo)
   *   - progresso: porcentagem de progresso para o próximo nível (0–100)
   */
  function calcNivel(xp) {
    let nivelAtual = NIVEIS[0];

    // Encontra o nível mais alto que o jogador atingiu
    for (const n of NIVEIS) {
      if (xp >= n.xpMin) nivelAtual = n;
    }

    const idx = NIVEIS.indexOf(nivelAtual);
    const proximo = NIVEIS[idx + 1] || null;

    let progresso = 100; // máximo se não há próximo nível
    if (proximo) {
      const range = proximo.xpMin - nivelAtual.xpMin;
      const ganho = xp - nivelAtual.xpMin;
      progresso = Math.min(100, Math.floor((ganho / range) * 100));
    }

    return {
      ...nivelAtual,
      xpMax: proximo ? proximo.xpMin : null,
      progresso,
    };
  }

  /**
   * Adiciona XP ao jogador, recalcula nível e salva.
   * Também registra no histórico e emite um evento para atualizar a UI.
   * @param {number} pts - pontos a adicionar (pode ser negativo)
   * @param {string} descricao - descrição do evento (para o histórico)
   */
  function ganharXP(pts, descricao) {
    const player = Storage.getPlayer();
    const xpAntes = player.xp;

    player.xp = Math.max(0, player.xp + pts); // não permite XP negativo

    // Verifica se subiu de nível
    const nivelAntes = calcNivel(xpAntes);
    const nivelDepois = calcNivel(player.xp);

    if (nivelDepois.nivel > nivelAntes.nivel) {
      // Sobe de nível!
      player.nivel = nivelDepois.nivel;
      setTimeout(() => showToast(`🎉 Subiu para ${nivelDepois.nome}!`, 'gold'), 500);
    } else {
      player.nivel = nivelDepois.nivel;
    }

    Storage.savePlayer(player);
    Storage.addHistory(descricao, pts);

    // Dispara evento para atualizar componentes de XP na UI
    document.dispatchEvent(new CustomEvent('xp-update', { detail: { player, pts, descricao } }));
  }

  /**
   * Registra atividade no streak geral do jogador.
   * Chamado sempre que uma atividade é concluída.
   * Lógica:
   *   - Se última atividade foi ontem → incrementa streak
   *   - Se última atividade foi hoje → não faz nada (já contou)
   *   - Se última atividade foi há mais de 1 dia → reseta streak
   * @returns {number} streak atual depois da atualização
   */
  function registrarAtividadeStreak() {
    const player = Storage.getPlayer();
    const hoje = Storage.today();
    const ontem = getOntem();

    if (!player.ultimoDiaAtivo) {
      // Primeira atividade do jogador
      player.streakGeral = 1;
      player.ultimoDiaAtivo = hoje;
    } else if (player.ultimoDiaAtivo === hoje) {
      // Já registrou hoje, não muda streak
    } else if (player.ultimoDiaAtivo === ontem) {
      // Manteve a sequência: +1
      player.streakGeral += 1;
      player.ultimoDiaAtivo = hoje;
      // Verifica bônus de streak
      verificarBonusStreak(player.streakGeral);
    } else {
      // Quebrou a sequência
      player.streakGeral = 1;
      player.ultimoDiaAtivo = hoje;
    }

    Storage.savePlayer(player);
    return player.streakGeral;
  }

  /**
   * Verifica se o streak atingiu um marco de bônus e concede XP extra.
   * @param {number} streak - sequência atual
   */
  function verificarBonusStreak(streak) {
    const bonus = BONUS_STREAK[streak];
    if (bonus) {
      ganharXP(bonus, `🔥 Bônus de sequência ${streak} dias!`);
      showToast(`🔥 ${streak} dias seguidos! +${bonus} XP de bônus!`, 'gold');
    }
  }

  /**
   * Retorna a data de ontem no formato "YYYY-MM-DD".
   * @returns {string}
   */
  function getOntem() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  }

  /**
   * RESET DIÁRIO
   * Executado uma vez por dia quando o app é aberto.
   * Verifica se o dia mudou desde o último acesso e:
   *   1. Remove tarefas "apenas hoje" do dia anterior
   *   2. Reseta o status "concluída" das tarefas diárias
   *   3. Verifica habitos que quebraram a sequência
   *   4. Reseta passos de rotinas para o novo dia
   */
  function executarResetDiario() {
    const hoje = Storage.today();
    const ultimoDia = Storage.getLastDay();

    // Se já resetou hoje, não faz nada
    if (ultimoDia === hoje) return;

    console.log(`[Engine] Executando reset diário: ${ultimoDia} → ${hoje}`);

    // ---- Reset de Tarefas ----
    const tasks = Storage.getTasks();
    const tasksAtualizadas = tasks
      .filter(t => {
        // Remove tarefas "apenas hoje" do dia anterior
        if (t.tipo === 'hoje' && t.dataCriacao !== hoje) return false;
        return true;
      })
      .map(t => {
        // Reseta tarefas diárias como não concluídas
        if (t.tipo === 'diaria') return { ...t, concluida: false };
        return t;
      });
    Storage.saveTasks(tasksAtualizadas);

    // ---- Reset de Hábitos (verificar sequência quebrada) ----
    if (ultimoDia) { // Só verifica se já houve um dia anterior
      const habits = Storage.getHabits();
      const habitsAtualizados = habits.map(h => {
        // Verifica se o hábito deveria ter sido marcado ontem
        if (deveMarcarHoje(h, ultimoDia) && h.ultimaMarcacao !== ultimoDia) {
          // Não marcou no dia correto → zera a sequência
          return { ...h, streak: 0 };
        }
        return h;
      });
      Storage.saveHabits(habitsAtualizados);
    }

    // ---- Reset de Rotinas (passos para novo dia) ----
    const routines = Storage.getRoutines();
    const routinesAtualizadas = routines.map(r => {
      // Reseta todos os passos para não concluídos
      return {
        ...r,
        passos: r.passos.map(p => ({ ...p, concluido: false })),
      };
    });
    Storage.saveRoutines(routinesAtualizadas);

    // Salva o dia do reset
    Storage.saveLastDay(hoje);
    console.log('[Engine] Reset diário concluído.');
  }

  /**
   * Verifica se um hábito deveria ser marcado em uma data específica.
   * Usada para checar se a sequência foi quebrada.
   * @param {Object} habit - dados do hábito
   * @param {string} data - data no formato "YYYY-MM-DD"
   * @returns {boolean}
   */
  function deveMarcarHoje(habit, data) {
    const d = new Date(data + 'T12:00:00'); // evita bug de timezone
    const diaSemana = d.getDay(); // 0=Dom, 1=Seg, ..., 6=Sáb

    switch (habit.frequencia) {
      case 'diario':
        return true;

      case 'semanal':
        // Verifica se hoje é o dia da semana configurado
        return diaSemana === habit.diaSemana;

      case 'intervalo':
        // A cada X dias: calcula quantos dias desde a criação
        if (!habit.dataCriacao) return false;
        const inicio = new Date(habit.dataCriacao + 'T12:00:00');
        const diff = Math.floor((d - inicio) / (1000 * 60 * 60 * 24));
        return diff % habit.intervalo === 0;

      default:
        return false;
    }
  }

  /**
   * Verifica se o hábito deve ser marcado HOJE.
   * @param {Object} habit - dados do hábito
   * @returns {boolean}
   */
  function habitoDeveMarcarHoje(habit) {
    return deveMarcarHoje(habit, Storage.today());
  }

  /**
   * Verifica se o hábito já foi marcado hoje.
   * @param {Object} habit - dados do hábito
   * @returns {boolean}
   */
  function habitoMarcadoHoje(habit) {
    return habit.ultimaMarcacao === Storage.today();
  }

  /**
   * Marca um hábito como concluído hoje.
   * Incrementa streak se marcou no dia certo.
   * @param {string} habitoId - ID do hábito
   * @returns {{ ok: boolean, msg: string }}
   */
  function marcarHabito(habitoId) {
    const habits = Storage.getHabits();
    const h = habits.find(x => x.id === habitoId);
    if (!h) return { ok: false, msg: 'Hábito não encontrado.' };

    // Já marcou hoje?
    if (habitoMarcadoHoje(h)) {
      return { ok: false, msg: 'Já marcado hoje! ✅' };
    }

    // Atualiza streak e marcação
    const novoStreak = h.streak + 1;
    Storage.updateHabit(habitoId, {
      streak: novoStreak,
      ultimaMarcacao: Storage.today(),
      totalMarcacoes: (h.totalMarcacoes || 0) + 1,
    });

    // Ganha XP
    ganharXP(PONTOS.HABITO, `🔥 Hábito: ${h.nome}`);
    registrarAtividadeStreak();

    // Bônus de streak do hábito (a cada 7 dias)
    if (novoStreak > 0 && novoStreak % 7 === 0) {
      ganharXP(20, `⭐ ${novoStreak} dias de streak em "${h.nome}"!`);
    }

    return { ok: true, msg: `+${PONTOS.HABITO} XP! Streak: ${novoStreak} 🔥` };
  }

  /**
   * Marca uma tarefa como concluída e dá XP.
   * @param {string} tarefaId - ID da tarefa
   * @returns {{ ok: boolean, msg: string }}
   */
  function concluirTarefa(tarefaId) {
    const tasks = Storage.getTasks();
    const t = tasks.find(x => x.id === tarefaId);
    if (!t) return { ok: false, msg: 'Tarefa não encontrada.' };
    if (t.concluida) return { ok: false, msg: 'Tarefa já concluída.' };

    Storage.updateTask(tarefaId, { concluida: true });
    ganharXP(PONTOS.TAREFA, `✅ Tarefa: ${t.titulo}`);
    registrarAtividadeStreak();

    return { ok: true, msg: `+${PONTOS.TAREFA} XP!` };
  }

  /**
   * Desmarca uma tarefa (volta a não concluída).
   * Não remove XP (para não punir o usuário que clicou por acidente).
   * @param {string} tarefaId
   */
  function desconcluirTarefa(tarefaId) {
    Storage.updateTask(tarefaId, { concluida: false });
  }

  /**
   * Conclui uma meta e dá XP.
   * @param {string} metaId - ID da meta
   * @returns {{ ok: boolean, msg: string }}
   */
  function concluirMeta(metaId) {
    const goals = Storage.getGoals();
    const g = goals.find(x => x.id === metaId);
    if (!g) return { ok: false, msg: 'Meta não encontrada.' };
    if (g.concluida) return { ok: false, msg: 'Meta já concluída.' };

    Storage.updateGoal(metaId, { concluida: true, dataConclusao: Storage.today() });
    ganharXP(PONTOS.META, `🎯 Meta concluída: ${g.nome}`);
    registrarAtividadeStreak();

    return { ok: true, msg: `🎯 Meta concluída! +${PONTOS.META} XP!` };
  }

  /**
   * Marca/desmarca um passo de uma meta.
   * Se todos os passos forem marcados, conclui a meta automaticamente.
   * @param {string} metaId - ID da meta
   * @param {string} passoId - ID do passo
   * @returns {{ ok: boolean, concluida: boolean, msg: string }}
   */
  function togglePassoMeta(metaId, passoId) {
    const goals = Storage.getGoals();
    const g = goals.find(x => x.id === metaId);
    if (!g || g.concluida) return { ok: false };

    // Alterna o passo
    const passosAtualizados = g.passos.map(p =>
      p.id === passoId ? { ...p, concluido: !p.concluido } : p
    );

    Storage.updateGoal(metaId, { passos: passosAtualizados });

    // Verifica se todos os passos estão concluídos
    const todosConcluidos = passosAtualizados.every(p => p.concluido);
    if (todosConcluidos && passosAtualizados.length > 0) {
      concluirMeta(metaId);
      return { ok: true, concluida: true, msg: '🎯 Todos os passos concluídos! Meta completa!' };
    }

    return { ok: true, concluida: false };
  }

  /**
   * Marca/desmarca um passo de uma rotina.
   * Se todos os passos forem marcados, conclui a rotina e dá XP.
   * @param {string} rotinaId - ID da rotina
   * @param {string} passoId - ID do passo
   * @returns {{ ok: boolean, concluida: boolean, msg: string }}
   */
  function togglePassoRotina(rotinaId, passoId) {
    const routines = Storage.getRoutines();
    const r = routines.find(x => x.id === rotinaId);
    if (!r) return { ok: false };

    // Alterna o passo
    const passosAtualizados = r.passos.map(p =>
      p.id === passoId ? { ...p, concluido: !p.concluido } : p
    );

    Storage.updateRoutine(rotinaId, { passos: passosAtualizados });

    // Verifica se todos os passos estão concluídos
    const todosConcluidos = passosAtualizados.every(p => p.concluido);
    if (todosConcluidos && passosAtualizados.length > 0 && r.ultimaConclusao !== Storage.today()) {
      // Conclui a rotina do dia
      const novoStreak = (r.streak || 0) + 1;
      Storage.updateRoutine(rotinaId, {
        passos: passosAtualizados,
        ultimaConclusao: Storage.today(),
        streak: novoStreak,
      });
      ganharXP(PONTOS.ROTINA, `🔄 Rotina: ${r.nome}`);
      registrarAtividadeStreak();

      // Bônus a cada 7 dias de streak da rotina
      if (novoStreak % 7 === 0) {
        ganharXP(25, `⭐ ${novoStreak} dias de "${r.nome}"!`);
      }

      return { ok: true, concluida: true, msg: `🔄 Rotina concluída! +${PONTOS.ROTINA} XP!` };
    }

    return { ok: true, concluida: false };
  }

  /**
   * Usa uma recompensa: desconta os pontos do jogador.
   * @param {string} recompensaId - ID da recompensa
   * @returns {{ ok: boolean, msg: string }}
   */
  function usarRecompensa(recompensaId) {
    const rewards = Storage.getRewards();
    const r = rewards.find(x => x.id === recompensaId);
    if (!r) return { ok: false, msg: 'Recompensa não encontrada.' };

    const player = Storage.getPlayer();
    if (player.xp < r.custo) {
      return { ok: false, msg: `XP insuficiente. Você precisa de ${r.custo} XP.` };
    }

    // Desconta XP e registra uso
    ganharXP(-r.custo, `🎁 Recompensa: ${r.nome}`);
    Storage.updateReward(recompensaId, { vezes_usada: (r.vezes_usada || 0) + 1 });

    return { ok: true, msg: `🎁 Recompensa resgatada! -${r.custo} XP` };
  }

  /**
   * Retorna um resumo de estatísticas para a tela Home.
   * @returns {Object} estatísticas gerais
   */
  function getEstatisticas() {
    const player  = Storage.getPlayer();
    const tasks   = Storage.getTasks();
    const habits  = Storage.getHabits();
    const goals   = Storage.getGoals();
    const today   = Storage.today();

    return {
      xp:             player.xp,
      nivel:          calcNivel(player.xp),
      streakGeral:    player.streakGeral,
      tarefasHoje:    tasks.filter(t => t.concluida).length,
      tarefasTotal:   tasks.length,
      habitosHoje:    habits.filter(h => habitoMarcadoHoje(h)).length,
      habitosTotal:   habits.length,
      metasConcluidas:goals.filter(g => g.concluida).length,
      metasTotal:     goals.length,
    };
  }

  // API pública do módulo
  return {
    PONTOS,
    NIVEIS,
    BONUS_STREAK,
    calcNivel,
    ganharXP,
    executarResetDiario,
    habitoDeveMarcarHoje,
    habitoMarcadoHoje,
    marcarHabito,
    concluirTarefa,
    desconcluirTarefa,
    concluirMeta,
    togglePassoMeta,
    togglePassoRotina,
    usarRecompensa,
    getEstatisticas,
    registrarAtividadeStreak,
  };

})();
