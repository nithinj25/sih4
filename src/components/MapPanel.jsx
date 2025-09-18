import React, { useRef, useEffect } from 'react'
import { GoogleMap, Marker, useLoadScript } from '@react-google-maps/api'

const libs = ['places']
const DEFAULT_CENTER = { lat: 12.9716, lng: 77.5946 }

export default function MapPanel({ plants, polygonCoords, highlightedIds = [], onMarkerClick }) {
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_KEY,
    libraries: libs
  })

  const mapRef = useRef(null)
  const polygonRef = useRef(null)

  useEffect(()=>{
    // draw polygon overlay when map & polygon change
    if(!isLoaded) return
    if(polygonRef.current){ polygonRef.current.setMap(null); polygonRef.current = null }
    if(mapRef.current && window.google && polygonCoords && polygonCoords.length){
      const googlePolygon = new window.google.maps.Polygon({
        paths: polygonCoords.map(p => ({ lat: p.lat, lng: p.lng })),
        strokeColor: '#0ea5a4',
        strokeOpacity: 0.8,
        strokeWeight: 2,
        fillColor: '#0ea5a4',
        fillOpacity: 0.12,
        clickable: false,
        zIndex: 5
      })
      googlePolygon.setMap(mapRef.current)
      polygonRef.current = googlePolygon
      const bounds = new window.google.maps.LatLngBounds()
      polygonCoords.forEach(pt => bounds.extend(pt))
      mapRef.current.fitBounds(bounds, 60)
    }
    // cleanup on unmount handled by effect return
    return () => {
      if(polygonRef.current){ polygonRef.current.setMap(null); polygonRef.current = null }
    }
  }, [isLoaded, polygonCoords])

  if(loadError) return <div style={{padding:20}}>Map load error</div>
  if(!isLoaded) return <div style={{padding:20}}>Loading map...</div>

  const makeIcon = (severity, highlighted=false) => {
    const color = severity >= 80 ? '#ef4444' : (severity >= 60 ? '#f97316' : (severity >= 30 ? '#f59e0b' : '#10b981'))
    return {
      path: window.google?.maps?.SymbolPath.CIRCLE,
      scale: highlighted ? 12 : 8,
      fillColor: color,
      fillOpacity: 0.95,
      strokeWeight: highlighted ? 2 : 1,
      strokeColor: '#ffffff'
    }
  }

  return (
    <div style={{width:'100%', height:'100%'}}>
      <GoogleMap
        mapContainerStyle={{width:'100%', height:'100%'}}
        center={DEFAULT_CENTER}
        zoom={18}
        options={{mapTypeId:'satellite', streetViewControl:false, mapTypeControl:false}}
        onLoad={map => mapRef.current = map}
      >
        {plants.map(p => (
          <Marker
            key={p.id}
            position={p.pos}
            icon={makeIcon(p.severity, highlightedIds.includes(p.id))}
            onClick={() => onMarkerClick && onMarkerClick(p)}
            label={{ text: p.id, color: '#fff', fontWeight: '700' }}
          />
        ))}
      </GoogleMap>
    </div>
  )
}
