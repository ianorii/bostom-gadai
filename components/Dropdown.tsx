// Komponen dropdown kustom agar tampilan pilihan seragam tanpa gaya bawaan browser.
"use client";

import { useEffect, useId, useRef, useState } from "react";

export interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  className?: string;
  triggerClassName?: string;
}

export default function Dropdown({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder = "-- Pilih --",
  disabled = false,
  error = false,
  className = "",
  triggerClassName = "",
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  const openMenu = () => {
    if (disabled) return;
    const selectedIdx = options.findIndex((opt) => opt.value === value);
    setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);
    setOpen(true);
  };

  const selectOption = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (e.key === "Escape") {
      setOpen(false);
      return;
    }

    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        options.length === 0 ? -1 : (prev + 1) % options.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        options.length === 0 ? -1 : (prev - 1 + options.length) % options.length
      );
    } else if (e.key === "Home") {
      e.preventDefault();
      setHighlightedIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setHighlightedIndex(options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (highlightedIndex >= 0 && options[highlightedIndex]) {
        selectOption(options[highlightedIndex].value);
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listId}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={`w-full inline-flex items-center justify-between gap-2 rounded-md border px-3.5 py-2 text-left text-body-md transition-colors focus:outline-none ${
          error
            ? "border-[#C62828] ring-1 ring-[#C62828]"
            : open
            ? "border-[#C62828] ring-1 ring-[#C62828]"
            : "border-[#D6D3D1] hover:border-[#A8A29E] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828]"
        } ${
          disabled
            ? "bg-[#F5F4F0] text-[#A8A29E] cursor-not-allowed"
            : "bg-white text-[#1C1917] cursor-pointer"
        } ${triggerClassName}`}
      >
        <span
          className={`truncate ${
            selectedOption ? "text-[#1C1917]" : "text-[#78716C]"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span
          aria-hidden="true"
          className={`material-symbols-outlined text-[18px] text-[#57534E] shrink-0 transition-transform duration-150 ${
            open ? "rotate-180 text-[#C62828]" : ""
          }`}
        >
          expand_more
        </span>
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-md border border-[#E7E5E4] bg-white py-1 shadow-[0_10px_28px_-10px_rgba(28,25,23,0.18)]"
        >
          {options.length === 0 ? (
            <li className="px-3.5 py-2 text-sm text-[#78716C]">
              Tidak ada pilihan
            </li>
          ) : (
            options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIndex;
              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => selectOption(opt.value)}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2 text-body-md cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-[#FEF2F2] text-[#C62828] font-semibold"
                      : isHighlighted
                      ? "bg-[#F5F4F0] text-[#1C1917]"
                      : "text-[#1C1917] hover:bg-[#F5F4F0]"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="material-symbols-outlined text-[18px] text-[#C62828] shrink-0"
                    >
                      check
                    </span>
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
