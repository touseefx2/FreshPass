import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/src/hooks/hooks";
import { Theme } from "@/src/theme/colors";
import EmptyState from "@/src/components/emptyState";
import StackHeader from "@/src/components/StackHeader";

/** Every Shop & Earn screen while SHOP_EARN_COMING_SOON is on. */
export default function ShopEarnComingSoon() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const theme = colors as Theme;
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <StackHeader title={t("saeHomeBannerTitle")} />
      <EmptyState
        icon="storefront"
        title={t("comingSoon")}
        subtitle={t("saeComingSoonText")}
      />
    </View>
  );
}
