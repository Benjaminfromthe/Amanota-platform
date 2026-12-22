"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PlayCircle, ChevronDown, Search, User, LogIn,
  LogOut, BookOpen, Settings, ChevronRight, PlusCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useApp } from "@/context/AppContext";
import { PLATFORM_NAME, PLATFORM_TAGLINE } from "@/lib/platform";
import { initialsFromName } from "@/lib/instructors";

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

  const isLoggedIn = !!user;
  const displayName = profile?.full_name || currentUser.name || user?.email?.split("@")[0] || "Member";
  const displayInitials = initialsFromName(displayName);
  const isAdmin = currentUser.isAdmin;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/?q=${encodeURIComponent(q)}` : "/");
  };

  const handleSignOut = async () => {
    setUserMenuOpen(false);
    await signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <header style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 50, height: "64px",
      backgroundColor: "rgba(255,255,255,0.97)",
      backdropFilter: "blur(20px)",
      WebkitBackdropFilter: "blur(20px)",
      borderBottom: "1px solid rgba(199,196,216,0.6)",
      boxShadow: "0 1px 12px rgba(17,28,45,0.06)",
      display: "flex", alignItems: "center",
    }}>
      <div style={{ width: "100%", maxWidth: "1280px", margin: "0 auto", padding: "0 1.5rem", display: "flex", alignItems: "center", gap: "1rem" }}>
        {/* Logo */}
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.5rem", textDecoration: "none", flexShrink: 0 }}>
          <div style={{ width: "32px", height: "32px", borderRadius: "0.5rem", backgroundColor: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <PlayCircle size={20} color="white" />
          </div>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
            <span style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "0.9375rem", color: "var(--color-primary)", letterSpacing: "-0.02em" }}>{PLATFORM_NAME}</span>
            <span style={{ fontFamily: "var(--font-label)", fontSize: "0.6rem", fontWeight: 600, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{PLATFORM_TAGLINE}</span>
          </div>
        </Link>

        {/* Search */}
        <form onSubmit={handleSearch} style={{ flex: 1, maxWidth: "26rem", display: "flex", alignItems: "center", gap: "0.5rem", backgroundColor: "var(--color-surface-container-low)", borderRadius: "0.75rem", padding: "0.5rem 0.875rem" }}>
          <Search size={15} color="var(--color-outline)" style={{ flexShrink: 0 }} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search lessons, skills, instructors"
            placeholder="Search lessons, skills, instructors…"
            style={{ flex: 1, border: "none", background: "transparent", outline: "none", fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface)" }}
          />
        </form>

        {/* Nav links */}
        <nav style={{ display: "flex", alignItems: "center", gap: "0.125rem", flexShrink: 0, marginLeft: "auto" }}>
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href}
              style={{ padding: "0.4375rem 0.75rem", borderRadius: "0.5rem", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-on-surface-variant)", textDecoration: "none", whiteSpace: "nowrap" }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--color-surface-container)"; e.currentTarget.style.color = "var(--color-on-surface)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = "var(--color-on-surface-variant)"; }}
            >
              {link.label}
            </Link>
          ))}

          {isAdmin && (
            <Link href="/admin"
              style={{ display: "flex", alignItems: "center", gap: "0.3125rem", padding: "0.4375rem 0.75rem", borderRadius: "0.5rem", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-on-surface-variant)", textDecoration: "none", whiteSpace: "nowrap" }}
            >
              <Settings size={14} /> Admin
            </Link>
          )}

          {!isLoggedIn && (
            <Link href="/creator" style={{ marginLeft: "0.25rem", display: "flex", alignItems: "center", gap: "0.375rem", padding: "0.4375rem 0.875rem", borderRadius: "0.5rem", backgroundColor: "var(--color-secondary)", color: "var(--color-on-secondary)", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap" }}>
              <PlusCircle size={14} /> Teach
            </Link>
          )}

          {/* Auth zone */}
          {loading ? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginLeft: "0.25rem" }}>
              <div style={{ width: "80px", height: "32px", borderRadius: "0.5rem", backgroundColor: "var(--color-surface-container)", animation: "pulse 1.5s ease-in-out infinite" }} />
            </div>
          ) : isLoggedIn ? (
            <div style={{ position: "relative", marginLeft: "0.25rem" }}>
              <button onClick={() => setUserMenuOpen(!userMenuOpen)} aria-label="Account menu"
                style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.3125rem 0.5rem 0.3125rem 0.3125rem", borderRadius: "9999px", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "white", cursor: "pointer" }}>
                <div style={{ width: "26px", height: "26px", borderRadius: "50%", backgroundColor: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700, color: "white" }}>
                  {displayInitials}
                </div>
                <span style={{ fontFamily: "var(--font-label)", fontSize: "0.775rem", fontWeight: 700, color: "var(--color-on-surface)", maxWidth: "100px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {displayName.split(" ")[0]}
                </span>
                <ChevronDown size={12} color="var(--color-outline)" />
              </button>

              {userMenuOpen && (
                <div
                  style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, backgroundColor: "white", borderRadius: "0.875rem", border: "1px solid var(--color-outline-variant)", boxShadow: "0 16px 40px -4px rgba(17,28,45,0.14)", padding: "0.5rem", minWidth: "230px", zIndex: 100 }}
                  onMouseLeave={() => setUserMenuOpen(false)}
                >
                  <div style={{ padding: "0.875rem 1rem", borderBottom: "1px solid var(--color-outline-variant)", marginBottom: "0.375rem" }}>
                    <p style={{ fontFamily: "var(--font-label)", fontSize: "0.875rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.125rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName}</p>
                    <p style={{ fontFamily: "var(--font-body)", fontSize: "0.725rem", color: "var(--color-on-surface-variant)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user?.email}</p>
                    <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap", marginTop: "0.625rem" }}>
                      <span style={{ padding: "0.125rem 0.5rem", borderRadius: "9999px", backgroundColor: profile?.role === "tutor" ? "var(--color-secondary-container)" : "var(--color-primary-fixed)", color: profile?.role === "tutor" ? "var(--color-on-secondary-container)" : "var(--color-primary)", fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700 }}>
                        {isAdmin ? "Admin / Creator" : profile?.role === "tutor" ? "Instructor" : "Learner"}
                      </span>
                      {profile?.campus_tag && (
                        <span style={{ padding: "0.125rem 0.5rem", borderRadius: "9999px", backgroundColor: "var(--color-surface-container)", color: "var(--color-on-surface-variant)", fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 600 }}>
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
                    <Link key={item.href} href={item.href} onClick={() => setUserMenuOpen(false)}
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
                    <button onClick={handleSignOut}
                      style={{ width: "100%", display: "flex", alignItems: "center", gap: "0.625rem", padding: "0.5625rem 0.875rem", borderRadius: "0.5rem", border: "none", cursor: "pointer", backgroundColor: "transparent", color: "var(--color-error)", fontFamily: "var(--font-label)", fontSize: "0.825rem", fontWeight: 600 }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--color-error-container)"; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent"; }}
                    >
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginLeft: "0.25rem" }}>
              <Link href="/login"
                style={{ display: "flex", alignItems: "center", gap: "0.3125rem", padding: "0.4375rem 0.875rem", borderRadius: "0.5rem", border: "1.5px solid var(--color-primary)", backgroundColor: "transparent", color: "var(--color-primary)", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap" }}>
                <LogIn size={14} /> Sign In
              </Link>
              <Link href="/signup"
                style={{ display: "flex", alignItems: "center", gap: "0.3125rem", padding: "0.4375rem 0.875rem", borderRadius: "0.5rem", border: "none", backgroundColor: "var(--color-primary)", color: "white", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap" }}>
                <User size={14} /> Sign Up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
