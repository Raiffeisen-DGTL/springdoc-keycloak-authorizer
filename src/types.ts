/**
 * Minimal interface for a Keycloak adapter instance.
 * Compatible with the official `keycloak-js` package.
 */
export interface KeycloakInstance {
  /** The current access token, if the user is authenticated. */
  token?: string;

  /** Whether the user is currently authenticated. */
  authenticated?: boolean;

  /** Called when the user successfully authenticates. */
  onAuthSuccess?: (() => void) | null;

  /** Called when the token is successfully refreshed. */
  onAuthRefreshSuccess?: (() => void) | null;

  /** Called when the access token expires. */
  onTokenExpired?: (() => void) | null;

  /**
   * Refreshes the access token if it will expire within `minValidity` seconds.
   * @param minValidity - Minimum number of seconds the token must remain valid.
   * @returns A promise that resolves to `true` if the token was refreshed.
   */
  updateToken(minValidity: number): Promise<boolean>;
}

/**
 * Minimal interface for a Swagger UI instance.
 * Compatible with `SwaggerUIBundle` from the `swagger-ui-dist` package.
 */
export interface SwaggerUIInstance {
  /**
   * Pre-authorizes a security scheme with the given value.
   * Use this to set Bearer tokens for HTTP bearer security schemes.
   *
   * @param definitionKey - The name of the security scheme as defined in the OpenAPI spec.
   * @param apiKeyValue - The value to use for authorization (e.g. the access token).
   */
  preauthorizeApiKey(definitionKey: string, apiKeyValue: string): void;
}

/** Configuration options for {@link SwaggerUIKeycloakAuthorizer}. */
export interface AuthorizerOptions {
  /**
   * The name of the HTTP Bearer security scheme in the OpenAPI spec.
   * @default 'bearerAuth'
   */
  schemeName?: string;

  /**
   * Minimum number of seconds the token must remain valid before a refresh is
   * attempted when the token-expired event fires.
   * @default 30
   */
  minTokenValidity?: number;
}
