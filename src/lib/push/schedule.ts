/** Janela de envio: a partir do horário escolhido, por algumas horas (para cron atrasado). */
export function inWindow(nowHHMM: string, start: string, hours: number): boolean {
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const n = toMin(nowHHMM);
  const s = toMin(start);
  return n >= s && n < s + hours * 60;
}

export function joinNames(names: string[]): string {
  const ns = names.map((n) => n.toLowerCase());
  if (ns.length <= 1) return ns[0] ?? "";
  return `${ns.slice(0, -1).join(", ")} e ${ns[ns.length - 1]}`;
}
