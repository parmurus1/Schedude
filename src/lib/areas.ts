import {
  CalendarDays,
  CheckSquare,
  Dumbbell,
  Flame,
  type LucideIcon,
  MessageSquareText,
  PiggyBank,
  ScrollText,
  Settings,
  Sun,
} from "lucide-react";

export type AreaKey =
  | "hoje"
  | "tarefas"
  | "calendario"
  | "financeiro"
  | "fisico"
  | "constancia"
  | "jarvis"
  | "relatorio"
  | "configuracoes";

export type Area = {
  key: AreaKey;
  label: string;
  short: string;
  href: string;
  icon: LucideIcon;
  /** cor da "linha" (variável CSS) */
  color: string;
};

export const AREAS: Area[] = [
  { key: "hoje", label: "Hoje", short: "Hoje", href: "/hoje", icon: Sun, color: "var(--line-hoje)" },
  { key: "tarefas", label: "Tarefas", short: "Tarefas", href: "/tarefas", icon: CheckSquare, color: "var(--line-tarefas)" },
  { key: "calendario", label: "Calendário", short: "Agenda", href: "/calendario", icon: CalendarDays, color: "var(--line-calendario)" },
  { key: "financeiro", label: "Financeiro", short: "Grana", href: "/financeiro", icon: PiggyBank, color: "var(--line-financeiro)" },
  { key: "fisico", label: "Físico", short: "Físico", href: "/fisico", icon: Dumbbell, color: "var(--line-fisico)" },
  { key: "constancia", label: "Constância", short: "Hábitos", href: "/constancia", icon: Flame, color: "var(--line-constancia)" },
  { key: "jarvis", label: "Jarvis", short: "Jarvis", href: "/jarvis", icon: MessageSquareText, color: "var(--line-jarvis)" },
  { key: "relatorio", label: "Relatório semanal", short: "Relatório", href: "/relatorio", icon: ScrollText, color: "var(--line-relatorio)" },
  { key: "configuracoes", label: "Configurações", short: "Ajustes", href: "/configuracoes", icon: Settings, color: "var(--muted-foreground)" },
];

export const areaByKey = Object.fromEntries(AREAS.map((a) => [a.key, a])) as Record<AreaKey, Area>;

/** As 4 abas fixas da barra inferior no celular; o resto fica em "Mais". */
export const MOBILE_PRIMARY: AreaKey[] = ["hoje", "tarefas", "fisico", "financeiro"];
