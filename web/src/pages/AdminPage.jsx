import { Link } from "react-router-dom";
import { CheckCircle2, Mountain, ShieldAlert, SignpostBig, Users } from "lucide-react";

import GlassCard from "../components/ui/GlassCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const SECTIONS = [
  {
    to: "/admin/unverified",
    icon: CheckCircle2,
    title: "Potrditve poti",
    description: "Preglej in potrdi novo dodane ali urejene poti drugih uporabnikov.",
  },
  {
    to: "/admin/routes",
    icon: SignpostBig,
    title: "Urejanje poti",
    description: "Seznam vseh poti - uredi ali izbriši katerokoli pot.",
  },
  {
    to: "/admin/mountains",
    icon: Mountain,
    title: "Gore",
    description: "Dodaj novo goro ali uredi/izbriši obstoječo.",
  },
  {
    to: "/admin/users",
    icon: Users,
    title: "Uporabniki",
    description: "Seznam vseh uporabnikov - uredi podatke, ponastavi geslo ali izbriši račun.",
  },
];

export default function AdminPage() {
  const { user, isLoading } = useAuth();

  if (!isLoading && (!user || user.role !== "admin")) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <GlassCard className="p-8 text-center">
          <p className="text-ink/80">Ta razdelek je na voljo samo administratorjem.</p>
        </GlassCard>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ink text-mist">
          <ShieldAlert size={24} strokeWidth={1.75} />
        </span>
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white drop-shadow-sm">
            Administracija
          </h1>
          <p className="mt-0.5 text-sm text-white/80">Upravljanje poti, gora in uporabnikov</p>
        </div>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {SECTIONS.map(({ to, icon: Icon, title, description }) => (
          <Link key={to} to={to} className="group block">
            <GlassCard className="h-full p-6 transition hover:-translate-y-1 hover:shadow-[0_16px_40px_-12px_rgba(16,42,67,0.35)]">
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-mist text-ink transition group-hover:bg-accent group-hover:text-white">
                <Icon size={22} strokeWidth={1.75} />
              </span>
              <h2 className="mt-4 text-lg font-bold text-ink">{title}</h2>
              <p className="mt-1.5 text-sm text-ink/60">{description}</p>
            </GlassCard>
          </Link>
        ))}
      </div>
    </div>
  );
}
