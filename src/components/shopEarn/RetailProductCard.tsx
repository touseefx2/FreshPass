import React, { memo, useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import AppImage from "@/src/components/AppImage";
import FavoriteHeartButton from "@/src/components/marketplace/FavoriteHeartButton";
import { useTheme } from "@/src/hooks/hooks";
import { Theme } from "@/src/theme/colors";
import { fontSize, fonts } from "@/src/theme/fonts";
import {
  moderateHeightScale,
  moderateWidthScale,
} from "@/src/theme/dimensions";
import { rtlMirror } from "@/src/constant/rtl";
import { shopEarnDate, shopEarnMoney } from "./shopEarnParts";

type Props = {
  id: number;
  name: string;
  /** Retailer / brand name. */
  brand: string;
  image: string | null;
  /** null = no checked price: none is shown. */
  price: number | null;
  priceCheckedAt: string | null;
  width: number;
  onPress: () => void;
  /** Customer cards only: the save heart. */
  favorite?: boolean;
  /** Customer cards only: how many pros promote it (0 = nothing shown). */
  recommendedByCount?: number;
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: theme.white,
      borderRadius: moderateWidthScale(16),
      shadowColor: theme.darkGreen,
      shadowOffset: { width: 0, height: moderateHeightScale(3) },
      shadowOpacity: 0.09,
      shadowRadius: moderateWidthScale(8),
      elevation: 3,
    },
    inner: {
      flex: 1,
      borderRadius: moderateWidthScale(16),
      overflow: "hidden",
    },
    // Whole product always in view (client 12-18: a cropped photo may be
    // rejected by the brand)
    imageWrap: {
      backgroundColor: theme.white,
      padding: moderateWidthScale(8),
    },
    image: {
      width: "100%",
      height: "100%",
    },
    heart: {
      position: "absolute",
      top: moderateWidthScale(8),
      right: moderateWidthScale(8),
      backgroundColor: "rgba(255, 255, 255, 0.8)",
      shadowOpacity: 0,
      elevation: 0,
    },
    body: {
      paddingHorizontal: moderateWidthScale(12),
      paddingTop: moderateHeightScale(10),
      paddingBottom: moderateHeightScale(12),
      gap: moderateHeightScale(3),
    },
    brand: {
      fontSize: fontSize.size11,
      fontFamily: fonts.fontBold,
      color: theme.orangeBrownText,
      letterSpacing: 0.8,
      textTransform: "uppercase",
    },
    name: {
      fontSize: fontSize.size15,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
      lineHeight: fontSize.size15 * 1.25,
    },
    price: {
      marginTop: moderateHeightScale(2),
      fontSize: fontSize.size16,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    recommended: {
      marginTop: moderateHeightScale(4),
      flexDirection: "row",
      alignItems: "center",
      gap: moderateWidthScale(2),
    },
    recommendedText: {
      flexShrink: 1,
      fontSize: fontSize.size12,
      fontFamily: fonts.fontMedium,
      color: theme.darkGreen,
    },
    checked: {
      fontSize: fontSize.size11,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
    },
  });

/** Two-column card for a retailer product (customer list, saved, pro catalog). */
function RetailProductCard({
  id,
  name,
  brand,
  image,
  price,
  priceCheckedAt,
  width,
  onPress,
  favorite,
  recommendedByCount = 0,
}: Props) {
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { t } = useTranslation();
  const checked = price != null ? shopEarnDate(priceCheckedAt) : null;

  return (
    <View style={[styles.card, { width }]}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        style={styles.inner}
        accessibilityRole="button"
        accessibilityLabel={[
          brand,
          name,
          price != null ? shopEarnMoney(price) : null,
          recommendedByCount > 0
            ? t("saeRecommendedByCount", { count: recommendedByCount })
            : null,
        ]
          .filter(Boolean)
          .join(", ")}
      >
        <View style={[styles.imageWrap, { height: Math.round(width * 0.9) }]}>
          <AppImage
            uri={image}
            style={styles.image}
            contentFit="contain"
            recyclingKey={`retail-card-${id}`}
          />
        </View>
        <View style={styles.body}>
          {brand ? (
            <Text style={styles.brand} numberOfLines={1}>
              {brand}
            </Text>
          ) : null}
          <Text style={styles.name} numberOfLines={2}>
            {name}
          </Text>
          {price != null ? (
            <Text style={styles.price}>{shopEarnMoney(price)}</Text>
          ) : null}
          {checked ? (
            <Text style={styles.checked} numberOfLines={2}>
              {t("saePriceChecked", { date: checked })}
            </Text>
          ) : null}
          {recommendedByCount > 0 ? (
            <View style={styles.recommended}>
              <Text style={styles.recommendedText} numberOfLines={1}>
                {t("saeRecommendedByCount", { count: recommendedByCount })}
              </Text>
              <MaterialIcons
                name="chevron-right"
                size={moderateWidthScale(16)}
                color={theme.darkGreen}
                style={rtlMirror()}
              />
            </View>
          ) : null}
        </View>
      </TouchableOpacity>
      {favorite != null ? (
        <FavoriteHeartButton
          productId={String(id)}
          retailer
          isFavorite={favorite}
          variant="overlay"
          style={styles.heart}
        />
      ) : null}
    </View>
  );
}

export default memo(RetailProductCard);
