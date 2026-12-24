import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppDispatch, useAppSelector, useTheme } from "@/src/hooks/hooks";
import { Theme } from "@/src/theme/colors";
import { fontSize, fonts } from "@/src/theme/fonts";
import {
  moderateHeightScale,
  moderateWidthScale,
  widthScale,
} from "@/src/theme/dimensions";
import AppImage from "@/src/components/AppImage";
import BuyBusinessPlanModal from "@/src/components/BuyBusinessPlanModal";
import StackHeader from "@/src/components/StackHeader";
import { StatusPill } from "@/src/components/ambassador/parts";
import FlowFooter from "@/src/components/reelFlow/flowFooter";
import { InfoNote } from "@/src/components/reelFlow/flowParts";
import {
  DisclosureNote,
  ShopEarnCard,
  ShopEarnScreenState,
  promotionLook,
  shopEarnDate,
  shopEarnMoney,
} from "@/src/components/shopEarn/shopEarnParts";
import { isRequestCanceled } from "@/src/services/api";
import Logger from "@/src/services/logger";
import {
  clearProductReel,
  fetchShopEarnProduct,
  fetchShopEarnPromotions,
  startProductReel,
} from "@/src/services/shopEarnService";
import {
  openFullImageModal,
  setBusinessPlansModalVisible,
} from "@/src/state/slices/generalSlice";
import type { ShopEarnProduct, ShopEarnPromotion } from "@/src/types/shopEarn";
import { getReelUploadGate } from "@/src/utils/reelUploadGate";

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      paddingHorizontal: moderateWidthScale(20),
      paddingTop: moderateHeightScale(16),
      paddingBottom: moderateHeightScale(28),
      gap: moderateHeightScale(18),
    },
    hero: {
      width: "100%",
      aspectRatio: 1.2,
      borderRadius: moderateWidthScale(20),
      backgroundColor: theme.white,
    },
    thumbs: {
      flexDirection: "row",
      gap: moderateWidthScale(10),
    },
    thumb: {
      width: widthScale(58),
      height: widthScale(58),
      borderRadius: moderateWidthScale(12),
      borderWidth: 2,
      borderColor: "transparent",
      overflow: "hidden",
      backgroundColor: theme.white,
    },
    thumbOn: {
      borderColor: theme.darkGreen,
    },
    thumbImage: {
      width: "100%",
      height: "100%",
    },
    info: {
      gap: moderateHeightScale(5),
    },
    brand: {
      fontSize: fontSize.size12,
      fontFamily: fonts.fontBold,
      color: theme.orangeBrownText,
      letterSpacing: 1,
      textTransform: "uppercase",
    },
    name: {
      fontSize: fontSize.size24,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
      lineHeight: fontSize.size24 * 1.2,
    },
    price: {
      marginTop: moderateHeightScale(2),
      fontSize: fontSize.size24,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    small: {
      fontSize: fontSize.size13,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
      lineHeight: fontSize.size13 * 1.4,
    },
    body: {
      fontSize: fontSize.size15,
      fontFamily: fonts.fontRegular,
      color: theme.darkGreen,
      lineHeight: fontSize.size15 * 1.5,
    },
    cardTitle: {
      fontSize: fontSize.size16,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    currentRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: moderateWidthScale(10),
    },
  });

