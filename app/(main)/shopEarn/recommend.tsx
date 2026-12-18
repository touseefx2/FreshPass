import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Keyboard, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useAppSelector, useTheme } from "@/src/hooks/hooks";
import { Theme } from "@/src/theme/colors";
import { fontSize, fonts } from "@/src/theme/fonts";
import {
  moderateHeightScale,
  moderateWidthScale,
  widthScale,
} from "@/src/theme/dimensions";
import { FlowTextField } from "@/src/components/reelFlow/detailsFields";
import FlowFooter from "@/src/components/reelFlow/flowFooter";
import FlowHeader from "@/src/components/reelFlow/flowHeader";
import {
  FlowTitle,
  InfoNote,
} from "@/src/components/reelFlow/flowParts";
import {
  DisclosureNote,
  ProRow,
  ProductRow,
  ShopEarnCard,
  ShopEarnScreenState,
  shopEarnErrorMessage,
  shopEarnMoney,
} from "@/src/components/shopEarn/shopEarnParts";
import { isRequestCanceled } from "@/src/services/api";
import Logger from "@/src/services/logger";
import {
  fetchShopEarnProduct,
  fetchShopEarnPromotions,
  saveRecommendation,
} from "@/src/services/shopEarnService";
import type { ShopEarnProduct, ShopEarnPromotion } from "@/src/types/shopEarn";
import { resolveApiImageUrl } from "@/src/utils/media";
import { resetToDashboardHome } from "@/src/utils/navigation";

const NOTE_MAX = 500;

type Step = "write" | "preview" | "done";

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      paddingHorizontal: moderateWidthScale(20),
      paddingTop: moderateHeightScale(10),
      paddingBottom: moderateHeightScale(28),
      gap: moderateHeightScale(20),
    },
    note: {
      fontSize: fontSize.size16,
      fontFamily: fonts.fontRegular,
      color: theme.darkGreen,
      lineHeight: fontSize.size16 * 1.45,
    },
    small: {
      fontSize: fontSize.size14,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
      lineHeight: fontSize.size14 * 1.4,
    },
    done: {
      alignItems: "center",
      gap: moderateHeightScale(14),
      paddingTop: moderateHeightScale(36),
    },
    doneBadge: {
      width: widthScale(84),
      height: widthScale(84),
      borderRadius: widthScale(42),
      backgroundColor: theme.darkGreen,
      alignItems: "center",
      justifyContent: "center",
    },
    doneTitle: {
      fontSize: fontSize.size26,
      fontFamily: fonts.fontBold,
      color: theme.darkGreen,
      textAlign: "center",
    },
    doneText: {
      fontSize: fontSize.size16,
      fontFamily: fonts.fontRegular,
      color: theme.lightGreen,
      textAlign: "center",
      lineHeight: fontSize.size22,
    },
  });

/**
 * Marketplace recommendation, in steps: write it → see it as customers will,
 * with the commission notice → post. `promotionId` = change that one.
 */
