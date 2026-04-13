import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { AuthService } from './auth.service';

export interface Employee {
  id?: string;
  first_name: string;
  last_name: string;
  email: string;
  gender: string;
  department: string;
  designation: string;
  salary: number;
  date_of_joining: string;
  employee_photo?: string;
}

interface GraphqlResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly graphqlUrl = 'http://localhost:4000/graphql';

  getEmployees(): Observable<Employee[]> {
    const query = `
      query GetAllEmployees {
        getAllEmployees {
          id
          first_name
          last_name
          email
          gender
          department
          designation
          salary
          date_of_joining
          employee_photo
        }
      }
    `;

    return this.postGraphql<{ getAllEmployees: Employee[] }>(query).pipe(
      map((data) => data.getAllEmployees ?? [])
    );
  }

  getEmployeeById(id: string): Observable<Employee | null> {
    const query = `
      query GetEmployeeById($id: ID!) {
        getEmployeeById(id: $id) {
          id
          first_name
          last_name
          email
          gender
          department
          designation
          salary
          date_of_joining
          employee_photo
        }
      }
    `;

    return this.postGraphql<{ getEmployeeById: Employee | null }>(query, { id }).pipe(
      map((data) => data.getEmployeeById ?? null)
    );
  }

  addEmployee(employee: Employee): Observable<Employee> {
    const query = `
      mutation AddEmployee($employee: EmployeeInput!) {
        addEmployee(employee: $employee) {
          id
          first_name
          last_name
          email
          gender
          department
          designation
          salary
          date_of_joining
          employee_photo
        }
      }
    `;

    return this.postGraphql<{ addEmployee: Employee }>(query, { employee }).pipe(
      map((data) => data.addEmployee)
    );
  }

  updateEmployee(id: string, employee: Employee): Observable<Employee> {
    const query = `
      mutation UpdateEmployee($id: ID!, $employee: EmployeeInput!) {
        updateEmployee(id: $id, employee: $employee) {
          id
          first_name
          last_name
          email
          gender
          department
          designation
          salary
          date_of_joining
          employee_photo
        }
      }
    `;

    return this.postGraphql<{ updateEmployee: Employee }>(query, { id, employee }).pipe(
      map((data) => data.updateEmployee)
    );
  }

  deleteEmployee(id: string): Observable<boolean> {
    const query = `
      mutation DeleteEmployee($id: ID!) {
        deleteEmployee(id: $id)
      }
    `;

    return this.postGraphql<{ deleteEmployee: boolean }>(query, { id }).pipe(
      map((data) => Boolean(data.deleteEmployee))
    );
  }

  searchEmployees(searchTerm: string): Observable<Employee[]> {
    if (!searchTerm.trim()) {
      return this.getEmployees();
    }

    const loweredSearchTerm = searchTerm.trim().toLowerCase();
    return this.getEmployees().pipe(
      map((employees) =>
        employees.filter((employee) =>
          employee.department.toLowerCase().includes(loweredSearchTerm) ||
          employee.designation.toLowerCase().includes(loweredSearchTerm)
        )
      )
    );
  }

  private postGraphql<T>(query: string, variables: Record<string, unknown> = {}): Observable<T> {
    return this.http
      .post<GraphqlResponse<T>>(this.graphqlUrl, { query, variables }, { headers: this.buildHeaders() })
      .pipe(
        map((response) => {
          if (response.errors?.length) {
            throw new Error(response.errors[0]?.message ?? 'GraphQL request failed.');
          }

          if (!response.data) {
            throw new Error('No data returned from the server.');
          }

          return response.data;
        })
      );
  }

  private buildHeaders(): Record<string, string> {
    const token = this.authService.getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}
