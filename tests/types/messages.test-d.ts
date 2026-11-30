import { expectTypeOf, test } from 'vitest'
import { toChannelId } from '../../src/domain/channel-id'
import type { Page } from '../../src/domain/pagination'
import type { Media } from '../../src/media/media'
import { type MediaId, toMediaId } from '../../src/media/media-id'
import type {
  Message,
  MessageContent,
  MessageOrigin,
  MessageTemplateButtonParameter,
  MessageTemplateHeaderParameter,
} from '../../src/message/message'
import { toMessageId } from '../../src/message/message-id'
import type { MessagesResource } from '../../src/message/messages-resource'
import type {
  SendMessageParams,
  SendMessageTemplateButtonParameter,
  SendMessageTemplateHeaderParameter,
  SendMessageTemplateParams,
} from '../../src/message/send-message'
import { toTemplateMediaId } from '../../src/template/template-media-id'

test('SendMessageParams accepts text alone', () => {
  const params: SendMessageParams = {
    channel: 'chan_1',
    to: '+1',
    text: 'hi',
  }
  void params
})

test('SendMessageParams accepts template alone', () => {
  const params: SendMessageParams = {
    channel: 'chan_1',
    to: '+1',
    template: { id: 'tmpl_1', bodyParameters: ['a'] },
  }
  void params
})

test('SendMessageParams rejects text and template together — compile error', () => {
  // @ts-expect-error — text and template are mutually exclusive.
  const params: SendMessageParams = {
    channel: 'chan_1',
    to: '+1',
    text: 'hi',
    template: { id: 'tmpl_1' },
  }
  void params
})

test('SendMessageParams requires at least one of text/template', () => {
  // @ts-expect-error — neither text nor template provided.
  const params: SendMessageParams = { channel: 'chan_1', to: '+1' }
  void params
})

test('MessageContent is exhaustively discriminated by type', () => {
  function describe(content: MessageContent): string {
    switch (content.type) {
      case 'text':
        return content.body
      case 'image':
        return content.media_id
      case 'document':
        return content.media_id
      case 'audio':
        return content.media_id
      case 'video':
        return content.media_id
      case 'sticker':
        return content.media_id
      case 'location':
        return `${content.latitude},${content.longitude}`
      case 'reaction':
        return content.emoji
      case 'template':
        return content.template_id
      case 'unsupported':
        return 'unsupported'
      default: {
        const exhaustiveCheck: never = content
        return exhaustiveCheck
      }
    }
  }
  void describe
})

test('retrieve()/markRead() require a MessageId, not a raw string or ChannelId', () => {
  const resource = {} as MessagesResource
  const messageId = toMessageId('msg_01J8XA1B2C3D4E5F6G7H8J9K0M')
  const channelId = toChannelId('chan_01J8XA1B2C3D4E5F6G7H8J9K0M')

  void resource.retrieve(messageId)
  void resource.markRead(messageId)

  // @ts-expect-error — a raw string is not a MessageId.
  void resource.retrieve('msg_01J8XA1B2C3D4E5F6G7H8J9K0M')
  // @ts-expect-error — a ChannelId must not be assignable to a MessageId.
  void resource.retrieve(channelId)
})

test('list() returns an AsyncIterable<Message> with a page() escape hatch', () => {
  const resource = {} as MessagesResource
  const list = resource.list()

  expectTypeOf(list).toMatchTypeOf<AsyncIterable<Message>>()
  expectTypeOf(list.page).toEqualTypeOf<() => Promise<Page<Message>>>()
})

test('Message.id is branded as MessageId, not a raw string', () => {
  expectTypeOf<Message['id']>().not.toEqualTypeOf<string>()
})

test('Message.content is nullable and narrows to MessageContent after a guard', () => {
  expectTypeOf<Message['content']>().toEqualTypeOf<MessageContent | null>()

  function body(message: Message): string | undefined {
    // @ts-expect-error — content may be null, so `.type` needs a guard first.
    void message.content.type

    if (message.content?.type === 'text') {
      expectTypeOf(message.content).toEqualTypeOf<
        Extract<MessageContent, { type: 'text' }>
      >()
      return message.content.body
    }
    return undefined
  }
  void body
})

test('Message.contentRedactedAt is string | null', () => {
  expectTypeOf<Message['contentRedactedAt']>().toEqualTypeOf<string | null>()
})

test("Message['origin'] is 'api' | 'business_app' | null", () => {
  expectTypeOf<Message['origin']>().toEqualTypeOf<
    'api' | 'business_app' | null
  >()
  expectTypeOf<Message['origin']>().toEqualTypeOf<MessageOrigin | null>()
})

