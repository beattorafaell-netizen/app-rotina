/**
 * =============================================
 * MÓDULO: storage.js
 * Responsabilidade: Gerenciar armazenamento local (localStorage)
 * Toda leitura e escrita de dados passa por aqui.
 * Dados são armazenados como JSON no localStorage do navegador.
 * Em apps mobile (Capacitor/Cordova), pode ser trocado por
 * um plugin de armazenamento nativo sem alterar o resto do app.
 * =============================================
 */

const Storage = (() => {

  /**
   * Chaves usadas no localStorage.
   * Centralizar aqui evita erros de digitação no restante do código.
   */
  const KEYS = {
    TASKS:    'lxp_tasks',       // tarefas
    HABITS:   'lxp_habits',      // hábitos
    GOALS:    'lxp_goals',       // metas
    ROUTINES: 'lxp_routines',    // rotinas
    REWARDS:  'lxp_rewards',     // recompensas
    NOTES:    'lxp_notes',       // notas
    PLAYER:   'lxp_player',      // dados do jogador (XP, nível, streak)
    HISTORY:  'lxp_history',     // histórico de pontuação
    LAST_DAY: 'lxp_last_day',    // último dia em que o reset foi executado
  };

  /**
   * Gera um ID único baseado em timestamp + número aleatório.
   * @returns {string} ID único no formato "id_<timestamp>_<random>"
   */
  function generateId() {
    return `id_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  }

  /**
   * Retorna a data de hoje no formato "YYYY-MM-DD".
   * Usado para comparar datas sem hora.
   * @returns {string}
   */
  function today() {
    return new Date().toISOString().split('T')[0];
  }

  /**
   * Lê um valor do localStorage e faz parse do JSON.
   * Se a chave não existir ou der erro, retorna o valor padrão.
   * @param {string} key - chave do localStorage
   * @param {*} defaultValue - valor retornado se não houver dado
   * @returns {*} dado parseado ou defaultValue
   */
  function get(key, defaultValue = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : defaultValue;
    } catch (err) {
      console.error(`[Storage] Erro ao ler "${key}":`, err);
      return defaultValue;
    }
  }

  /**
   * Salva um valor no localStorage como JSON.
   * @param {string} key - chave do localStorage
   * @param {*} value - dado a ser salvo (será convertido para JSON)
   */
  function set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.error(`[Storage] Erro ao salvar "${key}":`, err);
    }
  }

  // ---- TAREFAS ----

  /**
   * Retorna todas as tarefas salvas.
   * @returns {Array} lista de tarefas
   */
  function getTasks()           { return get(KEYS.TASKS, []); }

  /**
   * Salva a lista completa de tarefas.
   * @param {Array} tasks - array de tarefas
   */
  function saveTasks(tasks)     { set(KEYS.TASKS, tasks); }

  /**
   * Adiciona uma nova tarefa à lista e salva.
   * @param {Object} task - objeto da tarefa
   * @returns {Object} tarefa com ID gerado
   */
  function addTask(task) {
    const tasks = getTasks();
    task.id = generateId();
    task.dataCriacao = today();
    tasks.push(task);
    saveTasks(tasks);
    return task;
  }

  /**
   * Atualiza uma tarefa existente pelo ID.
   * @param {string} id - ID da tarefa
   * @param {Object} updates - campos a atualizar
   */
  function updateTask(id, updates) {
    const tasks = getTasks().map(t => t.id === id ? { ...t, ...updates } : t);
    saveTasks(tasks);
  }

  /**
   * Remove uma tarefa pelo ID.
   * @param {string} id - ID da tarefa
   */
  function deleteTask(id) {
    saveTasks(getTasks().filter(t => t.id !== id));
  }

  // ---- HÁBITOS ----

  function getHabits()          { return get(KEYS.HABITS, []); }
  function saveHabits(h)        { set(KEYS.HABITS, h); }

  /**
   * Adiciona um novo hábito.
   * @param {Object} habit - dados do hábito
   * @returns {Object} hábito com ID gerado
   */
  function addHabit(habit) {
    const habits = getHabits();
    habit.id = generateId();
    habit.dataCriacao = today();
    habit.streak = 0;               // sequência inicial zero
    habit.ultimaMarcacao = null;    // nunca foi marcado
    habit.totalMarcacoes = 0;
    habits.push(habit);
    saveHabits(habits);
    return habit;
  }

  function updateHabit(id, updates) {
    saveHabits(getHabits().map(h => h.id === id ? { ...h, ...updates } : h));
  }

  function deleteHabit(id) {
    saveHabits(getHabits().filter(h => h.id !== id));
  }

  // ---- METAS ----

  function getGoals()           { return get(KEYS.GOALS, []); }
  function saveGoals(g)         { set(KEYS.GOALS, g); }

  /**
   * Adiciona uma nova meta.
   * @param {Object} goal - dados da meta (nome, dataFim, passos[])
   * @returns {Object} meta com ID gerado
   */
  function addGoal(goal) {
    const goals = getGoals();
    goal.id = generateId();
    goal.dataInicio = today();
    goal.concluida = false;
    // Garante que cada passo tenha ID e status
    goal.passos = (goal.passos || []).map((p, i) => ({
      id: `step_${i}_${Date.now()}`,
      texto: p.texto || p,
      concluido: false,
    }));
    goals.push(goal);
    saveGoals(goals);
    return goal;
  }

  function updateGoal(id, updates) {
    saveGoals(getGoals().map(g => g.id === id ? { ...g, ...updates } : g));
  }

  function deleteGoal(id) {
    saveGoals(getGoals().filter(g => g.id !== id));
  }

  // ---- ROTINAS ----

  function getRoutines()        { return get(KEYS.ROUTINES, []); }
  function saveRoutines(r)      { set(KEYS.ROUTINES, r); }

  /**
   * Adiciona uma nova rotina.
   * @param {Object} routine - dados da rotina (nome, passos[])
   * @returns {Object} rotina com ID gerado
   */
  function addRoutine(routine) {
    const routines = getRoutines();
    routine.id = generateId();
    routine.dataCriacao = today();
    routine.streak = 0;
    routine.ultimaConclusao = null;
    routine.passos = (routine.passos || []).map((p, i) => ({
      id: `rp_${i}_${Date.now()}`,
      texto: p.texto || p,
      concluido: false,
    }));
    routines.push(routine);
    saveRoutines(routines);
    return routine;
  }

  function updateRoutine(id, updates) {
    saveRoutines(getRoutines().map(r => r.id === id ? { ...r, ...updates } : r));
  }

  function deleteRoutine(id) {
    saveRoutines(getRoutines().filter(r => r.id !== id));
  }

  // ---- RECOMPENSAS ----

  function getRewards()         { return get(KEYS.REWARDS, []); }
  function saveRewards(r)       { set(KEYS.REWARDS, r); }

  /**
   * Adiciona uma nova recompensa.
   * @param {Object} reward - { nome, custo, icone }
   * @returns {Object} recompensa com ID gerado
   */
  function addReward(reward) {
    const rewards = getRewards();
    reward.id = generateId();
    reward.vezes_usada = 0;
    rewards.push(reward);
    saveRewards(rewards);
    return reward;
  }

  function updateReward(id, updates) {
    saveRewards(getRewards().map(r => r.id === id ? { ...r, ...updates } : r));
  }

  function deleteReward(id) {
    saveRewards(getRewards().filter(r => r.id !== id));
  }

  // ---- NOTAS ----

  function getNotes()           { return get(KEYS.NOTES, []); }
  function saveNotes(n)         { set(KEYS.NOTES, n); }

  /**
   * Adiciona uma nova nota.
   * @param {string} texto - conteúdo da nota
   * @returns {Object} nota com ID e data
   */
  function addNote(texto) {
    const notes = getNotes();
    const note = {
      id: generateId(),
      texto,
      data: new Date().toLocaleString('pt-BR'),
    };
    notes.unshift(note); // mais recentes primeiro
    saveNotes(notes);
    return note;
  }

  /**
   * Atualiza o texto de uma nota existente.
   * @param {string} id
   * @param {string} novoTexto
   */
  function updateNote(id, novoTexto) {
    saveNotes(getNotes().map(n => n.id === id ? { ...n, texto: novoTexto, data: new Date().toLocaleString('pt-BR') } : n));
  }

  function deleteNote(id) {
    saveNotes(getNotes().filter(n => n.id !== id));
  }

  // ---- JOGADOR (XP, NÍVEL, STREAK) ----

  /**
   * Estrutura padrão do jogador.
   * @returns {Object}
   */
  function defaultPlayer() {
    return {
      xp: 0,
      nivel: 1,
      streakGeral: 0,          // sequência geral de dias produtivos
      ultimoDiaAtivo: null,    // último dia com atividade concluída
    };
  }

  /**
   * Retorna os dados do jogador ou cria os padrões.
   * @returns {Object}
   */
  function getPlayer()          { return get(KEYS.PLAYER, defaultPlayer()); }

  /**
   * Salva os dados do jogador.
   * @param {Object} player
   */
  function savePlayer(player)   { set(KEYS.PLAYER, player); }

  // ---- HISTÓRICO ----

  /**
   * Retorna o histórico de eventos de pontuação.
   * @returns {Array}
   */
  function getHistory()         { return get(KEYS.HISTORY, []); }

  /**
   * Adiciona um evento ao histórico.
   * @param {string} descricao - descrição do evento
   * @param {number} pts - pontos ganhos ou perdidos (negativo = perdido)
   */
  function addHistory(descricao, pts) {
    const hist = getHistory();
    hist.unshift({
      id: generateId(),
      descricao,
      pts,
      data: new Date().toLocaleString('pt-BR'),
    });
    // Mantém apenas os últimos 100 eventos
    if (hist.length > 100) hist.pop();
    set(KEYS.HISTORY, hist);
  }

  // ---- ÚLTIMO DIA (reset diário) ----

  /**
   * Retorna a data do último reset diário.
   * @returns {string|null}
   */
  function getLastDay()         { return get(KEYS.LAST_DAY, null); }

  /**
   * Salva a data do reset diário.
   * @param {string} date - formato "YYYY-MM-DD"
   */
  function saveLastDay(date)    { set(KEYS.LAST_DAY, date); }

  // API pública do módulo
  return {
    generateId, today,
    getTasks, saveTasks, addTask, updateTask, deleteTask,
    getHabits, saveHabits, addHabit, updateHabit, deleteHabit,
    getGoals, saveGoals, addGoal, updateGoal, deleteGoal,
    getRoutines, saveRoutines, addRoutine, updateRoutine, deleteRoutine,
    getRewards, saveRewards, addReward, updateReward, deleteReward,
    getNotes, saveNotes, addNote, updateNote, deleteNote,
    getPlayer, savePlayer,
    getHistory, addHistory,
    getLastDay, saveLastDay,
  };

})();
