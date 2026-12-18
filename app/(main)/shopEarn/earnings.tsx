import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import dayjs from "dayjs";
import { useRouter } from "expo-router";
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
import { FilterChips } from "@/src/components/affiliate/affiliateParts";
import { usePagedList } from "@/src/components/affiliate/usePagedList";
import { StatusPill } from "@/src/components/ambassador/parts";
import MarketplaceEmptyState from "@/src/components/marketplace/MarketplaceEmptyState";
import { FlowCard } from "@/src/components/reelFlow/flowParts";
import {
  ShopEarnCard,
  ShopEarnLinkRow,
  ShopEarnScreenState,
  payoutLook,
  saleLook,
  shopEarnDate,
  shopEarnDateTime,
  shopEarnErrorMessage,
  shopEarnErrorStatus,
  shopEarnMoney,
  signedMoney,
} from "@/src/components/shopEarn/shopEarnParts";
import { rtlMirror } from "@/src/constant/rtl";
import { useNotificationContext } from "@/src/contexts/NotificationContext";
import { fetchShopEarnEarnings } from "@/src/services/shopEarnService";
import type {
  ShopEarnEarnings,
  ShopEarnSale,
  ShopEarnSaleStatus,
} from "@/src/types/shopEarn";

const PER_PAGE = 20;

type Filter = "all" | ShopEarnSaleStatus;

const saleKey = (s: ShopEarnSale) => s.id;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      flexGrow: 1,
      paddingTop: moderateHeightScale(16),
      gap: moderateHeightScale(12),
    },
    top: {
      gap: moderateHeightScale(16),
      paddingBottom: moderateHeightScale(4),
    },
    gutter: {
      marginHorizontal: moderateWidthScale(16),
    },
    // Balances
    balance: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: moderateWidthScale(12),
      paddingVertical: moderateHeightScale(13),
      borderBottomWidth: 1,
      borderBottomColor: theme.borderLight,
    },
    balanceText: {
      flex: 1,
      gap: moderateHeightScale(2),
    },
    balanceLabel: {
      fontSize: fontSize.size17,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    balanceAmount: {
      fontSize: fontSize.size18,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
      fontVariant: ["tabular-nums"],
    },
    updated: {
      fontSize: fontSize.size12,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
      textAlign: "center",
      lineHeight: fontSize.size12 * 1.45,
    },
    sectionTitle: {
      fontSize: fontSize.size18,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    // Month
    month: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      minHeight: heightScale(48),
      borderRadius: moderateWidthScale(14),
      borderWidth: 1,
      borderColor: theme.borderLight,
      backgroundColor: theme.white,
    },
    monthBtn: {
      width: widthScale(48),
      height: heightScale(48),
      alignItems: "center",
      justifyContent: "center",
    },
    off: {
      opacity: 0.3,
    },
    monthText: {
      fontSize: fontSize.size16,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
      textAlign: "center",
    },
    monthLink: {
      fontSize: fontSize.size12,
      fontFamily: fonts.fontMedium,
      color: theme.selectCard,
      textAlign: "center",
    },
    // Rows of label + amount
    card: {
      padding: moderateWidthScale(16),
      gap: moderateHeightScale(10),
    },
    line: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: moderateWidthScale(12),
    },
    lineLabel: {
      flex: 1,
      fontSize: fontSize.size14,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
      lineHeight: fontSize.size14 * 1.35,
    },
    lineValue: {
      fontSize: fontSize.size14,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
      fontVariant: ["tabular-nums"],
    },
    // Sale
    saleName: {
      flex: 1,
      fontSize: fontSize.size16,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
      lineHeight: fontSize.size16 * 1.25,
    },
    saleAmount: {
      fontSize: fontSize.size17,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
      fontVariant: ["tabular-nums"],
    },
    meta: {
      fontSize: fontSize.size13,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
      lineHeight: fontSize.size13 * 1.4,
    },
    statusRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: moderateWidthScale(10),
    },
    divider: {
      height: 1,
      backgroundColor: theme.borderLight,
    },
    state: {
      flex: 1,
      justifyContent: "center",
      paddingVertical: moderateHeightScale(24),
    },
    footer: {
      paddingVertical: moderateHeightScale(16),
    },
  });

