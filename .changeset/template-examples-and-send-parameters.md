---
'@routa-chat/sdk': minor
---

Template variable examples, and header and button parameters on a template send.

**Why upgrade**

The API now requires an example for every variable of a template. Earlier versions of the SDK have no field for it and drop one passed anyway, so `templates.submit()` for a template with a variable is refused with `422 template_variables_invalid`.

**What is new**

- `templates.submit()`: `variableExamples` (one per body variable, the first for `{{1}}`), and `example` on a text header and on a URL button — only the value that replaces `{{1}}`. A media header, a `quick_reply` and a `phone_number` button do not accept it.
- `messages.send()`, inside `template`: `headerParameter` (`{ text }`, or `{ mediaId, filename? }` with a `MediaId` from `media.upload()`; `filename` is only for a document header) and `buttonParameters` (`{ index, text }[]`, where `index` counts every button from 0 and `text` must already be percent-encoded).
- Reading: `header_parameter` and `button_parameters` on a message's template content; `example` on `template.variables`, on a text header and on a URL button. `message.*` and `template.*` events carry the same fields in `data`.
- Newly exported types: `SendMessageTemplateHeaderParameter`, `SendMessageTemplateButtonParameter`, `MessageTemplateHeaderParameter` and `MessageTemplateButtonParameter`.
- Documented: `language` is WhatsApp's code (`pt_BR`), not a BCP-47 tag; the `request_invalid` error code; and the message failure codes `media_unavailable` and `provider_payment_issue`.

Examples and send values are stored by Routa and carried by events and webhooks: put no personal data and no real token in an example.

**Migrating**

```ts
await routa.templates.submit({
  channel: 'chan_...',
  name: 'order_shipped',
  language: 'en_US',
  category: 'utility',
  bodyText: 'Your order {{1}} shipped.',
  variableExamples: ['A-10'],
})
```
