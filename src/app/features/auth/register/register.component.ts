import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);

  loading = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  verificationUrl = signal<string | null>(null);

  registerForm = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      age: [''],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: this.passwordMatchValidator }
  );

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;
    return password && confirmPassword && password !== confirmPassword
      ? { passwordMismatch: true }
      : null;
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.verificationUrl.set(null);

    const { name, email, age, password } = this.registerForm.getRawValue();
    const payload: any = { name, email, password };
    if (age !== '' && age !== null) {
      payload.age = Number(age);
    }

    this.authService.register(payload).subscribe({
      next: (res: any) => {
        this.loading.set(false);
        this.successMessage.set(
          res?.message ||
            'Registration successful (Admin role assigned)! Click the verification preview link below to activate your account.'
        );
        this.verificationUrl.set(
          res?.data?.verificationUrl || res?.verificationUrl || null
        );
        this.registerForm.reset();
      },
      error: (err: any) => {
        this.loading.set(false);
        this.errorMessage.set(
          err?.error?.message || err?.message || 'Registration failed'
        );
      },
    });
  }
}