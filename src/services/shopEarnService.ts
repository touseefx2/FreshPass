import i18n from "i18next";
import { ApiService } from "./api";
import { retailerProductEndpoints, shopEarnEndpoints } from "./endpoints";
import {
  normalizeMarketplaceMeta,
  publishFavoriteChange,
} from "./marketplaceService";
import type { MarketplaceListMeta } from "@/src/types/marketplace";
import { SHOP_EARN_COMING_SOON } from "@/src/constant/shopEarn";
import type {
  OwnerReelRetailerProduct,
  ReelRetailerProduct,
  ReelRetailerReview,
  RetailerProEntry,
  RetailerProduct,
  RetailerProductDetail,
  RetailerPromotion,
  RetailerShopLink,
  ShopEarnEarnings,
  ShopEarnPagination,
  ShopEarnPlacement,
  ShopEarnProduct,
  ShopEarnPromotion,
  ShopEarnPromotionStatus,
  ShopEarnSale,
  ShopEarnSaleEvent,
  ShopEarnStatement,
  ShopEarnStatementDetail,
} from "@/src/types/shopEarn";

interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

type Raw = Record<string, any>;

const rec = (value: unknown): Raw =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Raw)
    : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string | null =>
  typeof value === "string" && value.trim() !== "" ? value : null;
const numOrNull = (value: unknown): number | null => {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};
const num = (value: unknown): number => numOrNull(value) ?? 0;

function unwrap(response: ApiEnvelope<unknown> | undefined): Raw {
  if (response?.success !== false && response?.data != null) {
    return rec(response.data);
  }
  throw new Error(response?.message || i18n.t("somethingWentWrong"));
}

function toPagination(value: unknown, count: number): ShopEarnPagination {
  const raw = rec(value);
  return {
    current_page: num(raw.current_page) || 1,
    last_page: num(raw.last_page) || 1,
    per_page: num(raw.per_page) || count,
    total: numOrNull(raw.total) ?? count,
  };
}

// ── Customer: retailer products ─────────────────────────────────────

export function normalizeRetailerProduct(value: unknown): RetailerProduct {
  const raw = rec(value);
  const retailer = rec(raw.retailer);
  const images = list(raw.images)
    .map(text)
    .filter((url): url is string => url != null);
  return {
    id: num(raw.id),
    name: text(raw.name) ?? "",
    description: text(raw.description),
    category: text(raw.category),
    imageUri: text(raw.imageUri) ?? images[0] ?? null,
    images,
    price: numOrNull(raw.price),
    priceCheckedAt: text(raw.priceCheckedAt),
    retailer: {
      name: text(retailer.name) ?? "",
      returnPolicyUrl: text(retailer.returnPolicyUrl),
      returnWindowDays: numOrNull(retailer.returnWindowDays),
    },
    isFavorite: raw.isFavorite === true,
    recommendedByCount: Math.max(0, num(raw.recommendedByCount)),
  };
}

function normalizeProEntry(value: unknown): RetailerProEntry | null {
  const raw = rec(value);
  const promotionId = numOrNull(raw.promotionId);
  if (promotionId == null) return null;
  const pro = rec(raw.pro);
  const reel = rec(raw.reel);
  const reelId = numOrNull(reel.reelId);
  const recommendation = rec(raw.recommendation);
  const note = text(recommendation.note);
  return {
    promotionId,
    selected: raw.selected === true,
    pro: { name: text(pro.name) ?? "", imageUrl: text(pro.imageUrl) },
    reel:
      reelId != null
        ? { promotionId: numOrNull(reel.promotionId), reelId }
        : null,
    recommendation:
      note != null
        ? { promotionId: numOrNull(recommendation.promotionId), note }
        : null,
    disclosure: text(raw.disclosure) ?? "",
  };
}

function normalizeRetailerPromotion(value: unknown): RetailerPromotion | null {
  const raw = rec(value);
  const id = numOrNull(raw.id);
  if (id == null) return null;
  const pro = rec(raw.pro);
  return {
    id,
    type: text(raw.type) ?? "marketplace",
    note: text(raw.note),
    reelId: numOrNull(raw.reelId),
    pro: { name: text(pro.name) ?? "", imageUrl: text(pro.imageUrl) },
    disclosure: text(raw.disclosure) ?? "",
  };
}

