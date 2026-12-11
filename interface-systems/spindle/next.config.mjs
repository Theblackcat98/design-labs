/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The Home Repo root has its own lockfile; pin tracing to this project.
  outputFileTracingRoot: import.meta.dirname,
};

export default nextConfig;