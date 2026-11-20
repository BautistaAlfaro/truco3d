const INTERACTIVE_TARGETS = "input, textarea, select, button, a[href], [contenteditable]:not([contenteditable='false']), [role='button']";

export function shouldIgnoreGameShortcut(
  event: Pick<KeyboardEvent, "target" | "defaultPrevented" | "repeat">,
  doc: Pick<Document, "querySelector" | "activeElement"> = document
): boolean {
  if (event.defaultPrevented || event.repeat || doc.querySelector("dialog[open], [role='dialog'][aria-modal='true']")) return true;
  const target = event.target as Element | null;
  return !!target?.closest?.(INTERACTIVE_TARGETS) || !!doc.activeElement?.closest(INTERACTIVE_TARGETS);
}
