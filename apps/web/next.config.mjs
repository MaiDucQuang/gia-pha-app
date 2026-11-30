/** @type {import('next').NextConfig} */
const isGithubActions = process.env.GITHUB_ACTIONS === 'true';
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? '';
const isUserSite = repoName.endsWith('.github.io');

const nextConfig = {
  transpilePackages: ['@gia-pha/shared'],
  ...(isGithubActions
    ? {
        output: 'export',
        basePath: isUserSite || !repoName ? '' : `/${repoName}`,
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
