/**
 * Keep Tab focus inside an open modal. Escape/close behavior is owned by
 * the dialog component, so this helper can be tested without playing video.
 */
export function trapDialogTab(dialog: HTMLElement, event: KeyboardEvent): void {
  if (event.key !== "Tab") return;
  const candidates = Array.from(dialog.querySelectorAll<HTMLElement>(
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),video[controls],[tabindex]:not([tabindex="-1"])'
  )).filter(element => element.getAttribute("aria-hidden") !== "true");
  if (!candidates.length) {
    event.preventDefault();
    dialog.focus();
    return;
  }
  const first = candidates[0];
  const last = candidates[candidates.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !dialog.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}
