/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'https', hostname: '**.railway.app' },
      { protocol: 'https', hostname: '**.up.railway.app' },
      // Add your custom domain once deployed:
      // { protocol: 'https', hostname: 'api.yourdomain.com' },
    ],
  },
  output: 'standalone',
};

module.exports = nextConfig;
