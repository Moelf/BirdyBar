const GEO_IP_URL = "https://get.geojs.io/v1/ip/geo.json";

function coordinates(rawLat: unknown, rawLon: unknown): string {
  function number(raw: unknown): number {
    if (typeof raw === "number" || (typeof raw === "string" && raw.trim() !== "")) {
      return Number(raw);
    }
    return NaN;
  }

  const lat = number(rawLat);
  const lon = number(rawLon);
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) {
    throw new Error("Invalid location");
  }
  return lat + "," + lon;
}

export function configuredCenter(values: Record<string, unknown>): string {
  const override = typeof values.center === "string" ? values.center.trim() : "";
  if (override) return override;

  const location = values.location as { mode?: string; lat?: unknown; lon?: unknown } | undefined;
  return location?.mode === "fixed" ? coordinates(location.lat, location.lon) : "";
}

export async function autoCenter(): Promise<string> {
  const response = await fetch(GEO_IP_URL);
  if (!response.ok) throw new Error("Location lookup failed");
  const result = await response.json();
  return coordinates(result?.latitude, result?.longitude);
}
