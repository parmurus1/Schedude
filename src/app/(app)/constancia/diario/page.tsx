import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { requireUser } from "@/lib/auth/session";
import { cap, fmtLongDay } from "@/lib/dates";

export const metadata: Metadata = { title: "Diário" };

export default async function DiarioPage() {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("journal_entries").select("*").order("date", { ascending: false }).limit(60);
  const entries = data ?? [];
  return (
    <>
      <PageHeader area="constancia" title="Diário" subtitle="Últimos 60 registros" />
      <Link href="/constancia" className="mb-4 inline-block text-sm text-muted-foreground underline">← Constância</Link>
      {entries.length === 0 ? <p className="text-muted-foreground">Ainda não há registros. O diário de hoje fica na aba Constância.</p> : null}
      <ol className="grid gap-3">
        {entries.map((e) => (
          <li key={e.id} className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-bold">{cap(fmtLongDay(e.date))}</h2>
              <p className="tabular text-xs text-muted-foreground">
                {e.mood ? `humor ${e.mood}/5` : null}
                {e.energy ? ` · energia ${e.energy}/5` : null}
                {e.sleep_hours != null ? ` · ${String(e.sleep_hours).replace(".", ",")} h de sono` : null}
              </p>
            </div>
            {e.text ? <p className="mt-2 whitespace-pre-wrap leading-relaxed">{e.text}</p> : null}
          </li>
        ))}
      </ol>
    </>
  );
}
