export function AppPage({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto grid w-full max-w-[1000px] grid-cols-[minmax(0,1fr)] content-start gap-3 px-3 pb-16 sm:gap-4 sm:px-6">
      {children}
    </main>
  );
}
