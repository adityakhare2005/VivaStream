import type { Metadata } from 'next'
import { Syne, DM_Sans } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import './globals.css'

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-syne',
  weight: ['400', '500', '600', '700', '800'],
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  weight: ['300', '400', '500', '600'],
})

export const metadata: Metadata = {
  title: 'VivaStream — University Viva Management',
  description: 'Automated viva scheduling and project management for universities',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${syne.variable} ${dmSans.variable}`}>
      <body className="font-sans bg-navy-950 text-white antialiased">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#0a1f3d',
              color: '#f1f5f9',
              border: '1px solid rgba(59,130,246,0.25)',
              borderRadius: '10px',
              fontFamily: 'var(--font-dm-sans)',
              fontSize: '14px',
            },
            success: {
              iconTheme: { primary: '#10b981', secondary: '#0a1f3d' },
            },
            error: {
              iconTheme: { primary: '#f43f5e', secondary: '#0a1f3d' },
            },
          }}
        />
      </body>
    </html>
  )
}
