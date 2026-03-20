export { SwaggerUIKeycloakAuthorizer } from './authorizer';
export type { AuthorizerOptions, KeycloakInstance, SwaggerUIInstance } from './types';

import { SwaggerUIKeycloakAuthorizer } from './authorizer';
import { AuthorizerOptions, KeycloakInstance, SwaggerUIInstance } from './types';

/**
 * Convenience function that creates and returns a {@link SwaggerUIKeycloakAuthorizer}.
 *
 * @param keycloak - A Keycloak adapter instance.
 * @param swaggerUI - A Swagger UI instance.
 * @param options - Optional configuration.
 * @returns The authorizer instance (call `.destroy()` to clean up).
 *
 * @example
 * ```typescript
 * import Keycloak from 'keycloak-js';
 * import SwaggerUIBundle from 'swagger-ui-dist/swagger-ui-bundle';
 * import { authorize } from 'swagger-ui-keycloak-authorizer';
 *
 * const keycloak = new Keycloak({ url: '...', realm: '...', clientId: '...' });
 * const ui = SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui' });
 *
 * authorize(keycloak, ui, { schemeName: 'bearerAuth' });
 *
 * await keycloak.init({ onLoad: 'check-sso' });
 * ```
 */
export function authorize(
  keycloak: KeycloakInstance,
  swaggerUI: SwaggerUIInstance,
  options?: AuthorizerOptions,
): SwaggerUIKeycloakAuthorizer {
  return new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI, options);
}
