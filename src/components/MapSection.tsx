import React from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { TrafficViolation } from '../types';
import { safeFormatDate } from '../lib/utils';

interface MapSectionProps {
  data: TrafficViolation[];
  onPointClick?: (item: TrafficViolation) => void;
  selectedViolation?: TrafficViolation | null;
}

// Helper component to update map view when data changes
function MapUpdater({ data }: { data: TrafficViolation[] }) {
  const map = useMap();
  
  React.useEffect(() => {
    if (data.length > 0) {
      const validPoints = data.filter(item => {
        const lat = parseFloat(item.LATITUD);
        const lng = parseFloat(item.LONGITUD);
        return !isNaN(lat) && !isNaN(lng);
      });

      if (validPoints.length > 0) {
        const lats = validPoints.map(p => parseFloat(p.LATITUD));
        const lngs = validPoints.map(p => parseFloat(p.LONGITUD));
        const minLat = Math.min(...lats);
        const maxLat = Math.max(...lats);
        const minLng = Math.min(...lngs);
        const maxLng = Math.max(...lngs);
        
        map.fitBounds([
          [minLat, minLng],
          [maxLat, maxLng]
        ], { padding: [50, 50] });
      }
    }
  }, [data, map]);

  return null;
}

export default function MapSection({ data, onPointClick, selectedViolation }: MapSectionProps) {
  const validPoints = React.useMemo(() => {
    return data
      .filter(item => {
        const lat = parseFloat(item.LATITUD);
        const lng = parseFloat(item.LONGITUD);
        return !isNaN(lat) && !isNaN(lng);
      })
      .slice(0, 1000); // Limit to 1000 points for performance
  }, [data]);

  const center: [number, number] = [-6.48, -76.37]; // San Martín center

  return (
    <div className="h-[500px] w-full relative">
      <MapContainer 
        center={center} 
        zoom={7} 
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        
        {validPoints.map((item, idx) => {
          const isSelected = selectedViolation?.ID_REGISTRO === item.ID_REGISTRO;
          return (
            <CircleMarker
              key={`${item.ID_REGISTRO}-${idx}`}
              center={[parseFloat(item.LATITUD), parseFloat(item.LONGITUD)]}
              radius={isSelected ? 8 : 5}
              eventHandlers={{
                click: () => onPointClick?.(item)
              }}
              pathOptions={{
                fillColor: isSelected ? '#ef4444' : '#3b82f6',
                fillOpacity: isSelected ? 0.9 : 0.6,
                color: isSelected ? '#fff' : '#fff',
                weight: isSelected ? 2 : 1
              }}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <p className="font-bold text-white border-b border-white/10 pb-1 mb-1">
                    Acta: {item.ACTA}
                  </p>
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-300">Infracción:</span> {item.D_INFRACCION}
                  </p>
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-300">Ubicación:</span> {item.DISTRITO}, {item.PROVINCIA}
                  </p>
                  <p className="text-slate-400">
                    <span className="font-semibold text-slate-300">Fecha:</span> {safeFormatDate(item.FECHA)}
                  </p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
        
        <MapUpdater data={data} />
      </MapContainer>
      
      {/* Map Overlay Info */}
      <div className="absolute bottom-4 right-4 z-[1000] bg-[#1e1e1e]/80 backdrop-blur-md border border-white/5 p-3 rounded-xl shadow-xl pointer-events-none">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
          <span className="text-[10px] font-bold text-white uppercase tracking-widest">Puntos de Infracción</span>
        </div>
      </div>
    </div>
  );
}
