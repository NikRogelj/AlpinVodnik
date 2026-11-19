import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, Lock, Pencil } from "lucide-react";

import { deleteAccount, getUser, updatePassword, updateProfile } from "../api/users.js";
import Button from "../components/ui/Button.jsx";
import GlassCard from "../components/ui/GlassCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const inputClass =
  "mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/30 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";
const labelClass = "block text-xs font-semibold uppercase tracking-wide text-ink/60";

function Field({ label, children }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  );
}

const ROLE_LABELS = {
  uporabnik: "Uporabnik",
  admin: "Administrator",
  moderator: "Moderator",
};

export default function AdminUserDetailPage() {
  const { userId } = useParams();
  const { user: currentUser, token, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();

  const [targetUser, setTargetUser] = useState(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!currentUser || currentUser.role !== "admin") return;
    getUser(userId, token)
      .then((u) => {
        setTargetUser(u);
        setUsername(u.username);
        setEmail(u.email);
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setIsLoading(false));
  }, [currentUser, token, userId]);

  if (!isAuthLoading && (!currentUser || currentUser.role !== "admin")) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <GlassCard className="p-8 text-center">
          <p className="text-ink/80">Ta razdelek je na voljo samo administratorjem.</p>
        </GlassCard>
      </div>
    );
  }

  if (isLoading) {
    return <p className="mx-auto max-w-2xl px-4 py-10 text-white">Nalaganje...</p>;
  }

  if (loadError || !targetUser) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <GlassCard className="p-6">
          <p className="text-red-700">Napaka pri nalaganju: {loadError || "Ni podatkov."}</p>
        </GlassCard>
      </div>
    );
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    setProfileError("");
    setProfileSuccess("");
    setIsSavingProfile(true);
    try {
      const updated = await updateProfile(
        userId,
        { username: username.trim(), email: email.trim() },
        token
      );
      setTargetUser(updated);
      setProfileSuccess("Podatki so bili uspešno posodobljeni.");
    } catch (err) {
      setProfileError(err.message || "Posodobitev ni uspela.");
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (newPassword !== confirmPassword) {
      setPasswordError("Gesli se ne ujemata.");
      return;
    }

    setIsSavingPassword(true);
    try {
      await updatePassword(userId, { current_password: null, new_password: newPassword }, token);
      setPasswordSuccess("Geslo je bilo uspešno ponastavljeno.");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(err.message || "Ponastavitev gesla ni uspela.");
    } finally {
      setIsSavingPassword(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        `Si prepričan, da želiš trajno izbrisati račun "${targetUser.username}"? Tega ni mogoče razveljaviti.`
      )
    ) {
      return;
    }
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteAccount(userId, token);
      navigate("/admin/users");
    } catch (err) {
      setDeleteError(err.message || "Brisanje računa ni uspelo.");
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link
        to="/admin/users"
        className="inline-block rounded-md border border-white/60 bg-white/90 px-3 py-1.5 text-sm font-medium text-ink shadow-sm backdrop-blur-md hover:bg-white"
      >
        ← Nazaj na seznam uporabnikov
      </Link>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white drop-shadow-sm">
        {targetUser.username}
      </h1>
      <p className="mt-0.5 text-sm text-white/80">
        {ROLE_LABELS[targetUser.role] || targetUser.role} · {targetUser.email}
      </p>

      <GlassCard className="mt-6 p-8">
        <div className="flex items-center gap-2.5">
          <Pencil size={20} strokeWidth={1.75} className="text-accent" />
          <h2 className="text-xl font-bold text-ink">Uredi podatke</h2>
        </div>

        <form onSubmit={handleProfileSubmit} className="mt-6 space-y-5">
          <Field label="Uporabniško ime">
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="E-poštni naslov">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </Field>

          {profileError && (
            <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {profileError}
            </p>
          )}
          {profileSuccess && (
            <p className="rounded-lg bg-green-50 px-3.5 py-2.5 text-sm text-green-700">
              {profileSuccess}
            </p>
          )}

          <Button type="submit" variant="primary" disabled={isSavingProfile}>
            {isSavingProfile ? "Shranjevanje..." : "Shrani spremembe"}
          </Button>
        </form>
      </GlassCard>

      <GlassCard className="mt-6 p-8">
        <div className="flex items-center gap-2.5">
          <Lock size={20} strokeWidth={1.75} className="text-accent" />
          <h2 className="text-xl font-bold text-ink">Ponastavi geslo</h2>
        </div>
        <p className="mt-1.5 text-sm text-ink/55">
          Kot administrator lahko nastaviš novo geslo brez potrditve starega.
        </p>

        <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-5">
          <Field label="Novo geslo">
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Ponovi novo geslo">
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass}
            />
          </Field>

          {passwordError && (
            <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {passwordError}
            </p>
          )}
          {passwordSuccess && (
            <p className="rounded-lg bg-green-50 px-3.5 py-2.5 text-sm text-green-700">
              {passwordSuccess}
            </p>
          )}

          <Button type="submit" variant="dark" disabled={isSavingPassword}>
            {isSavingPassword ? "Shranjevanje..." : "Ponastavi geslo"}
          </Button>
        </form>
      </GlassCard>

      <div className="mt-6 rounded-2xl border border-red-200 bg-white/90 p-8 shadow-glass backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <AlertTriangle size={20} strokeWidth={1.75} className="text-red-600" />
          <h2 className="text-xl font-bold text-red-700">Nevarno območje</h2>
        </div>
        <p className="mt-2 text-sm text-ink/60">
          Izbris računa je trajen in ga ni mogoče razveljaviti.
        </p>
        {deleteError && (
          <p className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {deleteError}
          </p>
        )}
        <div className="mt-5">
          <Button variant="danger" onClick={handleDelete} disabled={isDeleting}>
            {isDeleting ? "Brisanje..." : "Izbriši račun"}
          </Button>
        </div>
      </div>
    </div>
  );
}
