"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

type OtpInputProps = {
  length?: number;
  value: string; // digits only
  onChange: (next: string) => void;
  onComplete?: (code: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;

  // Visual grouping separator, e.g. 3 => "123 456"
  groupSize?: number;

  // Optional subtle haptic feedback when invalid toggles on (mobile)
  vibrateOnInvalid?: boolean;
};

function clampDigits(input: string) {
  return input.replace(/\D/g, "");
}

function isDigitKey(e: React.KeyboardEvent<HTMLInputElement>) {
  return /^[0-9]$/.test(e.key);
}

export function OtpInput({
                           length = 6,
                           value,
                           onChange,
                           onComplete,
                           disabled,
                           invalid,
                           autoFocus,
                           groupSize = 3,
                           vibrateOnInvalid = true,
                         }: OtpInputProps) {
  const refs = React.useRef<Array<HTMLInputElement | null>>([]);
  const prevInvalid = React.useRef<boolean>(false);

  const digits = React.useMemo(() => {
    const clean = clampDigits(value).slice(0, length);
    return Array.from({ length }, (_, i) => clean[i] ?? "");
  }, [value, length]);

  const joined = React.useMemo(() => digits.join(""), [digits]);

  const focusSlot = React.useCallback((index: number) => {
    const el = refs.current[index];
    el?.focus();
    el?.select();
  }, []);

  const focusFirstEmpty = React.useCallback(() => {
    const firstEmpty = digits.findIndex((d) => d === "");
    focusSlot(firstEmpty === -1 ? length - 1 : firstEmpty);
  }, [digits, focusSlot, length]);

  React.useEffect(() => {
    if (!autoFocus) return;
    focusFirstEmpty();
  }, [autoFocus, focusFirstEmpty]);

  React.useEffect(() => {
    if (!onComplete) return;
    if (joined.length === length && !joined.includes("")) onComplete(joined);
  }, [joined, length, onComplete]);

  React.useEffect(() => {
    if (!vibrateOnInvalid) return;
    if (invalid && !prevInvalid.current) {
      try {
        navigator.vibrate?.(80);
      } catch {}
    }
    prevInvalid.current = !!invalid;
  }, [invalid, vibrateOnInvalid]);

  const setDigits = (nextDigits: string[]) => onChange(nextDigits.join(""));

  const setAt = (index: number, char: string) => {
    const next = [...digits];
    next[index] = char;
    setDigits(next);
  };

  const fillFrom = (startIndex: number, text: string) => {
    const paste = clampDigits(text);
    if (!paste) return;

    const next = [...digits];
    let i = startIndex;

    for (const ch of paste) {
      if (i >= length) break;
      next[i] = ch;
      i += 1;
    }

    setDigits(next);
    focusSlot(Math.min(i, length - 1));
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    const key = e.key;

    if (key === "ArrowLeft") {
      e.preventDefault();
      focusSlot(Math.max(index - 1, 0));
      return;
    }

    if (key === "ArrowRight") {
      e.preventDefault();
      focusSlot(Math.min(index + 1, length - 1));
      return;
    }

    if (key === "Backspace") {
      e.preventDefault();
      if (digits[index]) {
        setAt(index, "");
      } else {
        const prev = Math.max(index - 1, 0);
        setAt(prev, "");
        focusSlot(prev);
      }
      return;
    }

    if (key === "Delete") {
      e.preventDefault();
      setAt(index, "");
      return;
    }

    // Perfect cross-browser digit handling
    if (isDigitKey(e)) {
      e.preventDefault();
      setAt(index, key);
      focusSlot(Math.min(index + 1, length - 1));
      return;
    }

    // Allow Tab, Enter, etc.
    if (key.length > 1) return;

    // Block non-digit characters
    e.preventDefault();
  };

  const handleChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const clean = clampDigits(e.target.value);

    if (!clean) {
      setAt(index, "");
      return;
    }

    if (clean.length === 1) {
      setAt(index, clean);
      focusSlot(Math.min(index + 1, length - 1));
      return;
    }

    // Multi-digit input (mobile suggestions / autofill fragments)
    fillFrom(index, clean);
  };

  const handlePaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    e.preventDefault();
    fillFrom(index, e.clipboardData.getData("text"));
  };

  const handleDrop = (index: number, e: React.DragEvent<HTMLInputElement>) => {
    if (disabled) return;
    e.preventDefault();
    fillFrom(index, e.dataTransfer.getData("text"));
  };

  const handleFocus = (index: number) => {
    if (disabled) return;
    refs.current[index]?.select();
  };

  const items: Array<React.ReactNode> = [];
  for (let i = 0; i < length; i++) {
    if (groupSize > 0 && i > 0 && i % groupSize === 0) {
      items.push(
          <div
              key={`sep-${i}`}
              aria-hidden="true"
              className="mx-1 h-1 w-3 rounded-full bg-zinc-700/60"
          />,
      );
    }

    items.push(
        <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={digits[i]}
            onChange={(e) => handleChange(i, e)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={(e) => handlePaste(i, e)}
            onDrop={(e) => handleDrop(i, e)}
            onFocus={() => handleFocus(i)}
            disabled={disabled}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            enterKeyHint={i === length - 1 ? "done" : "next"}
            aria-label={`Digit ${i + 1}`}
            aria-invalid={invalid ? "true" : "false"}
            className={cn(
                "h-12 w-12 rounded-xl border bg-zinc-950 text-center text-lg font-semibold",
                "border-zinc-800 text-zinc-100 outline-none transition",
                "focus:border-zinc-500 focus:ring-2 focus:ring-zinc-500/30",
                disabled && "cursor-not-allowed opacity-60",
                invalid && "border-red-500/70 focus:border-red-500 focus:ring-red-500/30",
            )}
        />,
    );
  }

  const shouldShake = !!invalid && !disabled;

  return (
      <div className="space-y-3">
        <motion.div
            animate={shouldShake ? { x: [0, -8, 8, -6, 6, -3, 3, 0] } : { x: 0 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            className="flex items-center justify-center"
        >
          <div className="flex items-center justify-center gap-2">{items}</div>
        </motion.div>

        <p
            className={cn("text-center text-sm", invalid ? "text-red-400" : "text-zinc-400")}
            role={invalid ? "alert" : undefined}
        >
          {invalid ? "Invalid code. Please try again." : `Enter the ${length}-digit code from your authenticator app.`}
        </p>

        {/* Hidden mirror input improves some autofill/password-manager behaviors */}
        <input tabIndex={-1} aria-hidden="true" value={joined} readOnly className="sr-only" />
      </div>
  );
}