import type { Metadata } from 'next'
import { Geologica, Piazzolla, STIX_Two_Text } from 'next/font/google'
import './globals.css'

const geologica = Geologica({ subsets: ['latin'], variable: '--font-geologica' })
const piazzolla = Piazzolla({ subsets: ['latin'], axes: ['opsz'], variable: '--font-piazzolla' })
const stix = STIX_Two_Text({ subsets: ['latin'], variable: '--font-stix' })

export const metadata: Metadata = {
  title: 'Quiet Ground: proposal desk demo',
  description: "A demo with an invented engineering firm. It answers a client's 20 questions from the firm's own files, and shows the page behind every sentence.",
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" className={`${geologica.variable} ${piazzolla.variable} ${stix.variable}`}>
      <body>{children}</body>
    </html>
  )
}
