import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, type WebViewNavigation } from "react-native-webview";
import MarketplaceEmptyState from "@/src/components/marketplace/MarketplaceEmptyState";
import { rtlMirror } from "@/src/constant/rtl";
import { useTheme } from "@/src/hooks/hooks";
import Logger from "@/src/services/logger";
import { Theme } from "@/src/theme/colors";
import { fontSize, fonts } from "@/src/theme/fonts";
import {
  heightScale,
  moderateWidthScale,
  widthScale,
} from "@/src/theme/dimensions";

type Props = {
  /** null = closed. A url from this Buy tap only. */
  url: string | null;
  /** Retailer's own address, shown until the page's address is known. */
  domain: string | null;
  onClose: () => void;
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    bar: {
      backgroundColor: theme.darkGreen,
    },
    barRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: heightScale(52),
      paddingHorizontal: moderateWidthScale(6),
    },
    button: {
      width: widthScale(44),
      height: widthScale(44),
      alignItems: "center",
      justifyContent: "center",
    },
    buttonOff: {
      opacity: 0.35,
    },
    address: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: moderateWidthScale(6),
    },
    addressText: {
      flexShrink: 1,
      fontSize: fontSize.size15,
      fontFamily: fonts.fontBold,
      color: theme.white,
    },
    web: {
      flex: 1,
      backgroundColor: theme.white,
    },
    loader: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      paddingVertical: heightScale(10),
      alignItems: "center",
    },
    failed: {
      ...StyleSheet.absoluteFillObject,
      justifyContent: "center",
      backgroundColor: theme.background,
    },
  });

function hostOf(url: string | null | undefined): string | null {
  const host = url?.match(/^https?:\/\/([^/?#:]+)/i)?.[1];
  return host ? host.replace(/^www\./i, "").toLowerCase() : null;
}

/**
 * The retailer's site in a window inside the app (`browser: "in_app"`). The
 * product page stays behind it, so closing returns to the same product with
 * the same promotion.
 */
export default function RetailerBrowser({ url, domain, onClose }: Props) {
  const { colors } = useTheme();
  const theme = colors as Theme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const webRef = useRef<WebView>(null);
  const [nav, setNav] = useState<WebViewNavigation | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const close = useCallback(() => {
    setNav(null);
    setLoading(true);
    setFailed(false);
    onClose();
  }, [onClose]);

  const goBack = useCallback(() => {
    if (nav?.canGoBack) webRef.current?.goBack();
    else close();
  }, [close, nav?.canGoBack]);

  if (!url) return null;

  // The tracking link passes through click.linksynergy.com first: show the
  // retailer's address until the retailer's own page is open
  const here = hostOf(nav?.url);
  const address =
    here && !/(^|\.)linksynergy\.com$/.test(here) ? here : (domain ?? "");

  return (
    <Modal
      visible
      animationType="slide"
      onRequestClose={goBack}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.container}>
        <View style={[styles.bar, { paddingTop: insets.top }]}>
          <View style={styles.barRow}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={close}
              style={styles.button}
              accessibilityRole="button"
              accessibilityLabel={t("close")}
            >
              <MaterialIcons
                name="close"
                size={moderateWidthScale(24)}
                color={theme.white}
              />
            </TouchableOpacity>
            <View style={styles.address}>
              {address ? (
                <>
                  <MaterialIcons
                    name="lock-outline"
                    size={moderateWidthScale(15)}
                    color={theme.white70}
                  />
                  <Text style={styles.addressText} numberOfLines={1}>
                    {address}
                  </Text>
                </>
              ) : null}
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => webRef.current?.goBack()}
              disabled={!nav?.canGoBack}
              style={[styles.button, !nav?.canGoBack && styles.buttonOff]}
              accessibilityRole="button"
              accessibilityLabel={t("back")}
              accessibilityState={{ disabled: !nav?.canGoBack }}
            >
              <MaterialIcons
                name="arrow-back"
                size={moderateWidthScale(22)}
                color={theme.white}
                style={rtlMirror()}
              />
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ flex: 1, paddingBottom: insets.bottom }}>
          <WebView
            ref={webRef}
            source={{ uri: url }}
            style={styles.web}
            // Links that ask for a new tab stay in this window
            setSupportMultipleWindows={false}
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            allowsBackForwardNavigationGestures
            allowsInlineMediaPlayback
            originWhitelist={["http://*", "https://*", "about:*"]}
            onNavigationStateChange={setNav}
            onLoadStart={() => {
              setLoading(true);
              setFailed(false);
            }}
            onLoadEnd={() => setLoading(false)}
            onError={(event) => {
              Logger.warn("Retailer page failed:", event.nativeEvent.description);
              setLoading(false);
              setFailed(true);
            }}
          />
          {loading && !failed ? (
            <View style={styles.loader} pointerEvents="none">
              <ActivityIndicator color={theme.darkGreen} />
            </View>
          ) : null}
          {failed ? (
            <View style={styles.failed}>
              <MarketplaceEmptyState
                icon="wifi-off"
                title={t("webViewUnableToLoad")}
                message={t("pleaseCheckInternetConnection")}
                // Reusing the link isn't allowed: closing lets the customer
                // tap Buy again, which asks for a new one
                actionLabel={t("close")}
                onAction={close}
              />
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

/** `browser: "regular"`: the phone's own browser. */
export function openInPhoneBrowser(url: string): Promise<unknown> {
  return Linking.openURL(url);
}
