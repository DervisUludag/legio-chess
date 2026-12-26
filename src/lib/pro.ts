// Monetisation hooks for later. The MVP has no ads and no payments.
// PRO: a future one-time "remove ads" purchase sets this flag; AdSlot renders nothing when it is on.
// ADS_ENABLED: switch on only when an ad provider is added (and the privacy page updated).

export const ADS_ENABLED = false;

const KEY = "dwi3.pro";
export const isPro = (): boolean => localStorage.getItem(KEY) === "1";
export const setPro = (on: boolean) => localStorage.setItem(KEY, on ? "1" : "0");

/** ?adslot=1 shows the reserved banner area as a dashed outline (layout check only). */
export const showAdSlotOutline = (): boolean => new URLSearchParams(window.location.search).get("adslot") === "1";
