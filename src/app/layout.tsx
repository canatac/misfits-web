import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import { DEFAULT_LOCALE } from "@/i18n/config";
import "@/styles/globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "misfits.ai Mail",
  description: "IA-first email client — privacy-first, built for speed",
  metadataBase: new URL("https://mail.misfits.ai"),
  openGraph: {
    title: "misfits.ai Mail",
    description: "IA-first email client — privacy-first, built for speed",
    url: "https://mail.misfits.ai",
    siteName: "misfits.ai Mail",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // #1357: the server renders the default language, so the html element
    // carries its lang before the I18nProvider sets the locale of the user.
    <html lang={DEFAULT_LOCALE} suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}