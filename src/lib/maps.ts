import { site } from "../config/site";
import { getFirebaseApp } from "./firebase";

declare const google: any;

// The key is public by nature: restrict it by HTTP referrer + Maps JavaScript API in Google Cloud.
async function getKey(): Promise<string> {
  try {
    const app = await getFirebaseApp();
    if (app) {
      const { getRemoteConfig, fetchAndActivate, getString } = await import("firebase/remote-config");
      const rc = getRemoteConfig(app);
      rc.settings.minimumFetchIntervalMillis = 3_600_000;
      await fetchAndActivate(rc);
      const k = getString(rc, site.maps.remoteConfigKey);
      if (k) return k;
    }
  } catch {
    /* fall through to env key */
  }
  return import.meta.env.PUBLIC_GOOGLE_MAPS_KEY || "";
}

function loadScript(key: string) {
  return new Promise<void>((resolve, reject) => {
    (window as any).gm_authFailure = () => reject(new Error("auth"));
    (window as any).__mapsReady = resolve;
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&callback=__mapsReady&loading=async`;
    s.async = true;
    s.onerror = () => reject(new Error("load"));
    document.head.append(s);
  });
}

export async function mountMap(root: HTMLElement) {
  const canvas = root.querySelector<HTMLElement>("[data-map]")!;
  const overlay = root.querySelector<HTMLElement>("[data-overlay]")!;
  const say = (msg: string) => {
    overlay.querySelector("[data-msg]")!.textContent = msg;
    overlay.hidden = false;
  };
  const { lat, lng } = site.maps;
  try {
    const key = await getKey();
    if (!key || lat == null || lng == null) return say("Interactive map is not available yet. Use the button below for directions.");
    await loadScript(key);
    const position = { lat, lng };
    const map = new google.maps.Map(canvas, { center: position, zoom: 17, mapTypeControl: false, streetViewControl: false });
    new google.maps.Marker({ position, map, title: site.name });
    overlay.hidden = true;
  } catch {
    say("The map could not be loaded. Use the button below for directions.");
  }
}
