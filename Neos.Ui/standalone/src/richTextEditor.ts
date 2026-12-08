import {
	AutoLink,
	Bold,
	ClassicEditor,
	Essentials,
	Heading,
	type HeadingOption,
	Italic,
	Link,
	List,
	Paragraph,
	RemoveFormat,
	Subscript,
	Superscript,
	Underline,
} from 'ckeditor5'
import coreTranslations from 'ckeditor5/translations/de.js'
// the styles of CKEditor and the colours of the backend, as text (esbuild.js): put into the page once
import editorStyles from 'ckeditor5/ckeditor5.css'
import backendStyles from './richTextEditor.css'

/**
 * The rich-text editor of the Neos UI (CKEditor 5, the engine of its inline editing) outside of the Neos UI (README
 * "Outside of the Neos UI"), e.g. for the forms of the moderation app: configured like the inline editing of a
 * property, from its `ui.inline.editorOptions` (formatting: strong, em, underline, sub, sup, h1–h6, ul, ol, a,
 * removeFormat; linking: targetBlank, relNofollow; placeholder). Text is always in paragraphs. The toolbar is the one
 * of CKEditor, not the one of the Neos UI. The value is the markup CKEditor gives.
 *
 *     const editor = mount(element, { value, onChange, language: 'de', options: editorOptions })
 *     editor.update(value); editor.unmount()
 *
 * CKEditor needs the document: the element must not be inside a shadow root (the moderation app projects it there
 * through a slot). Its floating parts (the link balloon) go to the end of the body; the styles go into the head.
 */
type EditorOptions = {
	placeholder?: string
	autoparagraph?: boolean
	formatting?: Record<string, boolean>
	linking?: Record<string, boolean>
}

export type MountOptions = {
	value: string | null
	onChange: (value: string) => void
	language?: string
	options?: EditorOptions
}

const STYLE_ID = 'devclaim-neos-ui-editors-rich-text'
const HEADINGS: HeadingOption[] = [
	{ model: 'heading1', view: 'h1', title: 'Überschrift 1', class: 'ck-heading_heading1' },
	{ model: 'heading2', view: 'h2', title: 'Überschrift 2', class: 'ck-heading_heading2' },
	{ model: 'heading3', view: 'h3', title: 'Überschrift 3', class: 'ck-heading_heading3' },
	{ model: 'heading4', view: 'h4', title: 'Überschrift 4', class: 'ck-heading_heading4' },
	{ model: 'heading5', view: 'h5', title: 'Überschrift 5', class: 'ck-heading_heading5' },
	{ model: 'heading6', view: 'h6', title: 'Überschrift 6', class: 'ck-heading_heading6' },
] as HeadingOption[]

function addStyles() {
	if (!document.getElementById(STYLE_ID)) {
		const style = document.createElement('style')
		style.id = STYLE_ID
		style.textContent = editorStyles + backendStyles
		document.head.append(style)
	}
}

/** the plugins and the toolbar of the formatting the property allows, as the Neos UI builds them */
function configuration({ formatting = {}, linking = {}, placeholder }: EditorOptions, language: string) {
	const on = (name: string) => formatting[name] === true
	const plugins = [Essentials, Paragraph]
	const toolbar: string[] = []
	const headings = HEADINGS.filter((heading) => on(heading.view as string))
	if (headings.length > 0) {
		plugins.push(Heading)
		toolbar.push('heading', '|')
	}
	const inline: [string, string, unknown][] = [
		['strong', 'bold', Bold],
		['em', 'italic', Italic],
		['underline', 'underline', Underline],
		['sub', 'subscript', Subscript],
		['sup', 'superscript', Superscript],
	]
	for (const [name, button, plugin] of inline) {
		if (on(name)) {
			plugins.push(plugin as typeof Bold)
			toolbar.push(button)
		}
	}
	if (on('ul') || on('ol')) {
		plugins.push(List)
		toolbar.push('|', ...(on('ul') ? ['bulletedList'] : []), ...(on('ol') ? ['numberedList'] : []))
	}
	if (on('a')) {
		plugins.push(Link, AutoLink)
		toolbar.push('|', 'link')
	}
	if (on('removeFormat')) {
		plugins.push(RemoveFormat)
		toolbar.push('|', 'removeFormat')
	}
	// a link of the web, as the Neos UI offers it: in a new tab, without passing on reputation
	const decorators: Record<string, unknown> = {}
	if (linking.targetBlank) {
		decorators.openInNewTab = { mode: 'manual', label: 'In neuem Tab öffnen', attributes: { target: '_blank', rel: 'noopener' } }
	}
	if (linking.relNofollow) {
		decorators.nofollow = { mode: 'manual', label: 'Nofollow', attributes: { rel: 'nofollow' } }
	}

	return {
		licenseKey: 'GPL',
		plugins,
		toolbar: { items: toolbar, shouldNotGroupWhenFull: false },
		heading: headings.length > 0
			? { options: [{ model: 'paragraph', title: 'Absatz', class: 'ck-heading_paragraph' }, ...headings] }
			: undefined,
		link: { defaultProtocol: 'https://', allowedProtocols: ['https?'], decorators },
		placeholder,
		language,
		translations: language === 'de' ? [coreTranslations] : [],
	}
}

type Mounted = { update(next: string | null): void; unmount(): void }

/** CKEditor on its element, the value in and out */
function run(
	create: (configuration: never) => Promise<ClassicEditor>,
	{ value, onChange, language = 'de', options = {} }: MountOptions,
	cleanUp: () => void
): Mounted {
	addStyles()
	let editor: ClassicEditor | null = null
	let current = value ?? ''
	let destroyed = false
	create(configuration(options, language) as never)
		.then((created) => {
			if (destroyed) {
				void created.destroy()
				return
			}
			editor = created
			created.setData(current)
			created.model.document.on('change:data', () => {
				current = created.getData()
				onChange(current)
			})
		})
		.catch((error: unknown) => console.error('[Devclaim.NeosUiEditors.RichTextEditor]', error))

	return {
		/** a value from outside (e.g. the form was reset); not the one it gave */
		update(next) {
			if ((next ?? '') !== current) {
				current = next ?? ''
				editor?.setData(current)
			}
		},
		unmount() {
			destroyed = true
			void editor?.destroy()
			cleanUp()
		},
	}
}

/** a field of its own in the element, with the toolbar above the text */
export function mount(element: HTMLElement, options: MountOptions): Mounted {
	const host = document.createElement('div')
	host.className = 'devclaim-rich-text'
	const area = document.createElement('div')
	host.append(area)
	element.append(host)

	return run((configuration) => ClassicEditor.create(area, configuration), options, () => host.remove())
}
