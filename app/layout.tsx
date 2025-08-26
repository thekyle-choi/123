import type React from "react"
import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "수용가 관리 시스템",
  description: "금융기관을 위한 수용가 업체 관리 대시보드",
  generator: "v0.app",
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
      </body>
    </html>
  )
}
