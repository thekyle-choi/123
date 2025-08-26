import type React from "react"
import type { Metadata } from "next"
import "./globals.css"
import { Toaster } from "@/components/ui/toaster"

export const metadata: Metadata = {
  title: "GSPOGE FLOW",
  description: "GS포천그린에너지 수용가 관리시스템",
  generator: "Jang&Go",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ko" className="antialiased">
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin=""
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="font-pretendard bg-gray-50">
        <div className="mx-auto w-full max-w-screen-lg px-0 sm:px-4 md:px-6">{children}</div>
        <Toaster />
      </body>
    </html>
  )
}
