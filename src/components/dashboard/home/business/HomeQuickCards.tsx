import React, { useCallback, useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAppSelector, useTheme } from "@/src/hooks/hooks";
import { useBusinessOrdersCount } from "@/src/hooks/useBusinessOrdersCount";
import { Theme } from "@/src/theme/colors";
import { fontSize, fonts } from "@/src/theme/fonts";
import {
  moderateHeightScale,
  moderateWidthScale,
} from "@/src/theme/dimensions";

const CHECK_IN_RADIUS = moderateHeightScale(26);

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: moderateWidthScale(16),
    },
    ordersSlot: {
      flex: 1,
    },
    checkInSlot: {
      flex: 1.55,
    },
    card: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      height: moderateHeightScale(52),
      paddingHorizontal: moderateWidthScale(14),
      gap: moderateWidthScale(12),
      backgroundColor: theme.white,
    },
    // Client 12-21: light green pill, dark green outline + text
    checkInCard: {
      paddingHorizontal: moderateWidthScale(18),
      borderRadius: CHECK_IN_RADIUS,
      borderWidth: 2,
      borderColor: theme.darkGreen,
      backgroundColor: theme.tileMint,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
      elevation: 2,
    },
    checkInText: {
      flexShrink: 1,
      fontSize: fontSize.size16,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    ordersCard: {
      paddingHorizontal: moderateWidthScale(10),
      gap: moderateWidthScale(10),
      borderRadius: moderateWidthScale(14),
      borderWidth: 1,
      borderColor: theme.borderLight,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
      elevation: 2,
    },
    cardText: {
      flexShrink: 1,
      fontSize: fontSize.size15,
      fontFamily: fonts.fontMedium,
      color: theme.text,
    },
    badge: {
      position: "absolute",
      top: -moderateWidthScale(8),
      right: -moderateWidthScale(6),
      minWidth: moderateWidthScale(22),
      height: moderateWidthScale(22),
      paddingHorizontal: moderateWidthScale(5),
      borderRadius: moderateWidthScale(11),
      backgroundColor: theme.red,
      borderWidth: 2,
      borderColor: theme.background,
      alignItems: "center",
      justifyContent: "center",
    },
    badgeText: {
      fontSize: fontSize.size11,
      fontFamily: fonts.fontBold,
      color: theme.white,
      fontVariant: ["tabular-nums"],
    },
  });

/**
 * Owner home: Check In + Orders (product orders to act on). Lives in the
 * scroll content above the period tabs so it scrolls with the page (client
 * 10-30). Check In replaced the Stripe pill (client 12-21); Stripe status now
 * sits inside the Total revenue card.
 */
export default function HomeQuickCards() {
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [colors]);
  const { t } = useTranslation();
  const router = useRouter();
  const businessStatus = useAppSelector((state) => state.user.businessStatus);
  const userRole = useAppSelector((state) => state.user.userRole);

  const isOnboardedOwner =
    userRole === "business" && businessStatus?.onboarding_completed === true;

  // Same screen as + → Appointment (Walk-In / Booked / New Appointment)
  const handleCheckInPress = useCallback(() => {
    router.push("/(main)/checkIn" as any);
  }, [router]);

  // Same live count as the Business Management Orders tile
  const ordersCount = useBusinessOrdersCount(isOnboardedOwner);
  const handleOrdersPress = useCallback(() => {
    router.push("/(main)/businessOrders" as any);
  }, [router]);

  if (!isOnboardedOwner) return null;

  return (
    <View style={styles.row}>
      <View style={styles.checkInSlot}>
        <TouchableOpacity
          style={[styles.card, styles.checkInCard]}
          onPress={handleCheckInPress}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={t("homeCheckIn")}
        >
          <MaterialCommunityIcons
            name="account-check-outline"
            size={moderateWidthScale(28)}
            color={theme.darkGreen}
          />
          <Text style={styles.checkInText} numberOfLines={1}>
            {t("homeCheckIn")}
          </Text>
        </TouchableOpacity>
      </View>
      <View style={styles.ordersSlot}>
        <TouchableOpacity
          style={[styles.card, styles.ordersCard]}
          onPress={handleOrdersPress}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={t("ordersNeedActionA11y", {
            count: ordersCount ?? 0,
          })}
        >
          <MaterialCommunityIcons
            name="shopping"
            size={moderateWidthScale(22)}
            color={theme.red}
          />
          <Text style={styles.cardText} numberOfLines={1}>
            {t("ordersTitle")}
          </Text>
        </TouchableOpacity>
        {ordersCount != null && ordersCount > 0 && (
          <View style={styles.badge} pointerEvents="none">
            <Text style={styles.badgeText}>
              {ordersCount > 99 ? "99+" : ordersCount}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
