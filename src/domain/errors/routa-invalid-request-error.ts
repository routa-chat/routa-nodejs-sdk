import { RoutaApiError, type RoutaApiErrorDetails } from './routa-api-error'

export interface RoutaInvalidRequestErrorDetails extends RoutaApiErrorDetails {
  readonly param: string | undefined
}

/**
 * The request itself was rejected — invalid input, a referenced resource
 * that does not exist, or a scope the API key does not have. `param`, when
 * the server named one, is the specific request field the rejection is
 * about, in the API's own names (`variable_examples.0`, not
 * `variableExamples`). A `code` of `request_invalid` is a request without the
 * documented shape: a field missing or of the wrong type.
 */
export class RoutaInvalidRequestError extends RoutaApiError {
  readonly param: string | undefined

  constructor(message: string, details: RoutaInvalidRequestErrorDetails) {
    super(message, details)
    this.name = 'RoutaInvalidRequestError'
    this.param = details.param
  }
}