test("Message['failureCode'] is a plain string | null, not a union the API does not publish", () => {
  expectTypeOf<Message['failureCode']>().toEqualTypeOf<string | null>()
})

const MEDIA_ID = toMediaId('med_01J8XA1B2C3D4E5F6G7H8J9K0M')

test('a template send takes headerParameter and buttonParameters', () => {
  const text: SendMessageTemplateParams = {
    id: 'tmpl_1',
    bodyParameters: ['Ana'],
    headerParameter: { text: 'A-10' },
    buttonParameters: [{ index: 1, text: 'abc123' }],
  }
  const image: SendMessageTemplateHeaderParameter = { mediaId: MEDIA_ID }
  const document: SendMessageTemplateHeaderParameter = {
    mediaId: MEDIA_ID,
    filename: 'invoice.pdf',
  }
  void [text, image, document]

  expectTypeOf<
    SendMessageTemplateButtonParameter['index']
  >().toEqualTypeOf<number>()
})

test('the media of a header is a MediaId from media.upload(), never a TemplateMediaId', () => {
  expectTypeOf<
    NonNullable<SendMessageTemplateHeaderParameter['mediaId']>
  >().toEqualTypeOf<MediaId>()

  function headerFor(media: Media): SendMessageTemplateHeaderParameter {
    return { mediaId: media.id }
  }

  const templateMedia: SendMessageTemplateHeaderParameter = {
    // @ts-expect-error — a TemplateMediaId from `templates.uploadMedia()` is only the review sample.
    mediaId: toTemplateMediaId('tmedia_01J8XA1B2C3D4E5F6G7H8J9K0M'),
  }
  const loose: SendMessageTemplateHeaderParameter = {
    // @ts-expect-error — a plain string is not a MediaId.
    mediaId: 'med_01J8XA1B2C3D4E5F6G7H8J9K0M',
  }
  void [headerFor, templateMedia, loose]
})

test('headerParameter is either a text or a file, never both nor neither', () => {
  const both = { text: 'A-10', mediaId: MEDIA_ID }
  const named = { text: 'A-10', filename: 'invoice.pdf' }
  // @ts-expect-error — a header takes a value or a file, not both.
  const mixed: SendMessageTemplateHeaderParameter = both
  // @ts-expect-error — a file name goes with a file.
  const textWithName: SendMessageTemplateHeaderParameter = named
  // @ts-expect-error — one of `text` and `mediaId` is needed.
  const empty: SendMessageTemplateHeaderParameter = {}
  const nameAlone = { filename: 'invoice.pdf' }
  // @ts-expect-error — a file name alone is not a header.
  const onlyName: SendMessageTemplateHeaderParameter = nameAlone
  const snakeCase: SendMessageTemplateHeaderParameter = {
    // @ts-expect-error — the input is camelCase: `mediaId`, not `media_id`.
    media_id: MEDIA_ID,
  }
  void [mixed, textWithName, empty, onlyName, snakeCase]
})

test('a button parameter needs its index and its text', () => {
  // @ts-expect-error — `index` says which button.
  const noIndex: SendMessageTemplateButtonParameter = { text: 'a' }
  // @ts-expect-error — `text` is the value of the variable.
  const noText: SendMessageTemplateButtonParameter = { index: 0 }
  void [noIndex, noText]
})

test('a text send takes no template parameters', () => {
  const params: SendMessageParams = {
    channel: 'chan_1',
    to: '+1',
    text: 'hi',
    // @ts-expect-error — they belong inside `template`.
    headerParameter: { text: 'A-10' },
  }
  void params
})

test('template content read back carries the parameters in the API names', () => {
  type TemplateContent = Extract<MessageContent, { type: 'template' }>

  expectTypeOf<TemplateContent['header_parameter']>().toEqualTypeOf<
    MessageTemplateHeaderParameter | undefined
  >()
  expectTypeOf<TemplateContent['button_parameters']>().toEqualTypeOf<
    readonly MessageTemplateButtonParameter[] | undefined
  >()

  function read(content: TemplateContent) {
    expectTypeOf(content.header_parameter?.text).toEqualTypeOf<
      string | undefined
    >()
    expectTypeOf(content.header_parameter?.media_id).toEqualTypeOf<
      string | undefined
    >()
    expectTypeOf(content.header_parameter?.filename).toEqualTypeOf<
      string | undefined
    >()
    expectTypeOf(content.button_parameters?.[0]?.index).toEqualTypeOf<
      number | undefined
    >()
    // @ts-expect-error — a template that takes no header value has no key.
    void content.header_parameter.text
  }
  void read
})
