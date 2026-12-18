import React, { useMemo } from "react";
import {
  I18nManager,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/src/hooks/hooks";
import { Theme } from "@/src/theme/colors";
import { fontSize, fonts } from "@/src/theme/fonts";
import {
  moderateHeightScale,
  moderateWidthScale,
  widthScale,
} from "@/src/theme/dimensions";
import { useShopEarnAccess } from "@/src/hooks/useShopEarnAccess";

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // Same white card as Orders above it
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: moderateWidthScale(12),
      paddingVertical: moderateHeightScale(12),
      paddingHorizontal: moderateWidthScale(14),
      borderRadius: moderateWidthScale(14),
      borderWidth: 1,
      borderColor: theme.borderLight,
      backgroundColor: theme.white,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
      elevation: 2,
    },
    icon: {
      width: widthScale(44),
      height: widthScale(44),
      borderRadius: widthScale(12),
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.selectCard,
    },
    text: {
      flex: 1,
      minWidth: 0,
      gap: moderateHeightScale(2),
    },
    title: {
      fontSize: fontSize.size16,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    subtitle: {
      fontSize: fontSize.size13,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
      lineHeight: fontSize.size13 * 1.35,
    },
  });

/**
 * Pro home entry to the Affiliate Marketplace (client 12-18: "where do pros
 * browse products to promote?"). Only for pros the server lets into the
 * catalog, like the Profile tile.
 */
export default function ShopEarnHomeBanner({
  style,
}: {
  style?: StyleProp<ViewStyle>;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { catalog } = useShopEarnAccess();
  if (!catalog) return null;

  const title = t("saeHomeBannerTitle");
  const subtitle = t("saeHomeBannerSubtitle");

  return (
    <TouchableOpacity
      style={[styles.card, style]}
      activeOpacity={0.8}
      onPress={() => router.push("/(main)/shopEarn" as any)}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
    >
      <View style={styles.icon}>
        <MaterialIcons
          name="storefront"
          size={moderateWidthScale(24)}
          color={theme.white}
        />
      </View>
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={2}>
          {subtitle}
        </Text>
      </View>
      <MaterialIcons
        name={I18nManager.isRTL ? "chevron-left" : "chevron-right"}
        size={moderateWidthScale(24)}
        color={theme.darkGreen}
      />
    </TouchableOpacity>
  );
}
