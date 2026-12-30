"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import AuthExperience from "@/components/auth/AuthExperience";

function SignupContent() {
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get("return") ?? "/";
  return <AuthExperience initialMode="signup" returnUrl={returnUrl} oauthError={searchParams.get("error") === "oauth_failed"} />;
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", marginTop: "-64px" }}><Loader2 size={24} style={{ animation: "spin 1s linear infinite" }} /></div>}>
      <SignupContent />
    </Suspense>
  );
}
