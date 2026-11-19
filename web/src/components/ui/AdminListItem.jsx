import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

// Vrstica v admin seznamih (poti/uporabniki) - klik vodi do urejanja/brisanja.
export default function AdminListItem({ to, title, subtitle, badge, badgeClassName }) {
  return (
    <Link
      to={to}
      className="flex items-center justify-between gap-4 border-b border-ink/10 px-5 py-4 transition last:border-b-0 hover:bg-mist/40"
    >
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink">{title}</p>
        {subtitle && <p className="truncate text-sm text-ink/55">{subtitle}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {badge && (
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badgeClassName || "bg-mist text-ink"}`}
          >
            {badge}
          </span>
        )}
        <ChevronRight size={18} className="text-ink/30" />
      </div>
    </Link>
  );
}
