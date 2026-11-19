import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { listMountains } from "../api/mountains.js";
import {
  addRouteImages,
  createRoute,
  getRoute,
  setRouteThumbnail,
  updateRoute,
} from "../api/routes.js";
import {
  ALL_GRADE_FIELDS,
  GRADE_FIELD_BY_TYPE,
  ROUTE_TYPE_LABELS,
  ROUTE_TYPES,
} from "../constants/routes.js";
import { useAuth } from "../context/AuthContext.jsx";
import MapPicker from "../components/MapPicker.jsx";

const EMPTY_FORM = {
  name: "",
  mountain_id: "",
  route_type: "summer_climbing",
  climbing_difficulty: "",
  winter_grade: "",
  ice_climbing_grade: "",
  ski_grade: "",
  avarge_slope: "",
  max_slope: "",
  requires_winter_gear: false,
  route_elevation_gain_m: "",
  estimated_time_min: "",
  description: "",
  parking_approach: "",
  parking_latitude: "",
  parking_longitude: "",
  approach_elevation_gain_m: "",
  approach_estimated_time: "",
  approach_length_km: "",
  approach_description: "",
};

const inputClass =
  "mt-1 w-full rounded-md border border-alpine-200 px-3 py-2 text-sm focus:border-alpine-500 focus:outline-none";
const labelClass = "block text-sm font-medium text-alpine-700";

