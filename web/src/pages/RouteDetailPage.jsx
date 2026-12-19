import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Heart,
  Info,
  Map,
  MapPin,
  Mountain as MountainIcon,
  ParkingCircle,
  Route as RouteIcon,
  Settings,
  Star,
  TrendingUp,
} from "lucide-react";

import { fetchText } from "../api/client.js";
import {
  deleteRoute,
  getRoute,
  likeRoute,
  listLikedRoutes,
  unlikeRoute,
  verifyRoute,
} from "../api/routes.js";
import { ROUTE_TYPE_LABELS, routeDifficulty } from "../constants/routes.js";
import RouteImageGallery from "../components/RouteImageGallery.jsx";
import Button from "../components/ui/Button.jsx";
import GlassCard from "../components/ui/GlassCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function SectionTitle({ icon: Icon, children }) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon size={20} strokeWidth={1.75} className="shrink-0 text-ink" />
      <h2 className="text-xl font-bold tracking-tight text-ink">{children}</h2>
      <div className="h-px flex-1 bg-ink/15" />
    </div>
  );
}

function InfoCard({ icon: Icon, label, value }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-white/60 bg-white/70 p-3.5 shadow-sm sm:gap-3 sm:p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-white sm:h-11 sm:w-11">
        <Icon size={18} strokeWidth={1.75} className="sm:h-5 sm:w-5" />
      </div>
      <div className="min-w-0">
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink/50">{label}</dt>
        <dd className="mt-0.5 break-words text-base font-bold leading-tight text-ink sm:text-lg">{value}</dd>
      </div>
    </div>
  );
}

function MountainSilhouette() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 220 110"
      className="pointer-events-none absolute bottom-0 right-0 z-0 h-32 w-56 select-none opacity-70 sm:h-36 sm:w-64"
    >
      <path
        d="M0 110 L55 45 L85 70 L120 20 L150 55 L180 35 L220 70 L220 110 Z"
        fill="#DCEBFA"
      />
      <path d="M85 70 L120 20 L150 55 L130 62 L115 42 L95 68 Z" fill="#DCEBFA" opacity="0.7" />
    </svg>
  );
}

