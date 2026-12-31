import type { Metadata } from 'next'
import { Anybody, Overpass, STIX_Two_Text } from 'next/font/google'
import './globals.css'

const overpass = Overpass({ subsets: ['latin'], variable: '--font-overpass' })
const stix = STIX_Two_Text({ subsets: ['latin'], variable: '--font-stix' })
const anybody = Anybody({ subsets: ['latin'], axes: ['wdth'], variable: '--font-anybody' })

export const metadata: Metadata = {
  title: 'Quiet Ground: proposal desk demo',
  description: "A demo with an invented engineering firm. It answers a client's 20 questions from the firm's own files, and shows the page behind every sentence.",
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" className={`${overpass.variable} ${stix.variable} ${anybody.variable}`}>
      <body>{children}</body>
    </html>
  )
}
