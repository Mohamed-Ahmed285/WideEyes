import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MessageService } from 'primeng/api';
import { filter, map } from 'rxjs';
import {
  LucideArrowDownLeft, LucideArrowUpRight, LucideBell, LucideChevronDown,
  LucideDynamicIcon, LucideEye, LucideIcon, LucideLayoutDashboard, LucideLogOut,
  LucideSettings, LucideSparkles, LucideTarget,
} from '@lucide/angular';
import { AuthService } from '../../core/services/auth.service';
import { DialogHost } from '../../shared/dialogs/dialog-host/dialog-host';


interface NavItem {
  label: string;
  short: string; // label for the mobile tab bar
  path: string;
  icon: LucideIcon;
}

@Component({
  selector: 'app-app-shell',
  imports: [
    RouterOutlet, RouterLink, RouterLinkActive, LucideDynamicIcon,
    LucideEye, LucideSparkles, LucideLogOut, LucideBell, LucideChevronDown, DialogHost,
  ],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly nav: NavItem[] = [
    { label: 'Dashboard', short: 'Dashboard', path: '/dashboard', icon: LucideLayoutDashboard },
    { label: 'Expenses', short: 'Expenses', path: '/expenses', icon: LucideArrowUpRight },
    { label: 'Income', short: 'Income', path: '/income', icon: LucideArrowDownLeft },
    { label: 'Saving Goals', short: 'Goals', path: '/goals', icon: LucideTarget },
    { label: 'Settings & Profile', short: 'Profile', path: '/settings', icon: LucideSettings },
  ];

  protected readonly user = this.auth.currentUser;

  protected readonly initials = computed(() =>
    (this.user()?.name ?? '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join(''),
  );

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(e => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly pageTitle = computed(
    () => this.nav.find(item => this.url().startsWith(item.path))?.label ?? '',
  );

  private readonly messages = inject(MessageService, { optional: true });

  constructor() {
    effect(() => {
      if (!this.user()) void this.router.navigateByUrl('/auth/login');
    });
  }

  protected async logout(): Promise<void> {
    try {
      await this.auth.logout();
    } catch {
      this.messages?.add({ severity: 'error', summary: 'Could not log out' });
    }
  }
}
