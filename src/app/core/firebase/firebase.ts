import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

const app = initializeApp({
  apiKey: 'AIzaSyBYlwZCWMViI7kvgHGRPndIov4H8FLzr4w',
  authDomain: 'wide-eyes-82d75.firebaseapp.com',
  projectId: 'wide-eyes-82d75',
  storageBucket: 'wide-eyes-82d75.firebasestorage.app',
  messagingSenderId: '1044353338082',
  appId: '1:1044353338082:web:e6b79247ed027dae11acbb',
});

export const firebaseAuth = getAuth(app);
export const firestore = initializeFirestore(app, {
  ignoreUndefinedProperties: true,
  // IndexedDB keeps queued writes across reloads. The tab manager coordinates writes across tabs.
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
export const userCollections = ['expenses', 'income', 'goals', 'budgets'] as const;
