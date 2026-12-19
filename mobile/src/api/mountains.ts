import type { Mountain, MountainPayload, PickedImage } from "../types/api";
import { apiDelete, apiGet, apiPostJson, apiPutJson, apiSendFormData, appendImage } from "./client";

export function listMountains(): Promise<Mountain[]> {
  return apiGet<Mountain[]>("/mountains");
}

export function getMountain(mountainId: string): Promise<Mountain> {
  return apiGet<Mountain>(`/mountains/${mountainId}`);
}

export function createMountain(payload: MountainPayload, token: string): Promise<Mountain> {
  return apiPostJson<Mountain>("/mountains", payload, { token });
}

export function updateMountain(mountainId: string, payload: MountainPayload, token: string): Promise<Mountain> {
  return apiPutJson<Mountain>(`/mountains/${mountainId}`, payload, { token });
}

export function deleteMountain(mountainId: string, token: string): Promise<void> {
  return apiDelete(`/mountains/${mountainId}`, { token });
}

export function setMountainImage(mountainId: string, file: PickedImage, token: string): Promise<Mountain> {
  const form = new FormData();
  appendImage(form, "file", file);
  return apiSendFormData<Mountain>(`/mountains/${mountainId}/image`, form, { token, method: "PUT" });
}
