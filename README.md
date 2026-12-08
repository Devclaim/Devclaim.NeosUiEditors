# Devclaim.NeosUiEditors

Inspector editors for the Neos UI, one plugin (`Resources/Public/JavaScript/Plugin.js`) loaded with the Neos UI.
Node types use them by name; the values are plain arrays and strings, so any package can store and read them.

| Editor | Value |
| --- | --- |
| `Devclaim.NeosUiEditors/Inspector/Editors/OccurrenceEditor` | Start and end (or duration) of a date and its repetition (RFC 5545): `startDate`, `endDate` or `duration`, `recurrenceRule` (`RRULE:…`), `recurrenceDateTimes` (`RDATE:…`), `exceptionDateTimes` (`EXDATE:…`); dates as `Ymd\THis` |
| `Devclaim.NeosUiEditors/Inspector/Editors/NumberEditor` | A whole number: minus and plus around the value, arrow keys (Shift: ×10); options `min`, `max`, `step`, `unit`, `placeholder`; a value beyond the range becomes the nearest limit, a decimal is rounded |
| `Devclaim.NeosUiEditors/Inspector/Editors/ColorEditor` | A color of its own, `#rrggbb`, or `null`: a swatch with the hex value, a picker with suggested colors |

```yaml
properties:
    schedule:
        type: array
        ui:
            inspector:
                editor: 'Devclaim.NeosUiEditors/Inspector/Editors/OccurrenceEditor'
    limit:
        type: integer
        ui:
            inspector:
                editor: 'Devclaim.NeosUiEditors/Inspector/Editors/NumberEditor'
                editorOptions:
                    min: 1
                    max: 24
    color:
        type: string
        ui:
            inspector:
                editor: 'Devclaim.NeosUiEditors/Inspector/Editors/ColorEditor'
```

The texts are in `Resources/Private/Translations/{de,en}/` (`OccurrenceEditor.xlf`, `NumberEditor.xlf`).

## Outside of the Neos UI

The OccurrenceEditor also runs in other apps of the backend (e.g. the forms of Devclaim.NeosModeration): the same
editor and value, as an ES module with its own React, `Resources/Public/JavaScript/Standalone/OccurrenceEditor.js`
(`Neos.Ui/standalone`). The date picker of the Neos UI is replaced there by the date inputs of the browser; the texts
come from the XLF files. It renders into a shadow root of its own, so the styles of the page around it (e.g. those of
a backend module for inputs and buttons) do not reach it.

```js
const { mount } = await import('/_Resources/Static/Packages/Devclaim.NeosUiEditors/JavaScript/Standalone/OccurrenceEditor.js')
const editor = mount(element, { value, onChange, language: 'de', styleTarget }) // styleTarget: where its styles go
editor.update(value)
editor.unmount()
```

So does the rich-text editor of the inline editing: CKEditor 5 (the major version of the Neos UI, `licenseKey: 'GPL'`),
`Resources/Public/JavaScript/Standalone/RichTextEditor.js`, configured from the `ui.inline.editorOptions` of a property
(`formatting`: strong, em, underline, sub, sup, h1–h6, ul, ol, a, removeFormat; `linking`: targetBlank, relNofollow;
`placeholder`), with the toolbar of CKEditor above the text instead of the one of the Neos UI. Its value is the markup.
CKEditor needs the selection of the document: its element must not be inside a shadow root. Its styles go into the
head of the page, its link balloon to the end of the body.

```js
const { mount } = await import('/_Resources/Static/Packages/Devclaim.NeosUiEditors/JavaScript/Standalone/RichTextEditor.js')
const editor = mount(element, { value, onChange, language: 'de', options: editorOptions })
```

## Development

The editors are a yarn project (`package.json`, workspaces in `Neos.Ui/*`); the occurrence editor is taken from
`Sitegeist.GroundhogDay` (GPL-3.0-or-later). The built plugin is committed. After a change:

```bash
ddev exec -d /var/www/html/DistributionPackages/Devclaim.NeosUiEditors "yarn install && yarn build"
```
