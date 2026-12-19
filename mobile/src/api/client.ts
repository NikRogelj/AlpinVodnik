import { File } from "expo-file-system";

import type { PickedImage } from "../types/api";
import { getApiBaseUrl, resolveMediaUrl } from "./config";

const REQUEST_TIMEOUT_MS = 20_000;
const UPLOAD_TIMEOUT_MS = 90_000;
const GET_TIMEOUT_MS = 8_000;
const GET_ATTEMPTS = 3;

interface RequestOptions {
  token?: string | null;
}

// Napaka s HTTP statusom (status 0 = strežnik ni dosegljiv).
export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function parseErrorDetail(response: Response): Promise<string> {
  try {
    const data = await response.json();
    // FastAPI pri validacijski napaki (422) vrne seznam {msg, loc, ...}.
    if (Array.isArray(data.detail)) {
      return data.detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join(" ") || "Prišlo je do napake.";
    }
    return data.detail || data.title || "Prišlo je do napake.";
  } catch {
    return "Prišlo je do napake.";
  }
}

async function send(
  path: string,
  init: RequestInit,
  { token }: RequestOptions = {},
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const headers: Record<string, string> = {
    ...((init.headers as Record<string, string> | undefined) ?? {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    // Izvirni vzrok je viden v terminalu z Expom (uporabnik dobi splošno sporočilo).
    console.warn(`Zahtevek ${init.method ?? "GET"} ${path} ni uspel:`, err);
    const aborted = err instanceof Error && err.name === "AbortError";
    throw new ApiError(
      aborted
        ? "Strežnik se ne odziva."
        : "Povezava s strežnikom ni uspela. Preveri internetno povezavo.",
      0
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new ApiError(await parseErrorDetail(response), response.status);
  }
  return response;
}

// Branje (GET) je varno ponoviti: javni tuneli in mobilna omrežja občasno "izgubijo" zahtevek.
// Ponovimo samo, če odgovora ni (status 0) ali ga javi posrednik (502-504).
export async function apiGet<T>(path: string, options: RequestOptions = {}): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await send(path, {}, options, GET_TIMEOUT_MS);
      return await response.json();
    } catch (err) {
      const transient = err instanceof ApiError && (err.status === 0 || (err.status >= 502 && err.status <= 504));
      if (!transient || attempt >= GET_ATTEMPTS) throw err;
    }
  }
}

export async function apiPostJson<T>(path: string, body: unknown, options: RequestOptions = {}): Promise<T> {
  const response = await send(
    path,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    options
  );
  return response.json();
}

export async function apiPutJson<T>(path: string, body: unknown, options: RequestOptions = {}): Promise<T> {
  const response = await send(
    path,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    options
  );
  return response.json();
}

// Prijava: backend uporablja OAuth2PasswordRequestForm (application/x-www-form-urlencoded).
export async function apiPostForm<T>(path: string, fields: Record<string, string>): Promise<T> {
  const body = Object.entries(fields)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join("&");
  const response = await send(path, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  return response.json();
}

// Za POST klice brez telesa, ki vrnejo 204 No Content (npr. like).
export async function apiPostNoContent(path: string, options: RequestOptions = {}): Promise<void> {
  await send(path, { method: "POST" }, options);
}

export async function apiDelete(path: string, options: RequestOptions = {}): Promise<void> {
  await send(path, { method: "DELETE" }, options);
}

// Nalaganje slik (multipart/form-data). Content-Type z mejo (boundary) nastavi
// React Native sam, zato ga ne podajamo ročno.
export async function apiSendFormData<T>(
  path: string,
  formData: FormData,
  { token, method = "POST" }: RequestOptions & { method?: "POST" | "PUT" } = {}
): Promise<T> {
  const response = await send(path, { method, body: formData }, { token }, UPLOAD_TIMEOUT_MS);
  return response.json();
}

// Expo-jev fetch (privzet od SDK 58) ne zna poslati React Native objekta {uri, name, type}.
// Vsebino datoteke mu zato podamo prek metode bytes(), ime in tip pa iz izbrane slike.
export function appendImage(form: FormData, field: string, image: PickedImage) {
  const file = new File(image.uri);
  const part = { name: image.name, type: image.type, bytes: () => file.bytes() };
  form.append(field, part as unknown as Blob);
}

// Za absolutne URL-je (npr. route_description_url, ki kaže na /static/...),
// ne na naše JSON API poti.
export async function fetchText(url: string): Promise<string> {
  const resolved = resolveMediaUrl(url) ?? url;
  const response = await fetch(resolved);
  if (!response.ok) {
    throw new Error("Opisa ni bilo mogoče naložiti.");
  }
  return response.text();
}
