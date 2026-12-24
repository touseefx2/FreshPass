/**
 * Shop & Earn teaser switch. true = every pro sees the Home banner and the
 * Profile tiles, every Shop & Earn screen says "Coming soon", and customers
 * see nothing of it, whatever the server allows. On for the live server until
 * Rakuten approves the app (client 12-25); only the dev server gets the real
 * feature.
 */
export const SHOP_EARN_COMING_SOON = !(
  process.env.EXPO_PUBLIC_API_BASE_URL || ""
).includes("//dev.getfreshpass.com");
