import type { NextConfig } from 'next';

// GitHub Pages serves project sites from a subpath. Production keeps an empty basePath.
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '');

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  ...(basePath ? { basePath } : {}),
  reactStrictMode: true,
  transpilePackages: ['@lumen/ui', '@lumen/catalog'],
  images: {
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
  },
};

export default nextConfig;
