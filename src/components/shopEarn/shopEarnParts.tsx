import React, { useMemo } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import dayjs from "dayjs";
import i18n from "i18next";
import { useTranslation } from "react-i18next";
import AppImage from "@/src/components/AppImage";
import type { CommunityIcon, PillTone } from "@/src/components/ambassador/parts";
import MarketplaceEmptyState from "@/src/components/marketplace/MarketplaceEmptyState";
import { useTheme } from "@/src/hooks/hooks";
import { Theme } from "@/src/theme/colors";
import { fontSize, fonts } from "@/src/theme/fonts";
import {
  heightScale,
  moderateHeightScale,
  moderateWidthScale,
  widthScale,
} from "@/src/theme/dimensions";
import { formatRewardMoney } from "@/src/utils/rewardMath";

/** Small pieces shared by the Shop & Earn screens (customer and pro). */

// ── Formatting ──────────────────────────────────────────────────────

export function shopEarnMoney(amount: number, currency = "USD"): string {
  return formatRewardMoney(amount, currency);
}

/** "+$18.00" / "-$9.00": for amounts that move a balance. */
export function signedMoney(amount: number, currency = "USD"): string {
  return `${amount > 0 ? "+" : ""}${shopEarnMoney(amount, currency)}`;
}

/**
 * "Dec 10, 2026" from a date or a date-time. Uses the day the server wrote
 * (its offset), so a sale never moves to another day on the phone's clock.
 */
export function shopEarnDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const day = dayjs(value.slice(0, 10));
  return day.isValid() ? day.format("MMM D, YYYY") : null;
}

/** "Dec 14, 2026, 8:00 PM" on the phone's clock ("last updated" lines). */
export function shopEarnDateTime(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const at = dayjs(value);
  return at.isValid() ? at.format("MMM D, YYYY, h:mm A") : null;
}

// ── Errors ──────────────────────────────────────────────────────────

/** Server messages are written for the reader: shown as they are. */
export function shopEarnErrorMessage(err: unknown): string {
  const e = err as {
    status?: number;
    message?: string;
    data?: { message?: unknown };
  } | null;
  const server = e?.data?.message;
  // 429 has no readable server text: the app's own "too many requests" line
  if (e?.status !== 429 && typeof server === "string" && server.trim()) {
    return server;
  }
  return e?.message?.trim() || i18n.t("somethingWentWrong");
}

export function shopEarnErrorStatus(err: unknown): number | null {
  const status = Number((err as { status?: unknown } | null)?.status);
  return Number.isFinite(status) && status > 0 ? status : null;
}

// ── Status looks ────────────────────────────────────────────────────

export function promotionLook(
  status: string | null | undefined,
  isShowing = true,
): { tone: PillTone; icon: CommunityIcon } {
  switch (status) {
    case "live":
      return isShowing
        ? { tone: "success", icon: "check-circle-outline" }
        : { tone: "pending", icon: "eye-off-outline" };
    case "in_review":
      return { tone: "pending", icon: "clock-outline" };
    case "rejected":
      return { tone: "danger", icon: "alert-circle-outline" };
    default:
      return { tone: "neutral", icon: "minus-circle-outline" };
  }
}

export function saleLook(status: string): { tone: PillTone; icon: CommunityIcon } {
  switch (status) {
    case "paid":
      return { tone: "success", icon: "check-circle-outline" };
    case "eligible":
      return { tone: "gold", icon: "cash-check" };
    case "in_payout":
      return { tone: "gold", icon: "bank-transfer-out" };
    case "pending":
      return { tone: "pending", icon: "clock-outline" };
    case "under_review":
      return { tone: "pending", icon: "magnify" };
    case "to_deduct":
      return { tone: "danger", icon: "cash-minus" };
    default:
      return { tone: "neutral", icon: "minus-circle-outline" };
  }
}

