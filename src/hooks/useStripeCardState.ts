import { useCallback } from "react";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { useAppDispatch, useAppSelector } from "@/src/hooks/hooks";
import { setStripeConnectModalVisible } from "@/src/state/slices/generalSlice";
import { isStripeOnboardingCompleted } from "@/src/state/slices/userSlice";

export type StripeCardIcon =
  | "check-circle"
  | "alert-circle"
  | "clock"
  | "credit-card";

/**
 * Owner Stripe Connect status (label, icon, tap). Used by the home Total
 * revenue card and the Transactions hero (client 12-21). Connected opens
 * earnings / payouts; otherwise the connect or onboarding flow.
 */
export function useStripeCardState() {
  const { t } = useTranslation();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const businessStatus = useAppSelector((state) => state.user.businessStatus);

  const status = businessStatus?.stripe_onboarding_status;
  const deadline = businessStatus?.requirements_deadline
    ? dayjs(businessStatus.requirements_deadline)
    : null;
  const isConnected = isStripeOnboardingCompleted(businessStatus);
  const needsAction = !isConnected && status === "action_required";

  const label = isConnected
    ? t("stripeCardConnected")
    : needsAction
      ? t("stripeCardFinishSetup")
      : status === "under_review"
        ? t("stripeCardInReview")
        : t("stripeCardConnect");

  // Full sentence for screen readers (the pill only fits a short label)
  const a11y = isConnected
    ? t("stripeCardConnectedA11y")
    : needsAction
      ? deadline?.isValid()
        ? t("stripeNeedsDetailsByDate", { date: deadline.format("MMM D") })
        : t("stripeNeedsDetails")
      : status === "under_review"
        ? t("stripeReviewingDetails")
        : t("getPaidFromCustomers");

  const icon: StripeCardIcon = isConnected
    ? "check-circle"
    : needsAction
      ? "alert-circle"
      : status === "under_review"
        ? "clock"
        : "credit-card";

  const onPress = useCallback(() => {
    if (isConnected) {
      router.push("/(main)/businessEarnings" as any);
    } else if (status === "action_required" || status === "under_review") {
      router.push("/(main)/stripeConnectOnboarding" as any);
    } else {
      dispatch(setStripeConnectModalVisible(true));
    }
  }, [isConnected, status, router, dispatch]);

  return { isConnected, needsAction, label, a11y, icon, onPress };
}
