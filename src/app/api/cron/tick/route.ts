import { NextResponse, type NextRequest } from "next/server";
import { addDaysISO, fmt, nowSP, todayISO, weekdayOf } from "@/lib/dates";
import { isRequiredOn } from "@/lib/habits/schedule";
import { estimateMinutes } from "@/lib/training/generator";
import { sendToUser, type PushKind, type PushPayload } from "@/lib/push/server";
import { inWindow, joinNames } from "@/lib/push/schedule";
import { mondayOf, storeWeeklyReport } from "@/lib/report/collect";
import { pushSummary } from "@/lib/report/narrative";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Relógio do Jarvis. Chamado periodicamente (Supabase Cron a cada 15 min, ou o cron diário da Vercel).
 * Idempotente: cada aviso é registrado em notification_log e nunca sai duas vezes.
 * Tipos de aviso: hábitos pendentes, treino do dia, contas, relatório de domingo.
 * NUNCA avisa sobre peso ou calorias.
 */
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const db = createAdminClient();
  const today = todayISO();
  const now = nowSP();
  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const wd = weekdayOf(today);
  const sent: string[] = [];

  const { data: users } = await db.from("profiles").select("user_id");
  for (const { user_id: uid } of users ?? []) {
    const { data: s } = await db.from("notification_settings").select("*").eq("user_id", uid).maybeSingle();
    const st = s ?? { habits_enabled: true, habits_time: "20:30", training_enabled: true, training_time: "17:00", bills_enabled: true, weekly_report_enabled: true };

    /** Registra antes de enviar: se já existe, não envia de novo. */
    const once = async (kind: PushKind, ref: string, payload: PushPayload) => {
      const { error } = await db.from("notification_log").insert({ user_id: uid, kind, ref });
      if (error) return; // já enviado
      await sendToUser(db, uid, payload);
      sent.push(`${kind}:${ref}`);
    };

    // Hábitos pendentes de hoje
    if (st.habits_enabled && inWindow(hhmm, st.habits_time.slice(0, 5), 3)) {
      const [{ data: habits }, { data: logs }] = await Promise.all([
        db.from("habits").select("id,name,required_weekdays,weekend_rest").eq("user_id", uid).is("archived_at", null),
        db.from("habit_logs").select("habit_id").eq("user_id", uid).eq("date", today),
      ]);
      const done = new Set((logs ?? []).map((l) => l.habit_id));
      const pending = (habits ?? []).filter((h) => isRequiredOn(h, today) && !done.has(h.id));
      if (pending.length) {
        await once("habits", today, {
          title: pending.length === 1 ? "Falta 1 hábito hoje" : `Faltam ${pending.length} hábitos hoje`,
          body: `Ainda dá tempo: ${joinNames(pending.slice(0, 4).map((h) => h.name))}. Um já conta.`,
          url: "/hoje",
          tag: "habitos",
        });
      }
    }

    // Treino do dia
    if (st.training_enabled && inWindow(hhmm, st.training_time.slice(0, 5), 4)) {
      const { data: plan } = await db.from("training_plans").select("id,weekdays,next_day_label").eq("user_id", uid).eq("active", true).maybeSingle();
      if (plan?.weekdays.includes(wd)) {
        const [{ data: doneToday }, { data: items }] = await Promise.all([
          db.from("workout_sessions").select("id").eq("user_id", uid).eq("date", today).not("finished_at", "is", null).limit(1),
          db.from("plan_exercises").select("sets,target_max,rest_seconds,exercise_slug").eq("plan_id", plan.id).eq("day_label", plan.next_day_label),
        ]);
        if (!doneToday?.length) {
          await once("training", today, {
            title: `Hoje tem treino ${plan.next_day_label}`,
            body: `Cerca de ${estimateMinutes(items ?? [])} minutos, em casa. Que tal agora?`,
            url: "/fisico",
            tag: "treino",
          });
        }
      }
    }

    // Contas a vencer (a partir das 9h)
    if (st.bills_enabled && hhmm >= "09:00") {
      const { data: bills } = await db.from("fin_bills").select("*").eq("user_id", uid).is("paid_at", null).lte("due_date", addDaysISO(today, 30));
      for (const b of bills ?? []) {
        const warnFrom = addDaysISO(b.due_date, -b.remind_days_before);
        if (today < warnFrom) continue;
        const stage = today >= b.due_date ? "dia" : "aviso";
        if (today > addDaysISO(b.due_date, 3)) continue; // não insiste depois de 3 dias
        const amount = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(b.amount));
        await once("bill", `${b.id}:${b.due_date}:${stage}`, {
          title: stage === "dia" ? `${b.name}: vence hoje` : `${b.name} vence ${fmt(b.due_date, "dd/MM")}`,
          body: `${amount}. Quando pagar, é só tocar em "Paguei".`,
          url: "/financeiro/contas",
          tag: `conta-${b.id}`,
        });
      }
    }

    // Relatório de domingo à noite
    if (wd === 0 && hhmm >= "20:00") {
      const week = mondayOf(today);
      const { data: exists } = await db.from("notification_log").select("id").eq("user_id", uid).eq("kind", "report").eq("ref", week).maybeSingle();
      if (!exists) {
        const data = await storeWeeklyReport(db, uid, week, today);
        if (st.weekly_report_enabled) await once("report", week, { title: "Relatório da semana", body: pushSummary(data), url: `/relatorio?w=${week}`, tag: "relatorio" });
        else await db.from("notification_log").insert({ user_id: uid, kind: "report", ref: week });
      }
    }
  }

  return NextResponse.json({ ok: true, at: `${today} ${hhmm}`, sent });
}
