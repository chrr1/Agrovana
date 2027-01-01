import { useEffect } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import type { Farm } from '../../types/agrovana';

const farmPinIcon = L.divIcon({
  className: '',
  html: `<div style="width:26px;height:26px;border-radius:9999px;background:#16a34a;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.28);"></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  popupAnchor: [0, -14],
});

const draftPinIcon = L.divIcon({
  className: '',
  html: `<div style="width:24px;height:24px;border-radius:9999px;background:#0ea5e9;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.28);"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
});

function MapClickPicker({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
    },
  });
  return null;
}

function MapViewportSync({
  center,
}: {
  center: [number, number];
}) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [center[0], center[1], map]);
  return null;
}

interface FarmMapProps {
  farms: Farm[];
  draftLat: number;
  draftLng: number;
  onPickCoordinates: (lat: number, lng: number) => void;
}

export function FarmMap({
  farms,
  draftLat,
  draftLng,
  onPickCoordinates,
}: FarmMapProps) {
  const center: [number, number] = [
    Number.isFinite(draftLat) ? draftLat : -6.3227,
    Number.isFinite(draftLng) ? draftLng : 107.3376,
  ];

  return (
    <div className="bg-white rounded-xl border border-[#e0e8f0] p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#101318]">
            Peta Lokasi Lahan (OpenStreetMap)
          </h2>
          <p className="text-xs text-[#64758c]">
            Klik pada peta untuk memilih titik koordinat lahan baru secara otomatis.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#64758c]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a]" />
            Lahan Terdaftar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0ea5e9]" />
            Titik Pilihan
          </span>
        </div>
      </div>

      <div className="h-64 w-full rounded-lg overflow-hidden border border-[#e0e8f0] z-0 relative">
        <MapContainer
          center={center}
          zoom={11}
          scrollWheelZoom={true}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapViewportSync center={center} />
          <MapClickPicker onPick={onPickCoordinates} />

          <Marker position={center} icon={draftPinIcon}>
            <Popup>
              <div className="text-xs">
                <p className="font-semibold">Titik Pilihan Baru</p>
                <p>
                  {center[0].toFixed(4)}, {center[1].toFixed(4)}
                </p>
              </div>
            </Popup>
          </Marker>

          {farms.map((farm) => (
            <Marker
              key={farm.id}
              position={[farm.latitude, farm.longitude]}
              icon={farmPinIcon}
            >
              <Popup>
                <div className="text-xs space-y-0.5">
                  <p className="font-semibold">{farm.name}</p>
                  <p>{farm.location_name}</p>
                  <p>{farm.area_hectares} ha</p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
