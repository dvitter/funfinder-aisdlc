import { useEffect } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import type { ItemSummary } from '../api/client';
import type { Place } from '../hooks/useSettings';
import 'leaflet/dist/leaflet.css';

function FitBounds({ place, items }: { place: Place; items: ItemSummary[] }) {
  const map = useMap();
  useEffect(() => {
    const points: [number, number][] = [
      [place.lat, place.lng],
      ...items.map((i): [number, number] => [i.lat, i.lng]),
    ];
    map.fitBounds(points, { padding: [30, 30], maxZoom: 15 });
  }, [map, place, items]);
  return null;
}

export default function ResultsMap({ place, items }: { place: Place; items: ItemSummary[] }) {
  return (
    <div className="map" role="region" aria-label="Map of results">
      <MapContainer center={[place.lat, place.lng]} zoom={12} style={{ height: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds place={place} items={items} />
        <CircleMarker
          center={[place.lat, place.lng]}
          radius={7}
          pathOptions={{ color: '#0a58ca', fillColor: '#0a58ca', fillOpacity: 1 }}
        >
          <Popup>You are here</Popup>
        </CircleMarker>
        {items.map((i) => (
          <CircleMarker
            key={i.id}
            center={[i.lat, i.lng]}
            radius={9}
            pathOptions={{ color: '#b45f00', fillColor: '#ff9900', fillOpacity: 0.9 }}
          >
            <Popup>
              <strong>{i.title}</strong>
              <br />
              {i.category}
              <br />
              <Link to={`/items/${i.id}`}>View details</Link>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