type RetailerPage = { products: RetailerProduct[]; meta: MarketplaceListMeta };

async function fetchRetailerPage(url: string): Promise<RetailerPage> {
  const data = unwrap(await ApiService.get<ApiEnvelope<unknown>>(url));
  // A server without Shop & Earn ignores `seller` and answers with salon
  // products: those have no `kind` and must never be shown here
  const products = list(data.data)
    .filter((row) => rec(row).kind === "retailer")
    .map(normalizeRetailerProduct);
  return { products, meta: normalizeMarketplaceMeta(data.meta, products.length) };
}

/** Marketplace list, newest first. Empty while the feature is switched off. */
export function fetchRetailerProducts(params: {
  search?: string;
  category?: string;
  filter?: string;
  page?: number;
  perPage?: number;
}): Promise<RetailerPage> {
  return fetchRetailerPage(
    retailerProductEndpoints.list({
      search: params.search?.trim() || undefined,
      category: params.category || undefined,
      filter: params.filter || undefined,
      page: params.page,
      per_page: params.perPage,
    }),
  );
}

/** Saved retailer products, most recently saved first. */
export async function fetchFavoriteRetailerProducts(params?: {
  page?: number;
  perPage?: number;
}): Promise<RetailerPage> {
  const page = await fetchRetailerPage(
    retailerProductEndpoints.favorites({
      page: params?.page,
      per_page: params?.perPage,
    }),
  );
  return {
    ...page,
    products: page.products.map((p) => ({ ...p, isFavorite: true })),
  };
}

export async function fetchRetailerProduct(
  id: string | number,
  promotionId?: number | null,
): Promise<RetailerProductDetail> {
  const raw = unwrap(
    await ApiService.get<ApiEnvelope<unknown>>(
      retailerProductEndpoints.detail(id, promotionId),
    ),
  );
  return {
    ...normalizeRetailerProduct(raw),
    canBuy: raw.canBuy === true,
    buyBlockedReason: text(raw.buyBlockedReason),
    disclosure: text(raw.disclosure) ?? "",
    promotion: normalizeRetailerPromotion(raw.promotion),
    recommendations: list(raw.recommendations)
      .map(normalizeRetailerPromotion)
      .filter((p): p is RetailerPromotion => p != null),
    needsPro: raw.needsPro === true,
    pros: list(raw.pros)
      .map(normalizeProEntry)
      .filter((p): p is RetailerProEntry => p != null),
  };
}

/** Asked at every Buy tap. The url must be opened at once and never kept. */
export async function requestRetailerShopLink(
  id: string | number,
  promotionId?: number | null,
): Promise<RetailerShopLink> {
  const raw = unwrap(
    await ApiService.post<ApiEnvelope<unknown>>(
      retailerProductEndpoints.shop(id),
      promotionId != null ? { promotion_id: promotionId } : {},
    ),
  );
  const url = text(raw.url);
  if (!url || !/^https?:\/\//i.test(url)) {
    throw new Error(i18n.t("somethingWentWrong"));
  }
  return {
    url,
    browser: raw.browser === "regular" ? "regular" : "in_app",
    retailerDomain: text(raw.retailerDomain),
    creditsPro: raw.creditsPro === true,
  };
}

/**
 * Key for the shared heart channel (subscribeToFavoriteChanges). Prefixed, so
 * a salon product with the same id number never changes with it.
 */
export const retailerFavoriteKey = (id: string | number) => `retailer:${id}`;

export async function setRetailerFavorite(
  id: string | number,
  favorite: boolean,
): Promise<void> {
  const url = retailerProductEndpoints.favorite(id);
  const response = favorite
    ? await ApiService.post<ApiEnvelope<unknown>>(url)
    : await ApiService.delete<ApiEnvelope<unknown>>(url);
  if (response && response.success === false) {
    throw new Error(response.message || i18n.t("mktSvcFavouriteFailed"));
  }
  publishFavoriteChange(retailerFavoriteKey(id), favorite);
}

