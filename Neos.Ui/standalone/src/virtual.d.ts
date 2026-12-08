declare module 'virtual:translations' {
	const translations: Record<string, Record<string, Record<string, string>>>
	export default translations
}

declare module '*.css' {
	const text: string
	export default text
}