export default function RouteDetailPage() {
  const { routeId } = useParams();
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [route, setRoute] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [fullDescription, setFullDescription] = useState("");
  const [isDescriptionLoading, setIsDescriptionLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isTogglingLike, setIsTogglingLike] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    setError("");
    getRoute(routeId)
      .then((data) => {
        setRoute(data);
        setLikeCount(data.like_count || 0);
      })
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [routeId]);

  useEffect(() => {
    if (!user) {
      setIsLiked(false);
      return;
    }
    listLikedRoutes(token)
      .then((liked) => setIsLiked(liked.some((r) => r.id === routeId)))
      .catch(() => setIsLiked(false));
  }, [user, token, routeId]);

  useEffect(() => {
    if (!route?.route_description_url) return;
    setIsDescriptionLoading(true);
    setFullDescription("");
    fetchText(route.route_description_url)
      .then(setFullDescription)
      .catch(() => setFullDescription(""))
      .finally(() => setIsDescriptionLoading(false));
  }, [route?.route_description_url]);

  if (isLoading) {
    return <p className="mx-auto max-w-4xl px-4 py-8 text-white">Nalaganje...</p>;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Link
          to="/routes"
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/60 bg-white/80 px-3.5 py-2 text-sm font-medium text-ink shadow-sm backdrop-blur-md transition hover:bg-white"
        >
          ← Nazaj na seznam poti
        </Link>
        <p className="mt-6 rounded-lg bg-red-100/75 px-4 py-3 text-[#991B1B]">
          Napaka pri nalaganju podatkov: {error}
        </p>
      </div>
    );
  }

  if (!route) return null;

  const isOwner = user && user.id === route.created_by;
  const isAdmin = user && user.role === "admin";
  const canEdit = isOwner || isAdmin;
  const canDelete = isAdmin || (isOwner && !route.verified);
  const canConfirm = isAdmin && !route.verified;

  async function handleToggleLike() {
    if (!user || isTogglingLike) return;
    setIsTogglingLike(true);
    try {
      if (isLiked) {
        await unlikeRoute(route.id, token);
        setIsLiked(false);
        setLikeCount((c) => Math.max(0, c - 1));
      } else {
        await likeRoute(route.id, token);
        setIsLiked(true);
        setLikeCount((c) => c + 1);
      }
    } catch {
      // Tiho prezremo - stanje všečka ni kritično za delovanje strani.
    } finally {
      setIsTogglingLike(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Si prepričan, da želiš izbrisati pot "${route.name}"? Tega ni mogoče razveljaviti.`)) {
      return;
    }
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteRoute(route.id, token);
      navigate(`/mountains/${route.mountain_id}`);
    } catch (err) {
      setDeleteError(err.message || "Brisanje ni uspelo.");
      setIsDeleting(false);
    }
  }

  async function handleVerify() {
    setIsVerifying(true);
    setVerifyError("");
    try {
      const updated = await verifyRoute(route.id, token);
      setRoute(updated);
    } catch (err) {
      setVerifyError(err.message || "Potrditev ni uspela.");
    } finally {
      setIsVerifying(false);
    }
  }

  const difficulty = routeDifficulty(route);
  const isSkiRoute = route.route_type === "ski_mountainering";
  const mandatoryEquipment = route.equipment.filter((e) => e.is_mandatory);
  const optionalEquipment = route.equipment.filter((e) => !e.is_mandatory);
  const hasParkingCoords =
    route.parking_latitude !== null &&
    route.parking_latitude !== undefined &&
    route.parking_longitude !== null &&
    route.parking_longitude !== undefined;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link
        to={`/mountains/${route.mountain_id}`}
        className="inline-flex items-center gap-1.5 rounded-lg border border-white/60 bg-white/80 px-3.5 py-2 text-sm font-medium text-ink shadow-sm backdrop-blur-md transition hover:bg-white"
      >
        ← Nazaj na goro
      </Link>

      <GlassCard className="mt-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">{route.name}</h1>
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full bg-mist px-3 py-1 text-sm font-medium text-ink">
              {ROUTE_TYPE_LABELS[route.route_type] || route.route_type}
            </span>
            <button
              type="button"
              onClick={handleToggleLike}
              disabled={!user || isTogglingLike}
              title={user ? (isLiked ? "Odstrani iz priljubljenih" : "Dodaj med priljubljene") : "Prijavi se za všečkanje"}
              className="flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3 py-1 text-sm font-medium text-ink transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Heart
                size={16}
                strokeWidth={1.75}
                className={isLiked ? "fill-red-500 text-red-500" : "text-ink/50"}
              />
              {likeCount}
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          {route.requires_winter_gear && (
            <p className="inline-block rounded-md bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
              Zahteva zimsko opremo
            </p>
          )}
          {!route.verified && (canEdit || canConfirm) && (
            <p className="inline-block rounded-md bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
              Čaka na potrditev
            </p>
          )}
        </div>

        {(canEdit || canDelete || canConfirm) && (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {canConfirm && (
              <Button variant="primary" onClick={handleVerify} disabled={isVerifying}>
                {isVerifying ? "Potrjevanje..." : "Potrdi pot"}
              </Button>
            )}
            {canEdit && (
              <Link
                to={`/routes/${route.id}/edit`}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-ink/15 bg-white px-4 py-2.5 text-sm font-medium text-ink transition duration-150 ease-out hover:-translate-y-0.5 hover:bg-mist/60"
              >
                Uredi pot
              </Link>
            )}
            {canDelete && (
              <Button variant="danger" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? "Brisanje..." : "Izbriši pot"}
              </Button>
            )}
          </div>
        )}
        {deleteError && (
          <p className="mt-3 rounded-lg bg-red-100/75 px-3.5 py-2.5 text-sm text-[#991B1B]">
            {deleteError}
          </p>
        )}
        {verifyError && (
          <p className="mt-3 rounded-lg bg-red-100/75 px-3.5 py-2.5 text-sm text-[#991B1B]">
            {verifyError}
          </p>
        )}

        <RouteImageGallery images={route.images} altFallback={route.name} />

        <dl className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <InfoCard icon={MountainIcon} label="Ocena" value={difficulty} />
          <InfoCard icon={TrendingUp} label="Vzpon smeri" value={`${route.route_elevation_gain_m} m`} />
          <InfoCard icon={Clock} label="Čas smeri" value={`${route.estimated_time_min} min`} />
          {isSkiRoute && <InfoCard icon={TrendingUp} label="Povp. naklon" value={route.avarge_slope} />}
          {isSkiRoute && <InfoCard icon={TrendingUp} label="Max. naklon" value={route.max_slope} />}
        </dl>

        <section className="mt-10">
          <SectionTitle icon={MapPin}>Dostop</SectionTitle>
          <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <InfoCard
              icon={MapPin}
              label="Vzpon dostopa"
              value={route.approach_elevation_gain_m ? `${route.approach_elevation_gain_m} m` : null}
            />
            <InfoCard
              icon={Clock}
              label="Čas dostopa"
              value={route.approach_estimated_time ? `${route.approach_estimated_time} min` : null}
            />
            <InfoCard
              icon={RouteIcon}
              label="Dolžina dostopa"
              value={route.approach_length_km ? `${route.approach_length_km} km` : null}
            />
            <InfoCard icon={ParkingCircle} label="Parkirišče" value={route.parking_approach} />
          </dl>
          {route.approach_description && (
            <div className="mt-4 flex gap-3 rounded-xl border border-blue-200/80 bg-[#DCEBFA]/75 p-4">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-white">
                <Info size={15} strokeWidth={2} />
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink/80">
                {route.approach_description}
              </p>
            </div>
          )}
          {hasParkingCoords && (
            <a
              href={`https://www.openstreetmap.org/?mlat=${route.parking_latitude}&mlon=${route.parking_longitude}#map=15/${route.parking_latitude}/${route.parking_longitude}`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent underline-offset-2 hover:underline"
            >
              <Map size={15} strokeWidth={1.75} />
              Prikaži parkirišče na zemljevidu →
            </a>
          )}
        </section>

        {route.equipment.length > 0 && (
          <section className="mt-10">
            <SectionTitle icon={Settings}>Priporočena oprema</SectionTitle>
            <div className="mt-4 grid gap-6 md:grid-cols-2">
              {mandatoryEquipment.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle size={15} strokeWidth={2} className="text-red-600" />
                    <h3 className="text-sm font-semibold text-red-700">Obvezna</h3>
                  </div>
                  <ul className="mt-2.5 space-y-2">
                    {mandatoryEquipment.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center gap-2.5 rounded-xl bg-red-100/75 px-4 py-2.5 text-sm font-medium text-[#991B1B]"
                      >
                        <CheckCircle2 size={16} strokeWidth={2} className="shrink-0 text-[#DC2626]" />
                        {item.equipment_name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {optionalEquipment.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5">
                    <Star size={15} strokeWidth={2} className="text-accent" />
                    <h3 className="text-sm font-semibold text-ink">Priporočljiva</h3>
                  </div>
                  <ul className="mt-2.5 space-y-2">
                    {optionalEquipment.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center gap-2.5 rounded-xl bg-[#DCEBFA]/80 px-4 py-2.5 text-sm font-medium text-ink"
                      >
                        <CheckCircle2 size={16} strokeWidth={2} className="shrink-0 text-accent" />
                        {item.equipment_name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {route.route_description_url && (
          <section className="mt-10">
            <SectionTitle icon={FileText}>Celoten opis smeri</SectionTitle>
            <div className="relative mt-4 overflow-hidden rounded-2xl border border-white bg-white/95 p-6 shadow-sm">
              <div className="relative z-10">
                {isDescriptionLoading && <p className="text-ink/50">Nalaganje opisa...</p>}
                {!isDescriptionLoading && fullDescription && (
                  <p className="whitespace-pre-line leading-relaxed text-ink/80">{fullDescription}</p>
                )}
                {!isDescriptionLoading && !fullDescription && (
                  <p className="text-ink/50">Opisa trenutno ni mogoče prikazati.</p>
                )}
              </div>
              <MountainSilhouette />
            </div>
          </section>
        )}
      </GlassCard>
    </div>
  );
}