// ── Product reels ───────────────────────────────────────────────────

/** Feed reel's `retailer_product`, or null when there is nothing to buy. */
export function normalizeReelRetailerProduct(
  value: unknown,
): ReelRetailerProduct | null {
  // Live app: no retailer card on Reels while Shop & Earn is Coming soon
  if (SHOP_EARN_COMING_SOON) return null;
  const raw = rec(value);
  const product = rec(raw.product);
  if (numOrNull(product.id) == null) return null;
  return {
    promotion_id: numOrNull(raw.promotion_id),
    disclosure: text(raw.disclosure) ?? "",
    product: normalizeRetailerProduct(product),
  };
}

/** The pro's own reel (My Reels shape) → what the feed card shows. */
export function ownerReelRetailerProduct(
  product: OwnerReelRetailerProduct | null | undefined,
  review: ReelRetailerReview | null | undefined,
): ReelRetailerProduct | null {
  if (product?.id == null) return null;
  return {
    promotion_id: review?.promotion_id ?? null,
    disclosure: review?.disclosure ?? "",
    product: normalizeRetailerProduct({
      id: product.id,
      name: product.name,
      imageUri: product.image,
      retailer: { name: product.brand },
    }),
  };
}

// "Make a product Reel" marks the next Reel Studio publish; its publish step
// reads the mark once. An object, not a module `let` (React Compiler).
const productReel: { product: ShopEarnProduct | null } = { product: null };

export function startProductReel(product: ShopEarnProduct): void {
  productReel.product = product;
}

export function getProductReel(): ShopEarnProduct | null {
  return productReel.product;
}

export function clearProductReel(): void {
  productReel.product = null;
}

// ── Pro: catalog ────────────────────────────────────────────────────

function normalizeShopEarnProduct(value: unknown): ShopEarnProduct {
  const raw = rec(value);
  const placements = rec(raw.placements);
  return {
    id: num(raw.id),
    name: text(raw.name) ?? "",
    description: text(raw.description),
    images: list(raw.images)
      .map(text)
      .filter((url): url is string => url != null),
    brand: text(rec(raw.brand).name) ?? "",
    category: text(rec(raw.category).name),
    price: numOrNull(raw.price),
    price_checked_at: text(raw.price_checked_at),
    placements: {
      marketplace: placements.marketplace === true,
      reels: placements.reels === true,
    },
    pro_terms: text(raw.pro_terms),
    samples_offered: raw.samples_offered === true,
    disclosure: text(raw.disclosure) ?? "",
    available: raw.available === true,
  };
}

export async function fetchShopEarnProducts(params: {
  search?: string;
  categoryId?: number | null;
  page?: number;
  perPage?: number;
}): Promise<{ products: ShopEarnProduct[]; pagination: ShopEarnPagination }> {
  const data = unwrap(
    await ApiService.get<ApiEnvelope<unknown>>(
      shopEarnEndpoints.products({
        search: params.search?.trim() || undefined,
        category_id: params.categoryId ?? undefined,
        page: params.page,
        per_page: params.perPage,
      }),
    ),
  );
  const products = list(data.products).map(normalizeShopEarnProduct);
  return {
    products,
    pagination: toPagination(data.pagination, products.length),
  };
}

export async function fetchShopEarnProduct(
  id: string | number,
): Promise<ShopEarnProduct> {
  const data = unwrap(
    await ApiService.get<ApiEnvelope<unknown>>(shopEarnEndpoints.product(id)),
  );
  return normalizeShopEarnProduct(data.product);
}

// ── Pro: promotions ─────────────────────────────────────────────────

