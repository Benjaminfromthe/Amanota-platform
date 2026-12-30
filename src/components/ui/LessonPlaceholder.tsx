/**
 * LessonPlaceholder
 * Branded SVG thumbnail generated when no video/image has been uploaded yet.
 * Uses category-specific obsidian / emerald / amber gradients.
 */

import React from "react";
import { categoryLabel, type CategoryId } from "@/lib/platform";

const CATEGORY_GRADIENTS: Record<CategoryId | "default", [string, string]> = {
  academics: ["#0f1115", "#0f766e"],
  sports: ["#064e3b", "#10b981"],
  entertainment: ["#0f1115", "#b45309"],
  other_skills: ["#18181b", "#047857"],
  default: ["#27272a", "#52525b"],
};

interface Props {
  courseCode?: string;
  categoryKey?: string;
  title?: string;
  style?: React.CSSProperties;
}

export default function LessonPlaceholder({ courseCode = "", categoryKey, title, style }: Props) {
  const [from, to] = CATEGORY_GRADIENTS[(categoryKey as CategoryId) ?? "default"] ?? CATEGORY_GRADIENTS["default"];
  const id = `grad-${(courseCode || title || "lesson").replace(/[^a-z0-9]/gi, "")}`;
  const label = courseCode || categoryLabel(categoryKey).toUpperCase();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 320 180"
      style={{ width: "100%", height: "100%", display: "block", ...style }}
      aria-label={title ?? label}
    >
      <defs>
        <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={from} />
          <stop offset="100%" stopColor={to} />
        </linearGradient>
      </defs>

      <rect width="320" height="180" fill={`url(#${id})`} />

      {Array.from({ length: 8 }).map((_, row) =>
        Array.from({ length: 14 }).map((_, col) => (
          <circle key={`${row}-${col}`} cx={col * 24 + 8} cy={row * 24 + 8} r="1.5" fill="rgba(255,255,255,0.10)" />
        ))
      )}

      <circle cx="160" cy="82" r="28" fill="rgba(255,255,255,0.12)" />
      <circle cx="160" cy="82" r="20" fill="rgba(255,255,255,0.18)" />
      <polygon points="155,74 155,90 171,82" fill="rgba(255,255,255,0.9)" />

      <rect x="12" y="12" width={Math.max(70, label.length * 9 + 16)} height="22" rx="4" fill="rgba(0,0,0,0.4)" />
      <text x="20" y="27" fontFamily="'Inter', 'Helvetica Neue', sans-serif" fontWeight="700" fontSize="11" fill="white" letterSpacing="0.5">
        {label}
      </text>

      <rect x="0" y="148" width="320" height="32" fill="rgba(0,0,0,0.35)" />
      <text x="160" y="168" textAnchor="middle" fontFamily="'Inter', 'Helvetica Neue', sans-serif" fontSize="11" fill="rgba(255,255,255,0.78)" letterSpacing="0.3">
        Video lesson · Watch or book a session
      </text>
    </svg>
  );
}
