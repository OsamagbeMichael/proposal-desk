import { ImageResponse } from 'next/og'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'A core box with some rows empty. 20 client questions, answered from the firm\'s own files'

const rows = [['#4b86a0', '#4b86a0', '#55753f'], ['#bd4f39', '#bd4f39'], [], ['#7a5586', '#4b86a0', '#7a5586'], ['#d99a26', '#d99a26']]

export default function Image() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#24312f', color: '#e8eee9', padding: 60 }}>
      <div style={{ display: 'flex', fontSize: 66, lineHeight: 1.1, maxWidth: 1000 }}>20 client questions, answered from the firm&apos;s own files</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, background: '#d8b27c', borderRadius: 8, padding: 14 }}>
        {rows.map((r, i) => (
          <div key={i} style={{ display: 'flex', gap: 6, height: 46, background: '#4d3a24', borderRadius: 4 }}>
            {r.length ? r.map((c, n) => <div key={n} style={{ display: 'flex', flex: 2 + ((i + n) % 3), background: c, borderRadius: 4 }} />) : <div style={{ display: 'flex', alignItems: 'center', background: '#ecd2a4', color: '#18211f', fontSize: 28, padding: '0 16px', margin: 5 }}>Nothing on file</div>}
          </div>
        ))}
      </div>
    </div>, size)
}
