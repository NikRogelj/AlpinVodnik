import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Calendar,
  Lock,
  Mail,
  Mountain,
  Pencil,
  ShieldCheck,
  User,
} from "lucide-react";

import { deleteAccount, updatePassword, updateProfile } from "../api/users.js";
import { useAuth } from "../context/AuthContext.jsx";
import Button from "../components/ui/Button.jsx";
import GlassCard from "../components/ui/GlassCard.jsx";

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

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-mist text-ink">
        <Icon size={18} strokeWidth={1.75} />
      </span>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-ink/50">{label}</p>
        <p className="mt-0.5 font-semibold text-ink">{value}</p>
      </div>
    </div>
  );
}

const ROLE_LABELS = {
  uporabnik: "Uporabnik",
  admin: "Administrator",
  moderator: "Moderator",
};

export default function ProfilePage() {
  const { user, token, isLoading, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState(user?.username || "");
  const [email, setEmail] = useState(user?.email || "");
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  // `user` se iz AuthContext naloži asinhrono (preverjanje žetona), zato polja
  // ob prvem izrisu morda še nimajo podatkov - sinhroniziramo jih, ko so na voljo.
  useEffect(() => {
    if (user) {
      setUsername(user.username);
      setEmail(user.email);
    }
  }, [user]);

  if (!isLoading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <GlassCard className="p-8 text-center">
          <p className="text-ink/80">Za ogled profila se moraš prijaviti.</p>
          <Link to="/login" className="mt-5 inline-block">
            <Button variant="primary">Prijava</Button>
          </Link>
        </GlassCard>
      </div>
    );
  }

  if (!user) return null;

  async function handleProfileSubmit(event) {
    event.preventDefault();
    setProfileError("");
    setProfileSuccess("");
    setIsSavingProfile(true);
    try {
      const updated = await updateProfile(
        user.id,
        { username: username.trim(), email: email.trim() },
        token
      );
      updateUser(updated);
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
      setPasswordError("Novi gesli se ne ujemata.");
      return;
    }

    setIsSavingPassword(true);
    try {
      const updated = await updatePassword(
        user.id,
        { current_password: currentPassword || null, new_password: newPassword },
        token
      );
      updateUser(updated);
      setPasswordSuccess("Geslo je bilo uspešno spremenjeno.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(err.message || "Sprememba gesla ni uspela.");
    } finally {
      setIsSavingPassword(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        "Si prepričan, da želiš trajno izbrisati svoj račun? Tega ni mogoče razveljaviti."
      )
    ) {
      return;
    }
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteAccount(user.id, token);
      logout();
      navigate("/");
    } catch (err) {
      setDeleteError(err.message || "Brisanje računa ni uspelo.");
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ink text-mist">
          <Mountain size={24} strokeWidth={1.75} />
        </span>
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white drop-shadow-sm">
            Moj profil
          </h1>
          <p className="mt-0.5 text-sm text-white/80">
            Upravljajte svoje podatke in nastavitve
          </p>
        </div>
      </div>

      <GlassCard className="mt-6 p-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <InfoItem icon={User} label="Uporabniško ime" value={user.username} />
          <InfoItem icon={Mail} label="E-poštni naslov" value={user.email} />
          <InfoItem
            icon={ShieldCheck}
            label="Vloga"
            value={ROLE_LABELS[user.role] || user.role}
          />
          <InfoItem
            icon={Calendar}
            label="Račun ustvarjen"
            value={
              user.created_at ? new Date(user.created_at).toLocaleDateString("sl-SI") : "—"
            }
          />
        </div>
      </GlassCard>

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
          <h2 className="text-xl font-bold text-ink">Spremeni geslo</h2>
        </div>

        <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-5">
          <Field label="Trenutno geslo">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputClass}
            />
          </Field>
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
            {isSavingPassword ? "Shranjevanje..." : "Spremeni geslo"}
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
            {isDeleting ? "Brisanje..." : "Izbriši moj račun"}
          </Button>
        </div>
      </div>
    </div>
  );
}
