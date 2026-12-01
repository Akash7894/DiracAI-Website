


import type React from "react"
import { Inter } from "next/font/google"
import "@/styles/globals.css"
import type { Metadata } from "next"

const inter = Inter({ subsets: ["latin"] })
import { ThemeProvider } from "@/components/theme-provider"
import { Header } from "@/components/header"
import { AuthProvider } from "@/context/AuthContext"
import WhatsAppButtonClient from "@/components/WhatsAppButtonClient"

export const metadata: Metadata = {
  title: "DiracAI - AI-Powered Workflow Automation",
  description:
    "Boost productivity, reduce costs, and scale your business with our intelligent AI platform.",
  generator: "v0.dev",
  icons: {
    icon: "/diracai_logo.png", // <-- use your existing icon
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        {/* ✅ AuthProvider wraps everything that needs user info */}
        <AuthProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="light"
            enableSystem={false}
            disableTransitionOnChange
          >
            <Header />
            {children}
            {/* Fixed WhatsApp button — client-only, never rendered during SSR */}
            <WhatsAppButtonClient />
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
