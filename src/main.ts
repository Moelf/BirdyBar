import { device } from "@shared/device";
import { column, render } from "@busy-app/busy-lib";
import manifest from "./appmeta/manifest.json";
import { area, addReports, endpoint, type Bird } from "./birds";
import { autoCenter, configuredCenter } from "./location";

const APP = manifest.id;
const LOCATION_CACHE_MS = 60 * 60 * 1000;
const mint = "#62FFADFF", amber = "#FFC053FF";

function line(id: string, text: string, color: string){
  return {type:"text" as const, id, text:text.replace(/[^ -~]/g, "?").slice(0, 80),
    color, width:72,
    scroll_rate:1200, scroll_start_delay:800, scroll_repeat_delay:1800};
}

function main(): void {
  let birds: Bird[] = [], index = 0, message = "Loading", hint = "BirdyBar";
  let stopped = false, drawing = false, dirty = false, fetching = false;
  let delay = 15 * 60000, failures = 0;
  let lastAutoCenter: { center: string; expiresAt: number } | undefined;
  let poll: ReturnType<typeof setTimeout> | undefined;
  let rotate: ReturnType<typeof setInterval> | undefined;
  const sent: Record<string,string> = {};
  const report = () => console.error(APP + ": display failed");

  async function draw() {
    if (drawing) { dirty = true; return; }
    drawing = true;
    try {
      do {
        dirty = false;
        const b = birds[index];
        const title = b ? b.name : message;
        const tag = b && (b.rare ? (b.matched ? "RARE+ " : "RARE ") : "MATCH ");
        const detail = b ? tag + b.distance.toFixed(1) + "mi " + b.date + " " + b.place : hint;
        const frame = column({justify:"center", align:"start", gap:2}, [
          {...line("name", title, b && !b.rare ? mint : amber), font:"bold"},
          {...line("info", detail, "#B2D9FFFF"), font:"small"}
        ]);
        const elements = render(frame).filter(e => sent[e.id] !== JSON.stringify(e));
        if (elements.length) {
          await device.DisplayDraw({application_name:APP, priority:50, elements});
          for (const e of elements) sent[e.id] = JSON.stringify(e);
        }
      } while (dirty && !stopped);
    } finally { drawing = false; }
  }

  function move(delta: number) {
    if (birds.length < 2 || stopped) return;
    index = (index + delta + birds.length) % birds.length;
    void draw().catch(report);
  }

  async function refresh() {
    if (stopped || fetching) return;
    fetching = true;
    clearTimeout(poll);
    let error = "Check setup";
    try {
      const { values } = await device.AppsSettingsGet({app_id:APP});
      if (stopped) return;
      const token = String(values.token || "").trim();
      if (!token) { error = "Set API key"; throw Error(); }
      delay = Number(values.minutes ?? 15) * 60000;
      error = "Check location";
      let center = configuredCenter(values);
      if (center) {
        lastAutoCenter = undefined;
      } else {
        error = "Location failed";
        if (!lastAutoCenter || Date.now() >= lastAutoCenter.expiresAt) {
          const detectedCenter = await autoCenter();
          if (stopped) return;
          lastAutoCenter = { center: detectedCenter, expiresAt: Date.now() + LOCATION_CACHE_MS };
        }
        center = lastAutoCenter.center;
      }
      error = "Check location";
      const a = area(center, Number(values.miles ?? 10), Number(values.days ?? 7));
      const keyword = String(values.keyword ?? "Owl").trim();
      const next: Bird[] = [];
      // Read the two feeds sequentially to limit peak memory.
      for (const rare of keyword ? [true, false] : [true]) {
        error = "Check Wi-Fi";
        const response = await fetch(endpoint(a, rare), {headers:{"X-eBirdApiToken":token}});
        if (stopped) return;
        if (!response.ok) {
          error = response.status === 403 || response.status === 401 ? "Check key" : "HTTP " + response.status;
          throw Error();
        }
        error = "Feed error";
        addReports(next, await response.text(), a, keyword, rare);
        if (stopped) return;
      }
      const fresh = next.findIndex(b => !birds.some(old => old.name === b.name && old.rare === b.rare && old.date === b.date && old.place === b.place));
      const current = birds[index]?.name;
      index = fresh >= 0 ? fresh : Math.max(0, next.findIndex(b => b.name === current));
      birds = next;
      message = "No alerts";
      hint = a.miles + "mi / " + a.days + "d";
      failures = 0;
    } catch {
      if (stopped) return;
      console.error(APP + ": " + error);
      birds = [];
      message = error;
      hint = error === "Location failed" ? "Set location in Apps" : "OK to retry";
      failures = Math.min(3, failures + 1);
    } finally { fetching = false; }
    clearInterval(rotate);
    if (birds.length > 1) rotate = setInterval(() => move(1), 15000);
    poll = setTimeout(() => void refresh().catch(report), Math.min(3600000, delay * 2 ** failures));
    await draw();
  }

  const unbind = listen("input", event => {
    if (stopped) return;
    if (event.key === "encoder") { move(event.delta); return; }
    if (event.action !== "short") return;
    if (event.key === "ok") void refresh().catch(report);
    if (event.key === "back") {
      stopped = true;
      clearTimeout(poll);
      clearInterval(rotate);
      setTimeout(unbind, 0);
    }
  });
  void draw().catch(report);
  void refresh().catch(report);
}

main();
