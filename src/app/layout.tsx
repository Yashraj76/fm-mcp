import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { QueryProvider } from "@/components/query-provider";
import { getCurrentUser } from "@/lib/auth/get-user";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "kilink by kibizsystems",
  description: "Build, manage, and test FileMaker MCP servers and tools.",
  openGraph: {
    title: "kilink by kibizsystems",
    description: "Build, manage, and test FileMaker MCP servers and tools.",
    siteName: "kilink",
  },
  twitter: {
    title: "kilink by kibizsystems",
    description: "Build, manage, and test FileMaker MCP servers and tools.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Fetch the current user server-side so we can key the QueryClient to the
  // authenticated userId. When the user changes, the QueryClient is re-created
  // with an empty cache — preventing cross-user data leakage.
  const user = await getCurrentUser();

  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider userId={user?.id}>
            {children}
            <Toaster />
            <SonnerToaster position="bottom-right" richColors closeButton />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

