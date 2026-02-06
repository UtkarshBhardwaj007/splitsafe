/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: [
      '@polkadot/api',
      '@polkadot/keyring',
      '@polkadot/util-crypto',
      '@polkadot/util',
      '@polkadot/wasm-crypto',
      '@polkadot/wasm-bridge',
      '@polkadot/types',
      '@polkadot/types-codec',
      '@polkadot/rpc-provider',
    ],
  },
};

export default nextConfig;
