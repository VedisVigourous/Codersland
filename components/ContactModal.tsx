"use client";

import React, { useEffect } from "react";
import { X, Phone, Copy, Check } from "lucide-react";
import ClubEmblem from "./ClubEmblem";
import { sounds } from "@/lib/sounds";

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CONTACTS = [
  { name: "Shresth", phone: "+918826345353" },
  { name: "Yash", phone: "+916393961898" },
];

export default function ContactModal({ isOpen, onClose }: ContactModalProps) {
  const [copiedPhone, setCopiedPhone] = React.useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        sounds.playCardClick();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleClose = () => {
    sounds.playCardClick();
    onClose();
  };

  const handleCopy = (phone: string) => {
    sounds.playCardClick();
    navigator.clipboard.writeText(phone);
    setCopiedPhone(phone);
    setTimeout(() => setCopiedPhone(null), 1800);
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overscroll-contain"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
    >
      <div
        className="w-full max-w-md bg-[#110a0d] border border-[#ff113a]/40 rounded-2xl shadow-[0_0_50px_rgba(255,17,58,0.2)] overflow-hidden text-stone-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-[#1f0b12] via-[#170b10] to-[#12090d] border-b border-red-900/40">
          <div className="flex items-center gap-3">
            <ClubEmblem size={26} />
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-red-400">
                Technovation Support
              </div>
              <h2 id="contact-modal-title" className="font-sheepman text-xl sm:text-2xl font-black text-white uppercase leading-none mt-0.5">
                Contact Us
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close contact dialog"
            className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-red-950/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {CONTACTS.map((c) => (
            <div
              key={c.phone}
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#1a0f14] border border-stone-800 hover:border-red-900/60 transition-colors"
            >
              <div>
                <div className="font-semibold text-white text-sm">{c.name}</div>
                <a
                  href={`tel:${c.phone}`}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-red-300 hover:text-red-200 mt-1"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{c.phone}</span>
                </a>
              </div>

              <button
                type="button"
                onClick={() => handleCopy(c.phone)}
                aria-label={`Copy ${c.name}'s phone number`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 text-xs font-mono transition-colors shrink-0"
              >
                {copiedPhone === c.phone ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