export function payoutLook(status: string): { tone: PillTone; icon: CommunityIcon } {
  switch (status) {
    case "paid":
      return { tone: "success", icon: "check-circle-outline" };
    case "failed":
    case "returned":
      return { tone: "danger", icon: "alert-circle-outline" };
    case "processing":
      return { tone: "gold", icon: "bank-transfer-out" };
    default:
      return { tone: "pending", icon: "calendar-clock" };
  }
}

// ── Styles ──────────────────────────────────────────────────────────

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    disclosure: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: moderateWidthScale(8),
    },
    disclosureBox: {
      paddingHorizontal: moderateWidthScale(12),
      paddingVertical: moderateHeightScale(10),
      borderRadius: moderateWidthScale(12),
      backgroundColor: theme.orangeBrown01,
    },
    disclosureText: {
      flex: 1,
      fontSize: fontSize.size13,
      fontFamily: fonts.fontMedium,
      color: theme.darkGreen,
      lineHeight: fontSize.size13 * 1.4,
    },
    disclosureSubtle: {
      alignItems: "center",
      justifyContent: "center",
      gap: moderateWidthScale(5),
    },
    disclosureSubtleText: {
      flex: 0,
      flexShrink: 1,
      fontSize: fontSize.size13,
      fontFamily: fonts.fontMedium,
      color: theme.darkGreen,
      lineHeight: fontSize.size13 * 1.35,
      textAlign: "center",
    },
    card: {
      borderRadius: moderateWidthScale(18),
      padding: moderateWidthScale(16),
      gap: moderateHeightScale(12),
    },
    cardProduct: {
      backgroundColor: theme.orangeBrown01,
    },
    cardInfo: {
      backgroundColor: theme.mintTint,
    },
    centered: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: moderateWidthScale(12),
    },
    thumb: {
      width: widthScale(64),
      height: widthScale(64),
      borderRadius: moderateWidthScale(14),
      backgroundColor: theme.white,
    },
    rowText: {
      flex: 1,
      minWidth: 0,
      gap: moderateHeightScale(2),
    },
    brand: {
      fontSize: fontSize.size11,
      fontFamily: fonts.fontBold,
      color: theme.orangeBrownText,
      letterSpacing: 0.8,
      textTransform: "uppercase",
    },
    name: {
      fontSize: fontSize.size16,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
      lineHeight: fontSize.size16 * 1.25,
    },
    meta: {
      fontSize: fontSize.size13,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
    },
    avatar: {
      width: widthScale(40),
      height: widthScale(40),
      borderRadius: widthScale(20),
      backgroundColor: theme.lightGreen07,
    },
    linkRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: moderateWidthScale(12),
      minHeight: heightScale(60),
      paddingHorizontal: moderateWidthScale(14),
      borderRadius: moderateWidthScale(16),
      borderWidth: 1,
      borderColor: theme.borderLight,
      backgroundColor: theme.white,
    },
    linkIcon: {
      width: widthScale(38),
      height: widthScale(38),
      borderRadius: widthScale(12),
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.darkGreen,
    },
    linkTitle: {
      fontSize: fontSize.size15,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
  });

export function useShopEarnStyles() {
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  return { theme, styles };
}

// ── Components ──────────────────────────────────────────────────────

/**
 * The two cards of the client's flow document: warm = a product,
 * sage = information (promotion, recommendation, sale).
 */
