export interface Area { lat: number; lng: number; miles: number; days: number }
export interface Bird { name: string; place: string; distance: number; date: string; rare: boolean; matched: boolean }

export function area(center: string, miles: number, days: number): Area {
  const parts = center.split(",");
  const lat = Number(parts[0]), lng = Number(parts[1]);
  if (parts.length !== 2 || parts.some(p => !p.trim()) ||
      !(Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && miles >= 1 && miles <= 31 && days >= 1 && days <= 30))
    throw Error("Check area");
  return { lat, lng, miles, days };
}

export function endpoint(a: Area, rare: boolean) {
  return "https://api.ebird.org/v2/data/obs/geo/recent" +
    (rare ? "/notable?detail=simple" : "?cat=species") + "&lat=" + a.lat +
    "&lng=" + a.lng + "&dist=" + Math.ceil(a.miles * 1.609344) + "&back=" + a.days + "&maxResults=500";
}

function distance(a: Area, lat: number, lng: number) {
  const rad = Math.PI / 180;
  const h = Math.sin((lat - a.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(lat * rad) * Math.sin((lng - a.lng) * rad / 2) ** 2;
  return 7917.6 * Math.asin(Math.sqrt(h));
}

function matches(name: string, keyword: string) {
  // Start at a word boundary so Owl matches Screech-Owl but not Guineafowl.
  const normalized = name.toLowerCase().replace(/[^a-z0-9]+/g, " ");
  return !!keyword && (" " + normalized).indexOf(" " + keyword) >= 0;
}

// Decode one observation at a time so hundreds of full objects never share the device heap.
export function addReports(birds: Bird[], body: string, a: Area, keyword: string, rare: boolean): void {
  const term = keyword.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  let depth = 0, quoted = false, start = 0;
  if (body.trim()[0] !== "[" || body.trim().slice(-1) !== "]") throw Error("Bad feed");
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quoted && c === "\\") { i++; continue; }
    if (c === '"') quoted = !quoted;
    if (quoted) continue;
    if (c === "{" && depth++ === 0) start = i;
    if (c !== "}" || --depth !== 0) continue;
    const r = JSON.parse(body.slice(start, i + 1));
    if (!r.comName || !Number.isFinite(r.lat) || !Number.isFinite(r.lng)) continue;
    const matched = matches(r.comName, term);
    if (!rare && !matched) continue;
    const d = distance(a, r.lat, r.lng);
    if (!(d <= a.miles)) continue;
    const previous = birds.findIndex(b => b.name === r.comName);
    if (previous >= 0) {
      // Prefer a notable record over an ordinary sighting of the same species.
      const old = birds[previous];
      if (old.rare !== rare ? old.rare : old.distance <= d) continue;
      birds.splice(previous, 1);
    }
    const bird = {name: r.comName, rare, matched, place: r.locationPrivate ? "Private site" : r.locName || "Nearby",
      date: (r.obsDt || "").slice(5, 10), distance: d};
    const pos = birds.findIndex(b => b.distance > d);
    birds.splice(pos < 0 ? birds.length : pos, 0, bird);
    if (birds.length > 50) birds.pop();
  }
  if (depth || quoted) throw Error("Bad feed");
}
