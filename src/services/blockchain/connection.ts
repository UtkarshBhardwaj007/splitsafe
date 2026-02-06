import { ApiPromise, WsProvider } from '@polkadot/api';

const PASEO_ASSET_HUB_WSS = process.env.PASEO_ASSET_HUB_WSS || 'wss://asset-hub-paseo-rpc.n.dwellir.com';

let apiInstance: ApiPromise | null = null;
let connectionPromise: Promise<ApiPromise> | null = null;

export async function getApi(): Promise<ApiPromise> {
  // Return existing instance if connected
  if (apiInstance?.isConnected) {
    return apiInstance;
  }

  // Wait for existing connection attempt
  if (connectionPromise) {
    return connectionPromise;
  }

  // Create new connection
  connectionPromise = connectToChain();

  try {
    apiInstance = await connectionPromise;
    return apiInstance;
  } finally {
    connectionPromise = null;
  }
}

async function connectToChain(): Promise<ApiPromise> {
  const provider = new WsProvider(PASEO_ASSET_HUB_WSS);

  const api = await ApiPromise.create({
    provider,
    throwOnConnect: true,
  });

  // Wait until connected and ready
  await api.isReady;

  console.log(`Connected to ${await api.rpc.system.chain()}`);
  console.log(`Genesis hash: ${api.genesisHash.toHex()}`);

  // Handle disconnection
  api.on('disconnected', () => {
    console.log('Disconnected from chain');
    apiInstance = null;
  });

  api.on('error', (error) => {
    console.error('API error:', error);
  });

  return api;
}

export async function disconnectFromChain(): Promise<void> {
  if (apiInstance) {
    await apiInstance.disconnect();
    apiInstance = null;
  }
}

export async function isConnected(): Promise<boolean> {
  return apiInstance?.isConnected ?? false;
}
