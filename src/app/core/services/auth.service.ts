import { Injectable, computed, signal } from '@angular/core';
import {
  EmailAuthProvider, User as FirebaseUser, browserLocalPersistence, browserSessionPersistence,
  createUserWithEmailAndPassword, deleteUser, onAuthStateChanged, reauthenticateWithCredential,
  sendPasswordResetEmail, setPersistence, signInWithEmailAndPassword, signOut, updatePassword,
  updateProfile, verifyBeforeUpdateEmail,
} from 'firebase/auth';
import {
  collection, deleteDoc, doc, getDocsFromServer, limit, onSnapshot, query, runTransaction, setDoc, updateDoc, writeBatch,
} from 'firebase/firestore';
import { defer, Observable } from 'rxjs';
import { firebaseAuth, firestore, userCollections } from '../firebase/firebase';
import { User } from '../models/user';
import { DisplaySettings } from '../state/display-settings';

export interface ProfileChanges {
  name: string;
  email: string;
  phone: string;
  location: string;
}

interface Profile {
  name?: string;
  phone?: string;
  location?: string;
  settings?: Partial<DisplaySettings>;
  deleting?: boolean;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly identity = signal<FirebaseUser | null>(null);
  private readonly profile = signal<Profile>({});
  private stopProfile?: () => void;

  readonly ready: Promise<void>;
  readonly uid = computed(() => this.identity()?.uid ?? null);
  readonly displayPreferences = computed(() => this.profile().settings);
  readonly deletingAccount = computed(() => this.profile().deleting === true);
  readonly currentUser = computed<User | null>(() => {
    const identity = this.identity();
    if (!identity) return null;
    const { name, phone, location } = this.profile();
    const created = identity.metadata.creationTime;
    return {
      id: identity.uid,
      name: name ?? identity.displayName ?? identity.email?.split('@')[0] ?? '',
      email: identity.email ?? '',
      phone,
      location,
      createdAt: created ? new Date(created).toISOString().slice(0, 10) : undefined,
    };
  });
  readonly isLoggedIn = computed(() => this.uid() !== null);

  constructor() {
    this.ready = new Promise((resolve) => {
      onAuthStateChanged(firebaseAuth, (user) => {
        this.setIdentity(user);
        resolve();
      });
    });
  }

  private setIdentity(user: FirebaseUser | null): void {
    if (this.identity()?.uid === user?.uid) {
      this.identity.set(user);
      return;
    }
    this.stopProfile?.();
    this.profile.set({});
    this.identity.set(user);
    if (user) {
      this.stopProfile = onSnapshot(doc(firestore, 'users', user.uid), (snapshot) => {
        if (this.uid() === user.uid) this.profile.set(snapshot.data() ?? {});
      }, () => {
        // Auth identity still supplies the account name and email if the profile cannot be read.
      });
    }
  }

  register(data: { name: string; email: string; password: string }): Observable<User> {
    return defer(async () => {
      const { user } = await createUserWithEmailAndPassword(firebaseAuth, data.email.trim(), data.password);
      const name = data.name.trim();
      try {
        await updateProfile(user, { displayName: name });
        await setDoc(doc(firestore, 'users', user.uid), { name });
      } catch (error) {
        // If the profile cannot be created, free the email address so registration can be retried.
        await deleteUser(user);
        throw error;
      }
      this.setIdentity(user);
      return { id: user.uid, name, email: user.email ?? data.email.trim() };
    });
  }

  login(email: string, password: string, remember: boolean): Observable<User> {
    return defer(async () => {
      await setPersistence(firebaseAuth, remember ? browserLocalPersistence : browserSessionPersistence);
      const { user } = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      this.setIdentity(user);
      return this.currentUser()!;
    });
  }

  forgotPassword(email: string): Observable<void> {
    return defer(() => sendPasswordResetEmail(firebaseAuth, email.trim()));
  }

  async logout(): Promise<void> {
    await signOut(firebaseAuth);
    this.setIdentity(null);
  }

  updateProfile(changes: ProfileChanges, password: string): Observable<boolean> {
    return defer(async () => {
      const user = this.requireUser();
      const { name, phone, location, email } = changes;
      const emailChanged = email.trim().toLowerCase() !== user.email?.toLowerCase();
      if (emailChanged) {
        if (!password) throw new Error('Enter your current password to change your email.');
        await this.reauthenticate(password);
        await verifyBeforeUpdateEmail(user, email.trim());
      }
      await updateDoc(doc(firestore, 'users', user.uid), {
        name: name.trim(), phone: phone.trim(), location: location.trim(),
      });
      if (this.uid() === user.uid) {
        this.profile.update((previous) => ({ ...previous, name: name.trim(), phone: phone.trim(), location: location.trim() }));
      }
      return emailChanged;
    });
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return defer(async () => {
      const user = await this.reauthenticate(currentPassword);
      await updatePassword(user, newPassword);
    });
  }

  async savePreferences(settings: Partial<DisplaySettings>): Promise<void> {
    const user = this.requireUser();
    await updateDoc(doc(firestore, 'users', user.uid), Object.fromEntries(
      Object.entries(settings).map(([key, value]) => [`settings.${key}`, value]),
    ));
  }

  deleteAccount(password: string): Observable<void> {
    return defer(async () => {
      const user = await this.reauthenticate(password);
      const profileRef = doc(firestore, 'users', user.uid);
      // Block new writes from other sessions before clearing the account's collections.
      await runTransaction(firestore, async (transaction) => {
        const profile = await transaction.get(profileRef);
        if (profile.exists() && !profile.data()['deleting']) {
          transaction.update(profileRef, { deleting: true });
        }
      });

      for (const name of userCollections) {
        const records = collection(profileRef, name);
        while (true) {
          const page = await getDocsFromServer(query(records, limit(200)));
          if (page.empty) break;
          const batch = writeBatch(firestore);
          page.docs.forEach((record) => batch.delete(record.ref));
          await batch.commit();
        }
      }

      await deleteDoc(profileRef);
      await deleteUser(user);
      this.setIdentity(null);
    });
  }

  private requireUser(): FirebaseUser {
    const user = firebaseAuth.currentUser;
    if (!user) throw new Error('Sign in to continue.');
    return user;
  }

  private async reauthenticate(password: string): Promise<FirebaseUser> {
    const user = this.requireUser();
    if (!user.email) throw new Error('Your account does not have a sign-in email.');
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
    return user;
  }
}
