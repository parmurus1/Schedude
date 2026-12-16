export const PRIORITIES = [
  { value: 1, label: "Alta", short: "Alta" },
  { value: 2, label: "Média", short: "Média" },
  { value: 3, label: "Baixa", short: "Baixa" },
] as const;

export const priorityLabel = (p: number) => PRIORITIES.find((x) => x.value === p)?.label ?? "Média";
