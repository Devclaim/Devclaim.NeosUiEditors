import React from 'react'
import styled from 'styled-components'
import { colors } from '@devclaim/neos-ui-editors-occurrence-editor/src/ui/controls'

/**
 * The DateInput of the Neos UI, as the editors use it, with the date inputs of the browser: a day with its time
 * (dateOnly: the day), the local time of the browser, as the Neos UI. Empty: null. Like the one of the Neos UI it has
 * a button that clears it (onChange(null): e.g. removes an exception or an additional date), unless its theme hides
 * that (closeCalendarIconBtn "hide-date-reset-button": the start of an event).
 */
type Props = {
	value?: Date
	onChange: (date: Date | null) => void
	dateOnly?: boolean
	placeholder?: string
	theme?: { closeCalendarIconBtn?: string }
	[other: string]: unknown
}

const HIDE_RESET = 'hide-date-reset-button'

const pad = (value: number) => String(value).padStart(2, '0')
const day = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const format = (date: Date | undefined, dateOnly: boolean) =>
	!date || Number.isNaN(date.getTime()) ? '' : dateOnly ? day(date) : `${day(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`

function parse(value: string, dateOnly: boolean): Date | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(value)
	if (!match) {
		return null
	}
	const [, year, month, date, hours, minutes] = match
	return new Date(Number(year), Number(month) - 1, Number(date), dateOnly ? 0 : Number(hours ?? 0), dateOnly ? 0 : Number(minutes ?? 0))
}

const Row = styled.div`
	display: flex;
	gap: 3px;
`

const Reset = styled.button`
	flex: none;
	width: 40px;
	min-height: 40px;
	margin: 0;
	padding: 0;
	border: 0;
	border-radius: 2px;
	background: ${colors.field};
	color: ${colors.text};
	font: inherit;
	font-size: 18px;
	line-height: 1;
	cursor: pointer;

	&:hover {
		background: ${colors.hover};
		color: #fff;
	}

	&:focus-visible {
		outline: 2px solid ${colors.blue};
		outline-offset: -2px;
	}
`

const Input = styled.input`
	box-sizing: border-box;
	flex: 1;
	min-width: 0;
	width: 100%;
	min-height: 40px;
	padding: 0 12px;
	border: 0;
	border-radius: 2px;
	background: ${colors.field};
	color: ${colors.text};
	font: inherit;
	font-size: 14px;
	color-scheme: dark;

	&:hover,
	&:focus {
		background: ${colors.hover};
		color: #fff;
		outline: none;
	}
`

export function DateInput({ value, onChange, dateOnly = false, placeholder, theme }: Props) {
	const text = format(value, dateOnly)
	const resettable = text !== '' && theme?.closeCalendarIconBtn !== HIDE_RESET

	return (
		<Row>
			<Input
				type={dateOnly ? 'date' : 'datetime-local'}
				value={text}
				aria-label={placeholder}
				title={placeholder}
				onChange={(event: React.ChangeEvent<HTMLInputElement>) => onChange(parse(event.target.value, dateOnly))}
			/>
			{resettable && (
				<Reset type="button" aria-label="Entfernen" title="Entfernen" onClick={() => onChange(null)}>
					×
				</Reset>
			)}
		</Row>
	)
}
