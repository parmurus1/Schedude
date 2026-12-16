/**
 * Texto do relatório semanal, 100% determinístico (sem IA), com números reais.
 * Tom construtivo: SEMPRE começa pelo que funcionou e sugere UMA coisa para melhorar.
 * Nunca fala de peso; calorias aparecem só como média vs faixa, sem julgamento.
 */
import type { WeeklyData } from "./types.ts";

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
const n1 = (v: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(v);
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

const TIPS: [RegExp, string][] = [
  [/leitura|ler/i, "deixar o livro em cima do travesseiro e ler 10 páginas antes de pegar o celular"],
  [/dormir|sono/i, "colocar um alarme de “hora de desligar” 30 min antes do horário de dormir"],
  [/treino/i, "deixar a roupa de treino separada e marcar o horário no calendário"],
  [/fruta|verdura/i, "pedir para deixarem uma fruta à vista na cozinha — ou levar uma no lanche"],
  [/cama/i, "arrumar a cama logo que levantar, antes de olhar o celular"],
  [/dente/i, "deixar a escova num lugar que você veja ao entrar no banheiro"],
  [/banho/i, "encaixar o banho logo depois do treino ou num horário fixo"],
];

function tipFor(name: string): string {
  return TIPS.find(([re]) => re.test(name))?.[1] ?? "ligar esse hábito a algo que você já faz todo dia (depois de X, faço Y)";
}

export type Narrative = { headline: string; worked: string[]; numbers: string[]; next: string };

export function buildNarrative(d: WeeklyData): Narrative {
  const worked: { score: number; text: string }[] = [];
  const habitReq = d.habits.reduce((a, h) => a + h.required, 0);
  const habitDone = d.habits.reduce((a, h) => a + Math.min(h.done, h.required), 0);

  // ---- O que funcionou (pontua e escolhe os melhores) ----
  const perfect = d.habits.filter((h) => h.required >= 3 && h.done >= h.required);
  if (perfect.length) worked.push({ score: 90 + perfect.length, text: `${perfect.length === 1 ? `${perfect[0].name} foi` : `${perfect.map((h) => h.name).join(", ")} foram`} 100% nos dias combinados.` });
  if (d.training.planned > 0 && d.training.done >= d.training.planned) worked.push({ score: 95, text: `Todos os ${d.training.done} treinos planejados foram feitos.` });
  else if (d.training.done > 0) worked.push({ score: 60 + d.training.done, text: `${d.training.done} ${d.training.done === 1 ? "treino feito" : "treinos feitos"} — cada um conta.` });
  if (d.training.changes.length) worked.push({ score: 92, text: `O treino subiu de nível: ${d.training.changes.slice(0, 2).join("; ")}.` });
  const better = d.training.exercises.filter((e) => e.prevBest != null && e.best > e.prevBest);
  if (better.length) worked.push({ score: 85, text: `Mais força em ${better.slice(0, 2).map((e) => `${e.name.split(" (")[0].toLowerCase()} (${e.prevBest} → ${e.best}${e.unit === "seconds" ? " s" : ""})`).join(" e ")}.` });
  if (d.tasks.done > 0) worked.push({ score: 40 + Math.min(30, d.tasks.done * 3), text: `${d.tasks.done} ${d.tasks.done === 1 ? "tarefa concluída" : "tarefas concluídas"}.` });
  if (d.wins.done > 0) worked.push({ score: 50 + d.wins.done, text: `${d.wins.done} ${d.wins.done === 1 ? "vitória do dia cumprida" : "vitórias do dia cumpridas"}.` });
  if (habitReq > 0 && pct(habitDone, habitReq) >= 70) worked.push({ score: 80, text: `Constância dos hábitos em ${pct(habitDone, habitReq)}%.` });
  if (d.journal.avgSleep != null && d.journal.avgSleep >= 8) worked.push({ score: 70, text: `Sono médio de ${n1(d.journal.avgSleep)} h — ótimo para recuperar.` });
  const saved = d.money.income > 0 && d.money.spent < d.money.income;
  if (saved) worked.push({ score: 55, text: `Entrou ${brl(d.money.income)} e saiu ${brl(d.money.spent)}: sobrou dinheiro na semana.` });
  worked.sort((a, b) => b.score - a.score);
  const top = worked.slice(0, 3).map((w) => w.text);
  if (!top.length) top.push("Você abriu o relatório — olhar para a própria semana já é o primeiro passo.");

  // ---- Números ----
  const numbers: string[] = [];
  if (habitReq > 0) numbers.push(`Hábitos: ${habitDone} de ${habitReq} dias combinados (${pct(habitDone, habitReq)}%).`);
  numbers.push(`Tarefas: ${d.tasks.done} concluídas, ${d.tasks.created} criadas.`);
  if (d.training.planned > 0 || d.training.done > 0) numbers.push(`Treinos: ${d.training.done} de ${d.training.planned} planejados.`);
  if (d.nutrition.daysLogged > 0 && d.nutrition.avgProtein != null) {
    const pr = d.nutrition.proteinRange;
    numbers.push(
      `Comida anotada em ${d.nutrition.daysLogged} ${d.nutrition.daysLogged === 1 ? "dia" : "dias"}: média de ${Math.round(d.nutrition.avgKcal ?? 0)} kcal e ${Math.round(d.nutrition.avgProtein)} g de proteína${pr ? ` (faixa de proteína ${pr[0]}–${pr[1]} g)` : ""}.`,
    );
  }
  const topCat = d.money.byCategory.find((c) => c.name !== "Sem categoria");
  numbers.push(`Gastos: ${brl(d.money.spent)}${topCat ? `, mais em ${topCat.name.toLowerCase()} (${brl(topCat.value)})` : ""}.`);
  if (d.journal.entries > 0) {
    const parts = [d.journal.avgSleep != null ? `sono ${n1(d.journal.avgSleep)} h` : null, d.journal.avgEnergy != null ? `energia ${n1(d.journal.avgEnergy)}/5` : null, d.journal.avgMood != null ? `humor ${n1(d.journal.avgMood)}/5` : null].filter(Boolean);
    if (parts.length) numbers.push(`Diário: ${parts.join(", ")}.`);
  }

  // ---- Uma coisa para melhorar (só uma, como sugestão) ----
  let next: string;
  const weakest = d.habits.filter((h) => h.required >= 2).sort((a, b) => a.done / a.required - b.done / b.required)[0];
  if (d.training.planned > 0 && d.training.done < d.training.planned && d.training.done / d.training.planned < 0.67) {
    next = `Para a próxima semana: ${d.training.done} de ${d.training.planned} treinos. Que tal escolher agora os horários no calendário? Treino curto feito vale mais que treino perfeito adiado.`;
  } else if (weakest && weakest.done / weakest.required < 0.6) {
    next = `Para a próxima semana: ${weakest.name} ficou em ${weakest.done} de ${weakest.required} dias. Uma ideia: ${tipFor(weakest.name)}.`;
  } else if (d.journal.avgSleep != null && d.journal.avgSleep < 7.5) {
    next = `Para a próxima semana: o sono ficou em ${n1(d.journal.avgSleep)} h em média. Na sua idade, 8–10 h fazem diferença em humor, treino e foco — tente adiantar 30 minutos.`;
  } else if (d.nutrition.daysLogged > 0 && d.nutrition.avgProtein != null && d.nutrition.proteinRange && d.nutrition.avgProtein < d.nutrition.proteinRange[0] * 0.85) {
    next = `Para a próxima semana: a proteína ficou abaixo da faixa nos dias anotados. Um ovo a mais no café ou um copo de leite no lanche já ajudam — sem mudar o que é servido em casa.`;
  } else if (d.tasks.created > d.tasks.done + 5) {
    next = `Para a próxima semana: entraram mais tarefas do que saíram. Vale escolher 3 que importam de verdade e deixar o resto para depois sem culpa.`;
  } else if (weakest && weakest.done < weakest.required) {
    next = `Para a próxima semana: ${weakest.name} pode subir um pouco (${weakest.done} de ${weakest.required}). Uma ideia: ${tipFor(weakest.name)}.`;
  } else {
    next = "Para a próxima semana: manter o ritmo. Se quiser um desafio, escolha um hábito e suba um degrau pequeno.";
  }

  const headline = d.partial ? "Semana em andamento" : habitReq > 0 && pct(habitDone, habitReq) >= 80 ? "Semana consistente" : "Semana registrada";
  return { headline, worked: top, numbers, next };
}

/** Texto curto da notificação de domingo (sem peso, sem calorias). */
export function pushSummary(d: WeeklyData): string {
  const habitReq = d.habits.reduce((a, h) => a + h.required, 0);
  const habitDone = d.habits.reduce((a, h) => a + Math.min(h.done, h.required), 0);
  const bits = [habitReq ? `hábitos ${pct(habitDone, habitReq)}%` : null, `${d.training.done} ${d.training.done === 1 ? "treino" : "treinos"}`, `${d.tasks.done} tarefas feitas`].filter(Boolean);
  return `Seu relatório da semana está pronto: ${bits.join(", ")}.`;
}