function normalizePromotion(value: unknown): ShopEarnPromotion {
  const raw = rec(value);
  const product = rec(raw.product);
  const reel = rec(raw.reel);
  return {
    id: num(raw.id),
    placement: raw.placement === "reel" ? "reel" : "marketplace",
    placement_label: text(raw.placement_label) ?? "",
    status: (text(raw.status) ?? "ended") as ShopEarnPromotionStatus,
    status_label: text(raw.status_label) ?? "",
    is_showing: raw.is_showing === true,
    hidden_reason: text(raw.hidden_reason),
    note: text(raw.note),
    review_note: text(raw.review_note),
    disclosure: text(raw.disclosure) ?? "",
    submitted_at: text(raw.submitted_at),
    published_at: text(raw.published_at),
    can_edit: raw.can_edit === true,
    can_withdraw: raw.can_withdraw === true,
    product: {
      id: num(product.id),
      name: text(product.name) ?? "",
      image: text(product.image),
      brand: text(product.brand) ?? "",
      available: product.available === true,
    },
    reel:
      numOrNull(reel.id) != null
        ? {
            id: num(reel.id),
            status: text(reel.status) ?? "",
            caption: text(reel.caption) ?? "",
            thumbnail_url: text(reel.thumbnail_url),
          }
        : null,
  };
}

export async function fetchShopEarnPromotions(params: {
  status?: ShopEarnPromotionStatus;
  placement?: ShopEarnPlacement;
  productId?: number | string;
  page?: number;
  perPage?: number;
}): Promise<{
  promotions: ShopEarnPromotion[];
  pagination: ShopEarnPagination;
}> {
  const data = unwrap(
    await ApiService.get<ApiEnvelope<unknown>>(
      shopEarnEndpoints.promotions({
        status: params.status,
        placement: params.placement,
        product_id: params.productId,
        page: params.page,
        per_page: params.perPage,
      }),
    ),
  );
  const promotions = list(data.promotions).map(normalizePromotion);
  return {
    promotions,
    pagination: toPagination(data.pagination, promotions.length),
  };
}

/** Posts a new recommendation, or changes the one given by `promotionId`. */
export async function saveRecommendation(params: {
  productId: number | string;
  promotionId?: number | null;
  note: string;
}): Promise<ShopEarnPromotion> {
  const note = params.note.trim();
  const response =
    params.promotionId != null
      ? await ApiService.put<ApiEnvelope<unknown>>(
          shopEarnEndpoints.promotion(params.promotionId),
          { note },
        )
      : await ApiService.post<ApiEnvelope<unknown>>(
          shopEarnEndpoints.promotion(),
          { product_id: Number(params.productId), note },
        );
  return normalizePromotion(unwrap(response).promotion);
}

export async function withdrawPromotion(
  id: number | string,
): Promise<ShopEarnPromotion> {
  const response = await ApiService.post<ApiEnvelope<unknown>>(
    shopEarnEndpoints.withdraw(id),
  );
  return normalizePromotion(unwrap(response).promotion);
}

// ── Pro: earnings ───────────────────────────────────────────────────

function normalizeSale(value: unknown): ShopEarnSale {
  const raw = rec(value);
  return {
    id: num(raw.id),
    sold_at: text(raw.sold_at),
    product: text(raw.product),
    retailer: text(raw.retailer),
    order_reference: text(raw.order_reference),
    quantity: numOrNull(raw.quantity),
    sale_amount: numOrNull(raw.sale_amount),
    currency: text(raw.currency) ?? "USD",
    credited: numOrNull(raw.credited),
    returned: numOrNull(raw.returned),
    amount: numOrNull(raw.amount),
    status: text(raw.status) ?? "pending",
    status_label: text(raw.status_label) ?? "",
    reason: text(raw.reason),
    history: list(raw.history).map((row): ShopEarnSaleEvent => {
      const event = rec(row);
      return {
        id: num(event.id),
        date: text(event.date),
        type: text(event.type) ?? "",
        label: text(event.label) ?? "",
        amount: num(event.amount),
        payout_reference: text(event.payout_reference),
      };
    }),
  };
}

