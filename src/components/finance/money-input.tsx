import { Input } from "@/components/ui/input";

export function MoneyInput(props: React.ComponentProps<typeof Input>) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">R$</span>
      <Input inputMode="decimal" autoComplete="off" placeholder="0,00" {...props} className="tabular pl-10 text-lg font-semibold" />
    </div>
  );
}
