// Temno-prosojna ("dark glass") naslovna pasica za vrh strani - nad fotografijo
// v ozadju. Namenjena ponovni uporabi na vseh straneh (Vse poti, Moj profil,
// Administracija ...), da imajo enoten videz.
export default function PageHero({ icon: Icon, badge, title, subtitle, actions }) {
  return (
    <div className="rounded-2xl border border-white/20 bg-ink/40 p-6 shadow-glass backdrop-blur-md sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          {Icon && (
            <>
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                <Icon size={28} strokeWidth={1.5} />
              </span>
              <div className="hidden h-12 w-px bg-white/20 sm:block" />
            </>
          )}
          <div>
            {badge && (
              <span className="inline-block rounded-full bg-mist px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-ink">
                {badge}
              </span>
            )}
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {title}
            </h1>
            {subtitle && <p className="mt-1 text-sm text-white/80">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
