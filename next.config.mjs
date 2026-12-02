// الواجهة تتصل بالـ API عبر proxy داخلي حتى لا تحتاج إعداد CORS في الباك اند.
// غيّر API_PROXY_TARGET إذا كان الخادم يعمل على عنوان آخر.
const target = process.env.API_PROXY_TARGET || "http://localhost:4000";

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${target}/api/:path*` },
      { source: "/uploads/:path*", destination: `${target}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
