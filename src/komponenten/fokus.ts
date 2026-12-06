import { useEffect, useRef } from "react";

/**
 * Moves the keyboard focus to an element when "wert" changes (not on the
 * first render). Keyboard and screen-reader users then continue at the new
 * content instead of at the top of the page.
 */
export function useFokusBeiWechsel(wert: unknown, finde: () => HTMLElement | null) {
  const erstes = useRef(true);
  useEffect(() => {
    if (erstes.current) {
      erstes.current = false;
      return;
    }
    const el = finde();
    if (!el) return;
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
  }, [wert]); // finde() is read fresh every time on purpose
}
