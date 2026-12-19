import { useLocalSearchParams } from "expo-router";

import AdminMountainForm from "../../../components/AdminMountainForm";

export default function EditMountainScreen() {
  const { mountainId } = useLocalSearchParams<{ mountainId: string }>();
  return <AdminMountainForm mountainId={mountainId} />;
}
