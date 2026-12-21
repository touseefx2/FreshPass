import React, { useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/src/hooks/hooks";
import { Theme } from "@/src/theme/colors";
import {
  moderateHeightScale,
  moderateWidthScale,
} from "@/src/theme/dimensions";
import FlowHeader from "@/src/components/reelFlow/flowHeader";
import { FlowTitle } from "@/src/components/reelFlow/flowParts";
import { ChoiceRow } from "@/src/components/checkIn/checkInParts";
import { useAppointmentPlanGate } from "@/src/hooks/useAppointmentPlanGate";

/**
 * + → Appointment: how the customer arrived (client "Final Screens" 02).
 * Walk-In (no booking), Booked (check in today's booking) or New Appointment
 * (client 12-14: the calendar's New appointment flow, no slot picked, so
 * date/time/barber are chosen in its steps).
 * No plan: Walk-In and Booked still work, New Appointment shows the plan
 * popup (backend 12-21).
 */
const createStyles = (theme: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background },
    content: {
      paddingHorizontal: moderateWidthScale(20),
      paddingTop: moderateHeightScale(18),
      paddingBottom: moderateHeightScale(28),
      gap: moderateHeightScale(18),
    },
    list: { gap: moderateHeightScale(12) },
  });

export default function CheckInChooserScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { ensureCanBook, planModal } = useAppointmentPlanGate();

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(main)/dashboard/(home)" as any);
  };

  return (
    <View style={styles.root}>
      <FlowHeader title={t("appointment")} onBack={close} backIcon="close" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <FlowTitle title={t("ciChooserTitle")} subtitle={t("ciChooserSubtitle")} />
        <View style={styles.list}>
          <ChoiceRow
            title={t("ciWalkIn")}
            subtitle={t("ciWalkInSub")}
            onPress={() => router.push("/(main)/walkIn" as any)}
          />
          <ChoiceRow
            title={t("ciBooked")}
            subtitle={t("ciBookedSub")}
            onPress={() => router.push("/(main)/checkIn/booked" as any)}
          />
          <ChoiceRow
            title={t("newAppointment")}
            subtitle={t("ciNewApptSub")}
            onPress={() => {
              if (!ensureCanBook()) return;
              router.push({
                pathname: "/(main)/addAppointment" as any,
                params: { from: "menu" },
              });
            }}
          />
        </View>
      </ScrollView>
      {planModal}
    </View>
  );
}