/** Affiliate Sales & Commissions: balances, sales, payouts. */
export default function ShopEarnEarningsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const { showBanner } = useNotificationContext();

  /** YYYY-MM, or null = everything. */
  const [month, setMonth] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [summary, setSummary] = useState<ShopEarnEarnings | null>(null);
  /** Month the totals on screen belong to (a late answer never replaces them). */
  const [summaryMonth, setSummaryMonth] = useState<string | null>(null);
  const monthRef = useRef(month);
  monthRef.current = month;
  const [openId, setOpenId] = useState<number | null>(null);

  const fetchPage = useCallback(
    async (page: number) => {
      const result = await fetchShopEarnEarnings({
        month,
        status: filter === "all" ? null : filter,
        page,
        perPage: PER_PAGE,
      });
      if (page === 1 && monthRef.current === month) {
        setSummary(result);
        setSummaryMonth(month);
      }
      return {
        items: result.sales,
        lastPage: result.pagination.last_page,
        total: result.pagination.total,
      };
    },
    [filter, month],
  );

  const list = usePagedList({
    fetchPage,
    getKey: saleKey,
    logLabel: "Shop & Earn earnings",
    onRefreshError: (err) =>
      showBanner(t("error"), shopEarnErrorMessage(err), "error"),
  });

  const thisMonth = dayjs().format("YYYY-MM");
  const shiftMonth = useCallback(
    (by: number) =>
      setMonth((current) =>
        // From "All time", the arrow opens the current month first
        current == null
          ? dayjs().format("YYYY-MM")
          : dayjs(`${current}-01`).add(by, "month").format("YYYY-MM"),
      ),
    [],
  );

  const header = (
    <StackHeader title={t("saeSalesCommissions")} showLine={false} />
  );

  if (!summary || shopEarnErrorStatus(list.error) === 403) {
    return (
      <View style={styles.container}>
        {header}
        <ShopEarnScreenState
          error={list.error}
          onRetry={() => void list.reload("initial")}
        />
      </View>
    );
  }

  const { balances, totals, payouts } = summary;
  const totalsReady = summaryMonth === month;
  const money = (amount: number) => shopEarnMoney(amount, summary.currency);
  const updated = shopEarnDateTime(summary.updated_at);

  const line = (label: string, value: string) => (
    <View style={styles.line} key={label}>
      <Text style={styles.lineLabel}>{label}</Text>
      <Text style={styles.lineValue}>{value}</Text>
    </View>
  );

  const balance = (label: string, value: string, note?: string | null) => (
    <View style={styles.balance}>
      <View style={styles.balanceText}>
        <Text style={styles.balanceLabel}>{label}</Text>
        {note ? <Text style={styles.meta}>{note}</Text> : null}
      </View>
      <Text style={styles.balanceAmount}>{value}</Text>
    </View>
  );

  // Another month is loading: never show the old month's numbers under it
  const total = (label: string, value: string) =>
    line(label, totalsReady ? value : "–");

  const renderSale = ({ item }: { item: ShopEarnSale }) => {
    const look = saleLook(item.status);
    const open = openId === item.id;
    const saleMoney = (value: number | null) =>
      value == null ? t("saeNotSetYet") : shopEarnMoney(value, item.currency);
    const meta = [
      item.retailer,
      shopEarnDate(item.sold_at),
      item.quantity != null ? t("saeQuantity", { count: item.quantity }) : null,
    ]
      .filter(Boolean)
      .join(" · ");
    return (
      <ShopEarnCard tone="info" style={styles.gutter}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => setOpenId(open ? null : item.id)}
          style={{ gap: moderateHeightScale(8) }}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
        >
          <View style={styles.line}>
            <Text style={styles.saleName} numberOfLines={2}>
              {item.product ?? t("saeSaleNoProduct")}
            </Text>
            <Text style={styles.saleAmount}>{saleMoney(item.amount)}</Text>
          </View>
          <Text style={styles.meta}>{meta}</Text>
          {item.credited != null && item.returned ? (
            <Text style={styles.meta}>
              {t("saeSaleAndReturn", {
                sale: signedMoney(item.credited, item.currency),
                returned: signedMoney(item.returned, item.currency),
              })}
            </Text>
          ) : null}
          <View style={styles.statusRow}>
            <StatusPill
              label={item.status_label}
              tone={look.tone}
              icon={look.icon}
            />
            <MaterialIcons
              name={open ? "expand-less" : "expand-more"}
              size={moderateWidthScale(24)}
              color={theme.darkGreen}
            />
          </View>
          {item.reason ? <Text style={styles.meta}>{item.reason}</Text> : null}
        </TouchableOpacity>

        {open ? (
          <>
            <View style={styles.divider} />
            {item.sale_amount != null
              ? line(
                  t("saeCustomerPaid"),
                  shopEarnMoney(item.sale_amount, item.currency),
                )
              : null}
            {line(t("saeYourCommission"), saleMoney(item.credited))}
            {line(t("saeReturns"), saleMoney(item.returned))}
            {item.order_reference
              ? line(t("saeOrder"), item.order_reference)
              : null}
            {item.history.length > 0 ? (
              <>
                <View style={styles.divider} />
                {item.history.map((event) => (
                  <View style={styles.line} key={event.id}>
                    <Text style={styles.lineLabel}>
                      {[
                        event.label,
                        shopEarnDate(event.date),
                        event.payout_reference,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                    <Text style={styles.lineValue}>
                      {signedMoney(event.amount, item.currency)}
                    </Text>
                  </View>
                ))}
              </>
            ) : null}
          </>
        ) : null}
      </ShopEarnCard>
    );
  };

  const top = (
    <View style={styles.top}>
      <View style={styles.gutter}>
        {balance(
          t("saeEstimatedPending"),
          money(balances.pending),
          t("saePendingNote"),
        )}
        {/* in_payout is part of eligible: said under it, never added */}
        {balance(
          t("saeEligibleUnpaid"),
          money(balances.eligible),
          balances.in_payout !== 0
            ? t("saeInPayoutNote", { amount: money(balances.in_payout) })
            : null,
        )}
        {balance(t("saePaidSoFar"), money(balances.paid))}
      </View>

      <Text style={[styles.updated, styles.gutter]}>
        {updated
          ? t("saeUpdatedAt", { date: updated })
          : t("saeNoReportYet")}
      </Text>

      <ShopEarnLinkRow
        icon="file-document-outline"
        title={t("saeStatements")}
        subtitle={t("saeStatementsSub")}
        onPress={() => router.push("/(main)/shopEarn/statements" as any)}
        style={styles.gutter}
      />

      {payouts.length > 0 ? (
        <FlowCard style={[styles.card, styles.gutter]}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {t("saePayouts")}
          </Text>
          {payouts.map((payout) => {
            const look = payoutLook(payout.status);
            const paidOn = shopEarnDate(payout.paid_on);
            return (
              <View style={{ gap: moderateHeightScale(8) }} key={payout.id}>
                <View style={styles.divider} />
                <View style={styles.line}>
                  <Text style={styles.lineLabel}>
                    {[payout.reference, paidOn].filter(Boolean).join(" · ")}
                  </Text>
                  <Text style={styles.lineValue}>
                    {shopEarnMoney(payout.amount, payout.currency)}
                  </Text>
                </View>
                <StatusPill
                  label={payout.status_label}
                  tone={look.tone}
                  icon={look.icon}
                  style={{ alignSelf: "flex-start" }}
                />
              </View>
            );
          })}
        </FlowCard>
      ) : null}

      <Text
        style={[styles.sectionTitle, styles.gutter]}
        accessibilityRole="header"
      >
        {t("saeRecentActivity")}
      </Text>

      <View style={[styles.month, styles.gutter]}>
        <TouchableOpacity
          onPress={() => shiftMonth(-1)}
          style={styles.monthBtn}
          activeOpacity={0.6}
          accessibilityRole="button"
          accessibilityLabel={t("saePreviousMonth")}
        >
          <MaterialIcons
            name="chevron-left"
            size={moderateWidthScale(28)}
            color={theme.darkGreen}
            style={rtlMirror()}
          />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setMonth(null)}
          disabled={month == null}
          activeOpacity={0.6}
          accessibilityRole="button"
        >
          <Text style={styles.monthText}>
            {month ? dayjs(`${month}-01`).format("MMMM YYYY") : t("allTime")}
          </Text>
          {month ? (
            <Text style={styles.monthLink}>{t("saeShowAllTime")}</Text>
          ) : null}
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => shiftMonth(1)}
          disabled={month == null || month >= thisMonth}
          style={[
            styles.monthBtn,
            (month == null || month >= thisMonth) && styles.off,
          ]}
          activeOpacity={0.6}
          accessibilityRole="button"
          accessibilityLabel={t("saeNextMonth")}
        >
          <MaterialIcons
            name="chevron-right"
            size={moderateWidthScale(28)}
            color={theme.darkGreen}
            style={rtlMirror()}
          />
        </TouchableOpacity>
      </View>

      <FlowCard style={[styles.card, styles.gutter]}>
        {total(t("saeSales"), String(totals.sales_count))}
        {total(t("saeOrders"), String(totals.orders_count))}
        {total(t("saeCustomersPaid"), money(totals.sales_amount))}
        {total(t("saeYourCommission"), money(totals.credited))}
        {total(t("saeReturns"), money(totals.returned))}
        {total(
          month ? t("saePaidThisMonth") : t("saePaidSoFar"),
          money(totals.paid),
        )}
      </FlowCard>

      <FilterChips<Filter>
        items={[
          { key: "all", label: t("all") },
          { key: "pending", label: t("saeSalePending") },
          { key: "eligible", label: t("saeSaleEligible") },
          { key: "in_payout", label: t("saeSaleInPayout") },
          { key: "paid", label: t("saeSalePaid") },
          { key: "under_review", label: t("saeSaleUnderReview") },
          { key: "to_deduct", label: t("saeSaleToDeduct") },
          { key: "nothing", label: t("saeSaleNothing") },
        ]}
        value={filter}
        onChange={setFilter}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      {header}
      <FlatList
        data={list.items}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderSale}
        ListHeaderComponent={top}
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
                icon="chart-box-outline"
                title={t("saeSalesEmptyTitle")}
                message={t("saeSalesEmptyText")}
              />
            )}
          </View>
        }
        ListFooterComponent={
          list.loadingMore ? (
            <ActivityIndicator style={styles.footer} color={theme.darkGreen} />
          ) : null
        }
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + moderateHeightScale(28) },
        ]}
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
