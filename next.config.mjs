/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "rasheduzzaman1978.github.io",
        pathname: "/my-school-project/**",
      },
    ],
  },
};

export default nextConfig;
