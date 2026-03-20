"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/shared/contexts/I18nContext";
import { supportedLanguages, Language } from "@/lib/apartments-shared";
import { Button } from "@/design-system";

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [menuRect, setMenuRect] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const languageNames: Record<Language, string> = {
    az: "AZ",
    en: "EN",
    ru: "RU",
  };

  useEffect(() => {
    if (open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setMenuRect({ top: rect.bottom + 4, left: rect.left });
    } else {
      setMenuRect(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node) &&
        !(e.target as Element).closest("[data-language-menu]")
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open]);

  return (
    <div className="relative">
      <Button
        ref={triggerRef}
        variant="outline"
        size="sm"
        onClick={() => setOpen(!open)}
        aria-label={t("language.selectLanguage")}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="min-w-[72px] h-9 px-3 text-body-sm font-medium border-gray-200 bg-gray-50/50 hover:bg-gray-50"
      >
        {languageNames[language]}
      </Button>
      {open &&
        menuRect &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            data-language-menu
            role="listbox"
            className="min-w-[72px] py-1 bg-white rounded-lg shadow-lg border border-gray-200"
            style={{
              position: "fixed",
              top: menuRect.top,
              left: menuRect.left,
              zIndex: 9999,
            }}
          >
            {supportedLanguages.map((lang) => (
              <button
                key={lang}
                role="option"
                aria-selected={language === lang}
                onClick={() => {
                  setLanguage(lang);
                  setOpen(false);
                }}
                className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                  language === lang
                    ? "font-semibold text-primary-600 bg-primary-50"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                {languageNames[lang]}
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}
