import { Component } from '@angular/core';
import { LucideChartPie, LucideLock, LucideTarget } from '@lucide/angular';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink, LucideChartPie, LucideLock, LucideTarget],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.css',
})
export class AuthLayout {
  readonly year = new Date().getFullYear();
}
