import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, Mountain as MountainIcon } from "lucide-react";

import {
  createMountain,
  deleteMountain,
  getMountain,
  setMountainImage,
  updateMountain,
} from "../api/mountains.js";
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

const EMPTY_FORM = {
  name: "",
  elevation_m: "",
  mountain_group: "",
};

export default function AdminMountainFormPage() {
  const { mountainId } = useParams();
  const isEditMode = Boolean(mountainId);
  const { user, token, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [existingImageUrl, setExistingImageUrl] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [isLoading, setIsLoading] = useState(isEditMode);
  const [loadError, setLoadError] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [imageWarning, setImageWarning] = useState("");

  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    if (!isEditMode) return;
    getMountain(mountainId)
      .then((mountain) => {
        setForm({
          name: mountain.name,
          elevation_m: String(mountain.elevation_m),
          mountain_group: mountain.mountain_group || "",
        });
        setExistingImageUrl(mountain.image_url || null);
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setIsLoading(false));
  }, [isEditMode, mountainId]);

  if (!isAuthLoading && (!user || user.role !== "admin")) {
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

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <GlassCard className="p-6">
          <p className="text-red-700">Napaka pri nalaganju: {loadError}</p>
        </GlassCard>
      </div>
    );
  }

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaveError("");
    setImageWarning("");
    setIsSaving(true);

    const payload = {
      name: form.name.trim(),
      elevation_m: Number(form.elevation_m),
      mountain_group: form.mountain_group.trim() || null,
    };

    try {
      const mountain = isEditMode
        ? await updateMountain(mountainId, payload, token)
        : await createMountain(payload, token);

      if (imageFile) {
        try {
          await setMountainImage(mountain.id, imageFile, token);
        } catch (err) {
          setImageWarning(`Gora je bila shranjena, a slika ni bila naložena: ${err.message}`);
          setIsSaving(false);
          return;
        }
      }

      navigate("/admin/mountains");
    } catch (err) {
      setSaveError(err.message || "Shranjevanje ni uspelo.");
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(`Si prepričan, da želiš izbrisati goro "${form.name}"? Tega ni mogoče razveljaviti.`)
    ) {
      return;
    }
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteMountain(mountainId, token);
      navigate("/admin/mountains");
    } catch (err) {
      setDeleteError(err.message || "Brisanje ni uspelo.");
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link
        to="/admin/mountains"
        className="inline-block rounded-md border border-white/60 bg-white/90 px-3 py-1.5 text-sm font-medium text-ink shadow-sm backdrop-blur-md hover:bg-white"
      >
        ← Nazaj na seznam gora
      </Link>

      <GlassCard className="mt-4 p-8">
        <div className="flex items-center gap-2.5">
          <MountainIcon size={22} className="text-accent" />
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            {isEditMode ? "Uredi goro" : "Dodaj novo goro"}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <Field label="Ime gore">
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Nadmorska višina [m]">
            <input
              type="number"
              min="0"
              required
              value={form.elevation_m}
              onChange={(e) => set("elevation_m", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Gorska skupina">
            <input
              type="text"
              value={form.mountain_group}
              onChange={(e) => set("mountain_group", e.target.value)}
              placeholder="npr. Julijske Alpe"
              className={inputClass}
            />
          </Field>

          <Field label={isEditMode ? "Nova slika gore (neobvezno)" : "Slika gore (neobvezno)"}>
            {existingImageUrl && !imageFile && (
              <img
                src={existingImageUrl}
                alt={form.name}
                className="mb-2 h-32 w-full rounded-lg object-cover"
              />
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="mt-1 block w-full text-sm text-ink/70"
            />
            {isEditMode && existingImageUrl && !imageFile && (
              <p className="mt-1 text-xs text-ink/40">
                Gora že ima sliko. Izberi datoteko, da jo zamenjaš.
              </p>
            )}
          </Field>

          {saveError && (
            <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{saveError}</p>
          )}
          {imageWarning && (
            <p className="rounded-lg bg-amber-50 px-3.5 py-2.5 text-sm text-amber-700">
              {imageWarning}
            </p>
          )}

          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? "Shranjevanje..." : isEditMode ? "Shrani spremembe" : "Dodaj goro"}
          </Button>
        </form>
      </GlassCard>

      {isEditMode && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-white/90 p-8 shadow-glass backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={20} strokeWidth={1.75} className="text-red-600" />
            <h2 className="text-xl font-bold text-red-700">Nevarno območje</h2>
          </div>
          <p className="mt-2 text-sm text-ink/60">
            Gore ni mogoče izbrisati, dokler ima nanjo vezane poti - najprej jih je treba
            odstraniti ali premakniti na drugo goro.
          </p>
          {deleteError && (
            <p className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {deleteError}
            </p>
          )}
          <div className="mt-5">
            <Button variant="danger" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? "Brisanje..." : "Izbriši goro"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
