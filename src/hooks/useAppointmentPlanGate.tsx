import React, { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAppDispatch, useAppSelector } from "@/src/hooks/hooks";
import BuyBusinessPlanModal from "@/src/components/BuyBusinessPlanModal";
import { setBusinessPlansModalVisible } from "@/src/state/slices/generalSlice";
import { isBusinessSubscriptionActive } from "@/src/state/slices/userSlice";

/**
 * New Appointment needs a plan (backend 12-21: POST /appointments → 422
 * errors.business_id without one). Walk-In and Booked check-in work without
 * a plan, so they are not gated. Owners only — staff can't buy a plan, they
 * just get the server message. Render `planModal` once on the screen.
 */
export function useAppointmentPlanGate() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const businessStatus = useAppSelector((state) => state.user.businessStatus);
  const isOwner = useAppSelector((state) => state.user.userRole) === "business";
  const [promptVisible, setPromptVisible] = useState(false);

  /** Before opening the flow. No status loaded yet: let it through. */
  const ensureCanBook = useCallback((): boolean => {
    if (!isOwner || !businessStatus || isBusinessSubscriptionActive(businessStatus)) {
      return true;
    }
    setPromptVisible(true);
    return false;
  }, [businessStatus, isOwner]);

  /** After the server refused for no plan. Returns false for staff. */
  const showPlanPrompt = useCallback((): boolean => {
    if (!isOwner) return false;
    setPromptVisible(true);
    return true;
  }, [isOwner]);

  const openPlans = useCallback(() => {
    setPromptVisible(false);
    dispatch(setBusinessPlansModalVisible(true));
  }, [dispatch]);

  const planModal = (
    <BuyBusinessPlanModal
      visible={promptVisible}
      onClose={() => setPromptVisible(false)}
      onViewPlans={openPlans}
      subtitle={t("buyPlanApptSubtitle")}
      message={t("buyPlanBeforeAppt")}
    />
  );

  return { ensureCanBook, showPlanPrompt, planModal };
}
