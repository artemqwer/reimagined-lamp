"use client";

import { useState, type ReactNode } from "react";
import AnchoredPopup from "@/components/AnchoredPopup";

export default function HelpTip({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex shrink-0">
      <button
        type="button"
        aria-label={`Help: ${title}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="w-4 h-4 rounded-full border border-zinc-700 text-zinc-500 hover:text-zinc-400 hover:border-zinc-600 text-[10px] leading-none flex items-center justify-center transition"
      >
        ?
      </button>
      {open && (
        <AnchoredPopup width={288} className="p-3" onClose={() => setOpen(false)}>
          <span className="block text-[12px] font-bold text-zinc-100 mb-1">{title}</span>
          <span className="block text-[12px] text-zinc-400 leading-relaxed">{children}</span>
        </AnchoredPopup>
      )}
    </span>
  );
}
