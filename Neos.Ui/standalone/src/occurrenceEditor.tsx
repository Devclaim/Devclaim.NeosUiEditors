import React from 'react'
import ReactDOM from 'react-dom'
import { StyleSheetManager } from 'styled-components'
import { NeosContext, type IGlobalRegistry } from '@devclaim/neos-ui-editors-neos-bridge'
import { OcurrenceEditor } from '@devclaim/neos-ui-editors-occurrence-editor/src/editors/OccurenceEditor'
import { OccurenceProvider } from '@devclaim/neos-ui-editors-occurrence-editor/src/context/OccurenceContext'
import type { OccurenceCommitObject, OccurenceState } from '@devclaim/neos-ui-editors-occurrence-editor/src/types'
import { toCommitObject } from '@devclaim/neos-ui-editors-occurrence-editor/src/utils/commit'
// {language: {source: {id: text}}}, from the XLF files (esbuild.js)
import translations from 'virtual:translations'

/**
 * The OccurrenceEditor of the inspector outside of the Neos UI (README "Outside of the Neos UI"): the same editor and
 * value, in an element of another app. It renders with its own React into a shadow root of its own, so the styles of
 * the page around it do not reach it; its styles go into `styleTarget` (default: an element of its own in that shadow
 * root), the texts in `language` (de, en).
 *
 *     const editor = mount(element, { value, onChange, language: 'de', styleTarget })
 *     editor.update(value); editor.unmount()
 *
 * onChange gets the value as the inspector commits it ({startDate, endDate, duration, recurrenceRule,
 * recurrenceDateTimes, exceptionDateTimes}), or null without a start.
 */
export type OccurrenceValue = OccurenceCommitObject

export type MountOptions = {
	value: OccurrenceValue | null
	onChange: (value: OccurrenceValue | null) => void
	language?: string
	styleTarget?: HTMLElement
	/** the editor options of the inspector (editorOptions of the property) */
	options?: Record<string, unknown>
}

/**
 * Outside of the Neos UI its base styles are missing: the font of the backend for buttons and inputs too, the width
 * of the field instead of the one of the inspector, number fields without the spinner of the browser
 */
const BASE_STYLES = `
.devclaim-occurrence-editor { font: 14px/1.4 'Noto Sans', system-ui, sans-serif; color: #e8e8e8; }
.devclaim-occurrence-editor button, .devclaim-occurrence-editor input { font-family: inherit; }
.devclaim-occurrence-editor > :first-child { max-width: none; margin-top: 0; }
.devclaim-occurrence-editor input[type='number'] { appearance: textfield; -moz-appearance: textfield; }
`

const NOTHING_CHANGED = { dates: false, repeat: false, ends: false, exceptions: false, extra: false }

type Dictionary = Record<string, Record<string, Record<string, string>>>

/** the translate() of the Neos i18n registry: "Package:Source:id" or the id with package and source */
function translator(language: string) {
	const dictionary = (translations as Dictionary)[language] ?? (translations as Dictionary).en ?? {}
	return {
		translate(
			id: string,
			fallback?: string,
			params: Record<string, string> = {},
			_packageKey = 'Devclaim.NeosUiEditors',
			sourceName = 'OccurrenceEditor'
		): string {
			const parts = id.split(':')
			const [source, key] = parts.length >= 3 ? [parts[1], parts.slice(2).join(':')] : [sourceName, id]
			const text = dictionary[source]?.[key] ?? fallback ?? key
			return text.replace(/\{(\w+)\}/g, (match, name: string) => params[name] ?? match)
		},
	}
}

function Editor({ value, onChange, language, options }: Required<Omit<MountOptions, 'styleTarget'>>) {
	const globalRegistry = React.useMemo(() => {
		const i18n = translator(language)
		return { get: (name: string) => (name === 'i18n' ? i18n : undefined) } as unknown as IGlobalRegistry
	}, [language])
	const commit = (occurence: OccurenceState) => onChange(toCommitObject(occurence))

	return (
		<NeosContext.Provider value={{ globalRegistry }}>
			<OccurenceProvider value={value ?? ({} as OccurenceCommitObject)} onCommit={commit}>
				<OcurrenceEditor options={options as never} changed={NOTHING_CHANGED} reset={() => undefined} />
			</OccurenceProvider>
		</NeosContext.Provider>
	)
}

export function mount(element: HTMLElement, { value, onChange, language = 'de', styleTarget, options = {} }: MountOptions) {
	let current = value
	// in a shadow root of its own: the styles of the page around it (e.g. those of the backend module for inputs and
	// buttons) do not reach it, its own stay inside
	const host = document.createElement('div')
	element.append(host)
	const shadow = host.attachShadow({ mode: 'open' })
	// the styles and the editor side by side: React owns the children of its root, the styles stay out of it
	const styles = document.createElement('div')
	const base = document.createElement('style')
	base.textContent = BASE_STYLES
	styles.append(base)
	const root = document.createElement('div')
	root.className = 'devclaim-occurrence-editor'
	shadow.append(styles, root)
	const render = () =>
		ReactDOM.render(
			<StyleSheetManager target={styleTarget ?? styles}>
				<Editor
					value={current}
					onChange={(next) => {
						current = next
						onChange(next)
					}}
					language={language}
					options={options}
				/>
			</StyleSheetManager>,
			root
		)
	render()

	return {
		/** a value from outside (e.g. the form was reset) */
		update(next: OccurrenceValue | null) {
			current = next
			render()
		},
		unmount() {
			ReactDOM.unmountComponentAtNode(root)
			host.remove()
		},
	}
}
