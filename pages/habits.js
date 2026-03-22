/**
 * =============================================
 * PÁGINA: Hábitos
 * Funcionalidades:
 *   - Listar hábitos com streak e status de hoje
 *   - Criar hábito com frequência configurável
 *   - Marcar hábito como feito (uma vez por dia)
 *   - Exibir sequência (streak) por hábito
 *   - Excluir hábito
 * =============================================
 */

Pages.Habits = {
  /**
   * Renderiza a página de hábitos.
   * Separa em: "para fazer hoje" e "outros".
   */
  render() {
    const main = document.getElementById('main-content');
    const habits = Storage.getHabits();

    // Hábitos que devem ser feitos hoje
    const deHoje = habits.filter(h => Engine.habitoDeveMarcarHoje(h));
    // Hábitos que não são de hoje
    const outros = habits.filter(h => !Engine.habitoDeveMarcarHoje(h));

    main.innerHTML = `
      <div class="section-header">
        <div>
          <div class="page-title">🔥 Hábitos</div>
          <div class="page-sub">${habits.length} hábitos cadastrados</div>
        </div>
        <button class="btn btn-primary" onclick="Pages.Habits.abrirModal()">
          + Novo Hábito
        </button>
      </div>

      <!-- HÁBITOS DE HOJE -->
      <div class="section-title mb-16">📅 Para fazer hoje</div>
      ${deHoje.length === 0
        ? `<div class="empty-state"><div class="empty-icon">😴</div><div class="empty-text">Nenhum hábito para hoje. Que tal criar um?</div></div>`
        : `<div class="flex flex-col gap-8">
            ${deHoje.map(h => Pages.Habits.renderCard(h)).join('')}
          </div>`
      }

      ${outros.length > 0 ? `
        <hr class="divider">
        <div class="section-title mb-16">📆 Outros dias</div>
        <div class="flex flex-col gap-8">
          ${outros.map(h => Pages.Habits.renderCard(h)).join('')}
        </div>
      ` : ''}

      ${habits.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">🌱</div>
          <div class="empty-text">Você ainda não tem hábitos.<br>Crie o primeiro e comece a sua jornada!</div>
        </div>
      ` : ''}
    `;
  },

  /**
   * Renderiza o card HTML de um hábito.
   * @param {Object} h - objeto do hábito
   * @returns {string} HTML do card
   */
  renderCard(h) {
    const marcadoHoje = Engine.habitoMarcadoHoje(h);
    const deveHoje    = Engine.habitoDeveMarcarHoje(h);

    // Texto de frequência legível
    const freqTexto = {
      diario:    '📆 Todo dia',
      semanal:   `📅 Toda ${nomeDiaSemana(h.diaSemana)}`,
      intervalo: `⏱️ A cada ${h.intervalo} dias`,
    }[h.frequencia] || h.frequencia;

    return `
      <div class="habit-card ${marcadoHoje ? 'done-today' : ''}">
        <!-- Indicador de streak -->
        <div style="text-align:center;min-width:48px">
          <div style="font-size:1.4rem">🔥</div>
          <div style="font-family:var(--font-title);font-weight:800;font-size:1rem;color:${h.streak > 0 ? 'var(--accent3)' : 'var(--text3)'}">
            ${h.streak}
          </div>
          <div style="font-size:0.65rem;color:var(--text3)">dias</div>
        </div>

        <!-- Informações -->
        <div class="habit-info">
          <div class="habit-name">${h.nome}</div>
          <div class="habit-freq">${freqTexto}</div>
          ${marcadoHoje
            ? `<div class="badge badge-green mt-8">✅ Concluído hoje</div>`
            : deveHoje
              ? `<div class="badge badge-red mt-8">⏳ Pendente hoje</div>`
              : `<div class="badge mt-8" style="background:var(--bg4);color:var(--text3)">Não é hoje</div>`
          }
        </div>

        <!-- Ações -->
        <div class="flex flex-col gap-8">
          ${deveHoje && !marcadoHoje
            ? `<button class="btn btn-success btn-sm" onclick="Pages.Habits.marcar('${h.id}')">
                ✓ Feito! (+${Engine.PONTOS.HABITO} XP)
              </button>`
            : marcadoHoje
              ? `<button class="btn btn-ghost btn-sm" disabled>✅ Feito!</button>`
              : ''
          }
          <button class="btn btn-ghost btn-sm btn-icon" onclick="Pages.Habits.excluir('${h.id}')" title="Excluir">🗑️</button>
        </div>
      </div>
    `;
  },

  /**
   * Marca um hábito como feito hoje.
   * @param {string} id - ID do hábito
   */
  marcar(id) {
    const res = Engine.marcarHabito(id);
    showToast(res.msg, res.ok ? 'success' : 'error');
    if (res.ok) refreshPage();
  },

  /**
   * Exclui um hábito após confirmação.
   * @param {string} id - ID do hábito
   */
  excluir(id) {
    if (!confirm('Excluir este hábito? A sequência será perdida.')) return;
    Storage.deleteHabit(id);
    showToast('Hábito excluído', 'success');
    refreshPage();
  },

  /**
   * Abre o modal de criação de novo hábito.
   * Usa campos dinâmicos que aparecem conforme a frequência selecionada.
   */
  abrirModal() {
    openModal('Novo Hábito', `
      <div class="form-group">
        <label class="form-label">Nome do Hábito</label>
        <input class="input" id="hab-nome" placeholder="Ex: Meditar, Exercitar, Ler..." maxlength="80" autofocus>
      </div>

      <div class="form-group">
        <label class="form-label">Frequência</label>
        <select class="select" id="hab-freq" onchange="Pages.Habits.onFreqChange()">
          <option value="diario">📆 Todo dia</option>
          <option value="semanal">📅 Um dia da semana</option>
          <option value="intervalo">⏱️ A cada X dias</option>
        </select>
      </div>

      <!-- Campo extra: dia da semana (só aparece quando freq = semanal) -->
      <div class="form-group hidden" id="hab-diasemana-group">
        <label class="form-label">Dia da Semana</label>
        <select class="select" id="hab-diasemana">
          <option value="0">Domingo</option>
          <option value="1">Segunda</option>
          <option value="2">Terça</option>
          <option value="3">Quarta</option>
          <option value="4">Quinta</option>
          <option value="5">Sexta</option>
          <option value="6">Sábado</option>
        </select>
      </div>

      <!-- Campo extra: intervalo em dias (só aparece quando freq = intervalo) -->
      <div class="form-group hidden" id="hab-intervalo-group">
        <label class="form-label">A cada quantos dias?</label>
        <input class="input" id="hab-intervalo" type="number" min="2" max="30" value="2" placeholder="Ex: 2">
      </div>

      <button class="btn btn-primary w-full mt-16" onclick="Pages.Habits.salvar()">
        🌱 Criar Hábito
      </button>
    `);
  },

  /**
   * Chamado quando o select de frequência muda.
   * Mostra/esconde campos extras de acordo com a seleção.
   */
  onFreqChange() {
    const freq = document.getElementById('hab-freq')?.value;
    document.getElementById('hab-diasemana-group')?.classList.toggle('hidden', freq !== 'semanal');
    document.getElementById('hab-intervalo-group')?.classList.toggle('hidden', freq !== 'intervalo');
  },

  /**
   * Salva um novo hábito com os dados do modal.
   */
  salvar() {
    const nome  = document.getElementById('hab-nome')?.value?.trim();
    const freq  = document.getElementById('hab-freq')?.value;

    if (!nome) { showToast('Digite o nome do hábito!', 'error'); return; }

    const habit = { nome, frequencia: freq };

    // Adiciona campos específicos por frequência
    if (freq === 'semanal') {
      habit.diaSemana = parseInt(document.getElementById('hab-diasemana')?.value || '1');
    }
    if (freq === 'intervalo') {
      const intervalo = parseInt(document.getElementById('hab-intervalo')?.value || '2');
      if (intervalo < 2) { showToast('O intervalo deve ser de pelo menos 2 dias.', 'error'); return; }
      habit.intervalo = intervalo;
    }

    Storage.addHabit(habit);
    closeModal();
    showToast('Hábito criado! 🌱', 'success');
    refreshPage();
  },
};
