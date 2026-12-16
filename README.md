# Jarvis

Organizador pessoal em forma de app (PWA): **Hoje, Tarefas, Calendário, Financeiro, Físico, Constância, Jarvis e Relatório semanal**. Feito para um usuário só, em português, com tema escuro por padrão.

O app funciona inteiro **sem inteligência artificial**. A IA é opcional e pode ser ligada depois, em Configurações.

> **Sobre saúde:** todos os números de nutrição são estimativas, não prescrição. Valide com um médico ou nutricionista. O app nunca sugere déficit agressivo, não cobra pesagem e não manda notificação sobre peso ou calorias. As regras completas estão em [`docs/DECISOES.md`](docs/DECISOES.md).

---

## Sumário

1. [O que você vai precisar](#1-o-que-você-vai-precisar)
2. [Criar o projeto no Supabase](#2-criar-o-projeto-no-supabase)
3. [Criar as tabelas (migrations)](#3-criar-as-tabelas-migrations)
4. [Criar o seu usuário](#4-criar-o-seu-usuário)
5. [Gerar os segredos](#5-gerar-os-segredos)
6. [Publicar na Vercel](#6-publicar-na-vercel)
7. [Notificações no horário certo (Supabase Cron)](#7-notificações-no-horário-certo-supabase-cron)
8. [Instalar no celular Android](#8-instalar-no-celular-android)
9. [Ligar a IA (opcional)](#9-ligar-a-ia-opcional)
10. [Rodar no computador (opcional)](#10-rodar-no-computador-opcional)
11. [Problemas comuns](#11-problemas-comuns)
12. [Para quem vai mexer no código](#12-para-quem-vai-mexer-no-código)

O caminho principal (passos 1 a 8) é todo pelo navegador: Supabase + Vercel. Você só precisa do terminal uma vez, para gerar as chaves das notificações. Rodar o app no seu computador é opcional (passo 10).

---

## 1. O que você vai precisar

- Uma conta no **GitHub** com este repositório.
- Uma conta gratuita no **Supabase** (supabase.com): é o banco de dados, o login e o armazenamento de fotos.
- Uma conta gratuita na **Vercel** (vercel.com): é onde o app fica publicado na internet.
- **Node.js 22 ou mais novo**, só para gerar as chaves das notificações no passo 5. Confira com `node -v`; se não tiver, baixe a versão "LTS" em nodejs.org.

Tudo aqui cabe nos planos gratuitos.

## 2. Criar o projeto no Supabase

1. Entre em supabase.com → **New project**.
2. Dê um nome (ex.: `jarvis`), crie uma senha forte para o banco (anote) e escolha a região **South America (São Paulo)**.
3. Espere o projeto ficar pronto (1–2 minutos).
4. Vá em **Project Settings → API Keys** e copie:
   - a **Publishable key** (começa com `sb_publishable_`);
   - a **Secret key** (começa com `sb_secret_`). Essa é secreta: nunca coloque em lugar público.
5. Vá em **Project Settings → Data API** e copie a **Project URL** (algo como `https://abcd1234.supabase.co`).

Guarde esses três valores: eles vão para a Vercel no passo 6.

## 3. Criar as tabelas (migrations)

As tabelas, as regras de segurança (RLS) e os dados iniciais (tabela TACO de alimentos e a biblioteca de exercícios) estão na pasta `supabase/migrations/` do repositório.

### Pelo site do Supabase (sem instalar nada)

1. No painel do projeto, abra **SQL Editor → New query**.
2. No GitHub, abra cada arquivo de `supabase/migrations/` **na ordem dos números**, do `…0001_base.sql` até o `…0008_seed_exercises.sql`. Em cada um, clique em **Copy raw file**, cole no SQL Editor e clique em **Run**.
3. Se algum der erro, não pule: leia a mensagem e rode de novo o mesmo arquivo antes de seguir.

### Alternativa: pelo terminal

Se preferir, baixe o projeto e use a linha de comando do Supabase. O *project ref* é o `abcd1234` da Project URL.

```bash
git clone https://github.com/parmurus1/Schedude.git jarvis
```

```bash
cd jarvis && npm install
```

```bash
npx supabase login
```

```bash
npx supabase link --project-ref SEU_PROJECT_REF
```

```bash
npx supabase db push
```

O `link` pede a senha do banco do passo 2; o `db push` mostra as migrations e pergunta se pode aplicar: responda `Y`.

## 4. Criar o seu usuário

O app é de um usuário só, então o cadastro é feito no painel (não existe tela de "criar conta").

1. Supabase → **Authentication → Users → Add user → Create new user**.
2. Coloque seu e-mail e uma senha, e marque **Auto Confirm User**.
3. Depois, em **Authentication → Sign In / Providers**, **desligue** "Allow new users to sign up". Assim ninguém mais consegue criar conta no seu app.

Na primeira vez que você entrar, o app cria sozinho os hábitos, os potes de dinheiro e as categorias padrão.

## 5. Gerar os segredos

Três valores não vêm de site nenhum: você gera uma vez e guarda num lugar seguro (um gerenciador de senhas, por exemplo).

**`CRON_SECRET` e `APP_ENCRYPTION_KEY`:** dois textos aleatórios diferentes, cada um com 32 caracteres ou mais. Pode usar um gerador de senhas (64 caracteres, só letras e números) ou o terminal:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

(rode duas vezes, uma para cada)

**Chaves das notificações (VAPID):**

```bash
npx web-push generate-vapid-keys
```

Ele mostra uma **Public Key** e uma **Private Key**.

> Se perder a `APP_ENCRYPTION_KEY`, nada quebra: só a chave de IA guardada precisa ser colada de novo em Configurações. Se trocar as chaves VAPID, ative as notificações de novo no celular.

## 6. Publicar na Vercel

1. **O código precisa estar na branch principal (`main`)**, que é a que a Vercel publica. Se ele estiver em outra branch, junte na `main` pelo GitHub (Pull request → Merge) ou mude a branch em Vercel → Settings → Git → Production Branch.
2. Na Vercel: **Add New → Project → Import** o repositório. O framework (Next.js) é detectado sozinho.
3. Antes de clicar em Deploy, abra **Environment Variables** e cadastre as 8 variáveis (nomes exatamente assim):

| Variável | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | a Project URL (passo 2) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | a Publishable key (passo 2) |
| `SUPABASE_SECRET_KEY` | a Secret key (passo 2) |
| `CRON_SECRET` | o primeiro texto aleatório (passo 5) |
| `APP_ENCRYPTION_KEY` | o segundo texto aleatório (passo 5) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | a Public Key do VAPID (passo 5) |
| `VAPID_PRIVATE_KEY` | a Private Key do VAPID (passo 5) |
| `VAPID_SUBJECT` | `mailto:` + um e-mail seu, ex.: `mailto:eu@exemplo.com` |

Atalho: dá para colar todas de uma vez no primeiro campo, no formato `NOME=valor` (uma por linha), e a Vercel separa sozinha.

4. Clique em **Deploy**. No fim, a Vercel mostra o endereço do app (ex.: `https://jarvis-seunome.vercel.app`). Abra e entre com o usuário do passo 4.
5. No Supabase, em **Authentication → URL Configuration**, coloque esse endereço em **Site URL**.

Toda vez que você mudar uma variável na Vercel, faça um **Redeploy** (aba Deployments → ⋯ → Redeploy) para ela valer.

**Cron da Vercel:** o arquivo `vercel.json` já agenda o "relógio" das notificações uma vez por dia, às 20:45 (horário de Brasília). No plano gratuito, a Vercel roda o cron só uma vez por dia e pode atrasar até 1 hora. A Vercel manda o `CRON_SECRET` sozinha. Para lembretes no horário que você escolher, faça o passo 7.

## 7. Notificações no horário certo (Supabase Cron)

Isso faz o Supabase chamar o relógio do app a cada 15 minutos (grátis).

1. Supabase → **Integrations** (ou **Database → Extensions**): ative **pg_cron** e **pg_net**.
2. Abra o **SQL Editor** e rode, trocando os dois valores:

```sql
-- 1) Guarda o CRON_SECRET no cofre do Supabase (não fica visível no agendamento)
select vault.create_secret('COLE_AQUI_O_SEU_CRON_SECRET', 'jarvis_cron_secret');

-- 2) Agenda a chamada a cada 15 minutos
select cron.schedule(
  'jarvis-tick',
  '*/15 * * * *',
  $$
  select net.http_get(
    url := 'https://SEU-APP.vercel.app/api/cron/tick',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'jarvis_cron_secret')
    ),
    timeout_milliseconds := 30000
  );
  $$
);
```

Para conferir se está rodando: **Integrations → Cron → Jobs** (ou `select * from cron.job_run_details order by start_time desc limit 5;`).

Para trocar o endereço depois: `select cron.unschedule('jarvis-tick');` e rode o `cron.schedule` de novo.

O relógio é seguro para rodar várias vezes: cada aviso sai **uma vez só**. Avisos existentes: hábitos que faltam (no horário que você escolher), dia de treino, contas a vencer e o relatório de domingo à noite. Nunca sobre peso ou calorias.

## 8. Instalar no celular Android

1. No celular, abra o endereço da Vercel no **Chrome** e faça login.
2. Toque no menu **⋮ → Instalar app** (ou "Adicionar à tela inicial"). O ícone do Jarvis aparece junto com os outros apps.
3. Abra o Jarvis pelo ícone → **Mais → Configurações → Notificações → Ativar notificações** e permita.
4. Toque em **Enviar teste**: deve chegar uma notificação em alguns segundos.

Dicas:
- Se a notificação não chegar, veja em Ajustes do Android → Apps → Jarvis (ou Chrome) → Notificações se está permitido, e desligue a economia de bateria para ele.
- Segurar o ícone do app mostra atalhos: Hoje, registrar gasto e registrar refeição.
- O leitor de código de barras usa a câmera do Chrome no Android. Se o aparelho não suportar, dá para digitar o número.

## 9. Ligar a IA (opcional)

Sem IA, o Jarvis já responde às perguntas rápidas ("Quanto posso gastar hoje?", "Qual meu treino?", "Como foi minha semana?"…) com os seus dados, e entende comandos como "gastei 12 no lanche" ou "lembrar de estudar amanhã".

Com IA, dá para conversar livremente, estimar um prato pela foto e pedir uma leitura da semana. **A IA nunca grava nada sozinha**: tudo vira um cartão para você confirmar.

1. Pegue uma chave de API de um destes (o Gemini tem plano gratuito):
   - **Google Gemini:** aistudio.google.com → Get API key
   - **Anthropic Claude:** console.anthropic.com → API Keys
   - **OpenAI:** platform.openai.com → API keys
2. No app: **Configurações → Inteligência artificial**, escolha o provedor, cole a chave e salve.

A chave vai para o servidor, é **criptografada** (com a `APP_ENCRYPTION_KEY`) e guardada no Supabase. Ela nunca fica no código nem no navegador; a tela mostra só os 4 últimos caracteres. Para desligar, escolha "Sem IA" ou toque em "Apagar chave".

## 10. Rodar no computador (opcional)

Só se você quiser mexer no código ou testar antes de publicar.

```bash
git clone https://github.com/parmurus1/Schedude.git jarvis
```

```bash
cd jarvis && npm install
```

```bash
cp .env.example .env.local
```

Abra o `.env.local` num editor de texto e preencha com **os mesmos valores** que você colocou na Vercel (passo 6). Esse arquivo nunca vai para o GitHub (está no `.gitignore`). Depois:

```bash
npm run dev
```

Abra http://localhost:3000. Se aparecer a tela "Falta conectar o Supabase", o `.env.local` não foi lido: confira o nome do arquivo e reinicie o `npm run dev`.

## 11. Problemas comuns

| Problema | O que fazer |
|---|---|
| Tela "Falta conectar o Supabase" | Variáveis `NEXT_PUBLIC_SUPABASE_*` ausentes. No computador: confira o `.env.local` e reinicie. Na Vercel: cadastre e faça Redeploy. |
| "E-mail ou senha não conferem" | Confira o usuário em Authentication → Users e se ele está confirmado (Auto Confirm). |
| Erro ao salvar qualquer coisa | Provavelmente as migrations não rodaram todas. Refaça o passo 3. |
| "Falta APP_ENCRYPTION_KEY" ao salvar a chave de IA | Cadastre a variável (32+ caracteres) e reinicie/Redeploy. |
| "A chave de IA foi recusada" | A chave está errada ou foi apagada no site do provedor. Cole de novo. |
| Notificação de teste não chega | Confira as variáveis VAPID na Vercel (e o Redeploy), a permissão do Android e se o app foi instalado pelo Chrome. |
| Lembretes não chegam no horário | O cron da Vercel roda só 1×/dia. Faça o passo 7. |
| Código de barras não encontrado | Nem todo produto está no Open Food Facts. Cadastre à mão: o app guarda para a próxima vez. |

## 12. Para quem vai mexer no código

**Tecnologias:** Next.js 16 (App Router) + TypeScript, Tailwind CSS v4 + componentes no estilo shadcn/ui, Supabase (Postgres + Auth + Storage, com RLS em todas as tabelas), Recharts, date-fns (fuso America/Sao_Paulo), Web Push.

**Comandos:**

```bash
npm run dev        # servidor de desenvolvimento
```

```bash
npm test           # testes das regras (progressão de treino, metas, relatório, IA…)
```

```bash
npm run typecheck  # checagem de tipos
```

```bash
npm run lint
```

```bash
npm run build      # build de produção
```

**Supabase local (opcional, precisa de Docker):** `npm run db:start` sobe um Supabase na sua máquina com as migrations aplicadas; `npm run db:reset` recria do zero; `npm run db:types` regenera `src/lib/supabase/database.types.ts` depois de mudar o banco. Use as URLs e chaves que o `db:start` mostrar no `.env.local`.

**Onde fica cada coisa:**

```
src/app/(app)/         telas (hoje, tarefas, calendario, financeiro, fisico, constancia, jarvis, relatorio, configuracoes)
src/app/api/cron/tick  o "relógio" das notificações
src/components/        componentes de interface (ui/ = base; charts/ = gráficos)
src/lib/actions/       server actions (tudo que grava no banco)
src/lib/data/          leituras do banco
src/lib/training/      gerador de treino e regra de progressão
src/lib/nutrition/     metas (com piso TDEE − 300) e Open Food Facts
src/lib/report/        relatório semanal
src/lib/ai/            camada de IA opcional (provedores, criptografia da chave)
src/lib/jarvis/        respostas calculadas e comandos sem IA
supabase/migrations/   banco versionado
docs/DECISOES.md       decisões tomadas e por quê
public/sw.js           service worker (offline e notificações)
```

**Mudanças no banco:** crie um arquivo novo em `supabase/migrations/` com número maior que o último (nunca edite um que já rodou em produção) e aplique com `npx supabase db push`.

**Créditos:** tabela de alimentos TACO (NEPA/Unicamp) e Open Food Facts (ODbL). Veja a tela Configurações → Créditos.
