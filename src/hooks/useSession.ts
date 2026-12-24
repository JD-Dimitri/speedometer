import { useSyncExternalStore } from 'react';
import { Session } from '../services/session';
export const session = new Session();
export const useSession = () => useSyncExternalStore(session.subscribe, session.snapshot);
