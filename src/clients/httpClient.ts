import axios, { type AxiosInstance } from "axios";
import { HttpClientOptions } from "../types/http.js";
import { logger, truncateBody } from "../logger.js";

function toHttpError(error: unknown, method: string, path: string): Error {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? "no response";
    const statusText = error.response?.statusText ?? error.message;
    return new Error(`Request failed: ${method} ${path} -> ${status} ${statusText}`);
  }

  return error instanceof Error ? error : new Error(String(error));
}

export function createHttpClient(options: HttpClientOptions) {
  const instance: AxiosInstance = axios.create({
    baseURL: options.baseUrl,
    headers: options.headers,
  });

  // Headers are never logged (auth keys). Response bodies carry contacts' personal data, so only with LOG_LEVEL=debug
  async function request<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
    const log = logger.child({ externalRequest: { method, url: `${options.baseUrl}${path}` } });
    const start = performance.now();

    try {
      const response = await instance.request<T>({ method, url: path, data: body });

      log.info({ statusCode: response.status, responseTime: Math.round(performance.now() - start) }, "external request completed");

      if (log.isLevelEnabled("debug")) log.debug({ responseBody: truncateBody(response.data) }, "external response body");

      return response.data;
    } catch (error) {
      // Only the message: the full AxiosError carries `config.headers` with the auth keys
      const statusCode = axios.isAxiosError(error) ? error.response?.status : undefined;
      const errorMessage = error instanceof Error ? error.message : String(error);
      const responseBody = axios.isAxiosError(error) && error.response ? truncateBody(error.response.data) : undefined;

      log.error({ statusCode, responseTime: Math.round(performance.now() - start), errorMessage, responseBody }, "external request failed");

      throw toHttpError(error, method, path);
    }
  }

  return {
    async get<T>(path: string): Promise<T> {
      return await request<T>("GET", path);
    },

    async post<T>(path: string, body?: unknown): Promise<T> {
      return await request<T>("POST", path, body);
    },
  };
}
