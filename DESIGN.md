---
name: Jarvis
description: Mapa de metrô da própria vida. Painel pessoal mobile-first, tema escuro por padrão.
colors:
  graphite-night: "oklch(0.165 0.012 255)"
  graphite-card: "oklch(0.205 0.014 255)"
  graphite-panel: "oklch(0.19 0.013 255)"
  graphite-raised: "oklch(0.26 0.014 255)"
  platform-ink: "oklch(0.955 0.005 255)"
  platform-ink-muted: "oklch(0.72 0.012 255)"
  rail-border: "oklch(0.3 0.014 255)"
  signal-yellow: "oklch(0.86 0.16 90)"
  signal-yellow-ink: "oklch(0.2 0.03 90)"
  attention-amber: "oklch(0.82 0.12 75)"
  attention-amber-soft: "oklch(0.3 0.05 75)"
  positive-green: "oklch(0.78 0.14 155)"
  restrained-coral: "oklch(0.7 0.13 30)"
  focus-blue: "oklch(0.72 0.13 250)"
  line-hoje: "oklch(0.86 0.16 90)"
  line-tarefas: "oklch(0.7 0.14 252)"
  line-calendario: "oklch(0.72 0.13 300)"
  line-financeiro: "oklch(0.76 0.15 155)"
  line-fisico: "oklch(0.76 0.15 55)"
  line-constancia: "oklch(0.78 0.11 195)"
  line-jarvis: "oklch(0.82 0.02 255)"
  line-relatorio: "oklch(0.76 0.12 345)"
  day-paper: "oklch(0.985 0.003 255)"
  day-ink: "oklch(0.22 0.015 255)"
typography:
  headline:
    fontFamily: "Overpass, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Overpass, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.45
  body:
    fontFamily: "Overpass, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Overpass, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.43
    letterSpacing: "0.06em"
  numeric:
    fontFamily: "Overpass, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.2
    fontFeature: "\"tnum\""
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.signal-yellow-ink}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 16px"
  button-secondary:
    backgroundColor: "{colors.graphite-raised}"
    textColor: "{colors.platform-ink}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 16px"
  card:
    backgroundColor: "{colors.graphite-card}"
    textColor: "{colors.platform-ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
  input:
    backgroundColor: "{colors.graphite-night}"
    textColor: "{colors.platform-ink}"
    rounded: "{rounded.md}"
    height: "44px"
  chip-quick-question:
    backgroundColor: "{colors.graphite-raised}"
    textColor: "{colors.platform-ink}"
    rounded: "{rounded.full}"
    height: "44px"
  chat-bubble-user:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.signal-yellow-ink}"
    rounded: "{rounded.xl}"
  chat-bubble-jarvis:
    backgroundColor: "{colors.graphite-card}"
    textColor: "{colors.platform-ink}"
    rounded: "{rounded.xl}"
  bottom-nav:
    backgroundColor: "{colors.graphite-panel}"
    textColor: "{colors.platform-ink-muted}"
    height: "64px"
---

# Design System: Jarvis

## Overview

**Creative North Star: "O mapa de metrô da própria vida"**

O Jarvis se lê como a sinalização de uma linha de metrô de São Paulo à noite: grafite frio de fundo, texto claro de plataforma, um amarelo de sinalização reservado para "o que fazer agora", e cada área do app como uma linha com cor própria. O dia é uma linha com estações; marcar algo feito é preencher uma estação.

É uma ferramenta de operação, usada várias vezes ao dia no celular por um adolescente de 17 anos. Densidade média, alvos de toque grandes, nada de enfeite. A marca vive nos detalhes precisos: o roundel de cada área, a linha do dia, os números tabulares. O tom é sempre de parceiro, nunca de cobrança: o sistema não tem vermelho de alarme, não tem anéis de progresso e não transforma peso ou calorias em placar.

**Key Characteristics:**
- Tema escuro é o padrão; o claro é uma versão própria, não uma inversão automática.
- Cor de linha = identidade da área (roundel, barra de seção, heatmap, gráfico). Nunca decoração.
- Um único acento: amarelo de sinalização, para ação principal e para o que é do usuário (bolha de chat dele).
- Atenção é âmbar suave; positivo é verde; destrutivo é coral contido e aparece só em ações de apagar.
- Números (dinheiro, reps, kcal) sempre tabulares.

## Colors

Grafite azulado neutro com um amarelo de sinalização e oito cores de linha. Todos os valores são OKLCH em `src/app/globals.css` (fonte da verdade), com versão clara e escura de cada token.

### Primary
- **Amarelo de sinalização** (`signal-yellow`): botão principal, bolha do usuário no chat, linha "Hoje", seleção de texto e cursor. Texto por cima é sempre o grafite quente `signal-yellow-ink`, nunca branco.

### Neutral
- **Grafite noturno** (`graphite-night`): fundo do app.
- **Grafite de cartão** (`graphite-card`) e **painel** (`graphite-panel`): cartões, barra inferior e sidebar. A profundidade vem desses degraus tonais.
- **Tinta de plataforma** (`platform-ink`, `platform-ink-muted`): texto principal e secundário.
- **Trilho** (`rail-border`): bordas de 1 px.

### Linhas (identidade por área)
Hoje (amarelo), Tarefas (azul), Calendário (violeta), Financeiro (verde), Físico (laranja), Constância (turquesa), Jarvis (grafite claro), Relatório (magenta). Usadas no roundel, na barra vertical do título de seção, na rampa do heatmap (Constância) e como cor de série quando o gráfico é de uma área só.

