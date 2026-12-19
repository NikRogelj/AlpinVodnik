import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Mountain as MountainIcon, Plus } from "lucide-react";

import { listMountains } from "../api/mountains.js";
import AdminListItem from "../components/ui/AdminListItem.jsx";
import Button from "../components/ui/Button.jsx";
import GlassCard from "../components/ui/GlassCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function AdminMountainsPage() {
  const { user, isLoading: isAuthLoading } = useAuth();

  const [mountains, setMountains] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    listMountains()
      .then(setMountains)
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

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MountainIcon size={22} className="text-accent" />
          <h1 className="text-2xl font-extrabold tracking-tight text-white drop-shadow-sm">
            Gore
          </h1>
        </div>
        <Link to="/admin/mountains/new">
          <Button variant="primary">
            <Plus size={16} strokeWidth={2} />
            Dodaj goro
          </Button>
        </Link>
      </div>
      <p className="mt-1 text-sm text-white/80">
        Klikni na goro za urejanje ali brisanje ({mountains.length}).
      </p>

      <GlassCard className="mt-5 overflow-hidden">
        {isLoading && <p className="p-5 text-ink/60">Nalaganje...</p>}
        {error && <p className="p-5 text-red-700">Napaka: {error}</p>}
        {!isLoading && !error && mountains.length === 0 && (
          <p className="p-5 text-ink/60">Ni gora.</p>
        )}
        {!isLoading &&
          !error &&
          mountains.map((mountain) => (
            <AdminListItem
              key={mountain.id}
              to={`/admin/mountains/${mountain.id}/edit`}
              title={mountain.name}
              subtitle={mountain.mountain_group || undefined}
              badge={`${mountain.elevation_m} m`}
            />
          ))}
      </GlassCard>
    </div>
  );
}
