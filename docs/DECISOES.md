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

## Fase 6 — Físico

- **Ponto de partida conservador.** Com 15 flexões, o plano começa em flexão no chão 3 × 6–10 (≈40–65% do máximo). Demais grupos começam no nível 1 para iniciante. Remada começa na isométrica no batente (o "puxar" é o ponto fraco sem barra).
- **Fase 1:** 3 dias, corpo inteiro A/B alternando (A-B-A, B-A-B…), ~45 min com aquecimento e alongamento. **Fase 2 (opcional):** 4 dias superior/inferior, só libera após 4 semanas seguidas com ≥3 treinos concluídos.
- **Regra de progressão** (`src/lib/training/progression.ts`, com testes): topo da faixa em todas as séries → +1 série (até 4), depois a faixa sobe; topo sustentado por 14 dias → próxima variação (volta a 3 séries). Ficar abaixo do mínimo zera a contagem das 2 semanas, mas o plano **nunca regride sozinho**. A mudança vale para o mesmo exercício nos dois dias.
- **Equipamento libera variações:** barra fixa/negativa e remada australiana só aparecem com "barra de porta" marcada (o pote Barra de porta aponta para isso).
- **Concluir treino marca o hábito "Treino"** do dia automaticamente, e os dias de treino escolhidos atualizam os dias obrigatórios desse hábito.
- **Rascunho do treino no aparelho** (localStorage) até concluir: se o app fechar no meio, os números não se perdem.
- **Nutrição:** Mifflin-St Jeor × fator de atividade (fórmula de adulto, aproximação para 17 anos — dito no aviso). Meta = faixa de ±100 kcal em torno de TDEE + ajuste (padrão +150). O ajuste é limitado no app **e no banco** (`check calorie_offset between -300 and 500`); abaixo de −300 o app recusa e explica por quê. Proteína em faixa 1,6–2,0 g/kg.
- **Peso:** só usado para a estimativa; pedido uma vez no cadastro e opcional em Medidas. Não há gráfico de peso nem lembrete de pesagem; a tela de Progresso mostra força, constância, sono e energia.
- **Faixas sem julgamento:** barra na cor da linha Físico, a faixa-alvo como banda clara; textos "faltam ~X para a faixa" / "um pouco acima hoje — a semana equilibra". Nunca vermelho.
- **Código de barras:** leitura pela câmera via `BarcodeDetector` (Chrome/Android); sem suporte, digita-se o número. O app consulta o Open Food Facts pelo servidor e **sempre mostra os valores para confirmar** antes de salvar como alimento próprio. Sem resposta → cadastro manual com o código já preenchido.
- **Foto da refeição** vai direto do navegador para o Storage privado (reduzida para 1280 px JPEG), mesmo sem IA. "Salvar só a foto" cria um registro zerado para completar depois.
- **Pratos salvos** guardam alimento + gramas; ao registrar, dá para escolher a porção (½×, ¾×, 1×, 1¼×, 1½×, 2×). O registro guarda um retrato dos itens (se o prato mudar depois, o histórico não muda).

## Fase 7 — Relatório semanal e notificações

- **Relatório 100% determinístico** (`src/lib/report/narrative.ts`, com testes): começa pelo que funcionou (até 3 destaques pontuados), mostra os números e sugere **uma** coisa para a próxima semana, com dica concreta por hábito. Teste garante que o texto não fala de peso nem usa palavras de culpa.
- **Semana = segunda a domingo.** A semana atual aparece como "parcial" com os números até hoje; domingo à noite o relatório é fechado e guardado em `weekly_reports` (o histórico não muda depois).
- **Comida no relatório:** média só dos dias com registro, comparada com a faixa, como informação — nunca como meta batida/perdida.
- **Um único "relógio"** (`/api/cron/tick`), protegido por `CRON_SECRET` e idempotente (`notification_log` com chave única): hábitos pendentes (janela de 3 h a partir do horário escolhido), treino do dia (janela de 4 h, só se ainda não treinou), contas (a partir das 9h, no aviso e no vencimento, até 3 dias depois) e relatório de domingo (a partir das 20h).
- **Agendamento:** a Vercel no plano gratuito só roda cron 1×/dia, então `vercel.json` chama o relógio às 20:45 (cobre os horários padrão). Para horários exatos, o README ensina a criar um **Supabase Cron** a cada 15 min (grátis).
- **Trava contra peso/calorias:** além de não existir nenhum tipo de aviso assim, `sendToUser` recusa qualquer texto com "peso", "kg", "caloria", "kcal", "dieta"…
- Inscrições de push expiradas (404/410) são apagadas automaticamente.

## Fase 8 — Jarvis e camada de IA

- **Sem IA por padrão, e o app inteiro funciona assim.** O Jarvis responde às 5 perguntas rápidas (briefing, revisão da noite, semana, quanto posso gastar, qual meu treino) com contas feitas sobre os seus dados (`src/lib/jarvis/answers.ts`). Os botões rápidos **sempre** usam essas respostas calculadas, mesmo com IA ligada (exatas, instantâneas e sem custo).
- **Comandos simples sem IA** (`parseCommand`, com testes): “gastei 12,50 no lanche”, “lembrar de estudar amanhã”, “joguei bola 60 min”. Viram o mesmo cartão de confirmação que a IA propõe.
- **A IA nunca grava direto.** Ela só pode *propor* 3 ações (criar tarefa, registrar gasto, registrar atividade). Cada proposta vira um cartão com “Confirmar / Agora não”; ao confirmar, o servidor **revalida** os dados (zod) antes de gravar. Gasto proposto sai do pote de gastos livres, com categoria só se o nome bater com uma existente.
- **Atividade extra** (futebol, caminhada…) vira uma sessão concluída sem letra de treino: conta na constância e no relatório, mas não avança nem substitui o treino do plano (o card “Treino de hoje” continua valendo).
- **Provedores:** Gemini (padrão sugerido, tem plano gratuito), Anthropic e OpenAI, via `fetch` puro no servidor (sem SDK, nada no bundle do cliente). Interface única em `src/lib/ai/provider.ts` (`estimateMealFromPhoto`, `chat`, `weeklyNarrative`) + implementação `none`.
- **Chave de API:** colada em Configurações, enviada ao servidor, criptografada com AES-256-GCM usando `APP_ENCRYPTION_KEY` (só existe no servidor) e guardada em `ai_credentials` com RLS. A página só recebe os 4 últimos caracteres. Sem `APP_ENCRYPTION_KEY`, o app recusa guardar a chave.
- **Regras de saúde no prompt** de toda chamada (`HEALTH_RULES`): sem déficit agressivo, piso TDEE − 300, placar não é peso, zero culpa, estimativa ≠ prescrição, pais cozinham.
- **Foto do prato:** “Estimar com IA” aparece no registro com foto quando há IA ligada; a sugestão preenche os campos e mostra a confiança, mas só é gravada quando você toca em Salvar.
- **Leitura da semana pela IA:** a IA reescreve os números reais do relatório em um parágrafo; o texto aparece como rascunho e só entra no relatório se você tocar em “Guardar”.
- **Falhas da IA** (chave recusada, limite, rede) nunca travam o chat: aparece o motivo e, se a pergunta tiver resposta calculada, ela vem junto.
