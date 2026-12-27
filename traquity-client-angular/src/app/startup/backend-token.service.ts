import {Injectable} from '@angular/core';

/**
 * Holds the token for requests to the backend. It exists in memory only.
 */
@Injectable({
  providedIn: 'root',
})
export class BackendTokenService {
  private token: string | null = null;

  /**
   * Replaces the token.
   *
   * @param token the token to hold from now on
   */
  set(token: string): void {
    this.token = token;
  }

  /**
   * Returns the token.
   *
   * @returns the token, null while there is none
   */
  get(): string | null {
    return this.token;
  }
}
