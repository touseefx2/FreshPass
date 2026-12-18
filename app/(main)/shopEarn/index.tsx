import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/src/hooks/hooks";
import { Theme } from "@/src/theme/colors";
import {
  moderateHeightScale,
  moderateWidthScale,
} from "@/src/theme/dimensions";
import StackHeader from "@/src/components/StackHeader";
import { SegmentTabs } from "@/src/components/ambassador/parts";
import MyPromotionsTab from "@/src/components/shopEarn/MyPromotionsTab";
import ProCatalogTab from "@/src/components/shopEarn/ProCatalogTab";

type Tab = "catalog" | "promotions";

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    tabs: {
      marginHorizontal: moderateWidthScale(16),
      marginTop: moderateHeightScale(14),
    },
    body: {
      flex: 1,
    },
    hidden: {
      display: "none",
    },
  });

/** Affiliate Marketplace for pros: the catalog, and what this pro posted. */
export default function ShopEarnScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [tab, setTab] = useState<Tab>("catalog");

  return (
    <View style={styles.container}>
      <StackHeader title={t("saeAffiliateMarketplace")} showLine={false} />
      <SegmentTabs<Tab>
        tabs={[
          { key: "catalog", label: t("saeCatalog") },
          { key: "promotions", label: t("saeMyPromotions") },
        ]}
        value={tab}
        onChange={setTab}
        style={styles.tabs}
      />
      {/* Kept in place, so the search and scroll position stay */}
      <View style={[styles.body, tab !== "catalog" && styles.hidden]}>
        <ProCatalogTab />
      </View>
      {/* Opened fresh each time: there are no push notifications for it */}
      {tab === "promotions" ? <MyPromotionsTab /> : null}
    </View>
  );
}
