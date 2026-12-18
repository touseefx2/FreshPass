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
import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/src/hooks/hooks";
import { Theme } from "@/src/theme/colors";
import { fontSize, fonts } from "@/src/theme/fonts";
import {
  heightScale,
  moderateHeightScale,
  moderateWidthScale,
} from "@/src/theme/dimensions";
import StackHeader from "@/src/components/StackHeader";
import { usePagedList } from "@/src/components/affiliate/usePagedList";
import { FlowCard, InfoNote } from "@/src/components/reelFlow/flowParts";
import {
  ShopEarnScreenState,
  shopEarnDate,
  shopEarnErrorMessage,
  shopEarnMoney,
  signedMoney,
} from "@/src/components/shopEarn/shopEarnParts";
import { useNotificationContext } from "@/src/contexts/NotificationContext";
import { fetchShopEarnStatement } from "@/src/services/shopEarnService";
import type {
  ShopEarnStatementDetail,
  ShopEarnStatementLine,
} from "@/src/types/shopEarn";

const PER_PAGE = 50;

const lineKey = (l: ShopEarnStatementLine) => l.id;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      paddingHorizontal: moderateWidthScale(16),
      paddingTop: moderateHeightScale(16),
      gap: moderateHeightScale(10),
    },
    top: {
      gap: moderateHeightScale(14),
      paddingBottom: moderateHeightScale(4),
    },
    card: {
      padding: moderateWidthScale(16),
      gap: moderateHeightScale(10),
    },
    cardTitle: {
      fontSize: fontSize.size16,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    sectionTitle: {
      fontSize: fontSize.size18,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: moderateWidthScale(12),
    },
    label: {
      flex: 1,
      fontSize: fontSize.size14,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
      lineHeight: fontSize.size14 * 1.35,
    },
    value: {
      fontSize: fontSize.size14,
      fontFamily: fonts.fontMedium,
      color: theme.darkGreen,
      fontVariant: ["tabular-nums"],
    },
    strong: {
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    divider: {
      height: 1,
      backgroundColor: theme.borderLight,
    },
    lineText: {
      flex: 1,
      gap: moderateHeightScale(2),
    },
    lineLabel: {
      fontSize: fontSize.size15,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    meta: {
      fontSize: fontSize.size13,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
      lineHeight: fontSize.size13 * 1.4,
    },
    earlier: {
      fontSize: fontSize.size12,
      fontFamily: fonts.fontMedium,
      color: theme.orangeBrownText,
    },
    version: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: heightScale(44),
      gap: moderateWidthScale(10),
    },
    footer: {
      paddingVertical: moderateHeightScale(16),
    },
  });

