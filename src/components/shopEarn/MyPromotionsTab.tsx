import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/src/hooks/hooks";
import { Theme } from "@/src/theme/colors";
import { fontSize, fonts } from "@/src/theme/fonts";
import {
  moderateHeightScale,
  moderateWidthScale,
} from "@/src/theme/dimensions";
import { FilterChips } from "@/src/components/affiliate/affiliateParts";
import { usePagedList } from "@/src/components/affiliate/usePagedList";
import { StatusPill } from "@/src/components/ambassador/parts";
import MarketplaceEmptyState from "@/src/components/marketplace/MarketplaceEmptyState";
import FlowButton from "@/src/components/reelFlow/flowButton";
import { InfoNote } from "@/src/components/reelFlow/flowParts";
import {
  ProductRow,
  ShopEarnCard,
  ShopEarnScreenState,
  promotionLook,
  shopEarnDate,
  shopEarnErrorMessage,
  shopEarnErrorStatus,
} from "@/src/components/shopEarn/shopEarnParts";
import { useNotificationContext } from "@/src/contexts/NotificationContext";
import { isRequestCanceled } from "@/src/services/api";
import {
  fetchShopEarnPromotions,
  withdrawPromotion,
} from "@/src/services/shopEarnService";
import type {
  ShopEarnPromotion,
  ShopEarnPromotionStatus,
} from "@/src/types/shopEarn";

const PER_PAGE = 20;

type Filter = "all" | ShopEarnPromotionStatus;

const promotionKey = (p: ShopEarnPromotion) => p.id;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    chips: {
      // The list below must not squeeze the chips
      flexGrow: 0,
      flexShrink: 0,
      marginVertical: moderateHeightScale(14),
    },
    content: {
      flexGrow: 1,
      paddingHorizontal: moderateWidthScale(16),
      gap: moderateHeightScale(12),
    },
    top: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: moderateWidthScale(10),
    },
    placement: {
      flexShrink: 1,
      fontSize: fontSize.size13,
      fontFamily: fonts.fontMedium,
      color: theme.lightGreen,
    },
    text: {
      fontSize: fontSize.size15,
      fontFamily: fonts.fontRegular,
      color: theme.darkGreen,
      lineHeight: fontSize.size15 * 1.45,
    },
    date: {
      fontSize: fontSize.size12,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
    },
    actions: {
      flexDirection: "row",
      gap: moderateWidthScale(10),
    },
    action: {
      flex: 1,
    },
    state: {
      flex: 1,
      justifyContent: "center",
    },
    footer: {
      paddingVertical: moderateHeightScale(16),
    },
  });

