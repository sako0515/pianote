export default function Header() {
  return (
    <header className="mb-6 flex flex-col gap-4 md:mb-8">
      <div className="flex items-center gap-3">
        <span className="flex items-end gap-1" aria-hidden>
          <span className="h-4 w-1.5 rounded-full bg-logo" />
          <span className="h-6 w-1.5 rounded-full bg-logo" />
          <span className="h-5 w-1.5 rounded-full bg-logo" />
        </span>
        <span className="text-2xl font-medium text-fg">Pianote</span>
      </div>
      <h1 className="text-2xl font-medium text-fg md:text-3xl">おかえりなさい</h1>
    </header>
  );
}
