/** @type {import('next').NextConfig} */
// Accept "https://host", "https://host/" or "https://host/api" — all point at the same backend.
const backendUrl = (process.env.BACKEND_URL || 'http://127.0.0.1:8000')
  .replace(/\/+$/, '')
  .replace(/\/api$/, '');

const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        // Django routes end with "/", but Next.js strips trailing slashes before rewriting.
        // Without the "/" here Django redirects to ".../", Next.js redirects back, and it loops forever.
        destination: `${backendUrl}/api/:path*/`,
      },
    ];
  },
};

export default nextConfig;