function Field({ label, children, required }) {
  return (
    <div>
      <label className={labelClass}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

function normalizeSlope(value) {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  return trimmed.endsWith("°") ? trimmed : `${trimmed}°`;
}

function stripDegree(value) {
  if (!value) return "";
  return String(value).replace("°", "");
}

function buildPayload(form, equipment) {
  const payload = {
    name: form.name.trim(),
    mountain_id: form.mountain_id,
    route_type: form.route_type,
    requires_winter_gear: form.requires_winter_gear,
    route_elevation_gain_m: Number(form.route_elevation_gain_m),
    estimated_time_min: Number(form.estimated_time_min),
    description: form.description.trim(),
    parking_approach: form.parking_approach.trim() || null,
    parking_latitude: form.parking_latitude === "" ? null : Number(form.parking_latitude),
    parking_longitude: form.parking_longitude === "" ? null : Number(form.parking_longitude),
    approach_elevation_gain_m:
      form.approach_elevation_gain_m === "" ? null : Number(form.approach_elevation_gain_m),
    approach_estimated_time:
      form.approach_estimated_time === "" ? null : Number(form.approach_estimated_time),
    approach_length_km: form.approach_length_km === "" ? null : Number(form.approach_length_km),
    approach_description: form.approach_description.trim(),
    equipment: equipment
      .filter((item) => item.equipment_name.trim())
      .map((item) => ({
        equipment_name: item.equipment_name.trim(),
        is_mandatory: item.is_mandatory,
      })),
  };

  for (const field of ALL_GRADE_FIELDS) {
    payload[field] = null;
  }

  if (form.route_type === "ski_mountainering") {
    payload.ski_grade = form.ski_grade || null;
    payload.avarge_slope = normalizeSlope(form.avarge_slope);
    payload.max_slope = normalizeSlope(form.max_slope);
  } else {
    const { field } = GRADE_FIELD_BY_TYPE[form.route_type];
    payload[field] = form[field] || null;
  }

  return payload;
}

export default function RouteFormPage() {
  const { routeId } = useParams();
  const isEditMode = Boolean(routeId);
  const { user, token, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();

  const [mountains, setMountains] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [equipment, setEquipment] = useState([]);
  const [hasExistingThumbnail, setHasExistingThumbnail] = useState(false);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState([]);

  const [isLoading, setIsLoading] = useState(isEditMode);
  const [loadError, setLoadError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [imageWarning, setImageWarning] = useState("");

  useEffect(() => {
    listMountains().then(setMountains).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEditMode) return;
    setIsLoading(true);
    getRoute(routeId)
      .then((route) => {
        setForm({
          name: route.name,
          mountain_id: route.mountain_id,
          route_type: route.route_type,
          climbing_difficulty: route.climbing_difficulty || "",
          winter_grade: route.winter_grade || "",
          ice_climbing_grade: route.ice_climbing_grade || "",
          ski_grade: route.ski_grade || "",
          avarge_slope: stripDegree(route.avarge_slope),
          max_slope: stripDegree(route.max_slope),
          requires_winter_gear: Boolean(route.requires_winter_gear),
          route_elevation_gain_m: String(route.route_elevation_gain_m),
          estimated_time_min: String(route.estimated_time_min),
          description: "",
          parking_approach: route.parking_approach || "",
          parking_latitude: route.parking_latitude ?? "",
          parking_longitude: route.parking_longitude ?? "",
          approach_elevation_gain_m: route.approach_elevation_gain_m ?? "",
          approach_estimated_time: route.approach_estimated_time ?? "",
          approach_length_km: route.approach_length_km ?? "",
          approach_description: route.approach_description || "",
        });
        setHasExistingThumbnail(route.images.some((img) => img.order_number === 0));
        setEquipment(
          route.equipment.map((item) => ({
            equipment_name: item.equipment_name,
            is_mandatory: item.is_mandatory ?? true,
          }))
        );
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setIsLoading(false));
  }, [isEditMode, routeId]);

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function addEquipmentRow() {
    setEquipment((prev) => [...prev, { equipment_name: "", is_mandatory: true }]);
  }

  function updateEquipmentRow(index, field, value) {
    setEquipment((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  }

  function removeEquipmentRow(index) {
    setEquipment((prev) => prev.filter((_, i) => i !== index));
  }

  if (!isAuthLoading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-xl bg-white p-6 text-center shadow-sm">
          <p className="text-alpine-700">
            Za dodajanje ali urejanje poti se moraš najprej prijaviti.
          </p>
          <Link
            to="/login"
            className="mt-4 inline-block rounded-md bg-alpine-700 px-4 py-2 font-medium text-white hover:bg-alpine-600"
          >
            Prijava
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <p className="mx-auto max-w-3xl px-4 py-8 text-alpine-500">Nalaganje...</p>;
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
          Napaka pri nalaganju podatkov: {loadError}
        </p>
      </div>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");
    setImageWarning("");
    setIsSubmitting(true);

    try {
      const payload = buildPayload(form, equipment);
      const route = isEditMode
        ? await updateRoute(routeId, payload, token)
        : await createRoute(payload, token);

      const warnings = [];

      if (thumbnailFile) {
        try {
          await setRouteThumbnail(route.id, thumbnailFile, null, token);
        } catch (err) {
          warnings.push(`Naslovna slika ni bila naložena: ${err.message}`);
        }
      }

      if (galleryFiles.length > 0) {
        if (!thumbnailFile && !hasExistingThumbnail) {
          warnings.push(
            "Dodatne slike niso bile naložene: najprej je treba naložiti naslovno sliko."
          );
        } else {
          try {
            await addRouteImages(route.id, galleryFiles, null, token);
          } catch (err) {
            warnings.push(`Dodatne slike niso bile naložene: ${err.message}`);
          }
        }
      }

      if (warnings.length > 0) {
        setImageWarning(warnings.join(" "));
        setIsSubmitting(false);
        return;
      }

      navigate(`/routes/${route.id}`);
    } catch (err) {
      setSubmitError(err.message || "Shranjevanje ni uspelo.");
      setIsSubmitting(false);
    }
  }

  const gradeInfo = GRADE_FIELD_BY_TYPE[form.route_type];
  const isSki = form.route_type === "ski_mountainering";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link
        to={isEditMode ? `/routes/${routeId}` : "/routes"}
        className="inline-block rounded-md border border-alpine-100 bg-white px-3 py-1.5 text-sm font-medium text-alpine-600 shadow-sm hover:bg-alpine-50"
      >
        ← Nazaj
      </Link>

      <div className="mt-4 rounded-xl bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-extrabold tracking-tight text-alpine-900">
          {isEditMode ? "Uredi pot" : "Dodaj novo pot"}
        </h1>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <Field label="Ime poti" required>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Gora" required>
            <select
              required
              value={form.mountain_id}
              onChange={(e) => set("mountain_id", e.target.value)}
              className={inputClass}
            >
              <option value="">Izberi goro</option>
              {mountains.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Vrsta smeri" required>
            <select
              required
              value={form.route_type}
              onChange={(e) => set("route_type", e.target.value)}
              className={inputClass}
            >
              {ROUTE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {ROUTE_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </Field>

          {!isSki && (
            <Field label={gradeInfo.label} required>
              <select
                required
                value={form[gradeInfo.field]}
                onChange={(e) => set(gradeInfo.field, e.target.value)}
                className={inputClass}
              >
                <option value="">Izberi oceno</option>
                {gradeInfo.scale.map((grade) => (
                  <option key={grade} value={grade}>
                    {grade}
                  </option>
                ))}
              </select>
            </Field>
          )}

          {isSki && (
            <>
              <Field label={gradeInfo.label} required>
                <select
                  required
                  value={form.ski_grade}
                  onChange={(e) => set("ski_grade", e.target.value)}
                  className={inputClass}
                >
                  <option value="">Izberi oceno</option>
                  {gradeInfo.scale.map((grade) => (
                    <option key={grade} value={grade}>
                      {grade}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Povprečni naklon [°]" required>
                  <input
                    type="number"
                    min="0"
                    max="90"
                    step="0.1"
                    required
                    value={form.avarge_slope}
                    onChange={(e) => set("avarge_slope", e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Maksimalni naklon [°]" required>
                  <input
                    type="number"
                    min="0"
                    max="90"
                    step="0.1"
                    required
                    value={form.max_slope}
                    onChange={(e) => set("max_slope", e.target.value)}
                    className={inputClass}
                  />
                </Field>
              </div>
            </>
          )}

          <label className="flex items-center gap-2 text-sm text-alpine-700">
            <input
              type="checkbox"
              checked={form.requires_winter_gear}
              onChange={(e) => set("requires_winter_gear", e.target.checked)}
              className="rounded border-alpine-300"
            />
            Zahteva zimsko opremo
          </label>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Višinska razlika smeri [m]" required>
              <input
                type="number"
                min="0"
                required
                value={form.route_elevation_gain_m}
                onChange={(e) => set("route_elevation_gain_m", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Predviden čas smeri [min]" required>
              <input
                type="number"
                min="0"
                required
                value={form.estimated_time_min}
                onChange={(e) => set("estimated_time_min", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Opis smeri" required>
            <textarea
              required
              rows={5}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder={
                isEditMode
                  ? "Vnesi celoten opis smeri (zamenja obstoječega)."
                  : "Podroben opis poteka smeri, ključnih mest ipd."
              }
              className={inputClass}
            />
          </Field>

          <h2 className="pt-2 text-lg font-semibold text-alpine-800">Dostop</h2>

          <Field label="Parkirišče">
            <input
              type="text"
              value={form.parking_approach}
              onChange={(e) => set("parking_approach", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Lokacija parkirišča na zemljevidu">
            <MapPicker
              latitude={form.parking_latitude === "" ? null : form.parking_latitude}
              longitude={form.parking_longitude === "" ? null : form.parking_longitude}
              onChange={(lat, lng) => {
                set("parking_latitude", lat);
                set("parking_longitude", lng);
              }}
            />
          </Field>

          <div className="grid grid-cols-3 gap-4">
            <Field label="Vzpon dostopa [m]">
              <input
                type="number"
                min="0"
                value={form.approach_elevation_gain_m}
                onChange={(e) => set("approach_elevation_gain_m", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Čas dostopa [min]">
              <input
                type="number"
                min="0"
                value={form.approach_estimated_time}
                onChange={(e) => set("approach_estimated_time", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Dolžina dostopa [km]">
              <input
                type="number"
                min="0"
                step="0.1"
                value={form.approach_length_km}
                onChange={(e) => set("approach_length_km", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Opis dostopa" required>
            <textarea
              required
              rows={3}
              value={form.approach_description}
              onChange={(e) => set("approach_description", e.target.value)}
              className={inputClass}
            />
          </Field>

          <h2 className="pt-2 text-lg font-semibold text-alpine-800">Oprema</h2>

          <div className="space-y-2">
            {equipment.map((item, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="text"
                  value={item.equipment_name}
                  onChange={(e) => updateEquipmentRow(index, "equipment_name", e.target.value)}
                  placeholder="npr. Čelada"
                  className={`${inputClass} mt-0 flex-1`}
                />
                <label className="flex shrink-0 items-center gap-1.5 text-sm text-alpine-600">
                  <input
                    type="checkbox"
                    checked={item.is_mandatory}
                    onChange={(e) => updateEquipmentRow(index, "is_mandatory", e.target.checked)}
                    className="rounded border-alpine-300"
                  />
                  Obvezna
                </label>
                <button
                  type="button"
                  onClick={() => removeEquipmentRow(index)}
                  aria-label="Odstrani opremo"
                  className="shrink-0 rounded-md px-2 py-1 text-alpine-400 hover:bg-red-50 hover:text-red-600"
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addEquipmentRow}
              className="rounded-md border border-alpine-200 px-3 py-1.5 text-sm font-medium text-alpine-600 hover:bg-alpine-50"
            >
              + Dodaj opremo
            </button>
          </div>

          <h2 className="pt-2 text-lg font-semibold text-alpine-800">Slike</h2>

          <Field label={isEditMode ? "Nova naslovna slika (neobvezno)" : "Naslovna slika"}>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
              className="mt-1 block w-full text-sm text-alpine-600"
            />
            {isEditMode && hasExistingThumbnail && !thumbnailFile && (
              <p className="mt-1 text-xs text-alpine-400">
                Pot že ima naslovno sliko. Izberi datoteko, da jo zamenjaš.
              </p>
            )}
          </Field>

          <Field label="Dodatne slike (neobvezno, lahko izbereš več)">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => setGalleryFiles(Array.from(e.target.files || []))}
              className="mt-1 block w-full text-sm text-alpine-600"
            />
          </Field>

          {submitError && (
            <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{submitError}</p>
          )}
          {imageWarning && (
            <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-700">
              Pot je bila shranjena, a: {imageWarning}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-md bg-alpine-700 px-4 py-2 font-medium text-white hover:bg-alpine-600 disabled:opacity-60"
          >
            {isSubmitting ? "Shranjevanje..." : isEditMode ? "Shrani spremembe" : "Dodaj pot"}
          </button>
        </form>
      </div>
    </div>
  );
}
