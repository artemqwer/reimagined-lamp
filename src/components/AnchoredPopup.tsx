"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { popupPosition } from "./popupPosition";

export default function AnchoredPopup({
  children,
  width,
  align = "start",
  className = "",
  onClose,
}: {
  children: ReactNode;
  width: number;
  align?: "start" | "end";
  className?: string;
  onClose?: () => void;
}) {
  const marker = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const anchor = marker.current?.parentElement?.querySelector(":scope > button");
    const element = panel.current;
    if (!anchor || !element) return;
    const place = () => {
      const position = popupPosition(
        anchor.getBoundingClientRect(),
        width,
        element.scrollHeight,
        align,
      );
      Object.assign(element.style, {
        left: `${position.left}px`,
        top: `${position.top}px`,
        width: `${position.width}px`,
        maxHeight: `${position.maxHeight}px`,
        visibility: "visible",
      });
    };
    place();
    const resize = new ResizeObserver(place);
    resize.observe(element);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    window.visualViewport?.addEventListener("resize", place);
    window.visualViewport?.addEventListener("scroll", place);
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      window.visualViewport?.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("scroll", place);
    };
  }, [width, align]);

  useEffect(() => {
    if (!onClose) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (
        !panel.current?.contains(event.target) &&
        !marker.current?.parentElement?.contains(event.target)
      )
        onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        marker.current?.parentElement?.querySelector<HTMLButtonElement>(":scope > button")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <>
      <span ref={marker} hidden />
      {typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panel}
            data-workspace-popup
            className={`fixed z-[450] overflow-y-auto glass rounded-xl shadow-lg ${className}`}
            style={{ width, visibility: "hidden" }}
          >
            {children}
          </div>,
          document.body,
        )}
    </>
  );
}
