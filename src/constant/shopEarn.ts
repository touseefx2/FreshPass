/**
 * Live app (live API): Shop & Earn is a teaser only (client 12-21). Every pro
 * sees the Home banner and the Profile tiles, and every Shop & Earn screen
 * says "Coming soon"; customers see nothing of it. Dev builds keep the real
 * pilot (Rakuten testing). Set to false once it goes live for real.
 */
export const SHOP_EARN_COMING_SOON = !(
  process.env.EXPO_PUBLIC_API_BASE_URL || ""
).includes("//dev.getfreshpass.com");
