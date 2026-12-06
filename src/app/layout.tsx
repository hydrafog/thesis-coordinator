import type { Metadata } from "next";
import localFont from "next/font/local";
import "@/styles/globals.css";
import { getAppearanceBootScript } from "@/core/ui/appearance/state";
import { IconSprite } from "@/core/ui/icon";

const ibmPlexSans = localFont({
  src: [
    {
      path: "../../assets/fonts/ibm-plex-sans-400.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../assets/fonts/ibm-plex-sans-500.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../assets/fonts/ibm-plex-sans-600.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const redHatDisplay = localFont({
  src: [
    {
      path: "../../assets/fonts/red-hat-display-400.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../assets/fonts/red-hat-display-500.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../assets/fonts/red-hat-display-600.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-red-hat-display",
  display: "swap",
});

const darkerGrotesque = localFont({
  src: [
    {
      path: "../../assets/fonts/darker-grotesque-800.woff2",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-darker-grotesque",
  display: "swap",
});

const FAVICON_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='120 35 120 112'%3E%3Cpolygon points='154,101 206,101 206,117 180,107 154,117' fill='%233569A8'/%3E%3Crect x='154' y='114' width='7' height='26' fill='%231B1C1E'/%3E%3Crect x='169' y='109' width='7' height='31' fill='%231B1C1E'/%3E%3Crect x='184' y='109' width='7' height='31' fill='%231B1C1E'/%3E%3Crect x='199' y='114' width='7' height='26' fill='%231B1C1E'/%3E%3Crect x='146' y='138' width='68' height='4.5' rx='1.5' fill='%231B1C1E'/%3E%3Cpath d='M 180 100 C 165 93, 145 93, 127 99 L 136 71 C 153 67, 169 71, 180 80 Z' fill='%23FFFFFF' stroke='%231B1C1E' stroke-width='4.5' stroke-linejoin='round'/%3E%3Cpath d='M 180 100 C 195 93, 215 93, 233 99 L 224 71 C 207 67, 191 71, 180 80 Z' fill='%23FFFFFF' stroke='%231B1C1E' stroke-width='4.5' stroke-linejoin='round'/%3E%3Cpath d='M 180 39 Q 180 56, 196 56 Q 180 56, 180 73 Q 180 56, 164 56 Q 180 56, 180 39 Z' fill='%233569A8'/%3E%3C/svg%3E";

export const metadata: Metadata = {
  title: "Thesara",
  description: "Bachelor thesis supervision and defense management",
  icons: {
    icon: FAVICON_URI,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const fontClasses = [
    ibmPlexSans.variable,
    redHatDisplay.variable,
    darkerGrotesque.variable,
  ].join(" ");

  return (
    <html
      lang="en"
      className={fontClasses}
      data-theme-mode="light"
      data-text-size="100"
      data-zoom="100"
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: getAppearanceBootScript() }}
        />
      </head>
      <body>
        <IconSprite />
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
