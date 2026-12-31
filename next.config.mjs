/** @type {import('next').NextConfig} */
const isGithubPages = process.env.GITHUB_PAGES === 'true'
const repo = '/pfm'
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath: isGithubPages ? repo : '',
  typescript: { ignoreBuildErrors: true },
  images: { unoptimized: true },
}
export default nextConfig