/** One retailer product for the pro: terms, and how it can be promoted. */
export default function ShopEarnProductScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const businessStatus = useAppSelector((s) => s.user.businessStatus);
  const userRole = useAppSelector((s) => s.user.userRole);

  const [product, setProduct] = useState<ShopEarnProduct | null>(null);
  /** The pro's live / in-review recommendation: only one at a time. */
  const [current, setCurrent] = useState<ShopEarnPromotion | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [photo, setPhoto] = useState(0);
  const [planModalVisible, setPlanModalVisible] = useState(false);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    if (!id) return;
    const request = ++requestRef.current;
    setError(null);
    try {
      const [fresh, mine] = await Promise.all([
        fetchShopEarnProduct(id),
        fetchShopEarnPromotions({ productId: id, placement: "marketplace" }),
      ]);
      if (request !== requestRef.current) return;
      setProduct(fresh);
      setCurrent(
        mine.promotions.find(
          (p) => p.status === "live" || p.status === "in_review",
        ) ?? null,
      );
    } catch (err) {
      if (request !== requestRef.current || isRequestCanceled(err)) return;
      Logger.warn("Shop & Earn product load failed:", err);
      setError(err);
    }
  }, [id]);

  // Fresh on every visit: the recommendation may have just been posted.
  // Back from Reel Studio: its product mark is no longer needed.
  useFocusEffect(
    useCallback(() => {
      clearProductReel();
      void load();
    }, [load]),
  );
  useEffect(() => () => clearProductReel(), []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const openRecommend = useCallback(() => {
    if (!product) return;
    // New recommendation: same plan rule as a reel. Editing one already posted
    // stays open
    if (!current && getReelUploadGate(businessStatus, userRole) === "plan") {
      setPlanModalVisible(true);
      return;
    }
    router.push({
      pathname: "/(main)/shopEarn/recommend",
      params: {
        productId: String(product.id),
        ...(current && { promotionId: String(current.id) }),
      },
    } as any);
  }, [businessStatus, current, product, router, userRole]);

  const makeReel = useCallback(() => {
    if (!product) return;
    // Same rule as every other reel: an active plan (staff use the owner's)
    if (getReelUploadGate(businessStatus, userRole) === "plan") {
      setPlanModalVisible(true);
      return;
    }
    startProductReel(product);
    router.push("/(main)/reelStudio" as any);
  }, [businessStatus, product, router, userRole]);

  const header = <StackHeader title={t("mpPdTitle")} showLine={false} />;

  if (!product) {
    return (
      <View style={styles.container}>
        {header}
        <ShopEarnScreenState error={error} onRetry={() => void load()} />
      </View>
    );
  }

  const canRecommend = product.available && product.placements.marketplace;
  const canReel = product.available && product.placements.reels;
  const placementsText =
    canRecommend && canReel
      ? t("saePlacementsBoth")
      : canRecommend
        ? t("saePlacementMarketplace")
        : canReel
          ? t("saePlacementReels")
          : null;
  const checked =
    product.price != null ? shopEarnDate(product.price_checked_at) : null;
  const look = current
    ? promotionLook(current.status, current.is_showing)
    : null;

  const recommendAction = {
    label: current ? t("saeEditRecommendation") : t("saePromoteInMarketplace"),
    onPress: openRecommend,
    icon: current ? ("edit" as const) : ("storefront" as const),
  };
  const reelAction = {
    label: t("saeMakeReel"),
    onPress: makeReel,
    icon: "videocam" as const,
  };

  return (
    <View style={styles.container}>
      {header}
      <ScrollView
        contentContainerStyle={[
          styles.content,
          !canRecommend &&
            !canReel && {
              paddingBottom: insets.bottom + moderateHeightScale(28),
            },
        ]}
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
        <TouchableOpacity
          activeOpacity={0.95}
          disabled={product.images.length === 0}
          onPress={() =>
            dispatch(
              openFullImageModal({
                images: product.images,
                initialIndex: photo,
              }),
            )
          }
          accessibilityRole="imagebutton"
          accessibilityLabel={product.name}
        >
          <AppImage
            uri={product.images[photo] ?? product.images[0]}
            style={styles.hero}
            contentFit="contain"
          />
        </TouchableOpacity>
        {product.images.length > 1 ? (
          <View style={styles.thumbs}>
            {product.images.map((url, i) => (
              <TouchableOpacity
                key={`${i}-${url}`}
                activeOpacity={0.8}
                onPress={() => setPhoto(i)}
                style={[styles.thumb, i === photo && styles.thumbOn]}
                accessibilityRole="button"
                accessibilityLabel={t("mpPdShowPhoto", {
                  current: i + 1,
                  total: product.images.length,
                })}
                accessibilityState={{ selected: i === photo }}
              >
                <AppImage
                  uri={url}
                  style={styles.thumbImage}
                  contentFit="contain"
                />
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        <View style={styles.info}>
          {product.brand ? (
            <Text style={styles.brand}>{product.brand}</Text>
          ) : null}
          <Text style={styles.name} accessibilityRole="header">
            {product.name}
          </Text>
          {product.category ? (
            <Text style={styles.small}>{product.category}</Text>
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

        {!product.available ? (
          <InfoNote
            tone="warm"
            icon="info-outline"
            text={t("saeProductEndedNote")}
          />
        ) : null}

        {current && look ? (
          <ShopEarnCard tone="info">
            <View style={styles.currentRow}>
              <Text style={styles.cardTitle}>{t("saeYourRecommendation")}</Text>
              <StatusPill
                label={current.status_label}
                tone={look.tone}
                icon={look.icon}
              />
            </View>
            {current.note ? (
              <Text style={styles.body}>{current.note}</Text>
            ) : null}
            {current.hidden_reason ? (
              <Text style={styles.small}>{current.hidden_reason}</Text>
            ) : null}
          </ShopEarnCard>
        ) : null}

        {product.description ? (
          <Text style={styles.body}>{product.description}</Text>
        ) : null}

        {placementsText ? (
          <ShopEarnCard tone="info">
            <Text style={styles.cardTitle}>{t("saePromotionOptions")}</Text>
            <Text style={styles.body}>{placementsText}</Text>
          </ShopEarnCard>
        ) : null}

        {product.pro_terms ? (
          <ShopEarnCard tone="info">
            <Text style={styles.cardTitle}>{t("saeProTerms")}</Text>
            <Text style={styles.body}>{product.pro_terms}</Text>
          </ShopEarnCard>
        ) : null}

        <Text style={styles.small}>
          {product.samples_offered
            ? t("saeSamplesOffered")
            : t("saeSamplesNotOffered")}
        </Text>

        <DisclosureNote text={product.disclosure} boxed />
      </ScrollView>

      {canReel ? (
        <FlowFooter
          secondary={canRecommend ? recommendAction : null}
          primary={reelAction}
        />
      ) : canRecommend ? (
        <FlowFooter primary={recommendAction} />
      ) : null}

      <BuyBusinessPlanModal
        visible={planModalVisible}
        onClose={() => setPlanModalVisible(false)}
        onViewPlans={() => {
          setPlanModalVisible(false);
          dispatch(setBusinessPlansModalVisible(true));
        }}
      />
    </View>
  );
}
