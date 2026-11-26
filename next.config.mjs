/** @type {import('next').NextConfig} */
const nextConfig = {
  // An optional separate output folder is useful for isolated build checks.
  distDir: process.env.NEXT_BUILD_DIR || '.next',
  // Include newsletter editions in Vercel's serverless function bundles.
  outputFileTracingIncludes: {
    '/': ['./content/artikelen/**/*'],
    '/artikelen': ['./content/artikelen/**/*'],
    '/artikelen/[slug]': ['./content/artikelen/**/*'],
    '/api/nieuwsbrief/editie': ['./content/newsletters/**/*'],
    '/nieuwsbrief': ['./content/newsletters/**/*'],
    '/nieuwsbrief/[datum]': ['./content/newsletters/**/*'],
  },
};
export default nextConfig;
