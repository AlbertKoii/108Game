/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'localhost',
      },
    ],
  },
  // PWA 暫時移除，先確保基本功能正常
  // 之後再加入PWA功能
}

module.exports = nextConfig
