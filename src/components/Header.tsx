export default function Header() {
  return (
    <header className="mb-6 flex items-center gap-3 md:mb-8">
      <span className="flex items-end gap-1" aria-hidden>
        <span className="h-4 w-1.5 rounded-full bg-logo" />
        <span className="h-6 w-1.5 rounded-full bg-logo" />
        <span className="h-5 w-1.5 rounded-full bg-logo" />
      </span>
      <h1 className="text-2xl font-medium text-fg">Pianote</h1>
    </header>
  );
}
