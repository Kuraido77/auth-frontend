import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { UserAdmin } from '../../core/services/user-admin';
import { AuthService, User } from '../../core/services/auth.service';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users implements OnInit {
  private userAdmin = inject(UserAdmin);
  private fb = inject(NonNullableFormBuilder);
  authService = inject(AuthService);

  users = signal<User[]>([]);
  loading = signal<boolean>(false);
  showForm = signal<boolean>(false);
  feedback = signal<string | null>(null);
  error = signal<string | null>(null);

  searchQuery = signal<string>('');
  activeTab = signal<'All' | 'Admins' | 'Users' | 'Disabled'>('All');

  userForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    role: ['User', [Validators.required]],
    age: [null as number | null],
    gender: [''],
  });

  totalCount = computed(() => this.users().length);
  adminCount = computed(
    () => this.users().filter((u) => u.role?.toLowerCase() === 'admin').length
  );
  disabledCount = computed(() => this.users().filter((u) => !u.isActive).length);

  filteredUsers = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const tab = this.activeTab();

    return this.users().filter((u) => {
      const matchesSearch =
        !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (tab === 'Admins') return u.role?.toLowerCase() === 'admin';
      if (tab === 'Users') return u.role?.toLowerCase() !== 'admin';
      if (tab === 'Disabled') return !u.isActive;
      return true;
    });
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.error.set(null);
    this.feedback.set(null);

    this.userAdmin.getUsers().subscribe({
      next: (list) => {
        this.users.set([...list]);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.error?.message || err.message || 'Failed to load users.');
        this.loading.set(false);
      },
    });
  }

  toggleForm(): void {
    this.showForm.update((v) => !v);
    this.error.set(null);
  }

  onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  submitUser(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    const raw = this.userForm.getRawValue();
    const payload: any = {
      name: raw.name,
      email: raw.email,
      password: raw.password,
      role: raw.role,
      age: raw.age ? Number(raw.age) : null,
    };

    if (raw.gender) {
      payload.gender = raw.gender;
    }

    this.userAdmin.createUser(payload).subscribe({
      next: () => {
        this.feedback.set('User created successfully.');
        this.userForm.reset({
          name: '',
          email: '',
          password: '',
          role: 'User',
          age: null,
          gender: '',
        });
        this.showForm.set(false);
        this.loadUsers();
      },
      error: (err) => {
        this.error.set(err.error?.error?.message || err.message || 'Could not create user.');
      },
    });
  }

  changeRole(user: User, event: Event): void {
    const newRole = (event.target as HTMLSelectElement).value;
    this.error.set(null);
    this.userAdmin.updateUserRole(user.id, newRole).subscribe({
      next: () => {
        this.feedback.set(`Updated ${user.name}'s role to ${newRole}.`);
        this.loadUsers();
      },
      error: (err) => {
        this.error.set(err.error?.error?.message || err.message || 'Failed to update role.');
      },
    });
  }

  toggleStatus(user: User): void {
    const nextState = !user.isActive;
    this.error.set(null);
    this.userAdmin.toggleUserStatus(user.id, nextState).subscribe({
      next: () => {
        this.feedback.set(`${user.name} is now ${nextState ? 'Active' : 'Disabled'}.`);
        this.loadUsers();
      },
      error: (err) => {
        this.error.set(
          err.error?.error?.message || err.message || 'Failed to update account status.'
        );
      },
    });
  }

  isCurrentUser(user: User): boolean {
    return this.authService.currentUser()?.id === user.id;
  }
}