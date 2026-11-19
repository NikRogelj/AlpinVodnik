import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Vite ne servira privzetih poti do ikon markerja iz paketa leaflet - nastavimo jih ročno.
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Približno središče slovenskih Alp (Kamniško-Savinjske/Julijske Alpe).
const DEFAULT_CENTER = [46.3, 14.0];

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function MapPicker({ latitude, longitude, onChange }) {
  const hasPosition = latitude !== null && latitude !== undefined && latitude !== "";
  const position = hasPosition ? [Number(latitude), Number(longitude)] : null;

  return (
    <div>
      <div className="overflow-hidden rounded-md border border-alpine-200">
        <MapContainer
          center={position || DEFAULT_CENTER}
          zoom={position ? 13 : 8}
          style={{ height: "260px", width: "100%" }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={onChange} />
          {position && <Marker position={position} />}
        </MapContainer>
      </div>
      <p className="mt-1 text-xs text-alpine-500">
        {position
          ? `Izbrana točka: ${position[0].toFixed(5)}, ${position[1].toFixed(5)}`
          : "Klikni na zemljevid, da izbereš lokacijo parkirišča."}
      </p>
    </div>
  );
}
