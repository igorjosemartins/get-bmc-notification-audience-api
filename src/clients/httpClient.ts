import axios, { type AxiosInstance } from "axios";

type HttpClientOptions = {
  baseUrl: string;
  headers?: Record<string, string>;
};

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

  return {
    async get<T>(path: string): Promise<T> {
      try {
        const response = await instance.get<T>(path);
        return response.data;
      } catch (error) {
        throw toHttpError(error, "GET", path);
      }
    },

    async post<T>(path: string, body?: unknown): Promise<T> {
      try {
        const response = await instance.post<T>(path, body);
        return response.data;
      } catch (error) {
        throw toHttpError(error, "POST", path);
      }
    },
  };
}
