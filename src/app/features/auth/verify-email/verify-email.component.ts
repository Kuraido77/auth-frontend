import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.css',
})
export class VerifyEmailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);

  status = signal<'verifying' | 'success' | 'error'>('verifying');
  message = signal('Verifying your email address...');

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.status.set('error');
      this.message.set('Missing verification token.');
      return;
    }

    this.http
      .get<any>(`${environment.apiUrl}/auth/verify-email`, {
        params: { token },
      })
      .subscribe({
        next: (res) => {
          this.status.set('success');
          this.message.set(
            res?.message ||
              'Your email has been verified! You can now sign in to your account.'
          );
        },
        error: (err) => {
          this.status.set('error');
          this.message.set(
            err?.error?.message ||
              err?.message ||
              'Invalid or expired verification link.'
          );
        },
      });
  }
}