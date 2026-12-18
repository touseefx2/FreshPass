import React from "react";
import {
  I18nManager,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { fontSize, fonts } from "@/src/theme/fonts";
import {
  moderateHeightScale,
  moderateWidthScale,
  widthScale,
} from "@/src/theme/dimensions";
import { useShopEarnAccess } from "@/src/hooks/useShopEarnAccess";

// Same brand card colors as the Find Jobs banner (fixed in every theme)
const C = {
  bg: "#283618",
  ring: "#3A4A1A",
  cream: "#FBF3DA",
  gold: "#F2CB5A",
  goldDeep: "#D9A93A",
  ink: "#283618",
} as const;

const MAX_FONT_SCALE = 1.2;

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
  const { catalog } = useShopEarnAccess();
  if (!catalog) return null;

  const title = t("saeHomeBannerTitle");
  const subtitle = t("saeHomeBannerSubtitle");

  return (
    <TouchableOpacity
      style={[styles.card, style]}
      activeOpacity={0.85}
      onPress={() => router.push("/(main)/shopEarn" as any)}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
    >
      <View style={styles.row}>
        <View style={styles.textCol}>
          <Text
            style={styles.title}
            numberOfLines={2}
            maxFontSizeMultiplier={MAX_FONT_SCALE}
          >
            {title}
          </Text>
          <Text
            style={styles.subtitle}
            numberOfLines={2}
            maxFontSizeMultiplier={MAX_FONT_SCALE}
          >
            {subtitle}
          </Text>
          <LinearGradient
            colors={[C.gold, C.goldDeep]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.button}
          >
            <Text
              style={styles.buttonText}
              numberOfLines={1}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
            >
              {t("saeHomeBannerButton")}
            </Text>
            <MaterialCommunityIcons
              name={I18nManager.isRTL ? "arrow-left" : "arrow-right"}
              size={moderateWidthScale(16)}
              color={C.ink}
            />
          </LinearGradient>
        </View>
        <View style={styles.badge} pointerEvents="none">
          <MaterialCommunityIcons
            name="storefront-outline"
            size={moderateWidthScale(40)}
            color={C.gold}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.bg,
    borderRadius: moderateWidthScale(16),
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: moderateHeightScale(16),
    paddingHorizontal: moderateWidthScale(16),
    gap: moderateWidthScale(12),
  },
  textCol: {
    flex: 1,
    alignItems: "flex-start",
  },
  title: {
    fontSize: fontSize.size18,
    fontFamily: fonts.fontExtraBold,
    color: C.cream,
    lineHeight: fontSize.size18 * 1.2,
    textAlign: "left",
  },
  subtitle: {
    marginTop: moderateHeightScale(4),
    fontSize: fontSize.size12,
    fontFamily: fonts.fontMedium,
    color: C.cream,
    lineHeight: fontSize.size12 * 1.35,
    textAlign: "left",
  },
  button: {
    marginTop: moderateHeightScale(10),
    flexDirection: "row",
    alignItems: "center",
    gap: moderateWidthScale(6),
    paddingHorizontal: moderateWidthScale(16),
    paddingVertical: moderateHeightScale(7),
    borderRadius: moderateWidthScale(999),
  },
  buttonText: {
    fontSize: fontSize.size14,
    fontFamily: fonts.fontBold,
    color: C.ink,
  },
  badge: {
    width: widthScale(76),
    height: widthScale(76),
    borderRadius: widthScale(38),
    borderWidth: 2,
    borderColor: C.ring,
    alignItems: "center",
    justifyContent: "center",
  },
});
