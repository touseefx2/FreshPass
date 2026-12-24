import { Linking } from "react-native";
import * as WebBrowser from "expo-web-browser";
import Logger from "@/src/services/logger";

/** The phone's own browser (Safari / Chrome), outside FreshPass. */
export function openInPhoneBrowser(url: string): Promise<unknown> {
  return Linking.openURL(url);
}

/**
 * Shop `browser: "in_app"`: Safari View Controller on iOS, Chrome Custom Tabs
 * on Android (Rakuten approved, 12-24). Never a WebView. The address bar and
 * Done / Close stay visible; closing it shows the same product page again.
 * On iOS this resolves when the customer closes it, on Android right away.
 */
export async function openInAppBrowser(
  url: string,
  colors: { toolbar: string; controls: string },
): Promise<void> {
  try {
    await WebBrowser.openBrowserAsync(url, {
      // iOS
      controlsColor: colors.controls,
      dismissButtonStyle: "done",
      enableBarCollapsing: false,
      readerMode: false,
      // Android: stay in FreshPass's own task so Close / Back returns here
      toolbarColor: colors.toolbar,
      showTitle: true,
      createTask: false,
    });
  } catch (err) {
    // Android phone with no browser that supports Custom Tabs
    Logger.warn("In-app browser failed, opening the phone browser:", err);
    await openInPhoneBrowser(url);
  }
}