export default function ShopEarnRecommendScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const params = useLocalSearchParams<{
    productId?: string;
    promotionId?: string;
  }>();
  const productId = params.productId;
  const promotionId = params.promotionId ? Number(params.promotionId) : null;
  const userName = useAppSelector((s) => s.user.name);
  const userImage = useAppSelector((s) => s.user.profile_image_url);

  const [product, setProduct] = useState<ShopEarnProduct | null>(null);
  const [existing, setExisting] = useState<ShopEarnPromotion | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [note, setNote] = useState("");
  const [step, setStep] = useState<Step>("write");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState<ShopEarnPromotion | null>(null);
  const savingRef = useRef(false);

  const load = useCallback(async () => {
    if (!productId) return;
    setLoadError(null);
    try {
      const [fresh, mine] = await Promise.all([
        fetchShopEarnProduct(productId),
        promotionId != null
          ? fetchShopEarnPromotions({
              productId,
              placement: "marketplace",
              perPage: 50,
            })
          : null,
      ]);
      const editing =
        mine?.promotions.find((p) => p.id === promotionId) ?? null;
      setExisting(editing);
      if (editing?.note) setNote(editing.note);
      setProduct(fresh);
    } catch (err) {
      if (isRequestCanceled(err)) return;
      Logger.warn("Recommendation product load failed:", err);
      setLoadError(err);
    }
  }, [productId, promotionId]);

  useEffect(() => {
    void load();
  }, [load]);

  // The footer would cover the field above the keyboard
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboardOpen(true),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboardOpen(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else resetToDashboardHome();
  }, [router]);

  const goBack = useCallback(() => {
    if (savingRef.current) return;
    if (step === "preview") {
      setSaveError(null);
      setStep("write");
    } else leave();
  }, [leave, step]);

  // Back = one step back, like the header arrow
  useEffect(() => {
    if (step !== "preview") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [goBack, step]);
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: step !== "preview" });
  }, [navigation, step]);

  const submit = useCallback(async () => {
    if (!productId || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      setSaved(await saveRecommendation({ productId, promotionId, note }));
      setStep("done");
    } catch (err) {
      if (isRequestCanceled(err)) return;
      Logger.warn("Recommendation save failed:", err);
      setSaveError(shopEarnErrorMessage(err));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, [note, productId, promotionId]);

  const title =
    promotionId != null ? t("saeEditRecommendation") : t("saeMarketplacePromotion");

  if (!product) {
    return (
      <View style={styles.container}>
        <FlowHeader title={title} onBack={leave} />
        <ShopEarnScreenState error={loadError} onRetry={() => void load()} />
      </View>
    );
  }

  if (step === "done") {
    const inReview = saved?.status === "in_review";
    return (
      <View style={styles.container}>
        <FlowHeader title={title} onBack={leave} backIcon="close" />
        <View style={[styles.content, { flex: 1 }]}>
          <View style={styles.done} accessibilityLiveRegion="polite">
            <View style={styles.doneBadge}>
              <MaterialIcons
                name={inReview ? "schedule" : "check"}
                size={moderateWidthScale(44)}
                color={theme.white}
              />
            </View>
            <Text style={styles.doneTitle} accessibilityRole="header">
              {inReview ? t("saeSentForReviewTitle") : t("saeRecLiveTitle")}
            </Text>
            <Text style={styles.doneText}>
              {inReview ? t("saeRecInReviewText") : t("saeRecLiveText")}
            </Text>
          </View>
          {/* Live, but customers can't see it yet: the server says why */}
          {saved && !inReview && !saved.is_showing && saved.hidden_reason ? (
            <InfoNote tone="warm" text={saved.hidden_reason} />
          ) : null}
        </View>
        <FlowFooter
          row
          secondary={{
            label: t("goToHome"),
            onPress: resetToDashboardHome,
            icon: "home",
          }}
          primary={{ label: t("done"), onPress: leave, icon: "check" }}
        />
      </View>
    );
  }

  const trimmed = note.trim();

  return (
    <View style={styles.container}>
      <FlowHeader
        title={title}
        step={{ current: step === "write" ? 1 : 2, total: 2 }}
        onBack={goBack}
        backDisabled={saving}
      />
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bottomOffset={moderateHeightScale(24)}
      >
        {step === "write" ? (
          <>
            <FlowTitle
              title={
                promotionId != null
                  ? t("saeEditRecommendation")
                  : t("saeWriteTitle")
              }
              subtitle={t("saeWriteSubtitle")}
            />
            <ShopEarnCard tone="product">
              <ProductRow
                image={product.images[0]}
                brand={product.brand}
                name={product.name}
              />
            </ShopEarnCard>
            {existing?.review_note ? (
              <InfoNote
                tone="error"
                icon="error-outline"
                title={t("saeNoteFromFreshPass")}
                text={existing.review_note}
              />
            ) : null}
            <FlowTextField
              label={t("saeNoteLabel")}
              required
              value={note}
              onChangeText={setNote}
              placeholder={t("saeNotePlaceholder")}
              multiline
              maxCount={NOTE_MAX}
            />
            {product.pro_terms ? (
              <InfoNote title={t("saeProTerms")} text={product.pro_terms} />
            ) : null}
          </>
        ) : (
          <>
            <FlowTitle
              title={t("saePreviewTitle")}
              subtitle={t("saePreviewSubtitle")}
            />
            <ShopEarnCard tone="product">
              <ProductRow
                image={product.images[0]}
                brand={product.brand}
                name={product.name}
                meta={
                  product.price != null ? shopEarnMoney(product.price) : null
                }
              />
            </ShopEarnCard>
            <ShopEarnCard tone="info">
              <ProRow
                name={userName ?? ""}
                imageUrl={resolveApiImageUrl(userImage)}
                caption={t("saeFreshPassPro")}
              />
              <Text style={styles.note}>{trimmed}</Text>
            </ShopEarnCard>
            <DisclosureNote text={product.disclosure} boxed />
            <Text style={styles.small}>{t("saeTrackingLinkAuto")}</Text>
            {saveError ? (
              <InfoNote tone="error" icon="error-outline" text={saveError} />
            ) : null}
          </>
        )}
      </KeyboardAwareScrollView>

      {step === "write" ? (
        keyboardOpen ? null : (
          <FlowFooter
            primary={{
              label: t("saePreview"),
              onPress: () => setStep("preview"),
              disabled: trimmed === "",
              trailingIcon: "chevron-right",
            }}
          />
        )
      ) : (
        <FlowFooter
          primary={{
            label:
              promotionId != null ? t("saveChanges") : t("saePostRecommendation"),
            onPress: () => void submit(),
            loading: saving,
            icon: "publish",
          }}
        />
      )}
    </View>
  );
}
