import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";

import { listUnverifiedRoutes } from "../api/routes.js";
import AdminListItem from "../components/ui/AdminListItem.jsx";
import GlassCard from "../components/ui/GlassCard.jsx";
import { ROUTE_TYPE_LABELS } from "../constants/routes.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function AdminUnverifiedRoutesPage() {
  const { user, token, isLoading: isAuthLoading } = useAuth();

  const [routes, setRoutes] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    listUnverifiedRoutes(token)
      .then(setRoutes)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [user, token]);

  if (!isAuthLoading && (!user || user.role !== "admin")) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <GlassCard className="p-8 text-center">
          <p className="text-ink/80">Ta razdelek je na voljo samo administratorjem.</p>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link
        to="/admin"
        className="inline-block rounded-md border border-white/60 bg-white/90 px-3 py-1.5 text-sm font-medium text-ink shadow-sm backdrop-blur-md hover:bg-white"
      >
        ← Nazaj na administracijo
      </Link>

      <div className="mt-4 flex items-center gap-2.5">
        <CheckCircle2 size={22} className="text-accent" />
        <h1 className="text-2xl font-extrabold tracking-tight text-white drop-shadow-sm">
          Potrditve poti
        </h1>
      </div>
      <p className="mt-1 text-sm text-white/80">
        Nove ali urejene poti čakajo na tvojo potrditev, preden postanejo javno vidne.
      </p>

      <GlassCard className="mt-5 overflow-hidden">
        {isLoading && <p className="p-5 text-ink/60">Nalaganje...</p>}
        {error && <p className="p-5 text-red-700">Napaka: {error}</p>}
        {!isLoading && !error && routes.length === 0 && (
          <p className="p-5 text-ink/60">Trenutno ni poti, ki čakajo na potrditev.</p>
        )}
        {!isLoading &&
          !error &&
          routes.map((route) => (
            <AdminListItem
              key={route.id}
              to={`/routes/${route.id}`}
              title={route.name}
              subtitle={`${route.mountain_id} · ${ROUTE_TYPE_LABELS[route.route_type] || route.route_type}`}
              badge="Čaka na potrditev"
              badgeClassName="bg-amber-50 text-amber-700"
            />
          ))}
      </GlassCard>
    </div>
  );
}
