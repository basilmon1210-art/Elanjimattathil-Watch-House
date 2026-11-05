// Firebase is optional: with no PUBLIC_FIREBASE_* values this returns null and the site still works.
const e = import.meta.env;

export async function getFirebaseApp() {
  if (!e.PUBLIC_FIREBASE_API_KEY || !e.PUBLIC_FIREBASE_PROJECT_ID || !e.PUBLIC_FIREBASE_APP_ID) return null;
  const { initializeApp, getApps } = await import("firebase/app");
  return getApps()[0] ?? initializeApp({
    apiKey: e.PUBLIC_FIREBASE_API_KEY,
    authDomain: e.PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: e.PUBLIC_FIREBASE_PROJECT_ID,
    appId: e.PUBLIC_FIREBASE_APP_ID,
  });
}
