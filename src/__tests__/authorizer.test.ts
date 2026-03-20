import { SwaggerUIKeycloakAuthorizer } from '../authorizer';
import { authorize } from '../index';
import type { KeycloakInstance, SwaggerUIInstance } from '../types';

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function createMockKeycloak(overrides: Partial<KeycloakInstance> = {}): KeycloakInstance {
  return {
    authenticated: false,
    token: undefined,
    onAuthSuccess: null,
    onAuthRefreshSuccess: null,
    onTokenExpired: null,
    updateToken: jest.fn().mockResolvedValue(true),
    ...overrides,
  };
}

function createMockSwaggerUI(): jest.Mocked<SwaggerUIInstance> {
  return {
    preauthorizeApiKey: jest.fn(),
  };
}

// ---------------------------------------------------------------------------
// SwaggerUIKeycloakAuthorizer
// ---------------------------------------------------------------------------

describe('SwaggerUIKeycloakAuthorizer', () => {
  describe('constructor – initial authorization', () => {
    it('sets authorization immediately when the user is already authenticated', () => {
      const keycloak = createMockKeycloak({ authenticated: true, token: 'initial-token' });
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);

      expect(swaggerUI.preauthorizeApiKey).toHaveBeenCalledTimes(1);
      expect(swaggerUI.preauthorizeApiKey).toHaveBeenCalledWith('bearerAuth', 'initial-token');
    });

    it('does not set authorization when the user is not authenticated', () => {
      const keycloak = createMockKeycloak({ authenticated: false });
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);

      expect(swaggerUI.preauthorizeApiKey).not.toHaveBeenCalled();
    });

    it('does not set authorization when authenticated but token is missing', () => {
      const keycloak = createMockKeycloak({ authenticated: true, token: undefined });
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);

      expect(swaggerUI.preauthorizeApiKey).not.toHaveBeenCalled();
    });

    it('uses the custom schemeName option', () => {
      const keycloak = createMockKeycloak({ authenticated: true, token: 'tok' });
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI, { schemeName: 'myScheme' });

      expect(swaggerUI.preauthorizeApiKey).toHaveBeenCalledWith('myScheme', 'tok');
    });
  });

  describe('onAuthSuccess', () => {
    it('updates authorization when authentication succeeds', () => {
      const keycloak = createMockKeycloak();
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);

      keycloak.token = 'auth-success-token';
      keycloak.onAuthSuccess!();

      expect(swaggerUI.preauthorizeApiKey).toHaveBeenCalledWith('bearerAuth', 'auth-success-token');
    });

    it('calls the previously registered onAuthSuccess callback', () => {
      const original = jest.fn();
      const keycloak = createMockKeycloak({ onAuthSuccess: original });
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);
      keycloak.token = 'tok';
      keycloak.onAuthSuccess!();

      expect(original).toHaveBeenCalledTimes(1);
    });
  });

  describe('onAuthRefreshSuccess', () => {
    it('updates authorization after a successful token refresh', () => {
      const keycloak = createMockKeycloak();
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);

      keycloak.token = 'refreshed-token';
      keycloak.onAuthRefreshSuccess!();

      expect(swaggerUI.preauthorizeApiKey).toHaveBeenCalledWith('bearerAuth', 'refreshed-token');
    });

    it('calls the previously registered onAuthRefreshSuccess callback', () => {
      const original = jest.fn();
      const keycloak = createMockKeycloak({ onAuthRefreshSuccess: original });
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);
      keycloak.token = 'tok';
      keycloak.onAuthRefreshSuccess!();

      expect(original).toHaveBeenCalledTimes(1);
    });
  });

  describe('onTokenExpired', () => {
    it('calls updateToken with the default minTokenValidity when the token expires', async () => {
      const keycloak = createMockKeycloak();
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);
      keycloak.onTokenExpired!();

      await Promise.resolve();

      expect(keycloak.updateToken).toHaveBeenCalledWith(30);
    });

    it('calls updateToken with the custom minTokenValidity option', async () => {
      const keycloak = createMockKeycloak();
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI, { minTokenValidity: 60 });
      keycloak.onTokenExpired!();

      await Promise.resolve();

      expect(keycloak.updateToken).toHaveBeenCalledWith(60);
    });

    it('updates authorization after the token is successfully refreshed', async () => {
      const keycloak = createMockKeycloak();
      (keycloak.updateToken as jest.Mock).mockResolvedValue(true);
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);
      keycloak.token = 'new-token-after-refresh';
      keycloak.onTokenExpired!();

      await Promise.resolve();

      expect(swaggerUI.preauthorizeApiKey).toHaveBeenCalledWith('bearerAuth', 'new-token-after-refresh');
    });

    it('does not update authorization when updateToken resolves to false', async () => {
      const keycloak = createMockKeycloak();
      (keycloak.updateToken as jest.Mock).mockResolvedValue(false);
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);
      keycloak.token = 'stale-token';
      keycloak.onTokenExpired!();

      await Promise.resolve();

      expect(swaggerUI.preauthorizeApiKey).not.toHaveBeenCalled();
    });

    it('logs an error when token refresh fails', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const keycloak = createMockKeycloak();
      (keycloak.updateToken as jest.Mock).mockRejectedValue(new Error('network error'));
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);
      keycloak.onTokenExpired!();

      await Promise.resolve();
      await Promise.resolve();

      expect(consoleSpy).toHaveBeenCalledWith(
        '[SwaggerUIKeycloakAuthorizer] Failed to refresh the Keycloak token',
      );
      consoleSpy.mockRestore();
    });

    it('calls the previously registered onTokenExpired callback', () => {
      const original = jest.fn();
      const keycloak = createMockKeycloak({ onTokenExpired: original });
      const swaggerUI = createMockSwaggerUI();

      new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);
      keycloak.onTokenExpired!();

      expect(original).toHaveBeenCalledTimes(1);
    });
  });

  describe('destroy', () => {
    it('restores the original onAuthSuccess callback', () => {
      const original = jest.fn();
      const keycloak = createMockKeycloak({ onAuthSuccess: original });
      const swaggerUI = createMockSwaggerUI();

      const authorizer = new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);
      expect(keycloak.onAuthSuccess).not.toBe(original);

      authorizer.destroy();
      expect(keycloak.onAuthSuccess).toBe(original);
    });

    it('restores the original onAuthRefreshSuccess callback', () => {
      const original = jest.fn();
      const keycloak = createMockKeycloak({ onAuthRefreshSuccess: original });
      const swaggerUI = createMockSwaggerUI();

      const authorizer = new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);
      authorizer.destroy();
      expect(keycloak.onAuthRefreshSuccess).toBe(original);
    });

    it('restores the original onTokenExpired callback', () => {
      const original = jest.fn();
      const keycloak = createMockKeycloak({ onTokenExpired: original });
      const swaggerUI = createMockSwaggerUI();

      const authorizer = new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);
      authorizer.destroy();
      expect(keycloak.onTokenExpired).toBe(original);
    });

    it('restores null when no original callbacks were registered', () => {
      const keycloak = createMockKeycloak();
      const swaggerUI = createMockSwaggerUI();

      const authorizer = new SwaggerUIKeycloakAuthorizer(keycloak, swaggerUI);
      authorizer.destroy();

      expect(keycloak.onAuthSuccess).toBeNull();
      expect(keycloak.onAuthRefreshSuccess).toBeNull();
      expect(keycloak.onTokenExpired).toBeNull();
    });
  });
});

// ---------------------------------------------------------------------------
// authorize() convenience function
// ---------------------------------------------------------------------------

describe('authorize', () => {
  it('returns a SwaggerUIKeycloakAuthorizer instance', () => {
    const keycloak = createMockKeycloak();
    const swaggerUI = createMockSwaggerUI();

    const result = authorize(keycloak, swaggerUI);

    expect(result).toBeInstanceOf(SwaggerUIKeycloakAuthorizer);
  });

  it('forwards options to the authorizer', () => {
    const keycloak = createMockKeycloak({ authenticated: true, token: 'tok' });
    const swaggerUI = createMockSwaggerUI();

    authorize(keycloak, swaggerUI, { schemeName: 'customScheme' });

    expect(swaggerUI.preauthorizeApiKey).toHaveBeenCalledWith('customScheme', 'tok');
  });
});
