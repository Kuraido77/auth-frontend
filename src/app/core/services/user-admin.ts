import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, User } from './auth.service';

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  role: string;
  age?: number | null;
}

@Injectable({
  providedIn: 'root',
})
export class UserAdmin {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/users`;

  getUsers() {
    return this.http
      .get<ApiResponse<User[]> | User[]>(this.apiUrl)
      .pipe(map((res) => (Array.isArray(res) ? res : res.data ?? [])));
  }

  createUser(payload: CreateUserPayload) {
    return this.http
      .post<ApiResponse<User> | User>(this.apiUrl, payload)
      .pipe(map((res) => ('data' in res && res.data ? res.data : (res as User))));
  }

  updateUserRole(id: number, role: string) {
    return this.http.patch<ApiResponse<User>>(`${this.apiUrl}/${id}/role`, { role });
  }

  toggleUserStatus(id: number, isActive: boolean) {
    return this.http.patch<ApiResponse<User>>(`${this.apiUrl}/${id}/status`, { isActive });
  }
}