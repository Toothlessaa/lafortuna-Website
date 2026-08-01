import NetInfo from '@react-native-community/netinfo';

export async function getIsOnline(): Promise<boolean> {
  const state = await NetInfo.fetch();
  return state.isConnected !== false && state.isInternetReachable !== false;
}

export function subscribeToConnectivity(handler: (online: boolean) => void): () => void {
  const unsubscribe = NetInfo.addEventListener((state) => {
    const online = state.isConnected !== false && state.isInternetReachable !== false;
    handler(online);
  });
  return unsubscribe;
}
