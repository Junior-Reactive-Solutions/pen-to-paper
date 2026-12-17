import {
  CircleNotch,
  CloudCheck,
  CloudSlash,
  Lock,
  WarningCircle,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import type { SyncStatus } from "./syncEngine";

const COPY: Record<SyncStatus, { icon: PhosphorIcon; text: string; spin?: boolean }> = {
  saved: { icon: CloudCheck, text: "Saved" },
  saving: { icon: CircleNotch, text: "Saving", spin: true },
  offline: { icon: CloudSlash, text: "Offline. Kept safe on this device" },
  conflict: { icon: WarningCircle, text: "Edited somewhere else" },
  signin: { icon: Lock, text: "Sign in to sync. Kept safe on this device" },
  error: { icon: WarningCircle, text: "Could not save yet. Kept safe on this device" },
};

/** The one place the author learns whether her words are safe. */
export function SaveStatus({ status }: { status: SyncStatus }) {
  const { icon, text, spin } = COPY[status];
  return (
    <p
      role="status"
      aria-live="polite"
      data-status={status}
      className="flex items-center gap-1.5 text-small text-sepia"
    >
      <Icon icon={icon} size="sm" className={spin ? "motion-safe:animate-spin" : undefined} />
      {text}
    </p>
  );
}
