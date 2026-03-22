# 🎮 LifeXP — App de Produtividade Gamificado

> Gerencie tarefas, hábitos, metas, rotinas e recompensas enquanto acumula XP e sobe de nível!

---

## 📁 Estrutura do Projeto

```
produtividade-gamificada/
│
├── index.html          → Estrutura HTML principal (layout, nav, modais)
├── style.css           → Estilos globais (tema dark, responsivo)
│
├── storage.js          → Módulo de armazenamento local (localStorage/JSON)
├── engine.js           → Lógica do jogo (XP, níveis, streaks, reset diário)
├── app.js              → Ponto de entrada (navegação, toast, modal, bootstrap)
│
└── pages/
    ├── home.js         → Tela inicial (resumo, atalhos)
    ├── tasks.js        → Tarefas (criar, concluir, excluir)
    ├── habits.js       → Hábitos (frequência, streak, marcação diária)
    ├── goals.js        → Metas (passos, prazo, conclusão automática)
    ├── routines.js     → Rotinas (sugeridas, passos, streak)
    ├── rewards.js      → Recompensas (sugeridas, usar com XP)
    ├── notes.js        → Notas livres (criar, editar, excluir)
    └── score.js        → Pontuação (nível, histórico, tabela)
```

---

## 🌐 Como Rodar no Navegador (PC / Desktop)

### Opção 1 — VS Code + Live Server (recomendado)

1. Instale o VS Code: https://code.visualstudio.com
2. Instale a extensão **Live Server** (Ritwick Dey)
3. Abra a pasta `produtividade-gamificada/` no VS Code
4. Clique com botão direito em `index.html` → **Open with Live Server**
5. O app abrirá automaticamente no navegador em `http://localhost:5500`

### Opção 2 — Python (sem instalar nada extra)

```bash
# Entre na pasta do projeto
cd produtividade-gamificada

# Python 3
python -m http.server 8080

# Acesse no navegador:
# http://localhost:8080
```

### Opção 3 — Node.js serve

```bash
npm install -g serve
serve produtividade-gamificada
```

> ⚠️ **Não abra o `index.html` diretamente** (duplo clique) — o carregamento dos módulos JS pode falhar por restrições de CORS do navegador. Use sempre um servidor local.

---

## 📱 Como Rodar no Celular (Android)

### Opção 1 — Acessar pelo Wi-Fi (mais simples)

1. Rode o servidor no PC (ex: `python -m http.server 8080`)
2. Descubra o IP do seu PC na rede: `ipconfig` (Windows) ou `ip a` (Linux/Mac)
3. No celular (na mesma rede Wi-Fi), acesse: `http://192.168.x.x:8080`
4. Adicione à tela inicial: Menu → **"Adicionar à tela inicial"**

### Opção 2 — Build como APK com Capacitor (app nativo Android)

#### Pré-requisitos

- Node.js 18+ → https://nodejs.org
- Java JDK 17+ → https://adoptium.net
- Android Studio → https://developer.android.com/studio
- Android SDK configurado com variável `ANDROID_HOME`

#### Passo a passo

```bash
# 1. Entre na pasta do projeto
cd produtividade-gamificada

# 2. Inicialize um projeto npm (se não existir)
npm init -y

# 3. Instale o Capacitor
npm install @capacitor/core @capacitor/cli @capacitor/android

# 4. Inicialize o Capacitor
npx cap init "LifeXP" "com.lifexp.app" --web-dir "."

# 5. Adicione a plataforma Android
npx cap add android

# 6. Sincronize os arquivos web com o projeto Android
npx cap sync android

# 7. Abra no Android Studio para gerar o APK
npx cap open android
```

#### No Android Studio:

1. Aguarde o build do Gradle
2. Conecte seu celular via USB (com modo desenvolvedor ativado) **OU** use um emulador
3. Clique em **Run** (▶) para instalar o app
4. Para gerar o APK: **Build → Build Bundle(s)/APK(s) → Build APK(s)**
5. O APK ficará em: `android/app/build/outputs/apk/debug/app-debug.apk`

---

## 🏗️ Arquitetura e Decisões Técnicas

### Armazenamento (storage.js)
- Usa `localStorage` do navegador — funciona sem backend
- Dados salvos como JSON, acessados por chaves (`lxp_tasks`, `lxp_habits`, etc.)
- Para migrar para banco nativo no Android: substitua as funções `get/set` por chamadas ao plugin `@capacitor/preferences`

### Lógica do Jogo (engine.js)
- **XP**: cada ação concede pontos definidos em `Engine.PONTOS`
- **Níveis**: calculados dinamicamente com `calcNivel(xp)` — fácil de adicionar novos níveis
- **Streak**: comparação de datas para verificar continuidade
- **Reset diário**: executado na abertura do app, compara `hoje` com `último dia salvo`

### Modularidade
- Cada página é um módulo independente em `pages/`
- `storage.js` é a única fonte de verdade dos dados
- `engine.js` não depende de `app.js` (pode ser reutilizado)
- Para adicionar uma nova página: crie `pages/nova.js`, adicione `Pages.Nova = { render() {} }`, registre em `PAGES` no `app.js`

---

## 🎮 Sistema de Pontuação

| Ação                   | XP    |
|------------------------|-------|
| ✅ Concluir Tarefa      | +10   |
| 🔥 Marcar Hábito       | +5    |
| 🔄 Completar Rotina    | +15   |
| 🎯 Concluir Meta       | +50   |
| 🎁 Usar Recompensa     | −custo|

### Bônus de Streak

| Dias seguidos | Bônus XP |
|---------------|----------|
| 3 dias        | +15 XP   |
| 7 dias        | +30 XP   |
| 15 dias       | +60 XP   |
| 30 dias       | +120 XP  |

### Níveis

| Nível | Nome      | XP mínimo |
|-------|-----------|-----------|
| 1     | Iniciante | 0         |
| 2     | Aprendiz  | 100       |
| 3     | Focado    | 250       |
| 4     | Dedicado  | 500       |
| 5     | Mestre    | 1000      |

---

## 🔄 Lógica de Reset Diário

O reset é executado uma vez por dia quando o app é aberto:

1. **Tarefas "Apenas Hoje"** → removidas se criadas em dia anterior
2. **Tarefas Diárias** → `concluida = false` (reseta para o novo dia)
3. **Hábitos** → verifica se houve quebra de streak (não marcou no dia correto)
4. **Rotinas** → todos os passos voltam para não concluído

A data do último reset fica salva em `lxp_last_day`.

---

## 🚀 Próximos Passos (Escalabilidade)

- [ ] Sincronização com backend (Firebase/Supabase)
- [ ] Notificações push (via Capacitor Local Notifications)
- [ ] Temas claro/escuro
- [ ] Exportar dados como JSON
- [ ] Compartilhar streak nas redes sociais
- [ ] Conquistas e badges especiais
- [ ] Widget de calendário de streak
- [ ] Modo offline com PWA (manifest.json + service worker)

---

## 📦 Dependências

**Nenhuma!** O app usa apenas:
- HTML5
- CSS3 (variáveis CSS, Grid, Flexbox)
- JavaScript puro (ES6+)
- Google Fonts (carregadas online, opcionais)
- localStorage (armazenamento nativo do navegador)

Para o build Android, são necessários: `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`

---

*LifeXP — Transforme sua produtividade em um jogo* 🎮⚡
