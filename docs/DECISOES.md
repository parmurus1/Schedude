# Decisões assumidas

O briefing pediu para assumir padrões razoáveis e documentar. Aqui está cada decisão e o porquê.

## Infra
- **Next.js 16 com Cache Components desligado.** Todas as telas são privadas e dependem da sessão
  (cookies) a cada requisição; o modelo dinâmico clássico é mais simples de manter.
- **`proxy.ts` (antigo `middleware.ts`)**: no Next 16 o arquivo foi renomeado. Ele renova a sessão
  do Supabase e manda para `/login` quem não está logado.
- **shadcn/ui escrito à mão.** O registro `ui.shadcn.com` estava inacessível no ambiente de
  desenvolvimento; os componentes em `src/components/ui` seguem o mesmo código/API (Radix + cva).
  O `components.json` está pronto, então `npx shadcn add <componente>` funciona na sua máquina.
- **Usuário único, sem cadastro público.** A conta é criada no painel do Supabase e o cadastro
  (sign up) fica desligado. Assim ninguém mais consegue criar conta no seu app.
- **Service worker próprio (`public/sw.js`)**, sem plugin de PWA: cacheia só arquivos estáticos
  (nunca páginas com seus dados) e mostra uma página offline. Também recebe as notificações push.
- **Fotos sobem direto do navegador para o Supabase Storage** (com RLS por pasta do usuário), para
  não esbarrar no limite de 4,5 MB de requisição da Vercel.

## Navegação
- Celular: barra inferior com **Hoje, Tarefas, Físico, Grana** + **Mais** (Calendário, Constância,
  Jarvis, Relatório, Configurações). Hábitos do dia são marcados direto no Hoje, por isso Constância
  ficou no "Mais". Desktop: sidebar com tudo.

## Visual
- Direção: **sinalização de metrô** — cada área é uma "linha" com cor própria (roundel), o dia é uma
  linha com estações. Base grafite, acento amarelo de sinalização, fonte Overpass.
  Tokens em `src/app/globals.css`. Ver `PRODUCT.md`.

## Fase 5 — Financeiro

- **Mesada nunca entra sozinha.** Quando chega o dia (20 ou 1º dia útil), o app mostra "Chegou a mesada?" e só registra quando você confirma — e dá para corrigir o valor se veio diferente. Isso evita saldo fantasma se a mesada atrasar.
- **Ordem da distribuição:** valores fixos primeiro, depois percentuais sobre o restante; pote de objetivo para de receber quando bate a meta; o que sobrar vai para "Gastos livres". Divisão em centavos, sem perder R$ 0,01.
- **Primeiro dia útil** ignora feriados (só pula sábado/domingo). Se cair num feriado, basta confirmar a entrada no dia em que chegou.
- **Entradas antigas:** o app só pergunta por meses a partir da criação da fonte de renda (não cobra mesadas de antes de você começar a usar).
- **Orçamento estourado** aparece em âmbar com "R$ X acima do planejado", nunca vermelho.
- **Arquivar pote** exige saldo zero (transfira antes) para o dinheiro nunca "sumir"; o pote de gastos livres não pode ser arquivado.
- **Investimentos** são manuais: cada atualização de valor vira um ponto (um por dia) no gráfico de evolução.
