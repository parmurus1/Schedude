import { TZDate } from "@date-fns/tz";
import { addDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

/** Todo o app pensa em horário de Brasília. */
export const TZ = "America/Sao_Paulo";

/** Agora, no fuso de São Paulo. */
export function nowSP(): TZDate {
  return new TZDate(Date.now(), TZ);
}

/** Data ISO (yyyy-MM-dd) de um instante, no fuso de São Paulo. */
export function toISODate(d: Date | number = Date.now()): string {
  return format(new TZDate(typeof d === "number" ? d : d.getTime(), TZ), "yyyy-MM-dd");
}

/** "Hoje" em São Paulo, como yyyy-MM-dd. */
export function todayISO(): string {
  return toISODate(Date.now());
}

/**
 * Converte yyyy-MM-dd em Date "de calendário" (meia-noite local, sem fuso).
 * Use para aritmética de dias (addDays, getDay etc.) — o resultado volta com dateToISO.
 */
export function isoToDate(iso: string): Date {
  return parseISO(iso);
}

export function dateToISO(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

export function addDaysISO(iso: string, n: number): string {
  return dateToISO(addDays(isoToDate(iso), n));
}

/** 0 = domingo … 6 = sábado */
export function weekdayOf(iso: string): number {
  return isoToDate(iso).getDay();
}

export function fmt(iso: string, pattern: string): string {
  return format(isoToDate(iso), pattern, { locale: ptBR });
}

/** "terça-feira, 16 de dezembro" */
export function fmtLongDay(iso: string): string {
  return fmt(iso, "EEEE, d 'de' MMMM");
}

/** Só a primeira letra maiúscula: "quarta-feira, 16 de dezembro" → "Quarta-feira, 16 de dezembro" */
export function cap(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/** "16 dez" */
export function fmtShortDay(iso: string): string {
  return fmt(iso, "d MMM");
}

/** Hora "HH:mm" de um timestamp, no fuso de SP. */
export function fmtTime(ts: string | Date): string {
  const d = typeof ts === "string" ? new Date(ts) : ts;
  return format(new TZDate(d.getTime(), TZ), "HH:mm");
}

/** Monta um timestamptz ISO a partir de data + hora locais de SP. */
export function spDateTimeToISO(dateISO: string, time: string): string {
  const [y, m, d] = dateISO.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new TZDate(y, m - 1, d, hh, mm, 0, TZ).toISOString();
}

/** Saudação conforme a hora em SP. */
export function greeting(): string {
  const h = nowSP().getHours();
  if (h < 5) return "Boa madrugada";
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

export const WEEKDAYS_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"] as const;
export const WEEKDAYS_LETTER = ["D", "S", "T", "Q", "Q", "S", "S"] as const;
