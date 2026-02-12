import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Travis Bike Shop — Work Orders',
  description: 'Work order scheduling and management system',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background antialiased">
        {children}
      </body>
    </html>
  )
}
