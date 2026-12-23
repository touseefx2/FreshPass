/**
 * Shop & Earn (Affiliate Marketplace pilot): products sold by outside
 * retailers, promoted by pros. Not the same as the member Affiliate program
 * (types/affiliateProgram.ts), which promotes salon products.
 */

export interface ShopEarnPagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

// ── Customer side (camelCase on the server) ─────────────────────────

export interface RetailerProduct {
  /** Retailer product id. Can equal a salon product's id: never mix the two. */
  id: number;
  name: string;
  description: string | null;
  category: string | null;
  imageUri: string | null;
  images: string[];
  /** null = not checked in the last 7 days: show no price. */
  price: number | null;
  priceCheckedAt: string | null;
  retailer: {
    name: string;
    returnPolicyUrl: string | null;
    returnWindowDays: number | null;
  };
  isFavorite: boolean;
  /** How many pros promote it. 0 = show nothing. */
  recommendedByCount: number;
}

/**
 * One pro the customer can buy through (client 12-22 "Recommended by").
 * A pro with both a Reel and a recommendation is one entry.
 */
export interface RetailerProEntry {
  /** Send as `promotion_id` with Shop when this pro is picked. */
  promotionId: number;
  /** Opened from this pro's post: always the first entry. */
  selected: boolean;
  pro: { name: string; imageUrl: string | null };
  /** "Watch Reel". null = no Reel for this product. */
  reel: { promotionId: number | null; reelId: number } | null;
  /** "Read recommendation". null = no written recommendation. */
  recommendation: { promotionId: number | null; note: string } | null;
  /** Commission notice for this pro, word for word. */
  disclosure: string;
}

/** One pro's live post for a product (a Reel or a recommendation). */
export interface RetailerPromotion {
  id: number;
  type: "reel" | "marketplace" | string;
  note: string | null;
  reelId: number | null;
  pro: { name: string; imageUrl: string | null };
  /** Commission notice, shown word for word in every language. */
  disclosure: string;
}

export interface RetailerProductDetail extends RetailerProduct {
  canBuy: boolean;
  buyBlockedReason: string | null;
  disclosure: string;
  promotion: RetailerPromotion | null;
  recommendations: RetailerPromotion[];
  /** Pros promote it: Shop stays off until the customer picks one. */
  needsPro: boolean;
  /** Already in the order to show (the server rotates it). At most 50. */
  pros: RetailerProEntry[];
}

/** POST /shop answer. `url` is for this tap only: never keep or reuse it. */
export interface RetailerShopLink {
  url: string;
  /** Set per retailer by FreshPass; the app never picks one itself. */
  browser: "in_app" | "regular";
  retailerDomain: string | null;
  creditsPro: boolean;
}

/** `retailer_product` on a feed reel; null when Buy doesn't work. */
export interface ReelRetailerProduct {
  promotion_id: number | null;
  disclosure: string;
  product: RetailerProduct;
}

// ── Pro catalog ─────────────────────────────────────────────────────

export interface ShopEarnProduct {
  id: number;
  name: string;
  description: string | null;
  images: string[];
  brand: string;
  category: string | null;
  price: number | null;
  price_checked_at: string | null;
  placements: { marketplace: boolean; reels: boolean };
  pro_terms: string | null;
  samples_offered: boolean;
  disclosure: string;
  available: boolean;
}

// ── Promotions ──────────────────────────────────────────────────────

export type ShopEarnPromotionStatus =
  | "live"
  | "in_review"
  | "rejected"
  | "withdrawn"
  | "ended";

export type ShopEarnPlacement = "marketplace" | "reel";

export interface ShopEarnPromotion {
  id: number;
  placement: ShopEarnPlacement;
  placement_label: string;
  status: ShopEarnPromotionStatus;
  status_label: string;
  is_showing: boolean;
  hidden_reason: string | null;
  note: string | null;
  review_note: string | null;
  disclosure: string;
  submitted_at: string | null;
  published_at: string | null;
  can_edit: boolean;
  can_withdraw: boolean;
  product: {
    id: number;
    name: string;
    image: string | null;
    brand: string;
    available: boolean;
  };
  reel: {
    id: number;
    status: string;
    caption: string;
    thumbnail_url: string | null;
  } | null;
}

/** `review` on the pro's own reels (GET /api/reels/mine). */
export interface ReelRetailerReview {
  promotion_id?: number | null;
  status?: ShopEarnPromotionStatus | string | null;
  status_label?: string | null;
  note?: string | null;
  is_showing?: boolean | null;
  hidden_reason?: string | null;
  disclosure?: string | null;
}

/** `retailer_product` on the pro's own reels. */
export interface OwnerReelRetailerProduct {
  id: number;
  name: string;
  brand?: string | null;
  image?: string | null;
}

// ── Earnings ────────────────────────────────────────────────────────

export type ShopEarnSaleStatus =
  | "pending"
  | "eligible"
  | "in_payout"
  | "paid"
  | "under_review"
  | "to_deduct"
  | "nothing";

export interface ShopEarnSaleEvent {
  id: number;
  date: string | null;
  type: string;
  label: string;
  amount: number;
  payout_reference: string | null;
}

export interface ShopEarnSale {
  id: number;
  sold_at: string | null;
  product: string | null;
  retailer: string | null;
  order_reference: string | null;
  quantity: number | null;
  sale_amount: number | null;
  currency: string;
  /** null = FreshPass is still confirming the share ("Not set yet", not $0). */
  credited: number | null;
  returned: number | null;
  amount: number | null;
  status: ShopEarnSaleStatus | string;
  status_label: string;
  reason: string | null;
  history: ShopEarnSaleEvent[];
}

export interface ShopEarnPayout {
  id: number;
  reference: string;
  amount: number;
  currency: string;
  status: "scheduled" | "processing" | "paid" | "failed" | "returned" | string;
  status_label: string;
  paid_on: string | null;
}

export interface ShopEarnEarnings {
  currency: string;
  balances: {
    pending: number;
    eligible: number;
    /** Part of `eligible`: never add the two. */
    in_payout: number;
    paid: number;
  };
  totals: {
    sales_count: number;
    orders_count: number;
    sales_amount: number;
    credited: number;
    returned: number;
    paid: number;
  };
  updated_at: string | null;
  sales: ShopEarnSale[];
  payouts: ShopEarnPayout[];
  pagination: ShopEarnPagination;
}

export interface ShopEarnStatement {
  id: number;
  month: string;
  month_label: string;
  cutoff_on: string | null;
  version: number;
  is_corrected: boolean;
  correction_note: string | null;
  created_at: string | null;
  currency: string;
  sales_count: number;
  opening: { pending: number; eligible: number };
  sales: number;
  returns: number;
  adjustments: number;
  moved_to_eligible: number;
  paid: number;
  closing: { pending: number; eligible: number };
}

export interface ShopEarnStatementLine {
  id: number;
  date: string | null;
  type: string;
  label: string;
  amount: number;
  product: string | null;
  retailer: string | null;
  order_reference: string | null;
  from_earlier_month: boolean;
  payout_reference: string | null;
}

export interface ShopEarnStatementDetail {
  statement: ShopEarnStatement;
  payouts: { reference: string; date: string | null; amount: number }[];
  lines: ShopEarnStatementLine[];
  versions: {
    id: number;
    version: number;
    created_at: string | null;
    is_latest: boolean;
  }[];
  pagination: ShopEarnPagination;
}
