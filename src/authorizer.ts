import { AuthorizerOptions, KeycloakInstance, SwaggerUIInstance } from './types';

/**
 * Bridges a Keycloak adapter and a Swagger UI instance so that the Swagger UI
 * authorization header is automatically kept in sync with the Keycloak access
 * token throughout its lifecycle (initial login, silent refresh, expiry).
 *
 * @example
 * ```typescript
 * const keycloak = new Keycloak({ url: '...', realm: '...', clientId: '...' });
 * const ui = SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui' });
 *
 * const authorizer = new SwaggerUIKeycloakAuthorizer(keycloak, ui, {
 *   schemeName: 'bearerAuth',
 * });
 *
 * await keycloak.init({ onLoad: 'check-sso' });
 *
 * // Later, to clean up:
 * authorizer.destroy();
 * ```
 */
export class SwaggerUIKeycloakAuthorizer {
  private readonly keycloak: KeycloakInstance;
  private readonly swaggerUI: SwaggerUIInstance;
  private readonly schemeName: string;
  private readonly minTokenValidity: number;

  private readonly savedOnAuthSuccess: (() => void) | null | undefined;
  private readonly savedOnAuthRefreshSuccess: (() => void) | null | undefined;
  private readonly savedOnTokenExpired: (() => void) | null | undefined;

  constructor(
    keycloak: KeycloakInstance,
    swaggerUI: SwaggerUIInstance,
    options: AuthorizerOptions = {},
  ) {
    this.keycloak = keycloak;
    this.swaggerUI = swaggerUI;
    this.schemeName = options.schemeName ?? 'bearerAuth';
    this.minTokenValidity = options.minTokenValidity ?? 30;

    this.savedOnAuthSuccess = keycloak.onAuthSuccess;
    this.savedOnAuthRefreshSuccess = keycloak.onAuthRefreshSuccess;
    this.savedOnTokenExpired = keycloak.onTokenExpired;

    keycloak.onAuthSuccess = () => {
      this.updateAuthorization();
      this.savedOnAuthSuccess?.();
    };

    keycloak.onAuthRefreshSuccess = () => {
      this.updateAuthorization();
      this.savedOnAuthRefreshSuccess?.();
    };

    keycloak.onTokenExpired = () => {
      keycloak
        .updateToken(this.minTokenValidity)
        .then((refreshed) => {
          if (refreshed) {
            this.updateAuthorization();
          }
        })
        .catch(() => {
          console.error('[SwaggerUIKeycloakAuthorizer] Failed to refresh the Keycloak token');
        });
      this.savedOnTokenExpired?.();
    };

    if (keycloak.authenticated && keycloak.token) {
      this.updateAuthorization();
    }
  }

  private updateAuthorization(): void {
    if (this.keycloak.token) {
      this.swaggerUI.preauthorizeApiKey(this.schemeName, this.keycloak.token);
    }
  }

  /**
   * Removes the Keycloak event handlers installed by this authorizer and
   * restores any previously registered handlers.
   */
  destroy(): void {
    this.keycloak.onAuthSuccess = this.savedOnAuthSuccess;
    this.keycloak.onAuthRefreshSuccess = this.savedOnAuthRefreshSuccess;
    this.keycloak.onTokenExpired = this.savedOnTokenExpired;
  }
}
