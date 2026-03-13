import type { RCConfig, TokenResponse } from "./types.js";

// ─── RingCentral API Client ───────────────────────────────────────────────────

export class RingCentralClient {
  private readonly serverUrl: string;
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly jwt: string;

  private accessToken: string | null = null;
  private tokenExpiresAt: number = 0;

  constructor(config: RCConfig) {
    this.serverUrl = (
      config.serverUrl ?? "https://platform.ringcentral.com"
    ).replace(/\/$/, "");
    this.clientId = config.clientId;
    this.clientSecret = config.clientSecret;
    this.jwt = config.jwt;
  }

  // ── Token Management ──────────────────────────────────────────────────────

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiresAt - 60_000) {
      return this.accessToken;
    }

    const credentials = Buffer.from(
      `${this.clientId}:${this.clientSecret}`
    ).toString("base64");

    const response = await fetch(
      `${this.serverUrl}/restapi/oauth/token`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion: this.jwt,
        }).toString(),
      }
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      throw new Error(
        `RingCentral auth failed ${response.status}: ${errorText}`
      );
    }

    const token = (await response.json()) as TokenResponse;
    this.accessToken = token.access_token;
    this.tokenExpiresAt = Date.now() + token.expires_in * 1000;
    return this.accessToken;
  }

  // ── HTTP Helpers ──────────────────────────────────────────────────────────

  private buildUrl(path: string, params?: Record<string, unknown>): string {
    const url = new URL(`${this.serverUrl}${path}`);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  private async request<T>(
    method: string,
    path: string,
    options?: {
      params?: Record<string, unknown>;
      body?: unknown;
    }
  ): Promise<T> {
    const token = await this.getAccessToken();
    const url = this.buildUrl(path, options?.params);

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    const response = await fetch(url, {
      method,
      headers,
      body: options?.body ? JSON.stringify(options.body) : undefined,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      let errorMessage: string;
      try {
        const errorJson = JSON.parse(errorText) as {
          message?: string;
          errorCode?: string;
        };
        errorMessage =
          errorJson.message ?? errorJson.errorCode ?? `HTTP ${response.status}`;
      } catch {
        errorMessage = errorText || `HTTP ${response.status}`;
      }
      throw new Error(
        `RingCentral API error ${response.status}: ${errorMessage}`
      );
    }

    const text = await response.text();
    if (!text) {
      return {} as T;
    }
    return JSON.parse(text) as T;
  }

  async get<T>(path: string, params?: Record<string, unknown>): Promise<T> {
    return this.request<T>("GET", path, { params });
  }

  async post<T>(
    path: string,
    body?: unknown,
    params?: Record<string, unknown>
  ): Promise<T> {
    return this.request<T>("POST", path, { body, params });
  }

  async put<T>(
    path: string,
    body?: unknown,
    params?: Record<string, unknown>
  ): Promise<T> {
    return this.request<T>("PUT", path, { body, params });
  }

  async patch<T>(
    path: string,
    body?: unknown,
    params?: Record<string, unknown>
  ): Promise<T> {
    return this.request<T>("PATCH", path, { body, params });
  }

  async delete<T>(path: string, params?: Record<string, unknown>): Promise<T> {
    return this.request<T>("DELETE", path, { params });
  }
}

// ─── Singleton Factory ────────────────────────────────────────────────────────

let _client: RingCentralClient | null = null;

export function getClient(): RingCentralClient {
  if (!_client) {
    const clientId = process.env["RC_CLIENT_ID"];
    const clientSecret = process.env["RC_CLIENT_SECRET"];
    const jwt = process.env["RC_JWT"];

    if (!clientId || !clientSecret || !jwt) {
      throw new Error(
        "RC_CLIENT_ID, RC_CLIENT_SECRET, and RC_JWT environment variables are all required. " +
          "Create a JWT app at https://developers.ringcentral.com/my-account.html#/applications"
      );
    }

    _client = new RingCentralClient({
      clientId,
      clientSecret,
      jwt,
      serverUrl: process.env["RC_SERVER_URL"],
    });
  }
  return _client;
}
