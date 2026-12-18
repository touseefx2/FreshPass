import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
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
import { usePagedList } from "@/src/components/affiliate/usePagedList";
import MarketplaceEmptyState from "@/src/components/marketplace/MarketplaceEmptyState";
import CatalogSearchBox from "@/src/components/marketplace/catalog/CatalogSearchBox";
import CategoryChips from "@/src/components/marketplace/catalog/CategoryChips";
import RetailProductCard from "@/src/components/shopEarn/RetailProductCard";
import {
  ShopEarnScreenState,
  shopEarnErrorMessage,
  shopEarnErrorStatus,
} from "@/src/components/shopEarn/shopEarnParts";
import { useNotificationContext } from "@/src/contexts/NotificationContext";
import Logger from "@/src/services/logger";
import { fetchProductCategories } from "@/src/services/marketplaceService";
import { fetchShopEarnProducts } from "@/src/services/shopEarnService";
import type { ProductCategory } from "@/src/types/marketplace";
import type { ShopEarnProduct } from "@/src/types/shopEarn";

const PER_PAGE = 20;
const SEARCH_DEBOUNCE_MS = 350;
const GUTTER = moderateWidthScale(16);
const COLUMN_GAP = moderateWidthScale(12);

const productKey = (p: ShopEarnProduct) => p.id;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    searchWrap: {
      paddingHorizontal: GUTTER,
      paddingTop: moderateHeightScale(12),
      paddingBottom: moderateHeightScale(10),
    },
    listHeader: {
      gap: moderateHeightScale(14),
      paddingBottom: moderateHeightScale(16),
    },
    subtitle: {
      paddingHorizontal: GUTTER,
      paddingTop: moderateHeightScale(14),
      fontSize: fontSize.size15,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
    },
    row: {
      paddingHorizontal: GUTTER,
      marginBottom: moderateHeightScale(14),
      gap: COLUMN_GAP,
    },
    loading: {
      paddingVertical: moderateHeightScale(60),
    },
    footer: {
      paddingVertical: moderateHeightScale(20),
    },
  });

/** Pro catalog: retailer products this pro can promote. */
export default function ProCatalogTab() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = Math.floor((windowWidth - GUTTER * 2 - COLUMN_GAP) / 2);
  const { showBanner } = useNotificationContext();

  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const next = searchText.trim();
    if (next === search) return;
    const timer = setTimeout(() => setSearch(next), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText, search]);

  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [category, setCategory] = useState<string | null>(null);
  const loadCategories = useCallback(async () => {
    try {
      setCategories(await fetchProductCategories());
    } catch (err) {
      // "All" still works
      Logger.warn("Shop & Earn categories failed:", err);
    } finally {
      setCategoriesLoading(false);
    }
  }, []);
  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);
  // The chips work with names, this endpoint with ids
  const categoryId = category
    ? (categories.find((c) => c.name === category)?.id ?? null)
    : null;

  const fetchPage = useCallback(
    async (page: number) => {
      const result = await fetchShopEarnProducts({
        search,
        categoryId,
        page,
        perPage: PER_PAGE,
      });
      return {
        items: result.products,
        lastPage: result.pagination.last_page,
        total: result.pagination.total,
      };
    },
    [search, categoryId],
  );

  const list = usePagedList({
    fetchPage,
    getKey: productKey,
    logLabel: "Shop & Earn catalog",
    onRefreshError: (err) =>
      showBanner(t("error"), shopEarnErrorMessage(err), "error"),
  });

  const clearQuery = useCallback(() => {
    setSearchText("");
    setSearch("");
    setCategory(null);
  }, []);

  // Not on the pilot list any more, switched off, or customer mode
  if (shopEarnErrorStatus(list.error) === 403) {
    return (
      <ShopEarnScreenState
        error={list.error}
        onRetry={() => void list.reload("initial")}
      />
    );
  }

  const hasQuery = search !== "" || category != null;

  return (
    <View style={styles.container}>
      <Text style={styles.subtitle}>{t("saeCatalogSubtitle")}</Text>
      <View style={styles.searchWrap}>
        <CatalogSearchBox
          value={searchText}
          onChangeText={setSearchText}
          placeholder={t("saeSearchPlaceholder")}
          onClear={() => {
            setSearchText("");
            setSearch("");
          }}
        />
      </View>
      <FlatList
        data={list.items}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        columnWrapperStyle={styles.row}
        renderItem={({ item }) => (
          <RetailProductCard
            id={item.id}
            name={item.name}
            brand={item.brand}
            image={item.images[0] ?? null}
            price={item.price}
            priceCheckedAt={item.price_checked_at}
            width={cardWidth}
            onPress={() =>
              router.push({
                pathname: "/(main)/shopEarn/product",
                params: { id: String(item.id) },
              } as any)
            }
          />
        )}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <CategoryChips
              categories={categories}
              selected={category}
              onSelect={setCategory}
              loading={categoriesLoading}
            />
          </View>
        }
        ListEmptyComponent={
          list.error ? (
            <MarketplaceEmptyState
              icon="wifi-off"
              title={t("somethingWentWrong")}
              message={shopEarnErrorMessage(list.error)}
              actionLabel={t("retry")}
              onAction={() => void list.reload("initial")}
            />
          ) : !list.loaded ? (
            <ActivityIndicator
              size="large"
              style={styles.loading}
              color={theme.darkGreen}
            />
          ) : hasQuery ? (
            <MarketplaceEmptyState
              icon="shopping-search"
              title={t("mpCatNoProductsTitle")}
              message={t("mpCatNoProductsMessage")}
              actionLabel={t("clearFilters")}
              onAction={clearQuery}
            />
          ) : (
            <MarketplaceEmptyState
              icon="storefront-outline"
              title={t("saeCatalogEmptyTitle")}
              message={t("saeCatalogEmptyText")}
            />
          )
        }
        ListFooterComponent={
          list.loadingMore ? (
            <ActivityIndicator style={styles.footer} color={theme.darkGreen} />
          ) : null
        }
        contentContainerStyle={{
          paddingBottom: moderateHeightScale(32) + insets.bottom,
        }}
        onEndReached={() => void list.loadMore()}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={list.refreshing}
            onRefresh={() => {
              void loadCategories();
              void list.reload("refresh");
            }}
            tintColor={theme.darkGreen}
            colors={[theme.darkGreen]}
          />
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
