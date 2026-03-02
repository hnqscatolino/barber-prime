# Barber Prime (SPA estático + LocalStorage)

Projeto front-end completo para barbearia, feito para rodar 100% com arquivos estáticos:
- Abre `index.html` diretamente (sem servidor)
- Funciona no GitHub Pages
- "Banco de dados" simulado com LocalStorage:
  - clientes
  - agendamentos
- Seed inicial via JSON em `assets/data/`:
  - branches.json
  - barbers.json
  - services.json

## 📁 Estrutura
barber-prime/
 ├─ index.html
 ├─ README.md
 └─ assets/
    ├─ css/
    │  └─ style.css
    ├─ js/
    │  └─ app.js
    └─ data/
       ├─ branches.json
       ├─ barbers.json
       └─ services.json

## ✅ Como testar (sem servidor)
1. Baixe/clone o projeto
2. Abra o arquivo `index.html` no navegador (duplo clique)
3. Use os cards da home para navegar

> Observação: O seed (JSON) é carregado via `fetch`.  
> No GitHub Pages funciona normalmente.  
> Localmente, alguns navegadores podem bloquear `fetch` via `file://`.  
> Se isso acontecer no seu PC, use o GitHub Pages para testar ou outro navegador.
> (O requisito principal aqui é funcionar no GitHub Pages.)

## 🚀 Publicar no GitHub Pages
1. Crie um repositório no GitHub (ex.: `barber-prime`)
2. Envie esses arquivos mantendo a estrutura
3. Vá em:
   - **Settings → Pages**
   - **Deploy from a branch**
   - Branch: **main**
   - Folder: **/** (root)
4. Salve. O GitHub vai gerar um link do Pages (ex.: `https://seu-usuario.github.io/barber-prime/`)

## 🧠 Regras implementadas
- Wizard em 5 etapas para agendamento
- Total dos serviços em tempo real
- Não permite data/horário no passado
- Se não existir cliente na filial escolhida:
  - mostra botão “Cadastrar cliente agora”
  - volta para o wizard após cadastrar
- Tela de agendamentos:
  - filtro por filial
  - se vazio, mostra CTA “Ir para Agendar Corte”
- Clientes:
  - cadastro com validações (nome/telefone obrigatórios, email opcional com formato)
  - lista por filial com editar/excluir (excluir bloqueado se cliente tiver agendamento)

## 🔧 Reset
Na Home existe botão para:
- Resetar dados (LocalStorage)
- Recarregar seed