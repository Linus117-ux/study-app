import { NativeModule, requireNativeModule } from "expo";

export type GuardStatus = {
  configured: boolean;
  appUrl: string;
  accessibilityEnabled: boolean;
  usageAccess: boolean;
  dndAccess: boolean;
  state: string | null; // JSON from /api/device/state
  stateAt: number;
  error: string | null;
};

declare class FocusGuardModule extends NativeModule<Record<string, never>> {
  configure(appUrl: string, token: string): void;
  getStatus(): GuardStatus;
  refresh(): Promise<string | null>;
  openAccessibilitySettings(): void;
  openUsageAccessSettings(): void;
  openDndSettings(): void;
  openAppSettings(): void;
  distractingMinutesToday(): number;
}

export default requireNativeModule<FocusGuardModule>("FocusGuard");
