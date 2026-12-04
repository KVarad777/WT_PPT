export interface MockRequest {
  method: 'GET' | 'POST';
  path: string;
  query?: Record<string, string>;
  headers: Record<string, string>;
  rawBody?: string | Record<string, unknown>;
  body?: Record<string, unknown>;
  session?: {
    userId: number;
  };
}

export interface MockResponse {
  status: number;
  body: unknown;
  middlewareTrace: string[];
}

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export type MiddlewareFn = ((req: MockRequest, next: () => MockResponse) => MockResponse) & {
  middlewareName?: string;
};

export function namedMiddleware(name: string, fn: MiddlewareFn): MiddlewareFn {
  fn.middlewareName = name;
  return fn;
}

export class MockExpressRouter {
  private readonly routes: Array<{
    method: 'GET' | 'POST';
    path: string;
    chain: MiddlewareFn[];
  }> = [];

  register(method: 'GET' | 'POST', path: string, ...chain: MiddlewareFn[]): void {
    this.routes.push({ method, path, chain });
  }

  dispatch(req: MockRequest): MockResponse {
    const middlewareTrace: string[] = [];
    const route = this.routes.find((r) => r.method === req.method && r.path === req.path);

    const runWithErrorBoundary = (fn: () => MockResponse): MockResponse => {
      try {
        return fn();
      } catch (err) {
        middlewareTrace.push('errorMiddleware');
        if (err instanceof HttpError) {
          return {
            status: err.status,
            body: { error: err.code, message: err.message },
            middlewareTrace,
          };
        }
        return {
          status: 500,
          body: {
            error: 'INTERNAL_SERVER_ERROR',
            message: err instanceof Error ? err.message : 'Unexpected database error',
          },
          middlewareTrace,
        };
      }
    };

    if (!route) {
      return {
        status: 404,
        body: { error: 'NOT_FOUND', message: `No route for ${req.method} ${req.path}` },
        middlewareTrace: ['router.miss'],
      };
    }

    const executeAt = (index: number): MockResponse => {
      if (index >= route.chain.length) {
        throw new HttpError(500, 'NO_HANDLER', 'Route terminated without response');
      }
      const fn = route.chain[index];
      const stepName = fn.middlewareName || fn.name || `mw_${index}`;
      middlewareTrace.push(stepName);
      return fn(req, () => executeAt(index + 1));
    };

    return runWithErrorBoundary(() => {
      const result = executeAt(0);
      return { ...result, middlewareTrace };
    });
  }
}

export const jsonParser: MiddlewareFn = namedMiddleware('jsonParser', (req, next) => {
  if (typeof req.rawBody === 'string') {
    try {
      req.body = JSON.parse(req.rawBody) as Record<string, unknown>;
    } catch {
      throw new HttpError(400, 'INVALID_JSON', 'Malformed JSON request body');
    }
  } else if (req.rawBody && typeof req.rawBody === 'object') {
    req.body = { ...req.rawBody };
  }
  return next();
});

export const requireLogin: MiddlewareFn = namedMiddleware('requireLogin', (req, next) => {
  const auth = req.headers.authorization ?? req.headers.Authorization;
  if (!auth || !auth.startsWith('Bearer sess_')) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Valid session token is required');
  }
  // Session identity always comes from server-verified token, never req.body.patientId
  const rawId = Number(auth.replace('Bearer sess_patient_', ''));
  if (!Number.isInteger(rawId) || rawId <= 0) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Invalid patient session');
  }
  req.session = { userId: rawId };
  return next();
});

export const validateSlotBody: MiddlewareFn = namedMiddleware('validateSlotBody', (req, next) => {
  const slotId = req.body?.slotId;
  if (typeof slotId !== 'number' || !Number.isInteger(slotId) || slotId <= 0) {
    throw new HttpError(400, 'INVALID_SLOT_ID', 'slotId must be a positive integer');
  }
  return next();
});
