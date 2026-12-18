import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/src/hooks/hooks";
import { Theme } from "@/src/theme/colors";
import { fontSize, fonts } from "@/src/theme/fonts";
import {
  heightScale,
  moderateHeightScale,
  moderateWidthScale,
  widthScale,
} from "@/src/theme/dimensions";
import StackHeader from "@/src/components/StackHeader";
import MarketplaceEmptyState from "@/src/components/marketplace/MarketplaceEmptyState";
import ProductGallery from "@/src/components/marketplace/detail/ProductGallery";
import FlowButton from "@/src/components/reelFlow/flowButton";
import { flowFooterBottomPad } from "@/src/components/reelFlow/flowFooter";
import { FlowCard } from "@/src/components/reelFlow/flowParts";
import RetailerBrowser, {
  openInPhoneBrowser,
} from "@/src/components/shopEarn/RetailerBrowser";
import {
  DisclosureNote,
  ProRow,
  ShopEarnCard,
  shopEarnDate,
  shopEarnErrorMessage,
  shopEarnErrorStatus,
  shopEarnMoney,
} from "@/src/components/shopEarn/shopEarnParts";
import { useNotificationContext } from "@/src/contexts/NotificationContext";
import { isRequestCanceled } from "@/src/services/api";
import Logger from "@/src/services/logger";
import {
  fetchRetailerProduct,
  requestRetailerShopLink,
} from "@/src/services/shopEarnService";
import type { RetailerProductDetail } from "@/src/types/shopEarn";
import { resetToDashboardHome } from "@/src/utils/navigation";

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    centered: {
      flex: 1,
      justifyContent: "center",
    },
    body: {
      paddingHorizontal: moderateWidthScale(20),
      paddingTop: moderateHeightScale(18),
      paddingBottom: moderateHeightScale(28),
      gap: moderateHeightScale(18),
    },
    info: {
      gap: moderateHeightScale(6),
    },
    soldBy: {
      fontSize: fontSize.size15,
      fontFamily: fonts.fontMedium,
      color: theme.lightGreen,
    },
    name: {
      fontSize: fontSize.size26,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
      lineHeight: fontSize.size26 * 1.2,
    },
    price: {
      marginTop: moderateHeightScale(4),
      fontSize: fontSize.size28,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    small: {
      fontSize: fontSize.size13,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
      lineHeight: fontSize.size13 * 1.4,
    },
    description: {
      fontSize: fontSize.size15,
      fontFamily: fonts.fontRegular,
      color: theme.darkGreen,
      lineHeight: fontSize.size15 * 1.5,
    },
    sectionTitle: {
      fontSize: fontSize.size18,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    card: {
      padding: moderateWidthScale(16),
      gap: moderateHeightScale(12),
    },
    note: {
      fontSize: fontSize.size15,
      fontFamily: fonts.fontRegular,
      color: theme.darkGreen,
      lineHeight: fontSize.size15 * 1.45,
    },
    recommendations: {
      gap: moderateHeightScale(12),
    },
    storeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: moderateWidthScale(12),
    },
    storeIcon: {
      width: widthScale(36),
      height: widthScale(36),
      borderRadius: widthScale(18),
      backgroundColor: theme.orangeBrown01,
      alignItems: "center",
      justifyContent: "center",
    },
    storeText: {
      flex: 1,
      fontSize: fontSize.size14,
      fontFamily: fonts.fontMedium,
      color: theme.darkGreen,
      lineHeight: fontSize.size14 * 1.4,
    },
    link: {
      minHeight: heightScale(44),
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: moderateWidthScale(4),
    },
    linkText: {
      fontSize: fontSize.size14,
      fontFamily: fonts.fontBold,
      color: theme.selectCard,
    },
    bar: {
      paddingHorizontal: moderateWidthScale(20),
      paddingTop: moderateHeightScale(12),
      gap: moderateHeightScale(10),
      backgroundColor: theme.background,
      borderTopWidth: 1,
      borderTopColor: theme.borderLight,
    },
    blockedText: {
      flex: 1,
      fontSize: fontSize.size15,
      fontFamily: fonts.fontMedium,
      color: theme.darkGreen,
      lineHeight: fontSize.size15 * 1.4,
    },
  });

/**
 * A retailer's product (Shop & Earn). Buy opens the retailer's own site: no
 * FreshPass cart, payment or order. Opened with `promotionId` from a pro's
 * Reel, without one from a Marketplace card or the saved list.
 */
export default function RetailerProductScreen() {
  const { productId, promotionId } = useLocalSearchParams<{
    productId?: string;
    promotionId?: string;
  }>();
  // A link to another product or pro starts over: never the last pro's post
  return <RetailerProductPage key={`${productId}-${promotionId ?? ""}`} />;
}

function RetailerProductPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const { showBanner } = useNotificationContext();
  const params = useLocalSearchParams<{
    productId?: string;
    promotionId?: string;
  }>();
  const productId = params.productId;

  // Whose post the customer is buying from. Stays for as long as this page is
  // open, also after coming back from the retailer.
  const [promotionId, setPromotionId] = useState<number | null>(() => {
    const id = Number(params.promotionId);
    return Number.isFinite(id) && id > 0 ? id : null;
  });

  const [product, setProduct] = useState<RetailerProductDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestRef.current;
    setError(null);
    try {
      if (!productId) {
        const missing: Error & { status?: number } = new Error(
          t("productNoLongerAvailable"),
        );
        missing.status = 404;
        throw missing;
      }
      const fresh = await fetchRetailerProduct(productId, promotionId);
      if (request === requestRef.current) setProduct(fresh);
    } catch (err) {
      if (request !== requestRef.current || isRequestCanceled(err)) return;
      Logger.warn("Retailer product load failed:", err);
      // Paused, ended or switched off: there is nothing left to buy here
      if (shopEarnErrorStatus(err) === 404) setProduct(null);
      setError(err);
    }
  }, [productId, promotionId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else resetToDashboardHome();
  }, [router]);

  // ── Buy ─────────────────────────────────────────────────────────

  /** Promotion of the running tap; "page" = the main button. */
  const [buying, setBuying] = useState<number | "page" | null>(null);
  const buyingRef = useRef(false);
  const [browser, setBrowser] = useState<{
    url: string;
    domain: string | null;
  } | null>(null);

  const buy = useCallback(
    async (from: number | "page") => {
      if (!productId || buyingRef.current) return;
      buyingRef.current = true;
      setBuying(from);
      const promotion = from === "page" ? promotionId : from;
      try {
        // A new link for every tap, opened straight away and never kept
        const link = await requestRetailerShopLink(productId, promotion);
        if (link.browser === "regular") await openInPhoneBrowser(link.url);
        else setBrowser({ url: link.url, domain: link.retailerDomain });
        // Bought from a recommendation: the page stays with that pro
        if (promotion !== promotionId) setPromotionId(promotion);
      } catch (err) {
        if (isRequestCanceled(err)) return;
        Logger.warn("Retailer buy failed:", err);
        showBanner(t("error"), shopEarnErrorMessage(err), "error", 4000);
        const status = shopEarnErrorStatus(err);
        // The post or the product ended meanwhile: show what is true now.
        // Never sent again without the promotion.
        if (status === 422 || status === 404) void load();
      } finally {
        buyingRef.current = false;
        setBuying(null);
      }
    },
    [load, productId, promotionId, showBanner, t],
  );

  const closeBrowser = useCallback(() => setBrowser(null), []);

  const gallery = useMemo(() => {
    const urls = product?.images.length
      ? product.images
      : product?.imageUri
        ? [product.imageUri]
        : [];
    return urls.map((url, id) => ({ id, url }));
  }, [product]);

  // ── Render ──────────────────────────────────────────────────────

  // No cart icon: these products never go into the FreshPass cart
  const header = (
    <StackHeader title={t("mpPdTitle")} onBack={goBack} showLine={false} />
  );

  if (!product) {
    const gone = shopEarnErrorStatus(error) === 404;
    return (
      <View style={styles.container}>
        {header}
        <View style={styles.centered}>
          {error == null ? (
            <ActivityIndicator size="large" color={theme.darkGreen} />
          ) : gone ? (
            <MarketplaceEmptyState
              icon="package-variant-closed-remove"
              title={t("productUnavailableTitle")}
              message={t("productNoLongerAvailable")}
              actionLabel={t("back")}
              onAction={goBack}
            />
          ) : (
            <MarketplaceEmptyState
              icon="wifi-off"
              title={t("mpPdLoadError")}
              message={shopEarnErrorMessage(error)}
              actionLabel={t("retry")}
              onAction={() => void load()}
            />
          )}
        </View>
      </View>
    );
  }

  const retailerName = product.retailer.name;
  const checked =
    product.price != null ? shopEarnDate(product.priceCheckedAt) : null;
  const { promotion } = product;
  const recommendations = product.recommendations.filter(
    (item) => item.id !== promotion?.id,
  );
  const returnUrl = product.retailer.returnPolicyUrl;
  const buyLabel = retailerName
    ? t("saeBuyAt", { name: retailerName })
    : t("saeBuy");

  return (
    <View style={styles.container}>
      {header}
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={theme.darkGreen}
            colors={[theme.darkGreen]}
          />
        }
      >
        <ProductGallery
          images={gallery}
          productId={String(product.id)}
          productName={product.name}
          isFavorite={product.isFavorite}
          retailer
        />

        <View style={styles.body}>
          <View style={styles.info}>
            <Text style={styles.name} accessibilityRole="header">
              {product.name}
            </Text>
            {retailerName ? (
              <Text style={styles.soldBy}>
                {t("saeSoldBy", { name: retailerName })}
              </Text>
            ) : null}
            {product.price != null ? (
              <Text style={styles.price}>{shopEarnMoney(product.price)}</Text>
            ) : null}
            {checked ? (
              <Text style={styles.small}>
                {t("saePriceCheckedNote", { date: checked })}
              </Text>
            ) : null}
          </View>

          {promotion ? (
            <ShopEarnCard tone="info">
              <ProRow
                name={promotion.pro.name}
                imageUrl={promotion.pro.imageUrl}
                caption={
                  promotion.type === "reel"
                    ? t("saeFromReelBy")
                    : t("saeRecommendedBy")
                }
              />
              {promotion.note ? (
                <Text style={styles.note}>{promotion.note}</Text>
              ) : null}
            </ShopEarnCard>
          ) : null}

          {product.description ? (
            <Text style={styles.description}>{product.description}</Text>
          ) : null}

          <FlowCard style={styles.card}>
            <View style={styles.storeRow}>
              <View style={styles.storeIcon}>
                <MaterialIcons
                  name="storefront"
                  size={moderateWidthScale(19)}
                  color={theme.selectCard}
                />
              </View>
              <View style={{ flex: 1 }}>
                {retailerName ? (
                  <Text style={styles.storeText}>
                    {t("saeSoldByRetailer", { name: retailerName })}
                  </Text>
                ) : null}
                <Text style={styles.small}>{t("saeRetailerSiteNote")}</Text>
              </View>
            </View>
            {product.retailer.returnWindowDays != null || returnUrl ? (
              <View style={styles.storeRow}>
                <View style={styles.storeIcon}>
                  <MaterialIcons
                    name="assignment-return"
                    size={moderateWidthScale(19)}
                    color={theme.selectCard}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  {product.retailer.returnWindowDays != null ? (
                    <Text style={styles.storeText}>
                      {t("saeReturnWindow", {
                        days: product.retailer.returnWindowDays,
                      })}
                    </Text>
                  ) : null}
                  {returnUrl ? (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => {
                        openInPhoneBrowser(returnUrl).catch((err) => {
                          Logger.warn("Return policy link failed:", err);
                          showBanner(
                            t("error"),
                            t("somethingWentWrong"),
                            "error",
                          );
                        });
                      }}
                      style={styles.link}
                      accessibilityRole="link"
                    >
                      <Text style={styles.linkText}>
                        {t("saeReturnPolicy")}
                      </Text>
                      <MaterialIcons
                        name="open-in-new"
                        size={moderateWidthScale(16)}
                        color={theme.selectCard}
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            ) : null}
          </FlowCard>

          {recommendations.length > 0 ? (
            <View style={styles.recommendations}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                {t("saeRecommendations")}
              </Text>
              {recommendations.map((item) => (
                <ShopEarnCard key={item.id} tone="info">
                  <ProRow
                    name={item.pro.name}
                    imageUrl={item.pro.imageUrl}
                    caption={t("saeFreshPassPro")}
                  />
                  {item.note ? (
                    <Text style={styles.note}>{item.note}</Text>
                  ) : null}
                  <DisclosureNote text={item.disclosure} />
                  <FlowButton
                    compact
                    icon="shopping-bag"
                    label={
                      item.pro.name
                        ? t("saeShopProLink", { name: item.pro.name })
                        : buyLabel
                    }
                    onPress={() => void buy(item.id)}
                    loading={buying === item.id}
                    disabled={buying != null && buying !== item.id}
                  />
                </ShopEarnCard>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View
        style={[
          styles.bar,
          { paddingBottom: flowFooterBottomPad(insets.bottom) },
        ]}
      >
        {product.canBuy ? (
          <>
            <DisclosureNote text={product.disclosure} />
            <FlowButton
              compact
              singleLine
              icon="shopping-bag"
              label={buyLabel}
              onPress={() => void buy("page")}
              loading={buying === "page"}
              disabled={buying != null && buying !== "page"}
              accessibilityHint={t("saeBuyHint")}
            />
          </>
        ) : (
          <View style={styles.storeRow}>
            <MaterialIcons
              name="info-outline"
              size={moderateWidthScale(22)}
              color={theme.selectCard}
            />
            <Text style={styles.blockedText}>
              {product.buyBlockedReason ?? t("productNoLongerAvailable")}
            </Text>
          </View>
        )}
      </View>

      <RetailerBrowser
        url={browser?.url ?? null}
        domain={browser?.domain ?? null}
        onClose={closeBrowser}
      />
    </View>
  );
}
