import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Required by the PDF export's native WOFF2 decompressor.
  serverExternalPackages: ['woff2-encoder'],
  // Keep the original Excel template and the fallback fonts available in
  // production builds for the namespaced export endpoints.
  outputFileTracingIncludes: {
    '/api/pre-invoices/export/excel': ['./src/features/preinvoice/templates/**/*'],
    '/api/pre-invoices/export/pdf': [
      './src/features/preinvoice/templates/**/*',
      './src/features/preinvoice/assets/fonts/pdf/**/*',
      './node_modules/next-persian-fonts/sahel-fd/**/*',
    ],
  },
};

export default nextConfig;
