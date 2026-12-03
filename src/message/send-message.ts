import type { MediaId } from '../media/media-id'

/**
 * What a send puts in a template's header: `text` for a text header with a
 * variable, or the file of a media header. A union, so mixing the two, or a
 * `filename` without a file, does not compile.
 */
export type SendMessageTemplateHeaderParameter =
  | {
      /**
       * The value of the text header's `{{1}}`. Not empty or only spaces, and
       * with no line break, no tab and at most 4 consecutive spaces: WhatsApp
       * refuses those.
       */
      readonly text: string
      readonly mediaId?: never
      readonly filename?: never
    }
  | {
      /**
       * The `id` of a `Media` from `media.upload()`, of a type the header's
       * format takes: `image/jpeg` or `image/png`, `video/mp4`, or
       * `application/pdf`. A `TemplateMediaId` from `templates.uploadMedia()`
       * is only the sample WhatsApp reviews and does not compile here. A file
       * received from a contact is refused.
       */
      readonly mediaId: MediaId
      /** The file name the recipient sees. **Only for a document header**; the API refuses it on an image or video one. */
      readonly filename?: string
      readonly text?: never
    }

/** The value of the variable of one URL button of a template. */
export interface SendMessageTemplateButtonParameter {
  /**
   * The button's position in the template's `components.buttons`, from 0.
   * **Every** button counts, whatever its kind.
   */
  readonly index: number
  /**
   * What replaces `{{1}}` in the button's URL — that value alone. It is added
   * to the URL exactly as sent, so percent-encode it first (once): a space, a
   * line break, an accented letter, an emoji or any other character outside
   * visible ASCII is refused. The SDK does not encode it. Not empty.
   */
  readonly text: string
}

/**
 * Positional template send parameters — mirrors `template` in the real
 * `POST /v1/messages` body. A send carries exactly what its template takes, on
 * every send: a missing parameter and a surplus one are both refused (`422`
 * `content_rejected`). The SDK checks only the shape. The values are stored in
 * the message's `content` and carried by `message.*` events and webhooks.
 */
export interface SendMessageTemplateParams {
  readonly id: string
  /**
   * Positional values for the `{{n}}` placeholders of the template's body, the
   * first for `{{1}}`. **Required when the body has a variable**, one per
   * variable. A value holds no line break, no tab and at most 4 consecutive
   * spaces.
   */
  readonly bodyParameters?: readonly string[]
  /**
   * **Required when the template's text header has a variable** (`{ text }`)
   * **or its header is media** (`{ mediaId }`). Leave it out otherwise.
   */
  readonly headerParameter?: SendMessageTemplateHeaderParameter
  /**
   * **Required when a URL button of the template has a variable**: exactly one
   * item for each of those buttons, and none for any other button.
   */
  readonly buttonParameters?: readonly SendMessageTemplateButtonParameter[]
}

/**
 * Parameters accepted by `messages.send()`. `text` and `template` are
 * mutually exclusive at the type level — providing both is a compile error,
 * matching the real `POST /v1/messages` body (`{ channel, to, text?,
 * template?, metadata? }`), which supports only these two content shapes
 * today.
 */
export type SendMessageParams = {
  readonly channel: string
  /**
   * Recipient address in E.164 format, e.g. `+5581999999999`. The leading `+` is optional — `5581999999999` is accepted too.
   * The `from` of an inbound message works as it came, including a Brazilian mobile without its ninth digit (`558192311225`).
   */
  readonly to: string
  readonly metadata?: Record<string, string>
  /** Reused across every retry of this call instead of letting the SDK generate one. */
  readonly idempotencyKey?: string
} & (
  | { readonly text: string; readonly template?: never }
  | { readonly template: SendMessageTemplateParams; readonly text?: never }
)

interface SendMessageRequestHeaderParameter {
  text?: string
  media_id?: string
  filename?: string
}

interface SendMessageRequestTemplate {
  id: string
  body_parameters?: string[]
  header_parameter?: SendMessageRequestHeaderParameter
  button_parameters?: SendMessageTemplateButtonParameter[]
}

interface SendMessageRequestBody {
  channel: string
  to: string
  text?: string
  template?: SendMessageRequestTemplate
  metadata?: Record<string, string>
}

/**
 * Every field given is sent, even in a combination the types rule out: the API
 * refuses it, where choosing one here would drop the rest in silence.
 */
function serializeHeaderParameter(
  parameter: SendMessageTemplateHeaderParameter
): SendMessageRequestHeaderParameter {
  return {
    ...(parameter.text !== undefined ? { text: parameter.text } : {}),
    ...(parameter.mediaId !== undefined ? { media_id: parameter.mediaId } : {}),
    ...(parameter.filename !== undefined
      ? { filename: parameter.filename }
      : {}),
  }
}

function serializeTemplate(
  template: SendMessageTemplateParams
): SendMessageRequestTemplate {
  return {
    id: template.id,
    ...(template.bodyParameters !== undefined
      ? { body_parameters: [...template.bodyParameters] }
      : {}),
    ...(template.headerParameter !== undefined
      ? {
          header_parameter: serializeHeaderParameter(template.headerParameter),
        }
      : {}),
    ...(template.buttonParameters !== undefined
      ? {
          button_parameters: template.buttonParameters.map(
            ({ index, text }) => ({ index, text })
          ),
        }
      : {}),
  }
}

/** Converts `SendMessageParams` into the real `POST /v1/messages` request body. */
export function serializeSendMessageParams(
  params: SendMessageParams
): SendMessageRequestBody {
  const body: SendMessageRequestBody = {
    channel: params.channel,
    to: params.to,
  }

  if ('text' in params) {
    body.text = params.text
  } else {
    body.template = serializeTemplate(params.template)
  }

  if (params.metadata !== undefined) {
    body.metadata = params.metadata
  }

  return body
}
