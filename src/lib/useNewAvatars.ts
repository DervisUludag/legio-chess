// The one-time "New avatars unlocked" dot (drawer, profile): more avatars open than the picker has shown.
import { useXp } from "./xp";
import { isAquilifer } from "./progress";
import { unlockedCount, useAvatarsSeen } from "./avatars";

export function useNewAvatars(): boolean {
  const { xp } = useXp();
  const seen = useAvatarsSeen();
  return unlockedCount(xp, isAquilifer()) > seen;
}
