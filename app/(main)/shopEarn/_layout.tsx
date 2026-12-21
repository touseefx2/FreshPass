import { Stack } from "expo-router";
import { SHOP_EARN_COMING_SOON } from "@/src/constant/shopEarn";
import ShopEarnComingSoon from "@/src/components/shopEarn/ShopEarnComingSoon";

/** Shop & Earn, pro side: retailer products, promotions, earnings. */
export default function ShopEarnLayout() {
  // Live app: every screen here (catalog, product, earnings…) is a teaser
  if (SHOP_EARN_COMING_SOON) return <ShopEarnComingSoon />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
