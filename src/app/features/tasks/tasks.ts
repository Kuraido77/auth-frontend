import { Component, inject, signal, computed, OnInit, WritableSignal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { Task, TaskItem } from '../../core/services/task';
import { UserAdmin } from '../../core/services/user-admin';
import { AuthService, User } from '../../core/services/auth.service';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './tasks.html',
  styleUrl: './tasks.css',
})
export class Tasks implements OnInit {
  private taskService = inject(Task);
  private userAdmin = inject(UserAdmin);
  private fb = inject(NonNullableFormBuilder);
  authService = inject(AuthService);

  tasks = signal<TaskItem[]>([]);
  users = signal<User[]>([]);
  showForm = signal<boolean>(false);
  editingTaskId = signal<number | null>(null);
  feedback = signal<string | null>(null);
  error = signal<string | null>(null);

  searchQuery = signal<string>('');
  statusFilter = signal<'All' | 'Pending' | 'Done'>('All');
  priorityFilter = signal<string>('All');
  userFilter = signal<string>('All');
  stateFilter = signal<'All' | 'Active' | 'Disabled'>('All');

  taskForm = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(140)]],
    priority: ['Medium' as 'High' | 'Medium' | 'Low', [Validators.required]],
    dueDate: [''],
    assigneeId: [0],
    description: [''],
  });

  totalCount = computed(() => this.tasks().length);
  pendingCount = computed(() => this.tasks().filter((t) => t.status === 'Pending').length);
  doneCount = computed(() => this.tasks().filter((t) => t.status === 'Done').length);
  disabledCount = computed(() => this.tasks().filter((t) => t.isDisabled).length);

  filteredTasks = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const status = this.statusFilter();
    const priority = this.priorityFilter();
    const userId = this.userFilter();
    const state = this.stateFilter();

    return this.tasks().filter((t) => {
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.description?.toLowerCase().includes(q) ?? false);

      if (!matchesSearch) return false;
      if (status !== 'All' && t.status !== status) return false;
      if (priority !== 'All' && t.priority !== priority) return false;
      if (userId !== 'All' && String(t.assignee?.id ?? t.assigneeId) !== userId) return false;
      if (state === 'Active' && t.isDisabled) return false;
      if (state === 'Disabled' && !t.isDisabled) return false;
      return true;
    });
  });

  ngOnInit(): void {
    this.loadTasks();
    const current = this.authService.currentUser();
    if (current) {
      this.taskForm.patchValue({ assigneeId: current.id });
    }
    if (this.authService.isAdmin()) {
      this.userAdmin.getUsers().subscribe({ next: (list) => this.users.set(list) });
    }
  }

  loadTasks(): void {
    this.taskService.getTasks().subscribe({
      next: (list) => this.tasks.set(list),
      error: (err) => this.error.set(err.error?.error?.message || 'Failed to load tasks.'),
    });
  }

  openNewForm(): void {
    this.editingTaskId.set(null);
    this.error.set(null);
    this.taskForm.reset({
      title: '',
      priority: 'Medium',
      dueDate: '',
      assigneeId: this.authService.currentUser()?.id ?? 0,
      description: '',
    });
    this.showForm.set(true);
  }

  editTask(task: TaskItem): void {
    this.editingTaskId.set(task.id);
    this.error.set(null);
    this.feedback.set(null);
    this.taskForm.patchValue({
      title: task.title,
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
      assigneeId: task.assignee?.id ?? task.assigneeId ?? 0,
      description: task.description ?? '',
    });
    this.showForm.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelForm(): void {
    this.showForm.set(false);
    this.editingTaskId.set(null);
    this.error.set(null);
  }

  submitTask(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const raw = this.taskForm.getRawValue();
    const payload = {
      title: raw.title,
      priority: raw.priority,
      dueDate: raw.dueDate || null,
      assigneeId: raw.assigneeId ? Number(raw.assigneeId) : null,
      description: raw.description,
    };

    const editId = this.editingTaskId();
    if (editId) {
      this.taskService.updateTask(editId, payload as Partial<TaskItem>).subscribe({
        next: () => {
          this.feedback.set('Task updated successfully.');
          this.editingTaskId.set(null);
          this.showForm.set(false);
          this.loadTasks();
        },
        error: (err) => this.error.set(err.error?.error?.message || 'Failed to update task.'),
      });
    } else {
      this.taskService.createTask(payload).subscribe({
        next: () => {
          this.feedback.set('Task created successfully.');
          this.showForm.set(false);
          this.loadTasks();
        },
        error: (err) => this.error.set(err.error?.error?.message || 'Failed to create task.'),
      });
    }
  }

  toggleDone(task: TaskItem): void {
    const nextStatus = task.status === 'Done' ? 'Pending' : 'Done';
    this.taskService.updateTask(task.id, { status: nextStatus }).subscribe({
      next: () => this.loadTasks(),
    });
  }

  toggleDisable(task: TaskItem): void {
    this.taskService.updateTask(task.id, { isDisabled: !task.isDisabled }).subscribe({
      next: () => this.loadTasks(),
    });
  }

  onInput<T extends string>(sig: WritableSignal<T>, event: Event): void {
    sig.set((event.target as HTMLInputElement | HTMLSelectElement).value as T);
  }
}