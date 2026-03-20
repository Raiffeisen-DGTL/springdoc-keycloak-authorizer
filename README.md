# swagger-ui-keycloak-authorizer

A lightweight TypeScript library that automatically authorizes [Swagger UI](https://swagger.io/tools/swagger-ui/) using [Keycloak](https://www.keycloak.org/) access tokens.

## Features

- Automatically populates Swagger UI with the Keycloak access token on login and silent refresh
- Handles token expiry by proactively calling `updateToken` before the token becomes invalid
- Preserves any previously registered Keycloak event callbacks
- Written in TypeScript with full type definitions included
- Supports both ESM (`import`) and CommonJS (`require`)
- Zero runtime dependencies

## Installation

```bash
npm install swagger-ui-keycloak-authorizer
```

## Usage

```typescript
import Keycloak from 'keycloak-js';
import SwaggerUIBundle from 'swagger-ui-dist/swagger-ui-bundle';
import { authorize } from 'swagger-ui-keycloak-authorizer';

const keycloak = new Keycloak({
  url: 'https://keycloak.example.com',
  realm: 'my-realm',
  clientId: 'my-client',
});

const ui = SwaggerUIBundle({
  url: '/api/openapi.json',
  dom_id: '#swagger-ui',
});

// Wire up automatic authorization.
// The schemeName must match the security scheme name in your OpenAPI spec.
authorize(keycloak, ui, { schemeName: 'bearerAuth' });

// Initialize Keycloak – the authorizer will react to auth events automatically.
await keycloak.init({ onLoad: 'check-sso' });
```

### Using the class directly

```typescript
import { SwaggerUIKeycloakAuthorizer } from 'swagger-ui-keycloak-authorizer';

const authorizer = new SwaggerUIKeycloakAuthorizer(keycloak, ui, {
  schemeName: 'bearerAuth',
  minTokenValidity: 60,
});

// Later, when you no longer need automatic authorization:
authorizer.destroy();
```

## OpenAPI spec

Define an HTTP Bearer security scheme in your OpenAPI document and reference it in the `security` section:

```yaml
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT

security:
  - bearerAuth: []
```

The `schemeName` option must match the key used for the scheme (`bearerAuth` in the example above).

## API

### `authorize(keycloak, swaggerUI, options?)`

Convenience function that creates and returns a `SwaggerUIKeycloakAuthorizer`.

| Parameter  | Type                  | Description                               |
|------------|-----------------------|-------------------------------------------|
| `keycloak` | `KeycloakInstance`    | A Keycloak adapter instance               |
| `swaggerUI`| `SwaggerUIInstance`   | A Swagger UI bundle instance              |
| `options`  | `AuthorizerOptions`   | Optional configuration (see table below)  |

Returns a `SwaggerUIKeycloakAuthorizer`. Call `.destroy()` on it to clean up.

### `new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI, options?)`

Creates a new authorizer instance with the same parameters as `authorize`.

#### Options

| Option             | Type     | Default        | Description                                                                      |
|--------------------|----------|----------------|----------------------------------------------------------------------------------|
| `schemeName`       | `string` | `'bearerAuth'` | Security scheme name in the OpenAPI spec                                         |
| `minTokenValidity` | `number` | `30`           | Seconds of validity required before a refresh is attempted on token-expiry event |

### `authorizer.destroy()`

Removes the Keycloak event handlers installed by this authorizer and restores any previously registered handlers.

## License

Apache-2.0
