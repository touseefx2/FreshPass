import PostHog from "posthog-react-native";

const API = process.env.EXPO_PUBLIC_API_BASE_URL || "";
const KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY || "";
const HOST = process.env.EXPO_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

/** Live API, a release build and a key set. Same dev-host check as scripts/release-env.js. */
export const posthogEnabled =
  !__DEV__ && !!KEY && !!API && !API.includes("//dev.getfreshpass.com");

/** Same project as the website. When disabled, every call is a no-op. */
export const posthog = new PostHog(KEY || "disabled", {
  host: HOST,
  disabled: !posthogEnabled,
  captureAppLifecycleEvents: true,
  personProfiles: "identified_only",
  enableSessionReplay: false,
});
