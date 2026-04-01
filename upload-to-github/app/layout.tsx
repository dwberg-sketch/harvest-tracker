import type { Metadata } from 'next'
import { Fraunces, DM_Sans } from 'next/font/google'
import BottomNav from '@/components/BottomNav'
import './globals.css'

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Harvest Tracker',
  description: 'Carrot harvest load tracker',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${fraunces.variable} ${dmSans.variable}`}>
      <body className="bg-background text-charcoal font-sans antialiased">
        <main className="pb-16 min-h-screen">
          {children}
        </main>
        <BottomNav />
      </body>
    </html>
  )
}
