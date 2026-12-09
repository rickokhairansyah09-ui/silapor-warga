import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Compass, Layers, Check, Loader2, Sparkles } from 'lucide-react';
import { reverseCoordinatesToAddress } from '../../utils/geocoding';

export default function InteractiveMap({
  lat = -6.2088,
  lng = 106.8456,
  onLocationChange,
  isPicker = false,
  accuracy = '12 meter (Akurasi Tinggi)',
  address = '',
  height = '260px'
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const accuracyCircleRef = useRef(null);
  const tileLayerRef = useRef(null);
  const watchIdRef = useRef(null);

  const [mapType, setMapType] = useState('roadmap'); // 'roadmap' | 'satellite'
  const [isDetectingAddress, setIsDetectingAddress] = useState(false);
  const [toastNotification, setToastNotification] = useState('');

  // Notify briefly
  const showNotification = (msg) => {
    setToastNotification(msg);
    setTimeout(() => setToastNotification(''), 3000);
  };

  // Initialize Map
  useEffect(() => {
    if (!window.L || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = window.L.map(mapContainerRef.current, {
        center: [lat, lng],
        zoom: 16,
        zoomControl: true,
      });

      // Default Roadmap tile layer (OpenStreetMap / Google style)
      const tileLayer = window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      tileLayerRef.current = tileLayer;

      // Custom Google-style Pin Marker Icon
      const customIcon = window.L.divIcon({
        className: 'custom-map-marker-wrapper',
        html: `<div style="position: relative; width: 38px; height: 38px; display: flex; align-items: center; justify-content: center;">
                <div style="position: absolute; width: 38px; height: 38px; border-radius: 50%; background: rgba(37, 99, 235, 0.25); animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
                <div style="background-color: #ea4335; color: white; width: 32px; height: 32px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(0,0,0,0.4); border: 2.5px solid white;">
                  <div style="transform: rotate(45deg); width: 8px; height: 8px; background: white; border-radius: 50%;"></div>
                </div>
               </div>`,
        iconSize: [38, 38],
        iconAnchor: [19, 38],
        popupAnchor: [0, -38]
      });

      const marker = window.L.marker([lat, lng], {
        draggable: isPicker,
        icon: customIcon
      }).addTo(map);

      if (address) {
        marker.bindPopup(`<b>Lokasi Pengaduan:</b><br/>${address}`).openPopup();
      }

      // Handler when user drags marker
      if (isPicker) {
        const handlePositionUpdate = async (newLat, newLng) => {
          setIsDetectingAddress(true);
          try {
            const resolvedAddress = await reverseCoordinatesToAddress(newLat, newLng);
            if (onLocationChange) {
              onLocationChange(newLat, newLng, '10 meter (Pin Dipindahkan)', resolvedAddress);
            }
            if (markerRef.current) {
              markerRef.current.bindPopup(`<b>Lokasi Baru:</b><br/>${resolvedAddress}`).openPopup();
            }
            showNotification('Titik lokasi berhasil dipindahkan!');
          } catch (e) {
            console.error(e);
          } finally {
            setIsDetectingAddress(false);
          }
        };

        marker.on('dragend', (e) => {
          const newPos = e.target.getLatLng();
          handlePositionUpdate(newPos.lat, newPos.lng);
        });

        map.on('click', (e) => {
          marker.setLatLng(e.latlng);
          handlePositionUpdate(e.latlng.lat, e.latlng.lng);
        });
      }

      mapInstanceRef.current = map;
      markerRef.current = marker;
    }

    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Update center & marker when lat/lng props change from outside (e.g. user typed address or clicked search)
  useEffect(() => {
    if (mapInstanceRef.current && markerRef.current) {
      const currentPos = markerRef.current.getLatLng();
      const dist = Math.hypot(currentPos.lat - lat, currentPos.lng - lng);

      // Only fly if coordinates actually changed significantly (> 0.0001)
      if (dist > 0.0001) {
        markerRef.current.setLatLng([lat, lng]);
        mapInstanceRef.current.flyTo([lat, lng], 16, {
          duration: 1.2
        });
        if (address) {
          markerRef.current.bindPopup(`<b>Lokasi Terpilih:</b><br/>${address}`).openPopup();
        }
        showNotification('Pin peta berpindah ke lokasi yang dicari!');
      }
    }
  }, [lat, lng, address]);

  // Toggle map type (Roadmap vs Satellite)
  const toggleMapType = () => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;

    mapInstanceRef.current.removeLayer(tileLayerRef.current);

    if (mapType === 'roadmap') {
      // Switch to Satellite (ESRI World Imagery)
      const satelliteLayer = window.L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
          maxZoom: 19,
        }
      ).addTo(mapInstanceRef.current);
      tileLayerRef.current = satelliteLayer;
      setMapType('satellite');
    } else {
      // Switch back to Roadmap
      const roadmapLayer = window.L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }
      ).addTo(mapInstanceRef.current);
      tileLayerRef.current = roadmapLayer;
      setMapType('roadmap');
    }
  };

  const applyGpsPosition = async (pos, sourceLabel) => {
    const userLat = pos.coords.latitude;
    const userLng = pos.coords.longitude;
    const accMeters = Math.round(pos.coords.accuracy || 25);
    const qualityTag =
      accMeters <= 30
        ? 'GPS Akurasi Tinggi'
        : accMeters <= 150
        ? 'GPS / Wi-Fi Akurat'
        : 'Lokasi Jaringan (Geser Pin jika Perlu)';

    const resolvedAddress = await reverseCoordinatesToAddress(userLat, userLng);

    if (onLocationChange) {
      onLocationChange(
        userLat,
        userLng,
        `${accMeters} meter (${sourceLabel || qualityTag})`,
        resolvedAddress
      );
    }

    if (mapInstanceRef.current && markerRef.current) {
      const targetZoom = accMeters <= 50 ? 18 : accMeters <= 250 ? 16 : 15;
      mapInstanceRef.current.flyTo([userLat, userLng], targetZoom, { duration: 1.0 });
      markerRef.current.setLatLng([userLat, userLng]);
      markerRef.current.bindPopup(`<b>Lokasi GPS Anda (±${accMeters}m):</b><br/>${resolvedAddress}`).openPopup();

      if (accuracyCircleRef.current) {
        mapInstanceRef.current.removeLayer(accuracyCircleRef.current);
      }
      accuracyCircleRef.current = window.L.circle([userLat, userLng], {
        radius: Math.min(accMeters, 500),
        color: '#2563eb',
        fillColor: '#3b82f6',
        fillOpacity: 0.15,
        weight: 1.5,
      }).addTo(mapInstanceRef.current);
    }

    setIsDetectingAddress(false);
    showNotification(
      accMeters <= 50
        ? `GPS Terkunci Akurat (±${accMeters}m)!`
        : `Lokasi ditemukan (±${accMeters}m). Geser pin bila perlu.`
    );
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      showNotification('Browser Anda tidak mendukung fitur GPS.');
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    setIsDetectingAddress(true);
    showNotification('Mengkalibrasi sinyal GPS presisi tinggi...');

    let bestPos = null;
    let settled = false;

    const finalize = (pos, fallbackError = null) => {
      if (settled) return;
      settled = true;
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }

      if (pos) {
        applyGpsPosition(pos);
        return;
      }

      // Fallback to network-assisted geolocation (helpful on laptops without GPS chip)
      if (fallbackError && fallbackError.code !== 1) {
        navigator.geolocation.getCurrentPosition(
          (netPos) => applyGpsPosition(netPos, 'Lokasi Jaringan/Wi-Fi'),
          (err2) => {
            setIsDetectingAddress(false);
            if (err2.code === 1) {
              showNotification('Izin lokasi ditolak. Aktifkan izin lokasi di browser Anda.');
            } else {
              showNotification('Sinyal GPS tidak terdeteksi. Ketik alamat atau geser pin di peta.');
            }
          },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
        );
      } else {
        setIsDetectingAddress(false);
        showNotification('Izin lokasi ditolak. Izinkan akses lokasi di pengaturan browser/HP Anda.');
      }
    };

    // Wait up to 6s for high-accuracy GPS refinement; settle early if accuracy <= 25m
    const refineTimer = setTimeout(() => {
      if (bestPos) {
        finalize(bestPos);
      }
    }, 6000);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        if (!bestPos || (pos.coords.accuracy || 9999) < (bestPos.coords.accuracy || 9999)) {
          bestPos = pos;
        }
        if (pos.coords.accuracy && pos.coords.accuracy <= 25) {
          clearTimeout(refineTimer);
          finalize(bestPos);
        }
      },
      (err) => {
        clearTimeout(refineTimer);
        if (bestPos) {
          finalize(bestPos);
        } else {
          finalize(null, err);
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-300 shadow-md bg-slate-100">
      <div ref={mapContainerRef} style={{ height }} className="w-full relative z-0" />

      {/* Top Left Accuracy Badge */}
      <div className="absolute top-2.5 left-2.5 z-10 bg-white/95 backdrop-blur-md px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-800 shadow-sm border border-slate-200/90 flex items-center gap-1.5">
        <Compass className="w-3.5 h-3.5 text-blue-600 animate-spin" style={{ animationDuration: '6s' }} />
        <span>Radius: <strong className="text-blue-700">{accuracy}</strong></span>
      </div>

      {/* Top Right Controls: Satellite toggle & Loading */}
      <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
        {isDetectingAddress && (
          <div className="bg-slate-900/80 backdrop-blur-md text-white text-xs px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 shadow">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
            <span>Mencari alamat...</span>
          </div>
        )}

        <button
          type="button"
          onClick={toggleMapType}
          className="bg-white/95 hover:bg-white text-slate-700 hover:text-slate-900 text-xs font-bold px-2.5 py-1.5 rounded-xl shadow-md border border-slate-200 flex items-center gap-1.5 transition-all cursor-pointer"
          title="Ganti Tampilan Peta (Standar / Satelit)"
        >
          <Layers className="w-3.5 h-3.5 text-indigo-600" />
          <span>{mapType === 'roadmap' ? 'Satelit' : 'Peta Biasa'}</span>
        </button>
      </div>

      {/* Toast notification message */}
      {toastNotification && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-20 bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 animate-in fade-in slide-in-from-top-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>{toastNotification}</span>
        </div>
      )}

      {/* Bottom Right: GPS Button */}
      {isPicker && (
        <button
          type="button"
          onClick={handleGetCurrentLocation}
          className="absolute bottom-2.5 right-2.5 z-10 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-lg shadow-blue-500/30 flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
        >
          <Navigation className="w-3.5 h-3.5 fill-current" />
          <span>Lokasi GPS Saya</span>
        </button>
      )}

      {/* Bottom Left Coordinates Pill */}
      <div className="absolute bottom-2.5 left-2.5 z-10 bg-slate-900/85 text-white backdrop-blur-md text-[11px] px-2.5 py-1 rounded-lg font-mono flex items-center gap-1 shadow">
        <MapPin className="w-3 h-3 text-red-400" />
        <span>{lat.toFixed(5)}, {lng.toFixed(5)}</span>
      </div>
    </div>
  );
}
