import { router, Stack, useLocalSearchParams } from "expo-router";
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
  type LucideIcon,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Linking, StyleSheet, Text, View } from "react-native";

import { fetchText } from "../../../api/client";
import {
  deleteRoute,
  getRoute,
  likeRoute,
  listLikedRoutes,
  unlikeRoute,
  verifyRoute,
} from "../../../api/routes";
import RouteImageGallery from "../../../components/RouteImageGallery";
import Button from "../../../components/ui/Button";
import GlassCard from "../../../components/ui/GlassCard";
import Notice from "../../../components/ui/Notice";
import Screen from "../../../components/ui/Screen";
import { ROUTE_TYPE_LABELS, routeDifficulty } from "../../../constants/routes";
import { useAuth } from "../../../context/AuthContext";
import { colors, radius } from "../../../theme";
import type { RouteDetail } from "../../../types/api";
import { useLoad } from "../../../utils/useLoad";

function SectionTitle({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <View style={styles.sectionTitle}>
      <Icon size={20} strokeWidth={1.75} color={colors.ink} />
      <Text style={styles.sectionTitleText}>{children}</Text>
      <View style={styles.sectionLine} />
    </View>
  );
}

function InfoCard({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number | null | undefined;
}) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <View style={styles.infoCard}>
      <View style={styles.infoIcon}>
        <Icon size={18} strokeWidth={1.75} color={colors.white} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{String(value)}</Text>
      </View>
    </View>
  );
}

