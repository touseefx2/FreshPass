import React, { useCallback, useMemo } from "react";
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
import StackHeader from "@/src/components/StackHeader";
import { usePagedList } from "@/src/components/affiliate/usePagedList";
import { StatusPill } from "@/src/components/ambassador/parts";
import MarketplaceEmptyState from "@/src/components/marketplace/MarketplaceEmptyState";
import { FlowCard } from "@/src/components/reelFlow/flowParts";
import {
  ShopEarnScreenState,
  shopEarnErrorMessage,
  shopEarnMoney,
} from "@/src/components/shopEarn/shopEarnParts";
import { useNotificationContext } from "@/src/contexts/NotificationContext";
import { fetchShopEarnStatements } from "@/src/services/shopEarnService";
import type { ShopEarnStatement } from "@/src/types/shopEarn";

const PER_PAGE = 20;

const statementKey = (s: ShopEarnStatement) => s.id;

async function fetchPage(page: number) {
  const result = await fetchShopEarnStatements({ page, perPage: PER_PAGE });
  return {
    items: result.statements,
    lastPage: result.pagination.last_page,
    total: result.pagination.total,
  };
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      flexGrow: 1,
      paddingHorizontal: moderateWidthScale(16),
      paddingTop: moderateHeightScale(16),
      gap: moderateHeightScale(12),
    },
    card: {
      flexDirection: "row",
      alignItems: "center",
      padding: moderateWidthScale(16),
      gap: moderateWidthScale(12),
    },
    text: {
      flex: 1,
      gap: moderateHeightScale(4),
    },
    month: {
      fontSize: fontSize.size17,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    meta: {
      fontSize: fontSize.size14,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
      lineHeight: fontSize.size14 * 1.4,
    },
    state: {
      flex: 1,
      justifyContent: "center",
    },
    footer: {
      paddingVertical: moderateHeightScale(16),
    },
  });

/** Monthly statements, newest first. */
export default function ShopEarnStatementsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const { showBanner } = useNotificationContext();

  const list = usePagedList({
    fetchPage,
    getKey: statementKey,
    logLabel: "Shop & Earn statements",
    onRefreshError: (err) =>
      showBanner(t("error"), shopEarnErrorMessage(err), "error"),
  });

  const open = useCallback(
    (item: ShopEarnStatement) =>
      router.push({
        pathname: "/(main)/shopEarn/statement",
        params: { id: String(item.id) },
      } as any),
    [router],
  );

  const header = <StackHeader title={t("saeStatements")} showLine={false} />;

  if (list.items.length === 0 && (!list.loaded || list.error)) {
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

  return (
    <View style={styles.container}>
      {header}
      <FlatList
        data={list.items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => open(item)}
            accessibilityRole="button"
          >
            <FlowCard style={styles.card}>
              <View style={styles.text}>
                <Text style={styles.month}>{item.month_label}</Text>
                <Text style={styles.meta}>
                  {item.paid === 0
                    ? t("saeNoPaymentThatMonth")
                    : t("saePaidAmount", {
                        amount: shopEarnMoney(item.paid, item.currency),
                      })}
                </Text>
                <Text style={styles.meta}>
                  {t("saeSalesCount", { count: item.sales_count })}
                </Text>
                {item.is_corrected ? (
                  <StatusPill
                    label={t("saeCorrected")}
                    tone="gold"
                    icon="file-document-edit-outline"
                    style={{ alignSelf: "flex-start" }}
                  />
                ) : null}
              </View>
              <MaterialIcons
                name="chevron-right"
                size={moderateWidthScale(26)}
                color={theme.darkGreen}
              />
            </FlowCard>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.state}>
            <MarketplaceEmptyState
              icon="file-document-outline"
              title={t("saeStatementsEmptyTitle")}
              message={t("saeStatementsEmptyText")}
            />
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
