import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  authService = inject(AuthService);
  sessionMessage = signal<string | null>(null);
  verifying = signal<boolean>(false);

  verifySession(): void {
    this.verifying.set(true);
    this.sessionMessage.set(null);
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.verifying.set(false);
        this.sessionMessage.set(`Session verified for ${user.email} (${user.role || 'User'}).`);
      },
      error: () => {
        this.verifying.set(false);
        this.sessionMessage.set('Session verification failed.');
      },
    });
  }
}