export default function RouteDetailScreen() {
  const { routeId } = useLocalSearchParams<{ routeId: string }>();
  const { user, token } = useAuth();

  const { data: route, setData: setRoute, error, isLoading } = useLoad<RouteDetail>(
    () => getRoute(routeId),
    [routeId],
    { refetchOnFocus: true }
  );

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
    if (route) setLikeCount(route.like_count || 0);
  }, [route]);

  useEffect(() => {
    if (!user || !token) {
      setIsLiked(false);
      return;
    }
    listLikedRoutes(token)
      .then((liked) => setIsLiked(liked.some((r) => r.id === routeId)))
      .catch(() => setIsLiked(false));
  }, [user, token, routeId]);

  const descriptionUrl = route?.route_description_url;
  useEffect(() => {
    if (!descriptionUrl) return;
    let cancelled = false;
    setIsDescriptionLoading(true);
    setFullDescription("");
    fetchText(descriptionUrl)
      .then((text) => {
        if (!cancelled) setFullDescription(text);
      })
      .catch(() => {
        if (!cancelled) setFullDescription("");
      })
      .finally(() => {
        if (!cancelled) setIsDescriptionLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [descriptionUrl]);

  if (isLoading && !route) {
    return (
      <Screen scroll>
        <ActivityIndicator color={colors.white} />
      </Screen>
    );
  }

  if (error && !route) {
    return (
      <Screen scroll>
        <Notice>{`Napaka pri nalaganju podatkov: ${error}`}</Notice>
        <Button title="← Nazaj na seznam poti" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  if (!route) return null;

  const isOwner = Boolean(user && user.id === route.created_by);
  const isAdmin = Boolean(user && user.role === "admin");
  const canEdit = isOwner || isAdmin;
  const canDelete = isAdmin || (isOwner && !route.verified);
  const canConfirm = isAdmin && !route.verified;

  async function handleToggleLike() {
    if (!user || !token || !route || isTogglingLike) return;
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

  function handleDelete() {
    if (!route || !token) return;
    const current = route;
    const authToken = token;
    Alert.alert(
      "Izbris poti",
      `Si prepričan, da želiš izbrisati pot "${current.name}"? Tega ni mogoče razveljaviti.`,
      [
        { text: "Prekliči", style: "cancel" },
        {
          text: "Izbriši",
          style: "destructive",
          onPress: async () => {
            setIsDeleting(true);
            setDeleteError("");
            try {
              await deleteRoute(current.id, authToken);
              router.replace(`/mountain/${current.mountain_id}` as never);
            } catch (err) {
              setDeleteError(err instanceof Error ? err.message : "Brisanje ni uspelo.");
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  }

  async function handleVerify() {
    if (!route || !token) return;
    setIsVerifying(true);
    setVerifyError("");
    try {
      const updated = await verifyRoute(route.id, token);
      setRoute(updated);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : "Potrditev ni uspela.");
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
    <Screen scroll>
      <Stack.Screen options={{ title: route.name }} />

      <GlassCard style={styles.card}>
        <Text style={styles.title}>{route.name}</Text>

        <View style={styles.badgesRow}>
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>{ROUTE_TYPE_LABELS[route.route_type] || route.route_type}</Text>
          </View>
          <Button
            title={String(likeCount)}
            variant="secondary"
            disabled={!user || isTogglingLike}
            onPress={handleToggleLike}
            style={styles.likeButton}
            icon={
              <Heart
                size={16}
                strokeWidth={1.75}
                color={isLiked ? colors.red500 : colors.inkAlpha(0.5)}
                fill={isLiked ? colors.red500 : "transparent"}
              />
            }
          />
        </View>
        {!user && <Text style={styles.hint}>Prijavi se za všečkanje poti.</Text>}

        <View style={styles.flags}>
          {route.requires_winter_gear && <Text style={styles.flag}>Zahteva zimsko opremo</Text>}
          {!route.verified && (canEdit || canConfirm) && <Text style={styles.flag}>Čaka na potrditev</Text>}
        </View>

        {(canEdit || canDelete || canConfirm) && (
          <View style={styles.actions}>
            {canConfirm && (
              <Button
                title={isVerifying ? "Potrjevanje..." : "Potrdi pot"}
                onPress={handleVerify}
                loading={isVerifying}
              />
            )}
            {canEdit && (
              <Button
                title="Uredi pot"
                variant="secondary"
                onPress={() => router.push(`/route/${route.id}/edit` as never)}
              />
            )}
            {canDelete && (
              <Button
                title={isDeleting ? "Brisanje..." : "Izbriši pot"}
                variant="danger"
                onPress={handleDelete}
                loading={isDeleting}
              />
            )}
          </View>
        )}
        <Notice>{deleteError}</Notice>
        <Notice>{verifyError}</Notice>

        <RouteImageGallery images={route.images} />

        <View style={styles.infoGrid}>
          <InfoCard icon={MountainIcon} label="Ocena" value={difficulty} />
          <InfoCard icon={TrendingUp} label="Vzpon smeri" value={`${route.route_elevation_gain_m} m`} />
          <InfoCard icon={Clock} label="Čas smeri" value={`${route.estimated_time_min} min`} />
          {isSkiRoute && <InfoCard icon={TrendingUp} label="Povp. naklon" value={route.avarge_slope} />}
          {isSkiRoute && <InfoCard icon={TrendingUp} label="Max. naklon" value={route.max_slope} />}
        </View>

        <View style={styles.section}>
          <SectionTitle icon={MapPin}>Dostop</SectionTitle>
          <View style={styles.infoGrid}>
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
          </View>
          {route.approach_description ? (
            <View style={styles.approachBox}>
              <View style={styles.approachIcon}>
                <Info size={15} strokeWidth={2} color={colors.white} />
              </View>
              <Text style={styles.approachText}>{route.approach_description}</Text>
            </View>
          ) : null}
          {hasParkingCoords && (
            <Button
              title="Prikaži parkirišče na zemljevidu"
              variant="secondary"
              icon={<Map size={15} strokeWidth={1.75} color={colors.accent} />}
              onPress={() =>
                Linking.openURL(
                  `https://www.openstreetmap.org/?mlat=${route.parking_latitude}&mlon=${route.parking_longitude}#map=15/${route.parking_latitude}/${route.parking_longitude}`
                )
              }
            />
          )}
        </View>

        {route.equipment.length > 0 && (
          <View style={styles.section}>
            <SectionTitle icon={Settings}>Priporočena oprema</SectionTitle>
            {mandatoryEquipment.length > 0 && (
              <View style={styles.equipmentGroup}>
                <View style={styles.equipmentHeader}>
                  <AlertTriangle size={15} strokeWidth={2} color={colors.red600} />
                  <Text style={[styles.equipmentHeaderText, { color: colors.red700 }]}>Obvezna</Text>
                </View>
                {mandatoryEquipment.map((item) => (
                  <View key={item.id} style={[styles.equipmentItem, { backgroundColor: "rgba(254,226,226,0.75)" }]}>
                    <CheckCircle2 size={16} strokeWidth={2} color={colors.red600} />
                    <Text style={[styles.equipmentText, { color: colors.red800 }]}>{item.equipment_name}</Text>
                  </View>
                ))}
              </View>
            )}
            {optionalEquipment.length > 0 && (
              <View style={styles.equipmentGroup}>
                <View style={styles.equipmentHeader}>
                  <Star size={15} strokeWidth={2} color={colors.accent} />
                  <Text style={[styles.equipmentHeaderText, { color: colors.ink }]}>Priporočljiva</Text>
                </View>
                {optionalEquipment.map((item) => (
                  <View key={item.id} style={[styles.equipmentItem, { backgroundColor: "rgba(220,235,250,0.8)" }]}>
                    <CheckCircle2 size={16} strokeWidth={2} color={colors.accent} />
                    <Text style={[styles.equipmentText, { color: colors.ink }]}>{item.equipment_name}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {route.route_description_url ? (
          <View style={styles.section}>
            <SectionTitle icon={FileText}>Celoten opis smeri</SectionTitle>
            <View style={styles.descriptionBox}>
              {isDescriptionLoading && <Text style={styles.descriptionMuted}>Nalaganje opisa...</Text>}
              {!isDescriptionLoading && fullDescription ? (
                <Text style={styles.descriptionText}>{fullDescription}</Text>
              ) : null}
              {!isDescriptionLoading && !fullDescription && (
                <Text style={styles.descriptionMuted}>Opisa trenutno ni mogoče prikazati.</Text>
              )}
            </View>
          </View>
        ) : null}
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: 12 },
  title: { fontSize: 28, fontWeight: "800", color: colors.ink },
  badgesRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  typeBadge: { backgroundColor: colors.mist, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 5 },
  typeBadgeText: { fontSize: 13, fontWeight: "600", color: colors.ink },
  likeButton: { borderRadius: radius.full, paddingVertical: 7, paddingHorizontal: 14 },
  hint: { fontSize: 12, color: colors.inkAlpha(0.5) },
  flags: { gap: 6, alignItems: "flex-start" },
  flag: {
    backgroundColor: colors.amber50,
    color: colors.amber700,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 4,
    fontSize: 13,
    fontWeight: "600",
    overflow: "hidden",
  },
  actions: { gap: 10 },
  infoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  infoCard: {
    flexGrow: 1,
    flexBasis: "46%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(255,255,255,0.7)",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.whiteAlpha(0.6),
    padding: 12,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  infoLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase", color: colors.inkAlpha(0.5) },
  infoValue: { marginTop: 2, fontSize: 16, fontWeight: "700", color: colors.ink },
  section: { marginTop: 18, gap: 12 },
  sectionTitle: { flexDirection: "row", alignItems: "center", gap: 10 },
  sectionTitleText: { fontSize: 19, fontWeight: "700", color: colors.ink },
  sectionLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.inkAlpha(0.2) },
  approachBox: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: "rgba(220,235,250,0.75)",
    borderColor: "rgba(191,219,254,0.8)",
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 14,
  },
  approachIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  approachText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.inkAlpha(0.8) },
  equipmentGroup: { gap: 8 },
  equipmentHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  equipmentHeaderText: { fontSize: 14, fontWeight: "600" },
  equipmentItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  equipmentText: { flex: 1, fontSize: 14, fontWeight: "500" },
  descriptionBox: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: radius.lg,
    padding: 18,
  },
  descriptionText: { fontSize: 15, lineHeight: 23, color: colors.inkAlpha(0.8) },
  descriptionMuted: { fontSize: 14, color: colors.inkAlpha(0.5) },
});
