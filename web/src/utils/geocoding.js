// Offline dictionary of popular Indonesian cities & locations as fallback
export const INDONESIA_LOCATIONS_PRESET = [
  { name: 'Monas (Monumen Nasional), Jakarta Pusat', lat: -6.1754, lng: 106.8272 },
  { name: 'Jl. Jenderal Sudirman, Jakarta Selatan', lat: -6.2146, lng: 106.8214 },
  { name: 'Jl. M.H. Thamrin, Menteng, Jakarta Pusat', lat: -6.1925, lng: 106.8236 },
  { name: 'Jl. Asia Afrika, Bandung, Jawa Barat', lat: -6.9218, lng: 107.6074 },
  { name: 'Gedung Sate, Bandung, Jawa Barat', lat: -6.9025, lng: 107.6186 },
  { name: 'Jl. Malioboro, Yogyakarta', lat: -7.7926, lng: 110.3658 },
  { name: 'Tunjungan Plaza, Surabaya, Jawa Timur', lat: -7.2625, lng: 112.7388 },
  { name: 'Simpang Lima, Semarang, Jawa Tengah', lat: -6.9904, lng: 110.4229 },
  { name: 'Jl. Gatot Subroto, Medan, Sumatera Utara', lat: 3.5896, lng: 98.6738 },
  { name: 'Pantai Kuta, Denpasar, Bali', lat: -8.7185, lng: 115.1686 },
  { name: 'Pantai Losari, Makassar, Sulawesi Selatan', lat: -5.1477, lng: 119.4082 },
];

/**
 * Search coordinates from address text (Geocoding)
 */
export async function searchAddressToCoordinates(query) {
  if (!query || query.trim().length < 3) return [];

  const cleanQuery = query.trim().toLowerCase();

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&countrycodes=id&addressdetails=1`,
      {
        headers: { 'Accept-Language': 'id,en' },
        signal: controller.signal
      }
    );
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        return data.map(item => ({
          name: item.display_name,
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          accuracy: '10 meter (Geocoding Presisi)'
        }));
      }
    }
  } catch (err) {
    console.warn('Online geocoding lookup failed, falling back to local database:', err);
  }

  // Fallback to local preset matching
  const matched = INDONESIA_LOCATIONS_PRESET.filter(loc => 
    loc.name.toLowerCase().includes(cleanQuery)
  );

  return matched.map(m => ({
    name: m.name,
    lat: m.lat,
    lng: m.lng,
    accuracy: '15 meter (Database Lokal)'
  }));
}

/**
 * Reverse geocode: Coordinates to Street / Address Text
 */
export async function reverseCoordinatesToAddress(lat, lng) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
      {
        headers: { 'Accept-Language': 'id,en' },
        signal: controller.signal
      }
    );
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data && data.display_name) {
        const addr = data.address || {};
        // Format clean concise Indonesian address
        const road = addr.road || addr.pedestrian || addr.suburb || '';
        const village = addr.village || addr.neighbourhood || addr.suburb || '';
        const district = addr.city_district || addr.district || '';
        const city = addr.city || addr.regency || addr.town || addr.county || '';
        
        let concise = [road, village, district, city].filter(Boolean).join(', ');
        return concise || data.display_name;
      }
    }
  } catch (err) {
    console.warn('Reverse geocoding error:', err);
  }

  return `Koordinat ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}
