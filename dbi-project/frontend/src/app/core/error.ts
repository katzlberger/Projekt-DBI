import { HttpErrorResponse } from '@angular/common/http';

/**
 * Turns any backend error into one readable sentence.
 * - Domain errors (DomainExceptionMapper):  { "message": "..." }
 * - Bean validation errors (Quarkus):       { "violations": [{ "field": "...", "message": "..." }] }
 */
export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'The shop server is not reachable. Is the backend running on port 8080?';
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const body: any = err.error;
    if (body && typeof body.message === 'string') return body.message;
    if (body && Array.isArray(body.violations)) {
      return body.violations
        .map((v: { field?: string; message?: string }) => `${(v.field ?? '').split('.').pop()}: ${v.message}`)
        .join(', ');
    }
    return `Request failed (${err.status}).`;
  }
  return 'Something unexpected went wrong.';
}
