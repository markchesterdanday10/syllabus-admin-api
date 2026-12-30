/** `contract.spec.ts` checks that these match the contract. */
export const API_ERROR_CODES = [
  'validation-failed',
  'invalid-credentials',
  'unauthenticated',
  'forbidden',
  'not-found',
  'conflict',
  'internal-error',
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  fieldErrors?: Record<string, string>;
}

/** Thrown anywhere while handling a request; `errorHandler` turns it into the response. */
export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message);
    this.status = status;
    this.body = body;
  }
}

export const unauthenticated = () =>
  new ApiError(401, { code: 'unauthenticated', message: 'Sign in to continue.' });

export const invalidCredentials = () =>
  new ApiError(401, { code: 'invalid-credentials', message: 'Incorrect email or password.' });

export const forbidden = () =>
  new ApiError(403, { code: 'forbidden', message: 'You do not have permission to do this.' });

export const notFound = (what: string) =>
  new ApiError(404, { code: 'not-found', message: `${what} not found.` });

/** `fieldErrors` is left out when the conflict is not about a request field, such as a delete. */
export const conflict = (message: string, fieldErrors?: Record<string, string>) =>
  new ApiError(409, { code: 'conflict', message, ...(fieldErrors && { fieldErrors }) });

export const validationFailed = (
  fieldErrors: Record<string, string>,
  message = 'Some values are not valid.',
) => new ApiError(422, { code: 'validation-failed', message, fieldErrors });

export const requestTooLarge = () =>
  new ApiError(413, { code: 'validation-failed', message: 'The request is too large.' });

export const internalError = () =>
  new ApiError(500, {
    code: 'internal-error',
    message: 'Something went wrong. Please try again.',
  });
