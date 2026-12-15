import axios, { type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { apiClient, ApiError, normalizeApiError, setRefreshTokenHandler } from '@/api/apiClient';
import { generateCurlCommand, useNetworkStore } from '@/libs/requests-inspector';
import { useAuthStore } from '@/store/useAuthStore';

describe('apiClient (Auth Header & 401 Refresh Token Queue)', () => {
  const originalAdapter = apiClient.defaults.adapter;

  beforeEach(() => {
    useAuthStore.getState().clearSession();
    useNetworkStore.getState().clearLogs();
    setRefreshTokenHandler(null);
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it('attaches Bearer token from useAuthStore automatically', async () => {
    useAuthStore.getState().setSession({ accessToken: 'access-abc', refreshToken: 'refresh-xyz' });

    let capturedAuth: string | undefined;
    apiClient.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
      capturedAuth = String(config.headers?.Authorization ?? '');
      return {
        data: { ok: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    }) as AxiosAdapter;

    const res = await apiClient.get('/users/me');
    expect(res.data).toEqual({ ok: true });
    expect(capturedAuth).toBe('Bearer access-abc');
  });

  it('queues concurrent 401 requests and refreshes token only once', async () => {
    useAuthStore.getState().setSession({ accessToken: 'expired-token', refreshToken: 'rt-1' });

    const refreshMock = jest.fn(async () => ({
      accessToken: 'fresh-token',
      refreshToken: 'rt-2',
    }));
    setRefreshTokenHandler(refreshMock);

    apiClient.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
      const auth = String(config.headers?.Authorization ?? '');
      if (auth === 'Bearer expired-token') {
        throw new axios.AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
          data: { message: 'Token expired' },
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config,
        });
      }
      return {
        data: { url: config.url, auth },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    }) as AxiosAdapter;

    const [r1, r2] = await Promise.all([apiClient.get('/a'), apiClient.get('/b')]);

    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(r1.data).toEqual({ url: '/a', auth: 'Bearer fresh-token' });
    expect(r2.data).toEqual({ url: '/b', auth: 'Bearer fresh-token' });
    expect(useAuthStore.getState().accessToken).toBe('fresh-token');
    expect(useAuthStore.getState().refreshToken).toBe('rt-2');
  });

  it('normalizes errors into ApiError', () => {
    const normalized = normalizeApiError(new Error('Boom'));
    expect(normalized).toBeInstanceOf(ApiError);
    expect(normalized.message).toBe('Boom');
  });

  it('logs 500 errors (not stuck pending) and includes Authorization header in cURL', async () => {
    useAuthStore.getState().setSession({ accessToken: 'token-secret-123', refreshToken: 'rt-1' });

    apiClient.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
      throw new axios.AxiosError(
        'Request failed with status code 500',
        'ERR_BAD_RESPONSE',
        config,
        undefined,
        {
          data: { success: false, message: 'JDBC exception executing SQL' },
          status: 500,
          statusText: 'Internal Server Error',
          headers: { 'content-type': 'application/json' },
          config,
        },
      );
    }) as AxiosAdapter;

    await expect(apiClient.get('/api/payments/report')).rejects.toMatchObject({
      status: 500,
      message: 'JDBC exception executing SQL',
    });

    const latestLog = useNetworkStore.getState().logs[0];
    expect(latestLog).toBeDefined();
    expect(latestLog.status).toBe('error');
    expect(latestLog.response?.statusCode).toBe(500);
    expect(latestLog.response?.body).toEqual({
      success: false,
      message: 'JDBC exception executing SQL',
    });

    const curl = generateCurlCommand(latestLog);
    expect(curl).toContain('Authorization: Bearer token-secret-123');
  });

  it('logs 500 errors (not stuck pending) and includes Authorization header in cURL', async () => {
    useAuthStore.getState().setSession({ accessToken: 'token-secret-123', refreshToken: 'rt-1' });

    apiClient.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
      throw new axios.AxiosError(
        'Request failed with status code 500',
        'ERR_BAD_RESPONSE',
        config,
        undefined,
        {
          data: { success: false, message: 'JDBC exception executing SQL' },
          status: 500,
          statusText: 'Internal Server Error',
          headers: { 'content-type': 'application/json' },
          config,
        },
      );
    }) as AxiosAdapter;

    await expect(apiClient.get('/api/payments/report')).rejects.toMatchObject({
      status: 500,
      message: 'JDBC exception executing SQL',
    });

    const latestLog = useNetworkStore.getState().logs[0];
    expect(latestLog).toBeDefined();
    expect(latestLog.status).toBe('error');
    expect(latestLog.response?.statusCode).toBe(500);
    expect(latestLog.response?.body).toEqual({
      success: false,
      message: 'JDBC exception executing SQL',
    });

    const curl = generateCurlCommand(latestLog);
    expect(curl).toContain('Authorization: Bearer token-secret-123');
  });
});
