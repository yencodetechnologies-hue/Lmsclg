import { useSyncExternalStore } from 'react'
import { store } from '../services/store.js'

// Subscribe to the shared demo database. Components re-render after any service write.
export function useStore() {
  return useSyncExternalStore(store.subscribe, store.getState)
}
