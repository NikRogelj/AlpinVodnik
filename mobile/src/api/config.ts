import Constants from "expo-constants";

const BACKEND_PORT = 8000;

// Naslov backenda določi razvijalec, uporabnik ga v aplikaciji ne more spreminjati:
//  1. EXPO_PUBLIC_API_URL (nastavi se ob gradnji APK-ja v eas.json ali ob zagonu),
//  2. IP računalnika, na katerem teče Expo dev strežnik (Expo Go na pravem telefonu),
//  3. 10.0.2.2 = računalnik, gledan iz Android emulatorja.
function computeBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, "");

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(":")[0];
    if (host) return `http://${host}:${BACKEND_PORT}`;
  }
  return `http://10.0.2.2:${BACKEND_PORT}`;
}

const baseUrl = computeBaseUrl();

export function getApiBaseUrl(): string {
  return baseUrl;
}

// Backend vrača absolutne URL-je do slik/opisov, sestavljene iz MEDIA_BASE_URL
// (npr. http://localhost:8000/static/...). Na telefonu "localhost" ni računalnik,
// zato pot /static/... vedno sestavimo iz naslova strežnika, ki ga uporablja aplikacija.
export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const index = url.indexOf("/static/");
  if (index === -1) return url;
  return `${baseUrl}${url.slice(index)}`;
}
