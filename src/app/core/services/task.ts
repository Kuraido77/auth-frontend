import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from './auth.service';

export interface TaskItem {
  id: number;
  title: string;
  description?: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'Done';
  isDisabled: boolean;
  dueDate?: string;
  assigneeId?: number;
  assignee?: {
    id: number;
    name: string;
    email: string;
  };
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  priority: 'High' | 'Medium' | 'Low';
  dueDate?: string | null;
  assigneeId?: number | null;
}

@Injectable({
  providedIn: 'root',
})
export class Task {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/tasks`;

  getTasks() {
    return this.http
      .get<ApiResponse<TaskItem[]> | TaskItem[]>(this.apiUrl)
      .pipe(map((res) => (Array.isArray(res) ? res : res.data ?? [])));
  }

  createTask(payload: CreateTaskPayload) {
    return this.http
      .post<ApiResponse<TaskItem> | TaskItem>(this.apiUrl, payload)
      .pipe(map((res) => ('data' in res && res.data ? res.data : (res as TaskItem))));
  }

  updateTask(id: number, payload: Partial<TaskItem>) {
    return this.http.put<ApiResponse<TaskItem>>(`${this.apiUrl}/${id}`, payload);
  }
}