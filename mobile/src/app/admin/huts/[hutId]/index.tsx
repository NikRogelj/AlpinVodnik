import { useLocalSearchParams } from "expo-router";

import AdminHutForm from "../../../../components/AdminHutForm";

export default function EditHutScreen() {
  const { hutId } = useLocalSearchParams<{ hutId: string }>();
  return <AdminHutForm hutId={hutId} />;
}
