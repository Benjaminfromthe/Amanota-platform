"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PlayCircle, ChevronDown, Search, User, LogIn,
  LogOut, BookOpen, Settings, ChevronRight, PlusCircle, Loader2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useApp } from "@/context/AppContext";
import { PLATFORM_NAME, PLATFORM_TAGLINE } from "@/lib/platform";
import { initialsFromName } from "@/lib/instructors";
import { AnimatedDropdown } from "@/components/ui/MotionPrimitives";

const NAV_LINKS = [
  { label: "Explore", href: "/" },
  { label: "My Learning", href: "/my-learning" },
  { label: "Creator Studio", href: "/creator" },
];

export default function Header() {
  const router = useRouter();
  const { user, profile, signOut, loading } = useAuth();
  const { currentUser } = useApp();
  const [query, setQuery] = useState("");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const isLoggedIn = !!user;
  const displayName = profile?.full_name || currentUser.name || user?.email?.split("@")[0] || "Member";
  const displayInitials = initialsFromName(displayName);
  const isAdmin = currentUser.isAdmin;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/?q=${encodeURIComponent(q)}` : "/");
  };

  // Outside-click (pointerdown) and Escape handling. The ref wraps BOTH the
  // trigger button and the AnimatePresence dropdown, so clicks inside never
  // count as outside clicks and the menu cannot vanish before Sign Out fires.
  useEffect(() => {
    if (!userMenuOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setUserMenuOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [userMenuOpen]);

  const handleSignOut = async () => {
    if (signingOut) return; // guard against double-clicks
    setSigningOut(true);
    setUserMenuOpen(false);
    try {
      await signOut();
      router.push("/");
      router.refresh();
    } catch (err) {
      console.error("[Header] sign-out failed:", err);
      setUserMenuOpen(true); // let the user retry instead of getting stuck
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header
      className="backdrop-blur-md"
      style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 50, height: "64px",
        backgroundColor: "rgba(247,247,245,0.86)",
        borderBottom: "1px solid var(--color-outline-variant)",
        display: "flex", alignItems: "center",
      }}
    >
      <div style={{ width: "100%", maxWidth: "1280px", margin: "0 auto", padding: "0 1.5rem", display: "flex", alignItems: "center", gap: "1rem" }}>
        {/* Logo */}
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.5rem", textDecoration: "none", flexShrink: 0 }}>
          <div style={{ position: "relative", width: "32px", height: "32px", borderRadius: "0.5rem", backgroundColor: "var(--color-obsidian)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <PlayCircle size={19} color="var(--color-primary-container)" />
            <span aria-hidden="true" style={{ position: "absolute", top: "4px", right: "4px", width: "5px", height: "5px", borderRadius: "50%", backgroundColor: "var(--color-secondary)" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
            <span style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "0.9375rem", color: "var(--color-on-surface)", letterSpacing: "-0.02em" }}>{PLATFORM_NAME}</span>
            <span style={{ fontFamily: "var(--font-label)", fontSize: "0.6rem", fontWeight: 600, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{PLATFORM_TAGLINE}</span>
          </div>
        </Link>

        {/* Search */}
        <form onSubmit={handleSearch} className="search-shell" style={{ flex: "1 1 9rem", minWidth: "8rem", maxWidth: "26rem", display: "flex", alignItems: "center", gap: "0.5rem", backgroundColor: "var(--color-surface-container-low)", border: "1.5px solid transparent", borderRadius: "0.75rem", padding: "0.4375rem 0.875rem" }}>
          <Search size={15} color="var(--color-outline)" style={{ flexShrink: 0 }} />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            aria-label="Search lessons, skills, instructors"
            placeholder="Search lessons, skills, instructors…"
            style={{ flex: 1, border: "none", background: "transparent", outline: "none", fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface)" }} />
        </form>

        {/* Nav links */}
        <nav style={{ display: "flex", alignItems: "center", gap: "0.125rem", flexShrink: 0, marginLeft: "auto" }}>
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href}
              style={{ padding: "0.4375rem 0.625rem", borderRadius: "0.5rem", fontFamily: "var(--font-label)", fontSize: "0.8125rem", fontWeight: 600, color: "var(--color-on-surface-variant)", textDecoration: "none", whiteSpace: "nowrap", transition: "background 0.15s, color 0.15s" }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--color-surface-container)"; e.currentTarget.style.color = "var(--color-on-surface)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = "var(--color-on-surface-variant)"; }}
            >
              {link.label}
            </Link>
          ))}

          {isAdmin && (
            <Link href="/admin" style={{ display: "flex", alignItems: "center", gap: "0.3125rem", padding: "0.4375rem 0.75rem", borderRadius: "0.5rem", fontFamily: "var(--font-label)", fontSize: "0.8125rem", fontWeight: 600, color: "var(--color-on-surface-variant)", textDecoration: "none", whiteSpace: "nowrap" }}>
              <Settings size={14} /> Admin
            </Link>
          )}

          {!isLoggedIn && (
            <Link href="/creator" style={{ marginLeft: "0.25rem", display: "flex", alignItems: "center", gap: "0.375rem", padding: "0.4375rem 0.875rem", borderRadius: "0.5rem", backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap" }}>
              <PlusCircle size={14} /> Teach
            </Link>
          )}

          {/* Auth zone */}
          {loading ? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginLeft: "0.25rem" }}>
              <div style={{ width: "80px", height: "32px", borderRadius: "0.5rem", backgroundColor: "var(--color-surface-container)", animation: "pulse 1.5s ease-in-out infinite" }} />
            </div>
          ) : isLoggedIn ? (
            <div ref={menuRef} style={{ position: "relative", marginLeft: "0.25rem" }}>
              <button
                ref={triggerRef}
                type="button"
                onClick={() => setUserMenuOpen((open) => !open)}
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                aria-controls="user-account-menu"
                style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.3125rem 0.5rem 0.3125rem 0.3125rem", borderRadius: "9999px", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "white", cursor: "pointer" }}>
                <div style={{ width: "26px", height: "26px", borderRadius: "50%", backgroundColor: "var(--color-obsidian)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700, color: "var(--color-primary-container)" }}>
                  {displayInitials}
                </div>
                <span style={{ fontFamily: "var(--font-label)", fontSize: "0.775rem", fontWeight: 700, color: "var(--color-on-surface)", maxWidth: "100px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {displayName.split(" ")[0]}
                </span>
                <ChevronDown size={12} color="var(--color-outline)" />
              </button>

              <AnimatedDropdown
                open={userMenuOpen}
                id="user-account-menu"
                role="menu"
                className="card-lift z-50"
                style={{ position: "absolute", top: "calc(100% + 6px)", right: 0, backgroundColor: "white", borderRadius: "0.875rem", border: "1px solid var(--color-outline-variant)", boxShadow: "0 16px 40px -4px rgba(15,17,21,0.16)", padding: "0.5rem", minWidth: "230px", zIndex: 100 }}
              >
                {/* Invisible hover bridge across the 6px gap between trigger and menu */}
                <div aria-hidden="true" style={{ position: "absolute", top: "-12px", left: 0, right: 0, height: "12px" }} />
                <div role="presentation" style={{ padding: "0.875rem 1rem", borderBottom: "1px solid var(--color-outline-variant)", marginBottom: "0.375rem" }}>
                  <p style={{ fontFamily: "var(--font-label)", fontSize: "0.875rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.125rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName}</p>
                  <p style={{ fontFamily: "var(--font-body)", fontSize: "0.725rem", color: "var(--color-on-surface-variant)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user?.email}</p>
                  <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap", marginTop: "0.625rem" }}>
                    <span style={{ padding: "0.125rem 0.5rem", borderRadius: "9999px", backgroundColor: "var(--color-primary-fixed)", color: "var(--color-on-primary-fixed)", fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700 }}>
                      {isAdmin ? "Admin / Creator" : profile?.role === "tutor" ? "Instructor" : "Learner"}
                    </span>
                    {profile?.campus_tag && (
                      <span style={{ padding: "0.125rem 0.5rem", borderRadius: "9999px", backgroundColor: "var(--color-secondary-container)", color: "var(--color-on-secondary-container)", fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 600 }}>
                        {profile.campus_tag}
                      </span>
                    )}
                  </div>
                </div>

                {[
                  { icon: <BookOpen size={15} />, label: "My Learning", href: "/my-learning" },
                  { icon: <Settings size={15} />, label: "Creator Studio", href: "/creator" },
                  ...(isAdmin ? [{ icon: <Settings size={15} />, label: "Platform Admin", href: "/admin" }] : []),
                ].map((item) => (
                  <Link key={item.href} href={item.href} role="menuitem" onClick={() => setUserMenuOpen(false)}
                    style={{ display: "flex", alignItems: "center", gap: "0.625rem", padding: "0.5625rem 0.875rem", borderRadius: "0.5rem", textDecoration: "none", color: "var(--color-on-surface)", fontFamily: "var(--font-label)", fontSize: "0.825rem", fontWeight: 600 }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "var(--color-surface-container-low)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "transparent"; }}
                  >
                    <span style={{ color: "var(--color-on-surface-variant)" }}>{item.icon}</span>
                    {item.label}
                    <ChevronRight size={13} style={{ marginLeft: "auto", color: "var(--color-outline)" }} />
                  </Link>
                ))}

                <div style={{ borderTop: "1px solid var(--color-outline-variant)", marginTop: "0.375rem", paddingTop: "0.375rem" }}>
                  <button type="button" role="menuitem" onClick={handleSignOut} disabled={signingOut}
                    style={{ width: "100%", display: "flex", alignItems: "center", gap: "0.625rem", padding: "0.5625rem 0.875rem", borderRadius: "0.5rem", border: "none", cursor: signingOut ? "wait" : "pointer", backgroundColor: "transparent", color: "var(--color-error)", fontFamily: "var(--font-label)", fontSize: "0.825rem", fontWeight: 600, opacity: signingOut ? 0.7 : 1 }}
                    onMouseEnter={(e) => { if (!signingOut) (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--color-error-container)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent"; }}
                  >
                    {signingOut ? <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> : <LogOut size={15} />}
                    {signingOut ? "Signing out…" : "Sign Out"}
                  </button>
                </div>
              </AnimatedDropdown>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginLeft: "0.25rem" }}>
              <Link href="/login"
                style={{ display: "flex", alignItems: "center", gap: "0.3125rem", padding: "0.4375rem 0.875rem", borderRadius: "0.5rem", border: "1.5px solid var(--color-primary)", backgroundColor: "transparent", color: "var(--color-primary)", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap" }}>
                <LogIn size={14} /> Sign In
              </Link>
              <Link href="/signup"
                style={{ display: "flex", alignItems: "center", gap: "0.3125rem", padding: "0.4375rem 0.875rem", borderRadius: "0.5rem", border: "none", backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap" }}>
                <User size={14} /> Sign Up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
