/** @type {import('next').NextConfig} */
const nextConfig = {
  // An optional separate output folder is useful for isolated build checks.
  distDir: process.env.NEXT_BUILD_DIR || '.next',
};
export default nextConfig;
