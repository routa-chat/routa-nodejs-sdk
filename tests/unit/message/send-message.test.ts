import { describe, expect, it } from 'vitest'
import { toMediaId } from '../../../src/media/media-id'
import {
  type SendMessageTemplateParams,
  serializeSendMessageParams,
} from '../../../src/message/send-message'

// The wire shapes below follow the `template` object of the API's route for
// `POST /v1/messages`.

const BASE = { channel: 'chan_1', to: '+5581999999999' } as const
const MEDIA_ID = toMediaId('med_01J8XA1B2C3D4E5F6G7H8J9K0M')

function serializeTemplate(template: SendMessageTemplateParams) {
  return serializeSendMessageParams({ ...BASE, template }).template
}

describe('serializeSendMessageParams() — template without the new parameters', () => {
  it('produces exactly the body it always did', () => {
    expect(
      serializeTemplate({ id: 'tmpl_1', bodyParameters: ['Ana'] })
    ).toStrictEqual({ id: 'tmpl_1', body_parameters: ['Ana'] })
    expect(serializeTemplate({ id: 'tmpl_1' })).toStrictEqual({ id: 'tmpl_1' })
  })
})

describe('serializeSendMessageParams() — header parameter', () => {
  it('sends a text value as header_parameter.text', () => {
    expect(
      serializeTemplate({ id: 'tmpl_1', headerParameter: { text: 'A-10' } })
    ).toStrictEqual({ id: 'tmpl_1', header_parameter: { text: 'A-10' } })
  })

  it('renames mediaId to media_id', () => {
    expect(
      serializeTemplate({
        id: 'tmpl_1',
        headerParameter: { mediaId: MEDIA_ID },
      })
    ).toStrictEqual({
      id: 'tmpl_1',
      header_parameter: { media_id: MEDIA_ID },
    })
  })

  it('sends the file name of a document header', () => {
    expect(
      serializeTemplate({
        id: 'tmpl_1',
        headerParameter: { mediaId: MEDIA_ID, filename: 'invoice.pdf' },
      })
    ).toStrictEqual({
      id: 'tmpl_1',
      header_parameter: { media_id: MEDIA_ID, filename: 'invoice.pdf' },
    })
  })

  it('forwards every field it was given, so the API judges a wrong combination', () => {
    const mixed = {
      text: 'A-10',
      mediaId: MEDIA_ID,
    } as unknown as NonNullable<SendMessageTemplateParams['headerParameter']>

    expect(
      serializeTemplate({ id: 'tmpl_1', headerParameter: mixed })
    ).toStrictEqual({
      id: 'tmpl_1',
      header_parameter: { text: 'A-10', media_id: MEDIA_ID },
    })
  })
})

describe('serializeSendMessageParams() — button parameters', () => {
  it('sends them as button_parameters, with the index given', () => {
    expect(
      serializeTemplate({
        id: 'tmpl_1',
        buttonParameters: [
          { index: 2, text: 'b' },
          { index: 1, text: 'a%20b' },
        ],
      })
    ).toStrictEqual({
      id: 'tmpl_1',
      button_parameters: [
        { index: 2, text: 'b' },
        { index: 1, text: 'a%20b' },
      ],
    })
  })

  it('does not encode or trim a value', () => {
    const template = serializeTemplate({
      id: 'tmpl_1',
      headerParameter: { text: ' a\nb ' },
      buttonParameters: [{ index: 0, text: 'a b&c=%20' }],
    })

    expect(template?.header_parameter).toStrictEqual({ text: ' a\nb ' })
    expect(template?.button_parameters).toStrictEqual([
      { index: 0, text: 'a b&c=%20' },
    ])
  })

  it('forwards an empty list', () => {
    expect(
      serializeTemplate({ id: 'tmpl_1', buttonParameters: [] })
    ).toStrictEqual({ id: 'tmpl_1', button_parameters: [] })
  })

  it('sends every parameter of a template together', () => {
    expect(
      serializeTemplate({
        id: 'tmpl_1',
        bodyParameters: ['Ana'],
        headerParameter: { text: 'A-10' },
        buttonParameters: [{ index: 0, text: 'abc' }],
      })
    ).toStrictEqual({
      id: 'tmpl_1',
      body_parameters: ['Ana'],
      header_parameter: { text: 'A-10' },
      button_parameters: [{ index: 0, text: 'abc' }],
    })
  })
})
