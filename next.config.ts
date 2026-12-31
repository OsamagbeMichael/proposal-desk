import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  serverExternalPackages: ['@huggingface/transformers', 'onnxruntime-node'],
  // The build can't see that the model needs this file on a Linux server, so name it.
  outputFileTracingIncludes: { '/api/draft': ['./node_modules/onnxruntime-node/bin/napi-v*/linux/x64/*'] },
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
      ],
    },
  ],
  turbopack: {
    root: process.cwd(),
    rules: { '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' } },
  },
}

export default nextConfig
