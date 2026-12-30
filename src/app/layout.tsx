import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { AppContextProvider } from "@/context/AppContext";
import { MotionProvider } from "@/components/ui/MotionPrimitives";
import { PLATFORM_DESCRIPTION, PLATFORM_NAME, PLATFORM_TAGLINE } from "@/lib/platform";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${PLATFORM_NAME} — ${PLATFORM_TAGLINE}`,
  description: PLATFORM_DESCRIPTION,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body>
        {/* AuthProvider wraps AppContextProvider so the app can read the Supabase session */}
        <MotionProvider>
          <AuthProvider>
            <AppContextProvider>
              {children}
            </AppContextProvider>
          </AuthProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