export async function fetchShopEarnEarnings(params: {
  /** YYYY-MM */
  month?: string | null;
  status?: string | null;
  page?: number;
  perPage?: number;
}): Promise<ShopEarnEarnings> {
  const data = unwrap(
    await ApiService.get<ApiEnvelope<unknown>>(
      shopEarnEndpoints.earnings({
        month: params.month ?? undefined,
        status: params.status ?? undefined,
        page: params.page,
        per_page: params.perPage,
      }),
    ),
  );
  const balances = rec(data.balances);
  const totals = rec(data.totals);
  const sales = list(data.sales).map(normalizeSale);
  return {
    currency: text(data.currency) ?? "USD",
    balances: {
      pending: num(balances.pending),
      eligible: num(balances.eligible),
      in_payout: num(balances.in_payout),
      paid: num(balances.paid),
    },
    totals: {
      sales_count: num(totals.sales_count),
      orders_count: num(totals.orders_count),
      sales_amount: num(totals.sales_amount),
      credited: num(totals.credited),
      returned: num(totals.returned),
      paid: num(totals.paid),
    },
    updated_at: text(data.updated_at),
    sales,
    payouts: list(data.payouts).map((row) => {
      const p = rec(row);
      return {
        id: num(p.id),
        reference: text(p.reference) ?? "",
        amount: num(p.amount),
        currency: text(p.currency) ?? "USD",
        status: text(p.status) ?? "",
        status_label: text(p.status_label) ?? "",
        paid_on: text(p.paid_on),
      };
    }),
    pagination: toPagination(data.pagination, sales.length),
  };
}

function normalizeStatement(value: unknown): ShopEarnStatement {
  const raw = rec(value);
  const opening = rec(raw.opening);
  const closing = rec(raw.closing);
  return {
    id: num(raw.id),
    month: text(raw.month) ?? "",
    month_label: text(raw.month_label) ?? "",
    cutoff_on: text(raw.cutoff_on),
    version: num(raw.version) || 1,
    is_corrected: raw.is_corrected === true,
    correction_note: text(raw.correction_note),
    created_at: text(raw.created_at),
    currency: text(raw.currency) ?? "USD",
    sales_count: num(raw.sales_count),
    opening: { pending: num(opening.pending), eligible: num(opening.eligible) },
    sales: num(raw.sales),
    returns: num(raw.returns),
    adjustments: num(raw.adjustments),
    moved_to_eligible: num(raw.moved_to_eligible),
    paid: num(raw.paid),
    closing: { pending: num(closing.pending), eligible: num(closing.eligible) },
  };
}

export async function fetchShopEarnStatements(params: {
  page?: number;
  perPage?: number;
}): Promise<{
  statements: ShopEarnStatement[];
  pagination: ShopEarnPagination;
}> {
  const data = unwrap(
    await ApiService.get<ApiEnvelope<unknown>>(
      shopEarnEndpoints.statements({
        page: params.page,
        per_page: params.perPage,
      }),
    ),
  );
  const statements = list(data.statements).map(normalizeStatement);
  return {
    statements,
    pagination: toPagination(data.pagination, statements.length),
  };
}

export async function fetchShopEarnStatement(
  id: string | number,
  params?: { page?: number; perPage?: number },
): Promise<ShopEarnStatementDetail> {
  const data = unwrap(
    await ApiService.get<ApiEnvelope<unknown>>(
      shopEarnEndpoints.statement(id, {
        page: params?.page,
        per_page: params?.perPage,
      }),
    ),
  );
  const lines = list(data.lines).map((row) => {
    const line = rec(row);
    return {
      id: num(line.id),
      date: text(line.date),
      type: text(line.type) ?? "",
      label: text(line.label) ?? "",
      amount: num(line.amount),
      product: text(line.product),
      retailer: text(line.retailer),
      order_reference: text(line.order_reference),
      from_earlier_month: line.from_earlier_month === true,
      payout_reference: text(line.payout_reference),
    };
  });
  return {
    statement: normalizeStatement(data.statement),
    payouts: list(data.payouts).map((row) => {
      const p = rec(row);
      return {
        reference: text(p.reference) ?? "",
        date: text(p.date),
        amount: num(p.amount),
      };
    }),
    lines,
    versions: list(data.versions).map((row) => {
      const v = rec(row);
      return {
        id: num(v.id),
        version: num(v.version) || 1,
        created_at: text(v.created_at),
        is_latest: v.is_latest === true,
      };
    }),
    pagination: toPagination(data.pagination, lines.length),
  };
}
