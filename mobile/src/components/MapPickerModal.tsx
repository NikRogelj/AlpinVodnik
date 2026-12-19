import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import { colors } from "../theme";
import Button from "./ui/Button";
import FullScreenModal from "./ui/FullScreenModal";

// Približno središče slovenskih Alp (Kamniško-Savinjske/Julijske Alpe) - enako kot na webu.
const DEFAULT_CENTER = { lat: 46.3, lng: 14.0 };

interface Coordinates {
  lat: number;
  lng: number;
}

// Leaflet + OpenStreetMap v WebView-ju (brez API ključa, enako kot spletni MapPicker).
// Zemljevid potrebuje internet za nalaganje ploščic.
function buildHtml(initial: Coordinates | null): string {
  const center = initial ?? DEFAULT_CENTER;
  const zoom = initial ? 13 : 8;
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>html, body, #map { height: 100%; margin: 0; }</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  var map = L.map('map').setView([${center.lat}, ${center.lng}], ${zoom});
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);
  var marker = null;
  function setMarker(lat, lng) {
    if (marker) { marker.setLatLng([lat, lng]); }
    else { marker = L.marker([lat, lng]).addTo(map); }
  }
  ${initial ? `setMarker(${initial.lat}, ${initial.lng});` : ""}
  map.on('click', function (e) {
    setMarker(e.latlng.lat, e.latlng.lng);
    window.ReactNativeWebView.postMessage(JSON.stringify({ lat: e.latlng.lat, lng: e.latlng.lng }));
  });
</script>
</body>
</html>`;
}

interface MapPickerModalProps {
  visible: boolean;
  latitude: number | null;
  longitude: number | null;
  onClose: () => void;
  onConfirm: (latitude: number, longitude: number) => void;
  // Kaj izbiramo, npr. "koče"; privzeto parkirišče.
  subject?: string;
}

export default function MapPickerModal({
  visible,
  latitude,
  longitude,
  onClose,
  onConfirm,
  subject = "parkirišča",
}: MapPickerModalProps) {
  const initial = useMemo<Coordinates | null>(
    () => (latitude !== null && longitude !== null ? { lat: latitude, lng: longitude } : null),
    // Zemljevid se naloži samo ob odprtju okna z izhodiščno točko.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visible]
  );
  const html = useMemo(() => buildHtml(initial), [initial]);
  const [picked, setPicked] = useState<Coordinates | null>(null);

  const current = picked ?? initial;

  function handleMessage(event: WebViewMessageEvent) {
    try {
      const data = JSON.parse(event.nativeEvent.data) as Coordinates;
      if (typeof data.lat === "number" && typeof data.lng === "number") {
        setPicked(data);
      }
    } catch {
      // Neveljavno sporočilo iz zemljevida ignoriramo.
    }
  }

  function handleClose() {
    setPicked(null);
    onClose();
  }

  return (
    <FullScreenModal visible={visible} title={`Lokacija ${subject}`} onClose={handleClose}>
      <View style={styles.flex}>
        <WebView
          key={visible ? "open" : "closed"}
          originWhitelist={["*"]}
          // OpenStreetMap strežniki zahtevajo veljaven Referer, zato dokument dobi https baseUrl.
          source={{ html, baseUrl: "https://alpinvodnik.example/" }}
          javaScriptEnabled
          domStorageEnabled
          onMessage={handleMessage}
          style={styles.flex}
        />
      </View>
      <View style={styles.footer}>
        <Text style={styles.coords}>
          {current
            ? `Izbrana točka: ${current.lat.toFixed(5)}, ${current.lng.toFixed(5)}`
            : `Dotakni se zemljevida, da izbereš lokacijo ${subject}.`}
        </Text>
        <Button
          title="Potrdi lokacijo"
          disabled={!picked}
          onPress={() => {
            if (picked) {
              onConfirm(picked.lat, picked.lng);
              setPicked(null);
            }
          }}
        />
      </View>
    </FullScreenModal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footer: {
    gap: 10,
    padding: 16,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.inkAlpha(0.1),
  },
  coords: { fontSize: 13, color: colors.alpine[500] },
});
