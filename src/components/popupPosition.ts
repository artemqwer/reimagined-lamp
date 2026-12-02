export function popupPosition(
  anchor: Pick<DOMRect, "left" | "right" | "top" | "bottom">,
  preferredWidth: number,
  preferredHeight: number,
  align: "start" | "end" = "start",
) {
  const margin = 8;
  const gap = 6;
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
  const width = Math.min(preferredWidth, viewportWidth - 2 * margin);
  const offsetTop = window.visualViewport?.offsetTop ?? 0;
  const minTop = offsetTop + margin;
  const maxBottom = offsetTop + viewportHeight - margin;
  const below = Math.max(0, maxBottom - Math.max(minTop, anchor.bottom + gap));
  const above = Math.max(0, Math.min(maxBottom, anchor.top - gap) - minTop);
  const openAbove = below < preferredHeight && above > below;
  const maxHeight = Math.max(0, openAbove ? above : below);
  const top = openAbove
    ? Math.min(maxBottom, anchor.top - gap) - Math.min(preferredHeight, maxHeight)
    : Math.max(minTop, Math.min(maxBottom, anchor.bottom + gap));
  const start = align === "end" ? anchor.right - width : anchor.left;
  const left = Math.max(margin, Math.min(start, viewportWidth - width - margin));
  return { left, top, width, maxHeight };
}
