import { ADS_ENABLED, isPro, showAdSlotOutline } from "../lib/pro";

/**
 * Reserved place for a small banner (320 x 50) above the bottom navigation.
 * MVP: renders nothing, so the layout stays clean. Later: render the ad here when
 * ADS_ENABLED is true and the user is not Pro.
 */
export function AdSlot() {
  if (showAdSlotOutline()) return <div className="adslot adslot--outline">Ad slot 320 × 50 (reserved, empty)</div>;
  if (!ADS_ENABLED || isPro()) return null;
  return <div className="adslot" />;
}
