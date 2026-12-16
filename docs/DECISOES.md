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
