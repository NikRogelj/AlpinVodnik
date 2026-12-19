import * as ImagePicker from "expo-image-picker";

import type { PickedImage } from "../types/api";

function normalizeMime(mime: string | null | undefined, uri: string): string {
  if (mime) {
    const lower = mime.toLowerCase();
    return lower === "image/jpg" ? "image/jpeg" : lower;
  }
  const ext = uri.split("?")[0].split(".").pop()?.toLowerCase();
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  return "image/jpeg";
}

function toPicked(asset: ImagePicker.ImagePickerAsset): PickedImage {
  const type = normalizeMime(asset.mimeType, asset.uri);
  const ext = type.split("/")[1] === "jpeg" ? "jpg" : type.split("/")[1];
  return {
    uri: asset.uri,
    name: asset.fileName ?? `foto-${Date.now()}.${ext}`,
    type,
  };
}

// Izbira ene ali več slik iz galerije (backend sprejme JPEG, PNG in WEBP, največ 10 MB).
export async function pickFromLibrary(multiple: boolean): Promise<PickedImage[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: multiple,
    quality: 0.8,
  });
  if (result.canceled) return [];
  return result.assets.map(toPicked);
}

// Fotografiranje s kamero (poročila s terena).
export async function takePhoto(): Promise<PickedImage | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error("Dostop do kamere ni dovoljen. Dovoli ga v nastavitvah telefona.");
  }
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ["images"],
    quality: 0.8,
  });
  if (result.canceled || result.assets.length === 0) return null;
  return toPicked(result.assets[0]);
}
