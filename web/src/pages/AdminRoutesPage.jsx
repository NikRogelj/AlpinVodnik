import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SignpostBig } from "lucide-react";

import { listRoutes } from "../api/routes.js";
import AdminListItem from "../components/ui/AdminListItem.jsx";
import GlassCard from "../components/ui/GlassCard.jsx";
import { ROUTE_TYPE_LABELS } from "../constants/routes.js";
import { useAuth } from "../context/AuthContext.jsx";

const FETCH_LIMIT = 200;

export default function AdminRoutesPage() {
  const { user, isLoading: isAuthLoading } = useAuth();

  const [routes, setRoutes] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    listRoutes({ limit: FETCH_LIMIT, sort_by: "name" })
      .then((page) => setRoutes(page.items))
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [user]);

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
        <SignpostBig size={22} className="text-accent" />
        <h1 className="text-2xl font-extrabold tracking-tight text-white drop-shadow-sm">
          Urejanje poti
        </h1>
      </div>
      <p className="mt-1 text-sm text-white/80">
        Klikni na pot za urejanje ali brisanje ({routes.length}).
      </p>

      <GlassCard className="mt-5 overflow-hidden">
        {isLoading && <p className="p-5 text-ink/60">Nalaganje...</p>}
        {error && <p className="p-5 text-red-700">Napaka: {error}</p>}
        {!isLoading && !error && routes.length === 0 && (
          <p className="p-5 text-ink/60">Ni poti.</p>
        )}
        {!isLoading &&
          !error &&
          routes.map((route) => (
            <AdminListItem
              key={route.id}
              to={`/routes/${route.id}`}
              title={route.name}
              subtitle={`${route.mountain_id} · ${ROUTE_TYPE_LABELS[route.route_type] || route.route_type}`}
            />
          ))}
      </GlassCard>
    </div>
  );
}