export function ShopEarnCard({
  tone,
  style,
  children,
}: {
  tone: "product" | "info";
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const { styles } = useShopEarnStyles();
  return (
    <View
      style={[
        styles.card,
        tone === "product" ? styles.cardProduct : styles.cardInfo,
        style,
      ]}
    >
      {children}
    </View>
  );
}

/**
 * Commission notice, word for word from the server (never shortened or
 * translated). `subtle` = the one small line customers see next to Buy
 * (client 12-18: once per page, not loud).
 */
export function DisclosureNote({
  text,
  boxed = false,
  subtle = false,
  style,
}: {
  text: string | null | undefined;
  boxed?: boolean;
  subtle?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme, styles } = useShopEarnStyles();
  if (!text) return null;
  return (
    <View
      style={[
        styles.disclosure,
        boxed && styles.disclosureBox,
        subtle && styles.disclosureSubtle,
        style,
      ]}
    >
      {subtle ? null : (
        <MaterialIcons
          name="info-outline"
          size={moderateWidthScale(17)}
          color={theme.orangeBrownText}
        />
      )}
      <Text
        style={[styles.disclosureText, subtle && styles.disclosureSubtleText]}
      >
        {text}
      </Text>
    </View>
  );
}

/** Small product line: photo, brand, name (forms, promotions). */
export function ProductRow({
  image,
  brand,
  name,
  meta,
  right,
  style,
  imageFit = "contain",
}: {
  image: string | null | undefined;
  /** "cover" for a reel thumbnail; a product photo is shown whole. */
  imageFit?: "contain" | "cover";
  brand?: string | null;
  name: string;
  meta?: string | null;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { styles } = useShopEarnStyles();
  return (
    <View style={[styles.row, style]}>
      <AppImage uri={image} style={styles.thumb} contentFit={imageFit} />
      <View style={styles.rowText}>
        {brand ? (
          <Text style={styles.brand} numberOfLines={1}>
            {brand}
          </Text>
        ) : null}
        <Text style={styles.name} numberOfLines={2}>
          {name}
        </Text>
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}
      </View>
      {right}
    </View>
  );
}

/** Pro's photo + name, with a small line above ("Recommended by"). */
export function ProRow({
  name,
  imageUrl,
  caption,
}: {
  name: string;
  imageUrl: string | null | undefined;
  caption?: string | null;
}) {
  const { styles } = useShopEarnStyles();
  return (
    <View style={styles.row}>
      <AppImage
        uri={imageUrl}
        style={styles.avatar}
        contentFit="cover"
        iconSize={moderateWidthScale(18)}
      />
      <View style={styles.rowText}>
        {caption ? <Text style={styles.meta}>{caption}</Text> : null}
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
      </View>
    </View>
  );
}

/** Tappable row to another Shop & Earn screen (My Promotions, Statements). */
export function ShopEarnLinkRow({
  icon,
  title,
  subtitle,
  onPress,
  style,
}: {
  icon: CommunityIcon;
  title: string;
  subtitle?: string | null;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme, styles } = useShopEarnStyles();
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[styles.linkRow, style]}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
    >
      <View style={styles.linkIcon}>
        <MaterialCommunityIcons
          name={icon}
          size={moderateWidthScale(20)}
          color={theme.white}
        />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.linkTitle}>{title}</Text>
        {subtitle ? (
          <Text style={styles.meta} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <MaterialIcons
        name="chevron-right"
        size={moderateWidthScale(24)}
        color={theme.darkGreen}
      />
    </TouchableOpacity>
  );
}

/** Full-screen loading, or why the screen can't be shown (server's words). */
export function ShopEarnScreenState({
  error,
  onRetry,
}: {
  /** null = still loading. */
  error: unknown;
  onRetry: () => void;
}) {
  const { theme, styles } = useShopEarnStyles();
  const { t } = useTranslation();
  if (error == null) {
    return (
      <View
        style={styles.centered}
        accessibilityLabel={t("loading")}
        accessibilityState={{ busy: true }}
      >
        <ActivityIndicator size="large" color={theme.darkGreen} />
      </View>
    );
  }
  const status = shopEarnErrorStatus(error);
  const refused = status === 403 || status === 404;
  return (
    <View style={styles.centered}>
      <MarketplaceEmptyState
        icon={refused ? "lock-outline" : "wifi-off"}
        title={refused ? t("saeNotAvailable") : t("somethingWentWrong")}
        message={shopEarnErrorMessage(error)}
        actionLabel={t("retry")}
        onAction={onRetry}
      />
    </View>
  );
}
