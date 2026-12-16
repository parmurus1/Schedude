"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Bell, BellOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { deletePushSubscription, saveNotificationSettings, savePushSubscription, sendTestPush } from "@/lib/actions/push";
import type { ActionResult } from "@/lib/data/types";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function keyToBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type Status = "loading" | "unsupported" | "denied" | "off" | "on";

async function getRegistration() {
  const existing = await navigator.serviceWorker.getRegistration("/");
  return existing ?? (await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }));
}

export function PushToggle() {
  const [status, setStatus] = useState<Status>("loading");
  const [pending, start] = useTransition();

  useEffect(() => {
    let alive = true;
    (async () => {
      let s: Status;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) s = "unsupported";
      else if (Notification.permission === "denied") s = "denied";
      else {
        const reg = await navigator.serviceWorker.getRegistration("/");
        const sub = await reg?.pushManager.getSubscription();
        s = sub ? "on" : "off";
      }
      if (alive) setStatus(s);
    })();
    return () => {
      alive = false;
    };
  }, []);

  function enable() {
    start(async () => {
      if (!VAPID) return void toast.error("Faltam as chaves VAPID (veja o README, passo das notificações).");
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setStatus(perm === "denied" ? "denied" : "off");
        return;
      }
      try {
        const reg = await getRegistration();
        await navigator.serviceWorker.ready;
        const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(VAPID) }));
        const r = await savePushSubscription(sub.toJSON(), navigator.userAgent);
        if (r.ok) {
          setStatus("on");
          toast.success(r.message);
        } else toast.error(r.error);
      } catch {
        toast.error("O navegador não deixou ativar. No Android, instale o app na tela inicial e tente de novo.");
      }
    });
  }

  function disable() {
    start(async () => {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await deletePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setStatus("off");
      toast.success("Notificações desativadas neste aparelho.");
    });
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        {status === "on" ? (
          <>
            <span className="flex items-center gap-2 text-sm font-semibold text-positive">
              <Bell className="size-4" aria-hidden /> Ativas neste aparelho
            </span>
            <Button size="sm" variant="secondary" disabled={pending} onClick={() => start(async () => { const r = await sendTestPush(); if (r.ok) toast.success(r.message); else toast.error(r.error); })}>
              Enviar teste
            </Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={disable}>
              <BellOff /> Desativar
            </Button>
          </>
        ) : status === "off" ? (
          <Button disabled={pending} onClick={enable}>
            {pending ? <Loader2 className="animate-spin" /> : <Bell />} Ativar notificações neste aparelho
          </Button>
        ) : status === "denied" ? (
          <p className="text-sm text-muted-foreground">As notificações estão bloqueadas para este site. Libere em: configurações do Chrome → Notificações → este site.</p>
        ) : status === "unsupported" ? (
          <p className="text-sm text-muted-foreground">Este navegador não suporta notificações. No Android, use o Chrome e instale o app na tela inicial.</p>
        ) : (
          <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Carregando" />
        )}
      </div>
    </div>
  );
}

type Settings = { habits_enabled: boolean; habits_time: string; training_enabled: boolean; training_time: string; bills_enabled: boolean; weekly_report_enabled: boolean };

export function NotificationSettingsForm({ s }: { s: Settings }) {
  const [, action, pending] = useActionState<ActionResult | null, FormData>(async (prev, fd) => {
    const r = await saveNotificationSettings(prev, fd);
    if (r.ok) toast.success(r.message);
    else toast.error(r.error);
    return r;
  }, null);
  return (
    <form action={action} className="grid gap-3">
      <div className="divide-y rounded-lg border bg-card">
        <Row name="habits_enabled" label="Hábitos do dia" hint="Só se ainda faltar algum hábito combinado." checked={s.habits_enabled} time={{ name: "habits_time", value: s.habits_time }} />
        <Row name="training_enabled" label="Dia de treino" hint="Só nos dias de treino, se ainda não treinou." checked={s.training_enabled} time={{ name: "training_time", value: s.training_time }} />
        <Row name="bills_enabled" label="Contas a vencer" hint="Nos dias de aviso de cada conta e no vencimento." checked={s.bills_enabled} />
        <Row name="weekly_report_enabled" label="Relatório de domingo" hint="Domingo à noite, quando a semana fecha." checked={s.weekly_report_enabled} />
      </div>
      <p className="text-xs text-muted-foreground">O Jarvis nunca manda notificação sobre peso ou calorias.</p>
      <Button type="submit" variant="secondary" disabled={pending} className="justify-self-start">
        {pending ? <Loader2 className="animate-spin" /> : null}Salvar preferências
      </Button>
    </form>
  );
}

function Row({ name, label, hint, checked, time }: { name: string; label: string; hint: string; checked: boolean; time?: { name: string; value: string } }) {
  return (
    <div className="flex min-h-16 items-center gap-3 px-4 py-2">
      <div className="min-w-0 flex-1">
        <label htmlFor={`n-${name}`} className="font-semibold">{label}</label>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      {time ? <Input type="time" name={time.name} defaultValue={time.value.slice(0, 5)} aria-label={`Horário: ${label}`} className="tabular h-10 w-28" /> : null}
      <Switch id={`n-${name}`} name={name} defaultChecked={checked} />
    </div>
  );
}
