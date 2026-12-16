# Product

<!-- impeccable:product-schema 1 -->

> Fonte: briefing inicial do usuário (dez/2026). O usuário pediu explicitamente para não
> interromper com perguntas; tudo aqui é fato do briefing, e decisões assumidas estão marcadas
> como **(inferido)**.

## Platform

web

## Stack

Fixada pelo usuário: Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, PWA instalável
(alvo Android/Chrome), Supabase (Postgres + Auth + Storage + RLS), Recharts, date-fns
(America/Sao_Paulo), deploy na Vercel.

## Users

Um único usuário: adolescente de 17 anos, Brasil, de férias, com rotina desorganizada, querendo
retomar constância. Usa principalmente no celular Android, ao longo do dia (manhã para planejar,
noite para revisar). Programa um pouco; pouca experiência com DevOps.

## Product Purpose

Organizador de vida pessoal ("Jarvis") que junta num só lugar: o dia de hoje, tarefas,
calendário, dinheiro (sistema de potes), treino de calistenia sem equipamento, alimentação,
hábitos/constância e um relatório semanal. Sucesso = ele abre o app todo dia, fecha o dia com as
"3 vitórias", treina 3–4x por semana com progressão, e sabe quanto pode gastar.

## Positioning

Não é um app de produtividade genérico nem um app de dieta: é um painel de vida calibrado para um
adolescente em crescimento, que mede progresso por força, constância, sono e energia — nunca por
peso — e funciona inteiro sem IA.

## Operating Context

- Ritual existente: "3 vitórias do dia".
- Renda: mesada R$ 200 no dia 20 + R$ 150 na primeira semana (R$ 350/mês). Uma conta, um cartão.
- Treina em casa sem equipamento; puxar é o gargalo até comprar uma barra de porta (~R$ 100–150).
- Os pais cozinham; metas de comida precisam ser flexíveis ao que é servido. "Pratos salvos"
  (o prato da mãe com os gramas dele) é a ação mais frequente da aba de comida.
- Lembretes por Web Push no Android.

## Capabilities and Constraints

- Abas: Hoje, Tarefas, Calendário, Financeiro, Físico, Constância, Jarvis, Relatório.
- IA é opcional e plugável (provider `none` por padrão); nenhuma função essencial depende dela.
- Banco de alimentos TACO (citação obrigatória dentro do app) + Open Food Facts.
- Usuário único, sem multiusuário, sem integrações bancárias/Google no v1.
- Regras de saúde inegociáveis: nunca déficit agressivo (piso TDEE − 300 kcal), meta como faixa,
  peso opcional e semanal, nunca notificar sobre peso/calorias, aviso permanente de "estimativa,
  não prescrição" em nutrição.

## Brand Commitments

- Nome: Jarvis. Interface 100% PT-BR, valores em BRL formatados pt-BR.
- Voz: construtiva, sem culpa, sem punição. Sempre citar algo que funcionou antes do que melhorar.
  Hábitos sempre em forma positiva.
- Dark mode por padrão, tema claro disponível (pedido do usuário).
- O usuário vai refinar o visual depois com Impeccable: base limpa, tokens bem definidos.

## Evidence on Hand

Nenhum asset de marca, logo ou foto existe. Ícone do PWA será autoral e simples **(inferido)**.

## Product Principles

1. Constância acima de intensidade: o app celebra aparecer, não performance.
2. Sem culpa: nada vermelho-alarme, nada de "você estourou"; atraso é informação, não bronca.
3. Um toque para o que é frequente (marcar hábito, registrar prato salvo, puxar tarefa para hoje).
4. Funciona offline-de-IA: tudo determinístico primeiro, IA só como camada extra com confirmação.
5. Saúde de adolescente em crescimento vem antes de qualquer meta estética.

## Accessibility & Inclusion

Área de toque mínima 44 px; mobile-first; contraste AA nos dois temas **(inferido: WCAG 2.1 AA)**.
