import type { MessageId } from './message-id'

/**
 * Where a message sits in its (monotonic, never-regressing) delivery
 * lifecycle: `accepted` → `sent` → `delivered` → `read`, with `failed`
 * reachable from any non-terminal state.
 */
export type MessageStatus =
  | 'accepted'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'failed'

/**
 * Who put an outbound message on the wire: `api` is a message dispatched
 * through Routa (billed); `business_app` is one the business sent from the
 * WhatsApp Business app on a line in coexistence — Routa did not dispatch
 * it and does not bill it. `null` for an inbound message.
 */
export type MessageOrigin = 'api' | 'business_app'

/**
 * What was sent for a template's header: the value of its variable, or the file
 * of a media header (its id, never a URL).
 */
export type MessageTemplateHeaderParameter =
  | {
      readonly text: string
      readonly media_id?: never
      readonly filename?: never
    }
  | {
      /** The id of a `Media`. */
      readonly media_id: string
      /** The file name sent with a document header. */
      readonly filename?: string
      readonly text?: never
    }

/** The value sent for the variable of one URL button of a template. */
export interface MessageTemplateButtonParameter {
  /** The button's position in the template's `components.buttons`, from 0. */
  readonly index: number
  readonly text: string
}

/**
 * Every shape a message's `content` can take. This union is deliberately
 * wider than what `messages.send()` accepts — it also covers content types
 * that only ever arrive on an inbound or historical message (media,
 * location, reaction) and the `unsupported` fallback for content this SDK
 * does not yet model, so reading a message never throws just because its
 * content type isn't sendable yet.
 */
export type MessageContent =
  | { readonly type: 'text'; readonly body: string }
  | {
      readonly type: 'image'
      readonly media_id: string
      readonly caption?: string
    }
  | {
      readonly type: 'document'
      readonly media_id: string
      readonly filename?: string
      readonly caption?: string
    }
  | { readonly type: 'audio'; readonly media_id: string }
  | {
      readonly type: 'video'
      readonly media_id: string
      readonly caption?: string
    }
  | { readonly type: 'sticker'; readonly media_id: string }
  | {
      readonly type: 'location'
      readonly latitude: number
      readonly longitude: number
      readonly name?: string
      readonly address?: string
    }
  | {
      readonly type: 'reaction'
      readonly target_message_id: string
      readonly emoji: string
    }
  | {
      readonly type: 'template'
      readonly template_id: string
      readonly body_parameters: readonly string[]
      /** Absent when the template's header takes nothing. */
      readonly header_parameter?: MessageTemplateHeaderParameter
      /** Absent when the template takes none. */
      readonly button_parameters?: readonly MessageTemplateButtonParameter[]
    }
  | { readonly type: 'unsupported' }

/** A message sent or received through a Routa channel. */
export interface Message {
  readonly id: MessageId
  readonly channel: string
  readonly direction: 'outbound' | 'inbound'
  /** `null` for an inbound message. */
  readonly origin: MessageOrigin | null
  readonly from: string
  readonly to: string
  /**
   * `null` once the content was removed by the retention period of the
   * project's plan; the rest of the message (ids, status, timestamps,
   * addresses, `metadata`) is kept. `contentRedactedAt` says when.
   */
  readonly content: MessageContent | null
  readonly status: MessageStatus
  /**
   * Why the message failed — non-`null` only when `status` is `failed`. The
   * set of codes is Routa's own and closed, but the API publishes it as a
   * plain `string`, so this is not narrowed to a union: compare against the
   * codes you handle and treat any other value as "failed, reason unknown".
   * Among them, `media_unavailable` means a file the message names was removed
   * before it could be sent, and `provider_payment_issue` that WhatsApp refuses
   * to send because of how the account pays it, which only its owner can fix.
   */
  readonly failureCode: string | null
  readonly metadata: Record<string, string>
  /** ISO 8601 — always present, set the moment Routa accepts the message. */
  readonly acceptedAt: string
  readonly sentAt: string | null
  readonly deliveredAt: string | null
  readonly readAt: string | null
  readonly failedAt: string | null
  /**
   * ISO 8601 moment the content was removed by plan retention. `null` while
   * the message still has its content.
   */
  readonly contentRedactedAt: string | null
  /**
   * `true` when this call reused an `Idempotency-Key` from an earlier
   * attempt and got back that attempt's original result instead of creating
   * a new message — useful for metrics, never for business logic, since the
   * message itself is identical either way. Always `false` outside of
   * `messages.send()`, where replay does not apply.
   */
  readonly _replayed: boolean
}
