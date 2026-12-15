import { useEffect, useRef } from "react";
import { usePathname, useSegments } from "expo-router";
import { useSelector } from "react-redux";
import { RootState } from "@/src/state/store";
import { posthog } from "@/src/services/posthog";

/**
 * Keeps the PostHog user in sync with Redux and sends one screen view per
 * route change (the SDK's own screen tracking doesn't work with expo-router).
 */
export default function PostHogHandler() {
  // Fires on every real route change (salon/1 → salon/2 too) ...
  const pathname = usePathname();
  // ... but is named by its pattern, e.g. /(main)/salon/[id], so ids aren't sent
  const segments = useSegments();
  const screenName = "/" + segments.join("/");
  const userId = useSelector((state: RootState) => state.user.id);
  // Acting role: "customer" while a business/staff account is in customer mode
  const userRole = useSelector((state: RootState) => state.user.userRole);
  const isGuest = useSelector((state: RootState) => state.user.isGuest);
  const identified = useRef<{ id: string; role: string | null } | null>(null);

  // Link or forget the user
  useEffect(() => {
    if (!userId || isGuest) {
      if (identified.current) {
        posthog.reset();
        identified.current = null;
      }
      return;
    }
    const id = String(userId);
    const role = userRole ?? null;
    const current = identified.current;
    if (current?.id === id && current.role === role) return;

    if (current && current.id !== id) posthog.reset();
    // Calling identify again with the same id updates the role after a mode switch
    posthog.identify(id, { role });
    posthog.register({ role });
    identified.current = { id, role };
  }, [userId, userRole, isGuest]);

  // One screen view per route change
  useEffect(() => {
    if (pathname && segments.length) posthog.screen(screenName);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
}
