"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";

export function OtpInput({
  value,
  onChange,
  disabled = false,
  length = 6,
  error = false,
}: {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  length?: number;
  error?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, index) => value[index] || "");

  const focusAt = (index: number) => {
    const clamped = Math.max(0, Math.min(length - 1, index));
    refs.current[clamped]?.focus();
    refs.current[clamped]?.select();
  };

  const setDigit = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      onChange(next.join("").slice(0, length));
      return;
    }
    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < cleaned.length && index + i < length; i += 1) {
        next[index + i] = cleaned[i];
      }
      onChange(next.join("").slice(0, length));
      focusAt(Math.min(length - 1, index + cleaned.length));
      return;
    }
    const next = [...digits];
    next[index] = cleaned;
    onChange(next.join(""));
    if (index < length - 1) focusAt(index + 1);
  };

  const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      if (digits[index]) {
        event.preventDefault();
        const next = [...digits];
        next[index] = "";
        onChange(next.join(""));
      } else if (index > 0) {
        event.preventDefault();
        const next = [...digits];
        next[index - 1] = "";
        onChange(next.join(""));
        focusAt(index - 1);
      }
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusAt(index - 1);
    } else if (event.key === "ArrowRight" && index < length - 1) {
      event.preventDefault();
      focusAt(index + 1);
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    event.preventDefault();
    onChange(pasted);
    focusAt(Math.min(length - 1, pasted.length));
  };

  return (
    <div
      className="grid w-full grid-cols-6 gap-2 sm:gap-3"
      role="group"
      aria-label={`Enter ${length}-digit verification code`}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={element => { refs.current[index] = element; }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          pattern="[0-9]*"
          maxLength={length}
          value={digit}
          disabled={disabled}
          aria-label={`Digit ${index + 1} of ${length}`}
          onChange={event => setDigit(index, event.target.value)}
          onKeyDown={event => onKeyDown(index, event)}
          onPaste={onPaste}
          onFocus={event => event.target.select()}
          className={`aspect-square w-full min-w-0 rounded-md border-2 border-dotted bg-transparent text-center font-mono text-xl font-semibold text-ink outline-none transition-colors sm:h-14 sm:aspect-auto sm:text-2xl ${
            error
              ? "border-[#9c2633] bg-[#fae9e9]/50"
              : digit
                ? "border-solid border-action bg-surface/60"
                : "border-[#a79b8b] hover:border-ink/60 focus:border-solid focus:border-action focus:bg-paper"
          } disabled:opacity-50`}
        />
      ))}
    </div>
  );
}
