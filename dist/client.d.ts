import type { RCConfig } from "./types.js";
export declare class RingCentralClient {
    private readonly serverUrl;
    private readonly clientId;
    private readonly clientSecret;
    private readonly jwt;
    private accessToken;
    private tokenExpiresAt;
    constructor(config: RCConfig);
    private getAccessToken;
    private buildUrl;
    private request;
    get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
    post<T>(path: string, body?: unknown, params?: Record<string, unknown>): Promise<T>;
    put<T>(path: string, body?: unknown, params?: Record<string, unknown>): Promise<T>;
    patch<T>(path: string, body?: unknown, params?: Record<string, unknown>): Promise<T>;
    delete<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}
export declare function getClient(): RingCentralClient;
//# sourceMappingURL=client.d.ts.map