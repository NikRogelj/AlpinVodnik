import { useMemo } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

import { colors, radius } from "../theme";
import Button from "./ui/Button";

// Zemljevid z lokacijo koče (Leaflet + OpenStreetMap, enako kot pri izbiri parkirišča).
export default function HutMap({ latitude, longitude }: { latitude: number; longitude: number }) {
  const html = useMemo(
    () => `<!DOCTYPE html>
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
  // Zemljevid se ne premika s prstom, da ne moti drsenja po strani.
  var map = L.map('map', { dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false })
    .setView([${latitude}, ${longitude}], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);
  L.marker([${latitude}, ${longitude}]).addTo(map);
</script>
</body>
</html>`,
    [latitude, longitude]
  );

  return (
    <View style={styles.root}>
      <View style={styles.frame}>
        <WebView
          originWhitelist={["*"]}
          source={{ html, baseUrl: "https://alpinvodnik.example/" }}
          javaScriptEnabled
          scrollEnabled={false}
          style={styles.map}
        />
      </View>
      <Button
        title="Odpri zemljevid"
        variant="secondary"
        onPress={() =>
          Linking.openURL(
            `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=15/${latitude}/${longitude}`
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8 },
  frame: { height: 180, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.mist },
  map: { flex: 1, backgroundColor: colors.mist },
});
