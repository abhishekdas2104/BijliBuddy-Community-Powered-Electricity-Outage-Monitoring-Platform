import { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Marker,
  useMap,
  useMapEvents
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

function getMarkerColor(incident) {
  if (incident.status === 'Resolved') return '#477B65';
  if (incident.priority === 'Critical' || incident.status === 'Reported') return '#B94C48';
  if (incident.status === 'Work in Progress' || incident.status === 'Under Investigation') {
    return '#B68A42';
  }
  return '#315F91';
}

function MapCenterUpdater({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.length === 2) {
      map.setView(center, zoom || map.getZoom(), { animate: true });
    }
  }, [center, zoom, map]);
  return null;
}

function MapClickHandler({ onPickLocation }) {
  useMapEvents({
    click(event) {
      if (onPickLocation) {
        onPickLocation({
          lat: Number(event.latlng.lat.toFixed(5)),
          lng: Number(event.latlng.lng.toFixed(5))
        });
      }
    }
  });
  return null;
}

export default function OutageMap({
  incidents = [],
  center = [30.892, 75.833],
  zoom = 13,
  selectedIncidentId = null,
  onSelectIncident = null,
  pickerMode = false,
  pickedLocation = null,
  onPickLocation = null,
  heightClass = 'h-[480px]'
}) {
  return (
    <div
      className={`w-full ${heightClass} rounded-lg border border-enterprise-border overflow-hidden shadow-subtle`}
    >
      <MapContainer center={center} zoom={zoom} className="w-full h-full" scrollWheelZoom>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapCenterUpdater center={center} zoom={zoom} />

        {pickerMode && <MapClickHandler onPickLocation={onPickLocation} />}

        {pickerMode && pickedLocation && (
          <Marker position={[pickedLocation.lat, pickedLocation.lng]}>
            <Popup>
              Selected fault location ({pickedLocation.lat}, {pickedLocation.lng})
            </Popup>
          </Marker>
        )}

        {!pickerMode &&
          incidents.map((incident) => {
            if (!incident.coordinates || typeof incident.coordinates.lat !== 'number') {
              return null;
            }
            const color = getMarkerColor(incident);
            const isSelected = selectedIncidentId === incident._id;

            return (
              <CircleMarker
                key={incident._id}
                center={[incident.coordinates.lat, incident.coordinates.lng]}
                radius={isSelected ? 12 : 8.5}
                pathOptions={{
                  color: isSelected ? '#20364D' : '#FFFFFF',
                  weight: isSelected ? 3 : 2,
                  fillColor: color,
                  fillOpacity: 0.92
                }}
                eventHandlers={{
                  click: () => {
                    if (onSelectIncident) {
                      onSelectIncident(incident);
                    }
                  }
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[165px]">
                    <div className="font-mono font-semibold text-brand-navy">
                      {incident.incidentId}
                    </div>
                    <div className="font-medium text-ink-primary">{incident.locality}</div>
                    <div className="text-ink-secondary">{incident.category}</div>
                    <div className="pt-1 border-t border-enterprise-border flex items-center justify-between">
                      <span>{incident.status}</span>
                      <span className="font-mono font-medium">
                        {incident.confirmations?.length || 0} confirms
                      </span>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
      </MapContainer>
    </div>
  );
}
