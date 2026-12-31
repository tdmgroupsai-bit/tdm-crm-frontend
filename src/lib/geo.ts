// Browser geolocation helper. Resolves to a point, or null when the browser
// has no geolocation, the user denied it, or it timed out — the caller then
// carries on without a location rather than failing (check-in must still work).

export interface GeoPoint {
  lat: number
  lng: number
  accuracy?: number
}

export function getCurrentLocation(timeoutMs = 10_000): Promise<GeoPoint | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve(null)
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: typeof pos.coords.accuracy === 'number' ? pos.coords.accuracy : undefined,
        }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
    )
  })
}

/** A Google Maps link for a stored point, for the team/attendance views. */
export function mapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat},${lng}`
}
