/** Accessible FAQ list built on <details>: works without JavaScript and is fully crawlable. */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-navy-700 rounded-[var(--radius-card)] bg-navy-850 ring-1 ring-navy-700">
      {items.map((f) => (
        <details key={f.q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-display text-base font-semibold text-white">
            <h3 className="text-left">{f.q}</h3>
            <span
              aria-hidden
              className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-navy-700 text-lime-400 transition-transform group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="mt-3 max-w-3xl leading-relaxed text-mist-300">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
