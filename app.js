/**
 * =============================================
 * MÓDULO: app.js
 * Responsabilidade: Ponto de entrada do app
 *   - Inicialização
 *   - Navegação entre páginas
 *   - Funções utilitárias de UI (modal, toast)
 *   - Atualização do display de XP
 * =============================================
 */

// ---- MAPA DE PÁGINAS ----
// Cada chave corresponde ao data-page dos botões de navegação
// e à função que renderiza aquela página.
const PAGES = {
  home:     () => Pages.Home.render(),
  tasks:    () => Pages.Tasks.render(),
  habits:   () => Pages.Habits.render(),
  goals:    () => Pages.Goals.render(),
  routines: () => Pages.Routines.render(),
  rewards:  () => Pages.Rewards.render(),
  notes:    () => Pages.Notes.render(),
  score:    () => Pages.Score.render(),
};

let currentPage = 'home';

/**
 * Navega para uma página específica.
 * @param {string} page - ID da página (ex: "tasks")
 */
function navigateTo(page) {
  if (!PAGES[page]) return;
  currentPage = page;

  // Atualiza botões ativos na sidebar
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === page);
  });

  // Atualiza botões ativos na bottom nav
  document.querySelectorAll('.bottom-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === page);
  });

  // Renderiza a página no conteúdo principal
  const main = document.getElementById('main-content');
  main.innerHTML = '';
  PAGES[page]();

  // Fecha qualquer modal aberto
  closeModal();

  // Scroll ao topo
  main.scrollTop = 0;
  window.scrollTo(0, 0);
}

/**
 * Re-renderiza a página atual (útil após salvar dados).
 */
function refreshPage() {
  navigateTo(currentPage);
}

// ---- MODAL ----

/**
 * Abre um modal com conteúdo HTML customizado.
 * @param {string} titulo - título do modal
 * @param {string} htmlContent - conteúdo HTML interno
 */
function openModal(titulo, htmlContent) {
  document.getElementById('modal-content').innerHTML = `
    <h2 class="modal-title">${titulo}</h2>
    ${htmlContent}
  `;
  document.getElementById('modal-overlay').classList.remove('hidden');
}

/**
 * Fecha o modal.
 */
function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
  document.getElementById('modal-content').innerHTML = '';
}

// ---- TOAST ----

let toastTimer = null;

/**
 * Exibe uma notificação temporária (toast) na tela.
 * @param {string} msg - mensagem a exibir
 * @param {string} tipo - 'success' | 'error' | 'gold' (estilo visual)
 * @param {number} duracao - tempo em ms antes de sumir (padrão: 2500ms)
 */
function showToast(msg, tipo = 'success', duracao = 2500) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${tipo}`;
  toast.classList.remove('hidden');

  // Cancela o timer anterior se ainda estava ativo
  if (toastTimer) clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, duracao);
}

// ---- XP DISPLAY ----

/**
 * Atualiza os displays de XP visíveis na UI:
 *   - Header mobile
 *   - Sidebar (perfil)
 */
function updateXPDisplay() {
  const player = Storage.getPlayer();
  const nivel = Engine.calcNivel(player.xp);

  // Header mobile
  const headerXP = document.getElementById('header-xp');
  if (headerXP) headerXP.textContent = `${player.xp} XP`;

  // Sidebar perfil
  const sidebarProfile = document.getElementById('sidebar-profile');
  if (sidebarProfile) {
    const xpParaProximo = nivel.xpMax ? nivel.xpMax - nivel.xpMin : nivel.xpMin;
    const xpNoNivel = nivel.xpMax ? player.xp - nivel.xpMin : player.xp - nivel.xpMin;
    sidebarProfile.innerHTML = `
      <div class="profile-level">Nível ${nivel.nivel} — ${nivel.nome}</div>
      <div class="profile-xp">⚡ ${player.xp} XP</div>
      <div class="xp-bar-wrap">
        <div class="xp-bar-fill" style="width: ${nivel.progresso}%"></div>
      </div>
      <div class="xp-bar-label">
        ${nivel.xpMax
          ? `${xpNoNivel} / ${xpParaProximo} XP para Nível ${nivel.nivel + 1}`
          : '🏆 Nível máximo!'
        }
      </div>
    `;
  }
}

// ---- INICIALIZAÇÃO ----

/**
 * Inicializa o app quando a página carrega.
 * Ordem:
 *   1. Executa reset diário (verifica se o dia mudou)
 *   2. Configura eventos de navegação
 *   3. Configura evento de fechar modal
 *   4. Escuta evento de atualização de XP
 *   5. Atualiza display de XP
 *   6. Navega para a página inicial
 */
document.addEventListener('DOMContentLoaded', () => {
  // 1. Reset diário
  Engine.executarResetDiario();

  // 2. Navegação sidebar
  document.querySelectorAll('.nav-btn, .bottom-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      navigateTo(btn.dataset.page);
    });
  });

  // 3. Fechar modal
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
  });

  // 4. Evento de atualização de XP → atualiza displays
  document.addEventListener('xp-update', () => {
    updateXPDisplay();
  });

  // 5. Display inicial de XP
  updateXPDisplay();

  // 6. Página inicial
  navigateTo('home');

  console.log('[App] LifeXP inicializado com sucesso! 🚀');
});

// ---- FUNÇÕES UTILITÁRIAS GLOBAIS ----

/**
 * Formata uma data ISO "YYYY-MM-DD" para formato brasileiro "DD/MM/YYYY".
 * @param {string} iso - data no formato ISO
 * @returns {string} data formatada
 */
function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/**
 * Retorna o nome do dia da semana.
 * @param {number} num - 0=Domingo, 1=Segunda, ..., 6=Sábado
 * @returns {string}
 */
function nomeDiaSemana(num) {
  return ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'][num] || '';
}

/**
 * Cria um elemento HTML a partir de uma string HTML.
 * @param {string} html
 * @returns {HTMLElement}
 */
function createElement(html) {
  const div = document.createElement('div');
  div.innerHTML = html.trim();
  return div.firstElementChild;
}

/**
 * Verifica se uma data (YYYY-MM-DD) já passou em relação a hoje.
 * @param {string} data
 * @returns {boolean}
 */
function dataPassou(data) {
  return data && data < Storage.today();
}

// Torna funções disponíveis globalmente para uso nos módulos de página
window.navigateTo   = navigateTo;
window.refreshPage  = refreshPage;
window.openModal    = openModal;
window.closeModal   = closeModal;
window.showToast    = showToast;
window.formatDate   = formatDate;
window.nomeDiaSemana= nomeDiaSemana;
window.createElement= createElement;
window.dataPassou   = dataPassou;
