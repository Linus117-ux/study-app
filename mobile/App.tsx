import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, BackHandler, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView, type WebViewNavigation } from "react-native-webview";
import FocusGuard, { type GuardStatus } from "./modules/focus-guard/src/FocusGuardModule";

type State = { mode: string; enforce: string; block: boolean; message: string; balance_minutes: number; study_minutes_today: number; until: string | null };

const MODE: Record<string, string> = {
  focus: "Focus session",
  bedtime: "Bedtime lock",
  channel_window: "Channel window",
  free_time: "Free time",
  default: "Study first",
};

export default function App() {
  const [status, setStatus] = useState<GuardStatus | null>(null);
  const [setup, setSetup] = useState(false);
  // WebView's typings default their generic to `undefined`, which makes props `never`; pass `object`.
  const web = useRef<WebView<object>>(null);
  const canGoBack = useRef(false);

  const reload = useCallback(() => setStatus(FocusGuard.getStatus()), []);

  useEffect(() => {
    reload();
    FocusGuard.refresh().then(reload).catch(() => {});
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") FocusGuard.refresh().then(reload).catch(reload);
    });
    const id = setInterval(() => FocusGuard.refresh().then(reload).catch(() => {}), 60_000);
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (canGoBack.current) {
        web.current?.goBack();
        return true;
      }
      return false;
    });
    return () => {
      sub.remove();
      clearInterval(id);
      back.remove();
    };
  }, [reload]);

  if (!status) return null;
  if (!status.configured || setup) return <Setup status={status} onDone={() => { setSetup(false); reload(); FocusGuard.refresh().then(reload); }} onCancel={status.configured ? () => setSetup(false) : undefined} />;

  const st: State | null = status.state ? JSON.parse(status.state) : null;
  const needsPermission = !status.accessibilityEnabled;
  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <StatusBar style="light" />
      <Pressable onPress={() => setSetup(true)} style={[styles.bar, st?.block ? styles.barBlocked : styles.barOpen]}>
        <Text style={styles.barText} numberOfLines={1}>
          {needsPermission
            ? "⚠️ App blocking is off — tap to finish setup"
            : st
              ? `${MODE[st.mode] ?? st.mode} · ${st.block ? (st.enforce === "warn" ? "warnings on" : "apps blocked") : "apps allowed"} · ${st.balance_minutes} free min`
              : status.error ?? "Connecting…"}
        </Text>
      </Pressable>
      <WebView<object>
        ref={web}
        source={{ uri: status.appUrl }}
        style={styles.flex}
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        domStorageEnabled
        allowFileAccess
        mediaPlaybackRequiresUserAction={false}
        pullToRefreshEnabled
        onNavigationStateChange={(nav: WebViewNavigation) => {
          canGoBack.current = nav.canGoBack;
        }}
        // Timers started or stopped in the web app change what's blocked: refresh quickly
        onLoadEnd={() => FocusGuard.refresh().then(reload).catch(() => {})}
      />
    </SafeAreaView>
  );
}

function Setup({ status, onDone, onCancel }: { status: GuardStatus; onDone: () => void; onCancel?: () => void }) {
  const [url, setUrl] = useState(status.appUrl || "https://");
  const [token, setToken] = useState("");
  const [, force] = useState(0);
  const s = FocusGuard.getStatus();

  useEffect(() => {
    const sub = AppState.addEventListener("change", (x) => x === "active" && force((n) => n + 1));
    return () => sub.remove();
  }, []);

  const save = () => {
    if (!url.startsWith("http") || (!token && !status.configured)) return;
    FocusGuard.configure(url.trim(), token.trim()); // a blank token keeps the saved one
    onDone();
  };

  return (
    <SafeAreaView style={[styles.flex, styles.dark]}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.setup}>
        <Text style={styles.h1}>Set up Study</Text>
        <Text style={styles.hint}>In the Study app on your laptop: Settings → Devices → Create token (name it “Phone”). Then enter the app address and the token here.</Text>
        <Text style={styles.label}>App address</Text>
        <TextInput style={styles.input} value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://your-app.vercel.app" placeholderTextColor="#71717a" />
        <Text style={styles.label}>Device token {status.configured ? "(leave empty to keep)" : ""}</Text>
        <TextInput style={styles.input} value={token} onChangeText={setToken} autoCapitalize="none" autoCorrect={false} placeholder="paste token" placeholderTextColor="#71717a" />
        <Pressable style={styles.button} onPress={save}>
          <Text style={styles.buttonText}>Save</Text>
        </Pressable>

        <Text style={[styles.h1, styles.mt]}>Permissions</Text>
        <Row ok={s.accessibilityEnabled} label="App blocking (Accessibility)" hint="Settings → Accessibility → Installed apps → Study focus guard → On. Only reads which app opens." onPress={() => FocusGuard.openAccessibilitySettings()} />
        <Row ok={s.usageAccess} label="Usage access" hint="Lets the app count minutes in distracting apps." onPress={() => FocusGuard.openUsageAccessSettings()} />
        <Row ok={s.dndAccess} label="Do Not Disturb access" hint="Turns on Do Not Disturb during focus sessions." onPress={() => FocusGuard.openDndSettings()} />
        <Text style={[styles.hint, styles.mt]}>Add the “Study progress” widget from your home screen’s widget list to see minutes studied and free time earned.</Text>
        {s.error ? <Text style={[styles.hint, styles.error]}>Last error: {s.error}</Text> : null}
        {onCancel ? (
          <Pressable style={[styles.button, styles.secondary]} onPress={onCancel}>
            <Text style={styles.buttonText}>Back to Study</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ ok, label, hint, onPress }: { ok: boolean; label: string; hint: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <Text style={styles.rowIcon}>{ok ? "✅" : "⬜️"}</Text>
      <View style={styles.flex}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.hint}>{ok ? "Done" : hint}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  dark: { backgroundColor: "#09090b" },
  bar: { paddingHorizontal: 14, paddingVertical: 8 },
  barBlocked: { backgroundColor: "#27272a" },
  barOpen: { backgroundColor: "#059669" },
  barText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  setup: { padding: 20, gap: 8 },
  h1: { color: "#fafafa", fontSize: 24, fontWeight: "700" },
  mt: { marginTop: 18 },
  label: { color: "#a1a1aa", fontSize: 12, textTransform: "uppercase", marginTop: 8 },
  hint: { color: "#a1a1aa", fontSize: 13, lineHeight: 18 },
  error: { color: "#fca5a5" },
  input: { borderWidth: 1, borderColor: "#3f3f46", borderRadius: 12, padding: 12, color: "#fafafa", backgroundColor: "#18181b", fontSize: 15 },
  button: { backgroundColor: "#4f46e5", borderRadius: 12, padding: 14, alignItems: "center", marginTop: 12 },
  secondary: { backgroundColor: "#27272a" },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  row: { flexDirection: "row", gap: 12, alignItems: "flex-start", backgroundColor: "#18181b", borderRadius: 12, padding: 12, marginTop: 8 },
  rowIcon: { fontSize: 18 },
  rowLabel: { color: "#fafafa", fontSize: 15, fontWeight: "600" },
});
