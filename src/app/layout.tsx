import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { AppContextProvider } from "@/context/AppContext";
import { PLATFORM_DESCRIPTION, PLATFORM_NAME, PLATFORM_TAGLINE } from "@/lib/platform";

export const metadata: Metadata = {
  title: `${PLATFORM_NAME} — ${PLATFORM_TAGLINE}`,
  description: PLATFORM_DESCRIPTION,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* AuthProvider wraps AppContextProvider so the app can read the Supabase session */}
        <AuthProvider>
          <AppContextProvider>
            {children}
          </AppContextProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
