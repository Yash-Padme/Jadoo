import React, { useEffect, useRef, useState } from "react";

export function formatINR(value) {
  if (value === null || value === undefined || value === "") return null;
  const cleaned = String(value).replace(/[^\d.]/g, "");
  const num = Number(cleaned);
  if (!cleaned || Number.isNaN(num)) return null;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function getFurnishingBadgeClass(furnished) {
  const value = String(furnished || "").toLowerCase();
  if (value.includes("fully")) {
    return "bg-[#e6f4f3] text-[#0f766e] border-[#c4e6e3]";
  }
  if (value.includes("semi")) {
    return "bg-amber-50 text-amber-800 border-amber-200";
  }
  return "bg-stone-100 text-stone-700 border-stone-200";
}

export function truncateText(text, maxWords = 24) {
  if (!text) return "";
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return text.trim();
  return `${words.slice(0, maxWords).join(" ")}…`;
}

export function isLongText(text, maxWords = 24) {
  if (!text) return false;
  return text.trim().split(/\s+/).length > maxWords;
}

/**
 * Accessible native <dialog> wrapper supporting Escape close,
 * backdrop click dismissal (including Safari fallback), and scroll containment.
 */
export function ModalDialog({
  open,
  onClose,
  ariaLabelledBy,
  ariaLabel,
  variant = "modal",
  children,
}) {
  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isOutsidePanel = (e, dialog) => {
    const target = dialog.querySelector("[data-dialog-panel]") || dialog;
    const rect = target.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  const handlePointerDown = (e) => {
    if (variant === "vr") return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    pressedOutsideRef.current = isOutsidePanel(e, dialog);
  };

  const handlePointerUp = (e) => {
    if (variant === "vr") return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pressedOutsideRef.current && isOutsidePanel(e, dialog)) {
      onClose?.();
    }
    pressedOutsideRef.current = false;
  };

  const handleCancel = (e) => {
    e.preventDefault();
    onClose?.();
  };

  const dialogClass =
    variant === "drawer"
      ? "tenant-dialog tenant-drawer-dialog"
      : variant === "vr"
        ? "tenant-dialog tenant-vr-dialog"
        : "tenant-dialog tenant-modal-dialog";

  return (
    <dialog
      ref={dialogRef}
      className={dialogClass}
      aria-labelledby={ariaLabelledBy}
      aria-label={!ariaLabelledBy ? ariaLabel : undefined}
      onCancel={handleCancel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      {open ? children : null}
    </dialog>
  );
}

/**
 * Compact Web Speech API button with live speaking state and clean unmount cancellation.
 */
export function ListenButton({ text }) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }

  const handleToggle = () => {
    const synth = window.speechSynthesis;
    if (isSpeaking) {
      synth.cancel();
      setIsSpeaking(false);
      return;
    }

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(
      text || "No description available"
    );
    const voices = synth.getVoices();
    const defaultVoice = voices.find((v) => v.default);
    if (defaultVoice) utterance.voice = defaultVoice;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synth.speak(utterance);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={isSpeaking}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] focus-visible:ring-offset-1 ${
        isSpeaking
          ? "border-[#0f766e] bg-[#e6f4f3] text-[#0f766e]"
          : "border-stone-300 bg-white text-stone-700 hover:border-stone-400 hover:bg-stone-50"
      }`}
    >
      {isSpeaking ? (
        <>
          <span
            className="h-2 w-2 animate-pulse rounded-full bg-[#0f766e]"
            aria-hidden="true"
          />
          Stop
        </>
      ) : (
        <>
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.9"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z"
            />
          </svg>
          Listen
        </>
      )}
    </button>
  );
}