/** Every recommendation and product Reel of this pro, newest first. */
export default function MyPromotionsTab() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const { showBanner } = useNotificationContext();
  const [filter, setFilter] = useState<Filter>("all");
  const [withdrawingId, setWithdrawingId] = useState<number | null>(null);
  const withdrawingRef = useRef(false);

  const fetchPage = useCallback(
    async (page: number) => {
      const result = await fetchShopEarnPromotions({
        status: filter === "all" ? undefined : filter,
        page,
        perPage: PER_PAGE,
      });
      return {
        items: result.promotions,
        lastPage: result.pagination.last_page,
        total: result.pagination.total,
      };
    },
    [filter],
  );

  // Reloads on focus: there are no push notifications for these
  const list = usePagedList({
    fetchPage,
    getKey: promotionKey,
    logLabel: "Shop & Earn promotions",
    onRefreshError: (err) =>
      showBanner(t("error"), shopEarnErrorMessage(err), "error"),
  });

  const { reload } = list;
  const doWithdraw = useCallback(
    async (item: ShopEarnPromotion) => {
      if (withdrawingRef.current) return;
      withdrawingRef.current = true;
      setWithdrawingId(item.id);
      try {
        await withdrawPromotion(item.id);
        showBanner(t("success"), t("saeWithdrawn"), "success", 2500);
      } catch (err) {
        if (isRequestCanceled(err)) return;
        showBanner(t("error"), shopEarnErrorMessage(err), "error", 4000);
      } finally {
        withdrawingRef.current = false;
        setWithdrawingId(null);
        void reload("quiet");
      }
    },
    [reload, showBanner, t],
  );

  const confirmWithdraw = useCallback(
    (item: ShopEarnPromotion) => {
      Alert.alert(
        t("saeWithdrawTitle"),
        item.placement === "reel"
          ? t("saeWithdrawReelText")
          : t("saeWithdrawText"),
        [
          { text: t("cancel"), style: "cancel" },
          {
            text: t("saeWithdraw"),
            style: "destructive",
            onPress: () => void doWithdraw(item),
          },
        ],
      );
    },
    [doWithdraw, t],
  );

  if (shopEarnErrorStatus(list.error) === 403) {
    return (
      <ShopEarnScreenState
        error={list.error}
        onRetry={() => void list.reload("initial")}
      />
    );
  }

  const renderItem = ({ item }: { item: ShopEarnPromotion }) => {
    const look = promotionLook(item.status, item.is_showing);
    const isReel = item.placement === "reel";
    const body = isReel ? item.reel?.caption : item.note;
    const posted = shopEarnDate(item.submitted_at);
    return (
      <ShopEarnCard tone="info">
        <View style={styles.top}>
          <Text style={styles.placement} numberOfLines={1}>
            {item.placement_label}
          </Text>
          <StatusPill
            label={item.status_label}
            tone={look.tone}
            icon={look.icon}
          />
        </View>
        <ProductRow
          image={item.reel?.thumbnail_url ?? item.product.image}
          imageFit={item.reel?.thumbnail_url ? "cover" : "contain"}
          brand={item.product.brand}
          name={item.product.name}
        />
        {body ? (
          <Text style={styles.text} numberOfLines={4}>
            {body}
          </Text>
        ) : null}
        {item.review_note ? (
          <InfoNote
            tone="error"
            icon="error-outline"
            title={t("saeNoteFromFreshPass")}
            text={item.review_note}
          />
        ) : null}
        {item.hidden_reason ? (
          <InfoNote
            tone="warm"
            icon="visibility-off"
            title={t("saeNotShowing")}
            text={item.hidden_reason}
          />
        ) : null}
        {isReel && item.reel && item.status !== "ended" ? (
          <Text style={styles.date}>{t("saeEditInMyReels")}</Text>
        ) : null}
        {posted ? (
          <Text style={styles.date}>{t("saePostedOn", { date: posted })}</Text>
        ) : null}
        {item.can_edit || item.can_withdraw ? (
          <View style={styles.actions}>
            {item.can_withdraw ? (
              <FlowButton
                variant="outline"
                compact
                singleLine
                label={t("saeWithdraw")}
                onPress={() => confirmWithdraw(item)}
                loading={withdrawingId === item.id}
                disabled={withdrawingId != null && withdrawingId !== item.id}
                style={styles.action}
              />
            ) : null}
            {item.can_edit ? (
              <FlowButton
                compact
                singleLine
                icon="edit"
                label={t("edit")}
                onPress={() =>
                  router.push({
                    pathname: "/(main)/shopEarn/recommend",
                    params: {
                      productId: String(item.product.id),
                      promotionId: String(item.id),
                    },
                  } as any)
                }
                disabled={withdrawingId === item.id}
                style={styles.action}
              />
            ) : null}
          </View>
        ) : null}
      </ShopEarnCard>
    );
  };

  return (
    <View style={styles.container}>
      <FilterChips<Filter>
        items={[
          { key: "all", label: t("all") },
          { key: "live", label: t("saeStatusLive") },
          { key: "in_review", label: t("saeStatusInReview") },
          { key: "rejected", label: t("saeStatusRejected") },
          { key: "withdrawn", label: t("saeStatusWithdrawn") },
          { key: "ended", label: t("saeStatusEnded") },
        ]}
        value={filter}
        onChange={setFilter}
        style={styles.chips}
      />
      <FlatList
        data={list.items}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + moderateHeightScale(28) },
        ]}
        ListEmptyComponent={
          <View style={styles.state}>
            {list.error ? (
              <MarketplaceEmptyState
                icon="wifi-off"
                title={t("somethingWentWrong")}
                message={shopEarnErrorMessage(list.error)}
                actionLabel={t("retry")}
                onAction={() => void list.reload("initial")}
              />
            ) : !list.loaded ? (
              <ActivityIndicator size="large" color={theme.darkGreen} />
            ) : (
              <MarketplaceEmptyState
                icon="bullhorn-outline"
                title={t("saePromotionsEmptyTitle")}
                message={
                  filter === "all" ? t("saePromotionsEmptyText") : undefined
                }
              />
            )}
          </View>
        }
        ListFooterComponent={
          list.loadingMore ? (
            <ActivityIndicator style={styles.footer} color={theme.darkGreen} />
          ) : null
        }
        onEndReached={() => void list.loadMore()}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={list.refreshing}
            onRefresh={() => void list.reload("refresh")}
            tintColor={theme.darkGreen}
            colors={[theme.darkGreen]}
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
