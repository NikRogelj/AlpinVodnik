import { useLocalSearchParams } from "expo-router";

import RouteForm from "../../../components/RouteForm";

export default function EditRouteScreen() {
  const { routeId } = useLocalSearchParams<{ routeId: string }>();
  return <RouteForm routeId={routeId} />;
}
