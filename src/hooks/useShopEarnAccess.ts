import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useAppSelector } from "@/src/hooks/hooks";
import { isRequestCanceled } from "@/src/services/api";
import {
  fetchShopEarnEarnings,
  fetchShopEarnProducts,
} from "@/src/services/shopEarnService";
import Logger from "@/src/services/logger";
import { SHOP_EARN_COMING_SOON } from "@/src/constant/shopEarn";

type Access = { catalog: boolean; earnings: boolean };

const NONE: Access = { catalog: false, earnings: false };
const ALL: Access = { catalog: true, earnings: true };

/** Last answer per account, so the tiles don't blink on every visit. */
const cache: { userId: number | string | null; access: Access } = {
  userId: null,
  access: NONE,
};

function readCache(userId: number | string | null): Access {
  return userId != null && cache.userId === userId ? cache.access : NONE;
}

function writeCache(userId: number | string | null, access: Access) {
  cache.userId = userId;
  cache.access = access;
}

/** 200 → true, refused (403 / 404) → false, network trouble → undefined. */
async function probe(call: () => Promise<unknown>): Promise<boolean | undefined> {
  try {
    await call();
    return true;
  } catch (err) {
    const status = (err as { status?: number } | null)?.status;
    if (status === 403 || status === 404) return false;
    if (!isRequestCanceled(err)) Logger.warn("Shop & Earn check failed:", err);
    return undefined;
  }
}

/**
 * Which Shop & Earn entries this pro gets on the Profile page. Asked again on
 * every visit: an admin can add the pro, or switch the feature, at any time.
 * Two checks, because some pros see their earnings but not the catalog.
 */
export function useShopEarnAccess(): Access {
  const userId = useAppSelector((s) =>
    s.user.accessToken && !s.user.isGuest ? (s.user.id ?? null) : null,
  );
  const userRole = useAppSelector((s) => s.user.userRole);
  const isPro = userRole === "business" || userRole === "staff";
  const [state, setState] = useState(() => ({
    userId,
    access: readCache(userId),
  }));

  useFocusEffect(
    useCallback(() => {
      // Live app: no server check, every pro gets the Coming soon entries
      if (SHOP_EARN_COMING_SOON || userId == null || !isPro) return;
      let active = true;
      void Promise.all([
        probe(() => fetchShopEarnProducts({ perPage: 1 })),
        probe(() => fetchShopEarnEarnings({ perPage: 1 })),
      ]).then(([catalog, earnings]) => {
        if (!active) return;
        const last = readCache(userId);
        const access = {
          catalog: catalog ?? last.catalog,
          earnings: earnings ?? last.earnings,
        };
        writeCache(userId, access);
        setState({ userId, access });
      });
      return () => {
        active = false;
      };
    }, [isPro, userId]),
  );

  if (SHOP_EARN_COMING_SOON) return isPro && userId != null ? ALL : NONE;
  return isPro && userId != null && state.userId === userId
    ? state.access
    : NONE;
}
