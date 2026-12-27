// Toolbar icons (Astra set, src/lib/icons.ts). <Icon> is inline SVG, so it takes the button's colour
// (var(--accent-text) on plain buttons). <IconBtn> is a ≥ 44 × 44 button with the NOTES.md aria-label,
// a tooltip on hover and keyboard focus, and the same label on a long press (touch).
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ICON_INFO, ICON_SVG, type IconId } from "../lib/icons";

export function Icon({ id, size = 24, gold, className = "" }: { id: IconId; size?: number; gold?: boolean; className?: string }) {
  const s = Math.max(24, size); // never smaller than 24: normal-start and show-result get tight at 20
  return (
    <span className={`ico${gold ? " ico--enamel" : ""}${className ? ` ${className}` : ""}`} aria-hidden="true">
      <svg
        className="ico__plain"
        width={s}
        height={s}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
        dangerouslySetInnerHTML={{ __html: ICON_SVG[id] }}
      />
      {/* gold enamel variant: shown only on enamel (metal) buttons, see .ico--enamel in index.css */}
      {gold ? <img className="ico__gold" src={`/icons/gold/${id}.svg`} width={s} height={s} alt="" /> : null}
    </span>
  );
}

type BtnProps = {
  icon: IconId;
  onClick?: () => void;
  /** Accessible name; defaults to the NOTES.md aria-label. */
  label?: string;
  /** Tooltip; defaults to the NOTES.md tooltip. */
  tip?: string;
  disabled?: boolean;
  pressed?: boolean;
  /** Visible words next to the icon (icon + text buttons). */
  children?: ReactNode;
  /** Enamel button (primary colour, gold icon when the metal finish is on). */
  enamel?: boolean;
  className?: string;
  "aria-controls"?: string;
  autoFocus?: boolean;
};

const LONG_PRESS = 450;

// Focus shows the tooltip only when it came from the keyboard (not a dialog's own focus, not a tap).
let keyboard = false;
if (typeof window !== "undefined") {
  window.addEventListener("keydown", (e) => (keyboard = e.key === "Tab" || e.key.startsWith("Arrow")), true);
  window.addEventListener("pointerdown", () => (keyboard = false), true);
}

export function IconBtn({ icon, onClick, label, tip, disabled, pressed, children, enamel, className = "", autoFocus, ...rest }: BtnProps) {
  const info = ICON_INFO[icon];
  const name = label ?? info.label;
  const text = tip ?? info.tip;
  const ref = useRef<HTMLButtonElement>(null);
  const [show, setShow] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const longPressed = useRef(false);
  // a dialog's first focus (autoFocus) shows no tooltip
  const quietFocus = useRef(Boolean(autoFocus));
  const clear = () => window.clearTimeout(timer.current);
  useEffect(() => clear, []);
  // a fixed bubble would drift from its button: scrolling closes it
  useEffect(() => {
    if (!show) return;
    const hide = () => setShow(false);
    window.addEventListener("scroll", hide, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", hide, { capture: true });
  }, [show]);

  return (
    <>
      <button
        ref={ref}
        type="button"
        className={`btn ibtn${children ? " ibtn--text" : ""}${enamel ? " btn--primary ibtn--enamel" : ""}${pressed ? " btn--on" : ""}${className ? ` ${className}` : ""}`}
        // aria-disabled (not disabled) so a long press can still show what a greyed-out button does
        aria-disabled={disabled || undefined}
        aria-pressed={pressed}
        aria-label={label ?? (children ? undefined : name)}
        aria-controls={rest["aria-controls"]}
        onClick={(e) => {
          clear();
          setShow(false);
          if (longPressed.current) {
            longPressed.current = false;
            e.preventDefault();
            return;
          }
          if (!disabled) onClick?.();
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse") return;
          clear();
          timer.current = window.setTimeout(() => setShow(true), 350);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          clear();
          setShow(false);
        }}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse") return;
          longPressed.current = false;
          clear();
          timer.current = window.setTimeout(() => {
            longPressed.current = true;
            setShow(true);
          }, LONG_PRESS);
        }}
        onPointerUp={(e) => {
          if (e.pointerType === "mouse") return;
          clear();
          if (longPressed.current) timer.current = window.setTimeout(() => setShow(false), 1600);
        }}
        onPointerCancel={() => {
          clear();
          setShow(false);
        }}
        onContextMenu={(e) => e.preventDefault()}
        autoFocus={autoFocus}
        onFocus={(e) => {
          if (quietFocus.current) quietFocus.current = false;
          else if (keyboard && e.currentTarget.matches(":focus-visible")) setShow(true);
        }}
        onBlur={() => setShow(false)}
        onKeyDown={(e) => e.key === "Escape" && setShow(false)}
      >
        <Icon id={icon} gold={enamel} />
        {children ? <span className="ibtn__text">{children}</span> : null}
      </button>
      {show ? <Tip anchor={ref} text={text} /> : null}
    </>
  );
}

/** The tooltip bubble: fixed to the viewport (so it never widens the page), above the button, inside the screen. */
function Tip({ anchor, text }: { anchor: React.RefObject<HTMLElement | null>; text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const a = anchor.current?.getBoundingClientRect();
    const t = ref.current?.getBoundingClientRect();
    if (!a || !t) return;
    const vw = document.documentElement.clientWidth;
    const left = Math.min(Math.max(8, a.left + a.width / 2 - t.width / 2), vw - 8 - t.width);
    const above = a.top - t.height - 8;
    setPos({ left, top: above >= 8 ? above : a.bottom + 8 });
  }, [anchor, text]);
  return createPortal(
    <span ref={ref} className="tip" role="tooltip" style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: "hidden" }}>
      {text}
    </span>,
    document.body,
  );
}

const TIP_KEY = "legio.iconTip";
const tipSeen = () => {
  try {
    return localStorage.getItem(TIP_KEY) === "1";
  } catch {
    return false;
  }
};

/** First-use line in the editor and the game, until the player closes it (stored on this device). */
export function IconTip({ onGuide }: { onGuide?: () => void }) {
  const [hidden, setHidden] = useState(tipSeen);
  if (hidden) return null;
  const close = () => {
    try {
      localStorage.setItem(TIP_KEY, "1");
    } catch {
      /* private mode: hide for this visit only */
    }
    setHidden(true);
  };
  return (
    <p className="icon-tip" role="note">
      <span>
        Tip: long-press any icon to see its name ·{" "}
        {onGuide ? (
          <button type="button" className="link link--inline" onClick={onGuide}>
            Icon guide
          </button>
        ) : (
          "Icon guide"
        )}{" "}
        in Settings
      </span>
      <IconBtn icon="close" label="Dismiss the tip" tip="Dismiss" onClick={close} className="ibtn--plain" />
    </p>
  );
}
