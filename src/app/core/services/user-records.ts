import { computed, effect, inject, signal } from '@angular/core';
import { addDoc, collection, deleteDoc, doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { MessageService } from 'primeng/api';
import { firestore, userCollections } from '../firebase/firebase';
import { AuthService } from './auth.service';

export abstract class UserRecords<T extends { id: string }> {
  protected readonly userId = inject(AuthService).uid;
  private readonly messages = inject(MessageService, { optional: true });
  private readonly result = signal<{ uid: string; items: T[] } | null>(null);

  protected readonly savedItems = computed(() => {
    const result = this.result();
    return result?.uid === this.userId() ? result?.items ?? [] : [];
  });
  readonly items = this.savedItems;
  readonly loading = signal(false);

  protected constructor(private readonly name: (typeof userCollections)[number]) {
    effect((cleanup) => {
      const uid = this.userId();
      this.result.set(null);
      this.loading.set(uid !== null);
      if (!uid) return;

      const stop = onSnapshot(collection(firestore, 'users', uid, this.name), (snapshot) => {
        if (this.userId() !== uid) return;
        this.result.set({
          uid,
          items: snapshot.docs.map((record) => ({ ...record.data(), id: record.id }) as T),
        });
        this.loading.set(false);
      }, () => {
        if (this.userId() !== uid) return;
        this.loading.set(false);
        this.messages?.add({
          severity: 'error',
          summary: `Could not load ${this.name}`,
          detail: 'Check your connection and try reloading the page.',
        });
      });
      cleanup(stop);
    });
  }

  async add(data: Omit<T, 'id'>): Promise<void> {
    await addDoc(this.records(), data);
  }

  async update(id: string, changes: Partial<Omit<T, 'id'>>): Promise<void> {
    await updateDoc(this.record(id), changes);
  }

  async remove(id: string): Promise<void> {
    await deleteDoc(this.record(id));
  }

  protected record(id: string) {
    return doc(this.records(), id);
  }

  private records() {
    const uid = this.userId();
    if (!uid) throw new Error('Sign in to save your changes.');
    return collection(firestore, 'users', uid, this.name);
  }
}
