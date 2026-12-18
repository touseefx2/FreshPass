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
import { LinearGradient } from "expo-linear-gradient";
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
    // White like Orders above it, lifted a little more so it stands out
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: moderateWidthScale(12),
      paddingVertical: moderateHeightScale(14),
      paddingHorizontal: moderateWidthScale(14),
      borderRadius: moderateWidthScale(16),
      borderWidth: 1,
      borderColor: theme.borderLight,
      backgroundColor: theme.white,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 0.14,
      shadowRadius: 10,
      elevation: 5,
    },
    icon: {
      width: widthScale(48),
      height: widthScale(48),
      borderRadius: widthScale(14),
      alignItems: "center",
      justifyContent: "center",
    },
    arrow: {
      width: widthScale(32),
      height: widthScale(32),
      borderRadius: widthScale(16),
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.darkGreen,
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
      <LinearGradient
        colors={[theme.buttonBack, theme.darkGreen]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.icon}
      >
        <MaterialIcons
          name="storefront"
          size={moderateWidthScale(26)}
          color={theme.orangeBrown}
        />
      </LinearGradient>
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={2}>
          {subtitle}
        </Text>
      </View>
      <View style={styles.arrow}>
        <MaterialIcons
          name={I18nManager.isRTL ? "arrow-back" : "arrow-forward"}
          size={moderateWidthScale(18)}
          color={theme.white}
        />
      </View>
    </TouchableOpacity>
  );
}
