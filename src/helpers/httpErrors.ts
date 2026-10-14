// Fastify uses `statusCode` and `code` to build the error response:
// { statusCode: 400, code: "INVALID_QUERY_PARAMS", error: "Bad Request", message: "..." }
export class BadRequestError extends Error {
  statusCode = 400;

  constructor(message: string, public code: "INVALID_QUERY_PARAMS" | "INVALID_BODY" = "INVALID_QUERY_PARAMS") {
    super(message);
  }
}

export class UnauthorizedError extends Error {
  statusCode = 401;

  constructor(message: string, public code: "UNAUTHORIZED" | "INVALID_CREDENTIALS" = "UNAUTHORIZED") {
    super(message);
  }
}

// Sent with a Retry-After header (seconds) by the route
export class TooManyRequestsError extends Error {
  statusCode = 429;
  code = "TOO_MANY_ATTEMPTS";

  constructor(message: string, public retryAfterSeconds: number) {
    super(message);
  }
}

export class ForbiddenError extends Error {
  statusCode = 403;
  code = "FORBIDDEN";
}
