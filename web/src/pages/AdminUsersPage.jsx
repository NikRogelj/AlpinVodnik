import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users } from "lucide-react";

import { listUsers } from "../api/users.js";
import AdminListItem from "../components/ui/AdminListItem.jsx";
import GlassCard from "../components/ui/GlassCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const ROLE_LABELS = {
  uporabnik: "Uporabnik",
  admin: "Administrator",
  moderator: "Moderator",
};

export default function AdminUsersPage() {
  const { user, token, isLoading: isAuthLoading } = useAuth();

  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    listUsers(token)
      .then(setUsers)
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
        <Users size={22} className="text-accent" />
        <h1 className="text-2xl font-extrabold tracking-tight text-white drop-shadow-sm">
          Uporabniki
        </h1>
      </div>
      <p className="mt-1 text-sm text-white/80">
        Klikni na uporabnika za urejanje, ponastavitev gesla ali izbris ({users.length}).
      </p>

      <GlassCard className="mt-5 overflow-hidden">
        {isLoading && <p className="p-5 text-ink/60">Nalaganje...</p>}
        {error && <p className="p-5 text-red-700">Napaka: {error}</p>}
        {!isLoading && !error && users.length === 0 && (
          <p className="p-5 text-ink/60">Ni uporabnikov.</p>
        )}
        {!isLoading &&
          !error &&
          users.map((u) => (
            <AdminListItem
              key={u.id}
              to={`/admin/users/${u.id}`}
              title={u.username}
              subtitle={u.email}
              badge={ROLE_LABELS[u.role] || u.role}
              badgeClassName={u.role === "admin" ? "bg-accent/10 text-accent" : undefined}
            />
          ))}
      </GlassCard>
    </div>
  );
}
