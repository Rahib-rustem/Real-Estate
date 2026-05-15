"use client";

import { useState, useEffect, useLayoutEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  isLoggedIn,
  getCurrentUser,
  logout,
  getMyBusinessApplications,
} from "@/shared/libs/api";
import { useI18n } from "@/shared/contexts/I18nContext";
import { Button } from "@/design-system";
import {
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  DropdownLinkItem,
  DropdownDivider,
} from "@/design-system";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NotificationBell } from "./NotificationBell";
import {
  PlusIcon,
  HeartIcon,
  UserIcon,
  BuildingIcon,
  MenuIcon,
  CloseIcon,
} from "./HeaderIcons";

const navLinks = [
  { href: "/", labelKey: "nav.sale" },
  { href: "/baki/kiraye/menziller", labelKey: "nav.rent" },
  { href: "/complexes", labelKey: "nav.newConstruction" },
] as const;

/** Matches ghost `size="md"` icon buttons; me-* gives the badge room before “Elan yarat” */
const HEADER_ACTION_ICON_SLOT =
  "relative flex h-10 w-10 shrink-0 items-center justify-center me-1.5 sm:me-2";
/** Fixed width: same for empty / guest / logged-in so toolbar never shifts */
const HEADER_AUTH_SLOT =
  "flex h-10 w-24 shrink-0 items-center justify-center";

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useI18n();
  const [loggedIn, setLoggedIn] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hasApprovedBusiness, setHasApprovedBusiness] = useState(false);

  const checkAuthStatus = () => {
    setLoggedIn(isLoggedIn());
    setUser(getCurrentUser());
  };

  useLayoutEffect(() => {
    checkAuthStatus();
    setAuthReady(true);
  }, []);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "authToken" || e.key === "user") checkAuthStatus();
    };
    const handleAuthChange = () => checkAuthStatus();
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("authStateChanged", handleAuthChange);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("authStateChanged", handleAuthChange);
    };
  }, []);

  // Re-check after navigation so expired JWT clears UI without waiting for another API call
  useEffect(() => {
    checkAuthStatus();
  }, [pathname]);

  // Paketlər link: only when user has approved business application
  useEffect(() => {
    if (!loggedIn) {
      setHasApprovedBusiness(false);
      return;
    }
    getMyBusinessApplications()
      .then((apps) => {
        const approved = apps.some((a) => a.status === "approved");
        setHasApprovedBusiness(approved);
      })
      .catch(() => setHasApprovedBusiness(false));
  }, [loggedIn]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const handleLogout = () => {
    logout();
    setLoggedIn(false);
    setUser(null);
    router.push("/");
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-3 flex-shrink-0 group"
            aria-label={t("common.goHome")}
          >
            <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center shadow-sm group-hover:bg-primary-700 transition-colors text-white">
              <BuildingIcon />
              <span className="sr-only">Logo</span>
            </div>
            <span className="text-h3 font-semibold text-gray-900 hidden sm:block">
              {t("common.siteName")}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            className="hidden md:flex items-center gap-1"
            aria-label={t("common.mainContent")}
          >
            {navLinks.map(({ href, labelKey }) => (
              <Link
                key={href}
                href={href}
                className={`px-4 py-2 rounded-lg text-body-md font-medium transition-colors ${
                  isActive(href)
                    ? "text-primary-600 bg-primary-50"
                    : "text-gray-600 hover:text-primary-600 hover:bg-gray-50"
                }`}
              >
                {t(labelKey)}
              </Link>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Button
              href="/favorites"
              variant="ghost"
              size="md"
              aria-label={t("favorites.ariaLabel")}
              title={t("favorites.ariaLabel")}
              className="text-gray-600 hover:text-primary-600"
            >
              <HeartIcon />
            </Button>

            <div className={HEADER_ACTION_ICON_SLOT}>
              {authReady && loggedIn ? <NotificationBell /> : null}
            </div>

            <Button
              href="/create"
              variant="success"
              size="md"
              leftIcon={<PlusIcon />}
              aria-label={t("listings.createListing") || "Yeni elan"}
              className="font-semibold shadow-sm"
            >
              <span className="hidden sm:inline">
                {t("listings.createListing") || "Yeni elan"}
              </span>
            </Button>

            <div className={HEADER_AUTH_SLOT}>
              {authReady ? (
                loggedIn ? (
                  <Dropdown>
                    <DropdownTrigger>
                      <Button
                        variant="ghost"
                        size="md"
                        aria-label={t("common.profile")}
                        className="text-gray-600 hover:text-primary-600 rounded-full p-2"
                      >
                        <UserIcon />
                      </Button>
                    </DropdownTrigger>
                    <DropdownMenu
                      align="end"
                      side="bottom"
                      className="min-w-[240px] py-2"
                    >
                      <div className="px-4 py-3 border-b border-gray-100">
                        <p className="text-body-sm font-semibold text-gray-900 truncate">
                          {user?.profileData?.firstName &&
                          user?.profileData?.lastName
                            ? `${user.profileData.firstName} ${user.profileData.lastName}`
                            : user?.mobileNumber}
                        </p>
                        <p className="text-body-xs text-gray-500 mt-0.5 truncate">
                          {user?.mobileNumber}
                        </p>
                      </div>
                      <div className="py-1">
                        <DropdownLinkItem href="/cabinet">
                          {t("profile.myProfile")}
                        </DropdownLinkItem>
                        <DropdownLinkItem href="/account">
                          {t("profile.profile")}
                        </DropdownLinkItem>
                      </div>
                      <DropdownDivider />
                      <div className="py-1">
                        <DropdownItem
                          variant="danger"
                          onClick={handleLogout}
                          className="font-medium"
                        >
                          {t("auth.logout")}
                        </DropdownItem>
                      </div>
                    </DropdownMenu>
                  </Dropdown>
                ) : (
                  <Button
                    href="/login"
                    variant="outline"
                    size="md"
                    className="font-medium px-3 whitespace-nowrap"
                  >
                    {t("auth.login") || "Giriş"}
                  </Button>
                )
              ) : null}
            </div>

            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="md"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? t("common.closeMenu") : t("common.openMenu")}
              className="md:hidden text-gray-600 p-2"
            >
              {mobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile menu overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm md:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden
        />
      )}

      {/* Mobile menu panel */}
      <div
        className={`fixed top-16 left-0 right-0 z-50 md:hidden bg-white border-b border-gray-200 shadow-xl transition-transform duration-200 ${
          mobileMenuOpen ? "translate-y-0" : "-translate-y-full"
        }`}
      >
        <nav className="px-4 py-4 space-y-1" aria-label={t("nav.mobileMenu")}>
          {navLinks.map(({ href, labelKey }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-4 py-3 rounded-xl text-body-md font-medium transition-colors ${
                isActive(href)
                  ? "text-primary-600 bg-primary-50"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              {t(labelKey)}
            </Link>
          ))}
          <div className="border-t border-gray-100 mt-4 pt-4">
            <Link
              href="/agencies"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-4 py-3 rounded-xl text-body-md font-medium text-gray-700 hover:bg-gray-50"
            >
              {t("agencies.listingsLabel") || "Agentliklər"}
            </Link>
            {hasApprovedBusiness && (
              <Link
                href="/packages"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-4 py-3 rounded-xl text-body-md font-medium text-gray-700 hover:bg-gray-50"
              >
                {t("packages.upgradePackage") || "Paketlər"}
              </Link>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
