import type { Metadata } from "next";
import { DeleteMeasurementButton, MeasurementForm } from "@/components/fisico/measurement-form";
import { SectionTitle } from "@/components/shell/page-header";
import { addDaysISO, cap, fmtShortDay, todayISO } from "@/lib/dates";
import { getMeasurements, signedUrls } from "@/lib/data/physical";
import { num } from "@/lib/format";

export const metadata: Metadata = { title: "Medidas" };

export default async function MedidasPage() {
  const today = todayISO();
  const rows = await getMeasurements();
  const urls = await signedUrls("progress-photos", rows.map((r) => r.photo_path ?? "").filter(Boolean));
  const lastPhoto = rows.find((r) => r.photo_path)?.date ?? null;
  const nextPhoto = lastPhoto ? addDaysISO(lastPhoto, 14) : null;

  return (
    <>
      <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
        Tudo aqui é opcional. Uma foto e as medidas a cada 2 semanas mostram a recomposição melhor do que a balança: dá para ganhar músculo e perder gordura com o peso parado.
        {nextPhoto ? (nextPhoto <= today ? " Já faz 2 semanas desde a última foto, se quiser tirar outra." : ` Próxima foto sugerida: ${fmtShortDay(nextPhoto)}.`) : ""}
      </p>
      <MeasurementForm today={today} />
      <p className="mt-2 text-xs text-muted-foreground">Dica para fotos comparáveis: mesmo lugar, mesma luz, de manhã, frente e lado. As fotos ficam privadas na sua conta.</p>

      <SectionTitle color="var(--line-fisico)">Histórico</SectionTitle>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">Nenhum registro ainda.</p>
      ) : (
        <ul className="grid gap-2">
          {rows.map((r) => {
            const parts = [
              r.waist_cm ? `cintura ${num(Number(r.waist_cm))}` : null,
              r.chest_cm ? `peito ${num(Number(r.chest_cm))}` : null,
              r.arm_cm ? `braço ${num(Number(r.arm_cm))}` : null,
              r.thigh_cm ? `coxa ${num(Number(r.thigh_cm))}` : null,
            ].filter(Boolean);
            const url = r.photo_path ? urls.get(r.photo_path) : null;
            return (
              <li key={r.id} className="flex items-start gap-3 rounded-xl border bg-card p-3">
                {url ? (
                  <a href={url} target="_blank" rel="noreferrer" className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Foto de progresso de ${fmtShortDay(r.date)}`} className="size-16 rounded-md object-cover" />
                  </a>
                ) : null}
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold">{cap(fmtShortDay(r.date))}</p>
                  {parts.length ? <p className="tabular text-muted-foreground">{parts.join(" · ")} cm</p> : null}
                  {r.weight_kg ? <p className="tabular text-muted-foreground">peso {num(Number(r.weight_kg))} kg</p> : null}
                  {r.notes ? <p className="mt-1">{r.notes}</p> : null}
                </div>
                <DeleteMeasurementButton id={r.id} />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