/** One month: how the balances moved, what was paid, every line. */
export default function ShopEarnStatementScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const { showBanner } = useNotificationContext();
  const params = useLocalSearchParams<{ id?: string }>();
  // A corrected month keeps its older versions, each with its own id
  const [id, setId] = useState(params.id ?? "");
  const [detail, setDetail] = useState<ShopEarnStatementDetail | null>(null);

  const idRef = useRef(id);
  idRef.current = id;

  const fetchPage = useCallback(
    async (page: number) => {
      const result = await fetchShopEarnStatement(id, {
        page,
        perPage: PER_PAGE,
      });
      if (page === 1 && idRef.current === id) setDetail(result);
      return {
        items: result.lines,
        lastPage: result.pagination.last_page,
        total: result.pagination.total,
      };
    },
    [id],
  );

  const list = usePagedList({
    fetchPage,
    getKey: lineKey,
    logLabel: "Shop & Earn statement",
    onRefreshError: (err) =>
      showBanner(t("error"), shopEarnErrorMessage(err), "error"),
  });

  const statement = detail?.statement;
  const header = (
    <StackHeader
      title={statement?.month_label || t("saeStatement")}
      showLine={false}
    />
  );

  if (!detail || !statement || (list.error && list.items.length === 0)) {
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

  const money = (amount: number) => shopEarnMoney(amount, statement.currency);
  const signed = (amount: number) => signedMoney(amount, statement.currency);
  // Balances as they are, movements with their sign
  const row = (label: string, amount: number, kind?: "balance" | "closing") => (
    <View style={styles.row} key={label}>
      <Text style={[styles.label, kind === "closing" && styles.strong]}>
        {label}
      </Text>
      <Text style={[styles.value, kind === "closing" && styles.strong]}>
        {kind ? money(amount) : signed(amount)}
      </Text>
    </View>
  );
  const cutoff = shopEarnDate(statement.cutoff_on);

  const top = (
    <View style={styles.top}>
      {statement.is_corrected ? (
        <InfoNote
          tone="warm"
          icon="edit-note"
          title={t("saeCorrected")}
          text={statement.correction_note ?? ""}
        />
      ) : null}

      <FlowCard style={styles.card}>
        <Text style={styles.cardTitle}>{t("saeEstimatedPending")}</Text>
        {row(t("saeOpening"), statement.opening.pending, "balance")}
        {row(t("saeSaleCommission"), statement.sales)}
        {row(t("saeReturns"), statement.returns)}
        {row(t("saeAdjustments"), statement.adjustments)}
        {row(t("saeMovedToEligible"), -statement.moved_to_eligible || 0)}
        <View style={styles.divider} />
        {row(t("saeClosing"), statement.closing.pending, "closing")}
      </FlowCard>

      <FlowCard style={styles.card}>
        <Text style={styles.cardTitle}>{t("saeEligibleUnpaid")}</Text>
        {row(t("saeOpening"), statement.opening.eligible, "balance")}
        {row(t("saeMovedFromPending"), statement.moved_to_eligible)}
        {row(t("saePaymentSettled"), -statement.paid || 0)}
        <View style={styles.divider} />
        {row(t("saeClosing"), statement.closing.eligible, "closing")}
      </FlowCard>

      <FlowCard style={styles.card}>
        <Text style={styles.cardTitle}>{t("saePayouts")}</Text>
        {statement.paid === 0 ? (
          <Text style={styles.meta}>{t("saeNoPaymentThatMonth")}</Text>
        ) : null}
        {detail.payouts.map((payout, i) => (
          <View style={styles.row} key={`${payout.reference}-${i}`}>
            <Text style={styles.label}>
              {[payout.reference, shopEarnDate(payout.date)]
                .filter(Boolean)
                .join(" · ")}
            </Text>
            <Text style={styles.value}>{money(payout.amount)}</Text>
          </View>
        ))}
      </FlowCard>

      {detail.versions.length > 1 ? (
        <FlowCard style={styles.card}>
          <Text style={styles.cardTitle}>{t("saeVersions")}</Text>
          {detail.versions.map((version) => {
            const active = version.id === statement.id;
            return (
              <TouchableOpacity
                key={version.id}
                activeOpacity={0.7}
                onPress={() => setId(String(version.id))}
                disabled={active}
                style={styles.version}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <MaterialIcons
                  name={active ? "radio-button-checked" : "radio-button-off"}
                  size={moderateWidthScale(20)}
                  color={theme.darkGreen}
                />
                <Text style={[styles.label, active && styles.strong]}>
                  {[
                    t("saeVersion", { number: version.version }),
                    shopEarnDate(version.created_at),
                    version.is_latest ? t("saeLatest") : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </TouchableOpacity>
            );
          })}
        </FlowCard>
      ) : null}

      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t("saeActivity")}
      </Text>
      {cutoff ? (
        <Text style={styles.meta}>{t("saeUpTo", { date: cutoff })}</Text>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      {header}
      <FlatList
        data={list.items}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={top}
        renderItem={({ item }) => {
          const meta = [
            shopEarnDate(item.date),
            item.retailer,
            item.order_reference,
            item.payout_reference,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <FlowCard style={styles.card}>
              <View style={styles.row}>
                <View style={styles.lineText}>
                  <Text style={styles.lineLabel}>{item.label}</Text>
                  {item.product ? (
                    <Text style={styles.meta}>{item.product}</Text>
                  ) : null}
                  <Text style={styles.meta}>{meta}</Text>
                  {item.from_earlier_month ? (
                    <Text style={styles.earlier}>
                      {t("saeFromEarlierMonth")}
                    </Text>
                  ) : null}
                </View>
                <Text style={[styles.value, styles.strong]}>
                  {signed(item.amount)}
                </Text>
              </View>
            </FlowCard>
          );
        }}
        ListFooterComponent={
          list.loadingMore || (!list.loaded && !list.error) ? (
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
