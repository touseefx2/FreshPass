import React, { useMemo } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import AppImage from "@/src/components/AppImage";
import FlowButton from "@/src/components/reelFlow/flowButton";
import { useTheme } from "@/src/hooks/hooks";
import { Theme } from "@/src/theme/colors";
import { fontSize, fonts } from "@/src/theme/fonts";
import {
  heightScale,
  moderateHeightScale,
  moderateWidthScale,
  widthScale,
} from "@/src/theme/dimensions";
import type { RetailerProEntry } from "@/src/types/shopEarn";

const GAP = moderateWidthScale(12);
const AVATAR = widthScale(56);

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    section: {
      gap: moderateHeightScale(12),
    },
    title: {
      fontSize: fontSize.size22,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    subtitle: {
      marginTop: moderateHeightScale(2),
      fontSize: fontSize.size14,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
    },
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: GAP,
    },
    card: {
      backgroundColor: theme.white,
      borderRadius: moderateWidthScale(16),
      borderWidth: 1.5,
      borderColor: theme.borderLight,
      paddingTop: moderateHeightScale(18),
      paddingBottom: moderateHeightScale(10),
      paddingHorizontal: moderateWidthScale(10),
      alignItems: "center",
      gap: moderateHeightScale(8),
      shadowColor: theme.darkGreen,
      shadowOffset: { width: 0, height: moderateHeightScale(2) },
      shadowOpacity: 0.06,
      shadowRadius: moderateWidthScale(6),
      elevation: 2,
    },
    cardSelected: {
      borderWidth: 2,
      borderColor: theme.darkGreen,
    },
    radio: {
      position: "absolute",
      top: moderateWidthScale(10),
      right: moderateWidthScale(10),
      width: widthScale(24),
      height: widthScale(24),
      borderRadius: widthScale(12),
      borderWidth: 1.5,
      borderColor: theme.lightGreen,
      alignItems: "center",
      justifyContent: "center",
    },
    radioOn: {
      borderColor: theme.darkGreen,
      backgroundColor: theme.darkGreen,
    },
    avatar: {
      width: AVATAR,
      height: AVATAR,
      borderRadius: AVATAR / 2,
      overflow: "hidden",
      backgroundColor: theme.darkGreen,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarImage: {
      width: "100%",
      height: "100%",
    },
    initials: {
      fontSize: fontSize.size20,
      fontFamily: fonts.fontBold,
      color: theme.white,
    },
    name: {
      fontSize: fontSize.size15,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
      textAlign: "center",
      lineHeight: fontSize.size15 * 1.25,
    },
    links: {
      alignSelf: "stretch",
      alignItems: "center",
    },
    link: {
      minHeight: heightScale(36),
      paddingHorizontal: moderateWidthScale(6),
      alignItems: "center",
      justifyContent: "center",
    },
    linkText: {
      fontSize: fontSize.size13,
      fontFamily: fonts.fontMedium,
      color: theme.lightGreen,
      textAlign: "center",
      textDecorationLine: "underline",
    },
    // Read recommendation
    backdrop: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.45)",
      justifyContent: "center",
      paddingHorizontal: moderateWidthScale(24),
    },
    sheet: {
      backgroundColor: theme.background,
      borderRadius: moderateWidthScale(20),
      padding: moderateWidthScale(20),
      gap: moderateHeightScale(14),
      maxHeight: "80%",
    },
    sheetHead: {
      flexDirection: "row",
      alignItems: "center",
      gap: moderateWidthScale(12),
    },
    sheetAvatar: {
      width: widthScale(44),
      height: widthScale(44),
      borderRadius: widthScale(22),
    },
    sheetTitle: {
      flex: 1,
      fontSize: fontSize.size18,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
    },
    close: {
      width: widthScale(44),
      height: widthScale(44),
      alignItems: "center",
      justifyContent: "center",
    },
    note: {
      fontSize: fontSize.size15,
      fontFamily: fonts.fontRegular,
      color: theme.darkGreen,
      lineHeight: fontSize.size15 * 1.5,
    },
  });

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`
      : (parts[0]?.slice(0, 2) ?? "");
  return letters.toUpperCase();
}

function ProAvatar({
  entry,
  style,
  styles,
}: {
  entry: RetailerProEntry;
  style: object;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={[styles.avatar, style]}>
      {entry.pro.imageUrl ? (
        <AppImage
          uri={entry.pro.imageUrl}
          style={styles.avatarImage}
          contentFit="cover"
        />
      ) : (
        <Text style={styles.initials}>{initialsOf(entry.pro.name)}</Text>
      )}
    </View>
  );
}

/**
 * "Recommended by" (client 12-22): one card per pro, in the server's order.
 * The pro the customer picks gets the commission.
 */
export function ProChooser({
  pros,
  pickedId,
  onPick,
  onWatchReel,
  onReadNote,
  horizontalPadding,
}: {
  pros: RetailerProEntry[];
  pickedId: number | null;
  onPick: (entry: RetailerProEntry) => void;
  onWatchReel: (entry: RetailerProEntry) => void;
  onReadNote: (entry: RetailerProEntry) => void;
  /** Page padding on each side, to fit two cards per row. */
  horizontalPadding: number;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { width } = useWindowDimensions();
  const cardWidth = Math.floor((width - horizontalPadding * 2 - GAP) / 2);

  return (
    <View style={styles.section}>
      <View>
        <Text style={styles.title} accessibilityRole="header">
          {t("saeRecommendedBy")}
        </Text>
        <Text style={styles.subtitle}>{t("saeChooseRecommendation")}</Text>
      </View>
      <View style={styles.grid} accessibilityRole="radiogroup">
        {pros.map((entry) => {
          const on = entry.promotionId === pickedId;
          return (
            <TouchableOpacity
              key={entry.promotionId}
              activeOpacity={0.8}
              onPress={() => onPick(entry)}
              style={[styles.card, on && styles.cardSelected, { width: cardWidth }]}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={entry.pro.name}
            >
              <View style={[styles.radio, on && styles.radioOn]}>
                {on ? (
                  <MaterialIcons
                    name="check"
                    size={moderateWidthScale(16)}
                    color={theme.white}
                  />
                ) : null}
              </View>
              <ProAvatar entry={entry} style={{}} styles={styles} />
              <Text style={styles.name} numberOfLines={2}>
                {entry.pro.name}
              </Text>
              <View style={styles.links}>
                {entry.reel ? (
                  <TouchableOpacity
                    activeOpacity={0.6}
                    onPress={() => onWatchReel(entry)}
                    style={styles.link}
                    hitSlop={{ left: 8, right: 8 }}
                    accessibilityRole="link"
                    accessibilityLabel={`${t("saeWatchReel")}, ${entry.pro.name}`}
                  >
                    <Text style={styles.linkText}>{t("saeWatchReel")}</Text>
                  </TouchableOpacity>
                ) : null}
                {entry.recommendation ? (
                  <TouchableOpacity
                    activeOpacity={0.6}
                    onPress={() => onReadNote(entry)}
                    style={styles.link}
                    hitSlop={{ left: 8, right: 8 }}
                    accessibilityRole="link"
                    accessibilityLabel={`${t("saeReadRecommendation")}, ${entry.pro.name}`}
                  >
                    <Text style={styles.linkText}>
                      {t("saeReadRecommendation")}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

/** A pro's written recommendation, with a button to pick that pro. */
export function ProNoteModal({
  entry,
  onClose,
  onPick,
}: {
  entry: RetailerProEntry | null;
  onClose: () => void;
  onPick: (entry: RetailerProEntry) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  if (!entry?.recommendation) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity
        activeOpacity={1}
        style={styles.backdrop}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t("close")}
      >
        <TouchableOpacity activeOpacity={1} style={styles.sheet}>
          <View style={styles.sheetHead}>
            <ProAvatar entry={entry} style={styles.sheetAvatar} styles={styles} />
            <Text
              style={styles.sheetTitle}
              numberOfLines={2}
              accessibilityRole="header"
            >
              {t("saeProRecommendationTitle", { name: entry.pro.name })}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.close}
              accessibilityRole="button"
              accessibilityLabel={t("close")}
            >
              <MaterialIcons
                name="close"
                size={moderateWidthScale(22)}
                color={theme.darkGreen}
              />
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.note}>{entry.recommendation.note}</Text>
          </ScrollView>
          <FlowButton
            compact
            singleLine
            label={t("saeSelectPro", { name: entry.pro.name })}
            onPress={() => {
              onPick(entry);
              onClose();
            }}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}
