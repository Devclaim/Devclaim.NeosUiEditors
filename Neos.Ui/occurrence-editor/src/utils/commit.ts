import { OccurenceCommitObject, OccurenceState } from '../types'
import {
	formatICalDate,
	formatICalDuration,
	serializeExdatesToString,
	serializeRdatesToString,
} from './iCalDateHelpers'

/**
 * The value an occurrence is stored as (the property of a node, a submission), or null without a start: the inspector
 * (index.tsx) and the standalone editor (standalone/) commit the same
 */
export function toCommitObject(occurence: OccurenceState): OccurenceCommitObject | null {
	if (!occurence.startDate) {
		return null
	}

	return {
		startDate: formatICalDate(occurence.startDate),
		endDate: occurence.endDate ? formatICalDate(occurence.endDate) : null,
		recurrenceRule: occurence.recurrenceRule?.toString() ?? null,
		recurrenceDateTimes: serializeRdatesToString(occurence.recurrenceDateTimes),
		exceptionDateTimes: serializeExdatesToString(occurence.exceptionDateTimes),
		duration:
			occurence.durationCount && occurence.durationUnit
				? formatICalDuration(occurence.durationCount, occurence.durationUnit)
				: null,
	}
}
