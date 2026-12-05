import { Injectable, computed, signal } from '@angular/core';
import { Observable, map, timer } from 'rxjs';
import { User } from '../models/user';

interface StoredUser extends User {
  password: string;
}

const USERS_KEY = 'we_users';
const SESSION_KEY = 'we_session';

/**
 * Temporary mock backend (localStorage). Every method returns an Observable,
 * so later we can swap the internals for HttpClient or Firebase without
 * touching any component.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _currentUser = signal<User | null>(this.loadSession());
  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoggedIn = computed(() => this._currentUser() !== null);

  register(data: { name: string; email: string; password: string }): Observable<User> {
    return this.respond(() => {
      const users = this.readUsers();
      const email = data.email.trim().toLowerCase();

      if (users.some(u => u.email === email)) {
        throw new Error('An account with this email already exists.');
      }

      const user: StoredUser = {
        id: Date.now(),
        name: data.name.trim(),
        email,
        password: data.password, // mock only: real password handling comes with the real backend
      };
      localStorage.setItem(USERS_KEY, JSON.stringify([...users, user]));
      return { id: user.id, name: user.name, email: user.email };
    });
  }

  login(email: string, password: string, remember: boolean): Observable<User> {
    return this.respond(() => {
      const found = this.readUsers().find(
        u => u.email === email.trim().toLowerCase() && u.password === password,
      );
      if (!found) throw new Error('Incorrect email or password.');

      const user: User = { id: found.id, name: found.name, email: found.email };
      this.clearSession();
      (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(user));
      this._currentUser.set(user);
      return user;
    });
  }

  forgotPassword(_email: string): Observable<void> {
    // Always succeeds, so the form never reveals which emails are registered.
    return this.respond(() => undefined);
  }

  logout(): void {
    this.clearSession();
    this._currentUser.set(null);
  }

  // ---------- helpers ----------
  private respond<T>(work: () => T): Observable<T> {
    return timer(600).pipe(map(() => work())); // small delay to mimic a network call
  }

  private readUsers(): StoredUser[] {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]');
    } catch {
      return [];
    }
  }

  private loadSession(): User | null {
    const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private clearSession(): void {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }
}