### Estado
- **Âmbar de atenção** (`attention-amber`, `attention-amber-soft`): orçamento acima do planejado, conta perto do vencimento, avisos de configuração. Sempre com texto explicativo.
- **Verde positivo** (`positive-green`): o que funcionou no relatório, confirmações.
- **Coral contido** (`restrained-coral`): só para apagar.

### Dados
Séries categóricas `--series-1..3` (azul, laranja, verde-água) e rampa de heatmap `--hm-1..4`, validadas com o validador de paleta (CVD e contraste) para os dois temas. Grade e eixo recessivos (`--chart-grid`, `--chart-axis`, `--chart-ink`).

**A regra do vermelho.** Não existe vermelho de alarme no sistema. Ficar acima de uma meta, faltar um hábito ou ter um dia leve nunca muda a cor para vermelho; no máximo âmbar, com texto sem culpa.

## Typography

**Fonte:** Overpass (inspirada na sinalização viária), em toda a interface. Escala fixa com razão próxima de 1.2, sem tipografia fluida.

- **Headline** (800, 1.75rem): título de página ao lado do roundel. `text-wrap: balance`.
- **Title** (700, 1.125rem): títulos de cartão e diálogos.
- **Body** (400, 1rem, entrelinha 1.5): texto corrido, mensagens do Jarvis, relatório.
- **Label** (700, 0.875rem, caixa alta, espaçamento 0.06em): títulos de seção (`SectionTitle`), sempre com a barrinha na cor da linha.
- **Numeric** (800, tabular): valores de destaque como saldo livre e estatísticas do relatório.

## Layout

- **Mobile-first.** Barra de abas fixa embaixo no celular (64 px + área segura), sidebar à esquerda a partir de `lg`. Conteúdo centralizado, largura máxima ~56rem, margem lateral 16 px (24 px em `sm`).
- **Toque:** 44 px mínimo para tudo que é tocável, inclusive botões `sm` em telas de toque.
- **Ritmo:** seções separadas por 32 px acima do título e 8 px abaixo. Dentro de cartões, 16 px.
- **Sub-navegação** de área (Financeiro, Físico, Constância) em abas horizontais roláveis logo abaixo do cabeçalho.
- **Chat do Jarvis:** composição ancorada embaixo (sticky acima da barra de abas), perguntas rápidas em chips roláveis acima do campo.
- Listas em blocos únicos com divisórias em vez de grades de cartões iguais.

## Elevation & Depth

Plano, com camadas tonais. Profundidade vem de degraus de grafite (fundo → painel → cartão → popover) e de bordas de 1 px. Sombras só em camadas que flutuam (diálogo, menu, toast). A barra inferior usa fundo 95% opaco com desfoque.

## Shapes

- Raio base 12 px (`--radius`), com 8/10/16 px derivados. Cartões 12 px, botões e campos 10 px, bolhas de chat 16 px com um canto "de origem" de 6 px.
- **Roundel:** disco na cor da linha com o ícone da área, 24/32/40 px. Assinatura visual do app.
- **Estação:** anel de 22 px na cor da linha (aberta) ou disco cheio com check (feita), dentro de uma área de toque de 44 px. Animação de preenchimento de 220 ms, ease-out-expo.
- Chips e botões de envio são pílulas (`full`).

## Components

- **Botões:** primário amarelo para a ação principal da tela (uma por contexto); secundário grafite; ghost para ações de baixo peso; destrutivo coral só para apagar. Pressionar desloca 1 px para baixo.
- **Cartões:** borda de 1 px, fundo `graphite-card`, sem sombra.
- **Campos:** 44 px, borda `input`, foco com anel azul de 2 px. `NativeSelect` usa o seletor do sistema (melhor no Android).
- **Diálogos:** para criar e editar; ao confirmar, um toast curto diz o que aconteceu.
- **Cartão de confirmação (Jarvis):** fundo `graphite-panel`, ícone da ação, descrição em uma frase e "Confirmar / Agora não". Depois de resolvido, vira uma linha de status ("Feito." / "Deixado de lado.").
- **Gráficos:** barras de no máximo 24 px com ponta arredondada, linhas de 2 px, legenda só com 2 ou mais séries, botão para ver em tabela em todo gráfico, nunca eixo duplo.
- **Avisos de nutrição:** texto discreto e permanente ("estimativa, não prescrição"), nunca um banner chamativo.

## Do's and Don'ts

**Faça**
- Comece qualquer resumo pelo que funcionou, com número real.
- Use a cor da linha para dizer "isto é de Físico", não para enfeitar.
- Mostre faixas (ex.: kcal) como banda neutra com o valor do dia, com texto do tipo "faltam ~X".
- Mantenha 44 px de toque e números tabulares.
- Projete o tema claro com seus próprios tons.

**Não faça**
- Vermelho de alarme, "você estourou", streak de hábito negativo ou qualquer linguagem de culpa.
- Peso como métrica principal, gráfico de peso em destaque ou lembrete de pesagem.
- Anéis de progresso, números gigantes de "hero metric", eyebrows acima de títulos, grades de cartões idênticos.
- Gradientes decorativos, glassmorphism, sombras em cartões comuns.
- Mais de uma ação amarela competindo na mesma tela.
