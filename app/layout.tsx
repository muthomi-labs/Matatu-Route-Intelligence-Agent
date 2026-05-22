import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/components/AuthProvider'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: 'Matatu Agent — Nairobi Route Intelligence',
  description:
    'Navigate Nairobi\'s informal matatu network with crowdsourced routes and dynamic fares.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased bg-surface text-charcoal`}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
