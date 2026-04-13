import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface AuthUser {
  id?: string;
  username?: string;
  email: string;
}

export interface AuthPayload {
  token: string;
  user?: AuthUser;
}

interface GraphqlResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly graphqlUrl = 'http://localhost:4000/graphql';
  private readonly tokenKey = 'token';
  private readonly userKey = 'currentUser';

  login(email: string, password: string): Observable<AuthPayload> {
    const query = `
      mutation Login($email: String!, $password: String!) {
        login(email: $email, password: $password) {
          token
          user {
            id
            username
            email
          }
        }
      }
    `;

    return this.sendRequest<{ login: AuthPayload }>(query, { email, password }).pipe(
      map((response) => {
        this.persistSession(response);
        return response;
      })
    );
  }

  signup(username: string, email: string, password: string): Observable<AuthPayload> {
    const query = `
      mutation Signup($username: String!, $email: String!, $password: String!) {
        signup(username: $username, email: $email, password: $password) {
          token
          user {
            id
            username
            email
          }
        }
      }
    `;

    return this.sendRequest<{ signup: AuthPayload }>(query, { username, email, password }).pipe(
      map((response) => {
        this.persistSession(response);
        return response;
      })
    );
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
  }

  getToken(): string {
    return localStorage.getItem(this.tokenKey) ?? '';
  }

  isLoggedIn(): boolean {
    return this.getToken().length > 0;
  }

  getCurrentUser(): AuthUser | null {
    const rawUser = localStorage.getItem(this.userKey);
    if (!rawUser) {
      return null;
    }

    try {
      return JSON.parse(rawUser) as AuthUser;
    } catch {
      return null;
    }
  }

  private persistSession(payload: AuthPayload): void {
    localStorage.setItem(this.tokenKey, payload.token);
    if (payload.user) {
      localStorage.setItem(this.userKey, JSON.stringify(payload.user));
    }
  }

  private sendRequest<T>(query: string, variables: Record<string, unknown>): Observable<AuthPayload> {
    return this.http
      .post<GraphqlResponse<T>>(this.graphqlUrl, { query, variables }, { headers: this.buildHeaders() })
      .pipe(
        map((response) => {
          if (response.errors?.length) {
            throw new Error(response.errors[0]?.message ?? 'Authentication failed.');
          }

          const payload = this.extractAuthPayload(response.data);
          if (!payload?.token) {
            throw new Error('Authentication response did not include a token.');
          }

          return payload;
        })
      );
  }

  private extractAuthPayload<T>(data: T | undefined): AuthPayload | undefined {
    if (!data || typeof data !== 'object') {
      return undefined;
    }

    const values = Object.values(data as Record<string, unknown>);
    return values[0] as AuthPayload | undefined;
  }

  private buildHeaders(): Record<string, string> {
    const token = this.getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}
