import { Injectable, computed, signal } from '@angular/core';
import { Observable, map, timer } from 'rxjs';
import { User } from '../models/user';
import { todayIso } from '../../shared/utils/date.utils';

interface StoredUser extends User {
  password: string;
}

export interface ProfileChanges {
  name: string;
  email: string;
  phone: string;
  location: string;
}

const USERS_KEY = 'we_users';
const SESSION_KEY = 'we_session';

/** Strips the password before a stored user leaves this service. */
function toUser(stored: StoredUser): User {
  const { password: _password, ...user } = stored;
  return user;
}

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
        createdAt: todayIso(),
      };
      this.writeUsers([...users, user]);
      return toUser(user);
    });
  }

  login(email: string, password: string, remember: boolean): Observable<User> {
    return this.respond(() => {
      const found = this.readUsers().find(
        u => u.email === email.trim().toLowerCase() && u.password === password,
      );
      if (!found) throw new Error('Incorrect email or password.');

      const user = toUser(found);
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

  // ---------- Settings & Profile ----------

  updateProfile(changes: ProfileChanges): Observable<User> {
    return this.respond(() => {
      const current = this.requireUser();
      const email = changes.email.trim().toLowerCase();
      const users = this.readUsers();

      if (users.some(u => u.id !== current.id && u.email === email)) {
        throw new Error('Another account already uses this email.');
      }

      const updated = users.map(u =>
        u.id === current.id
          ? { ...u, name: changes.name.trim(), email, phone: changes.phone.trim(), location: changes.location.trim() }
          : u,
      );
      this.writeUsers(updated);

      const saved = updated.find(u => u.id === current.id);
      if (!saved) throw new Error('We could not find your account.');

      const user = toUser(saved);
      this.saveSession(user);
      this._currentUser.set(user);
      return user;
    });
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.respond(() => {
      const current = this.requireUser();
      const users = this.readUsers();
      const stored = users.find(u => u.id === current.id);

      if (!stored) throw new Error('We could not find your account.');
      if (stored.password !== currentPassword) throw new Error('Your current password is incorrect.');

      this.writeUsers(users.map(u => (u.id === current.id ? { ...u, password: newPassword } : u)));
    });
  }

  /** Removes the account and signs out. The Delete account dialog calls this. */
  deleteAccount(): Observable<void> {
    return this.respond(() => {
      const current = this.requireUser();
      this.writeUsers(this.readUsers().filter(u => u.id !== current.id));
      this.clearSession();
      this._currentUser.set(null);
    });
  }

  // ---------- helpers ----------
  private respond<T>(work: () => T): Observable<T> {
    return timer(600).pipe(map(() => work())); // small delay to mimic a network call
  }

  private requireUser(): User {
    const user = this._currentUser();
    if (!user) throw new Error('Please log in again.');
    return user;
  }

  private readUsers(): StoredUser[] {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]');
    } catch {
      return [];
    }
  }

  private writeUsers(users: StoredUser[]): void {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  private loadSession(): User | null {
    const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  /** Keeps the session in whichever storage "Remember me" originally chose. */
  private saveSession(user: User): void {
    const store = localStorage.getItem(SESSION_KEY) ? localStorage : sessionStorage;
    store.setItem(SESSION_KEY, JSON.stringify(user));
  }

  private clearSession(): void {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }
}
