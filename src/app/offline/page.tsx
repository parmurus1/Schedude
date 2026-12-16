export default function OfflinePage() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <span aria-hidden className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-signal text-xl font-black text-signal-foreground">J</span>
        <h1 className="text-xl font-extrabold">Sem conexão agora</h1>
        <p className="mt-2 text-muted-foreground">O Jarvis precisa de internet para buscar seus dados. Assim que voltar, é só recarregar.</p>
      </div>
    </main>
  );
}
