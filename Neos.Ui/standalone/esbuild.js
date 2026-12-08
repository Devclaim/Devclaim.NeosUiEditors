const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');
const isWatch = process.argv.includes('--watch');

/**
 * The editors without the Neos UI (README "Outside of the Neos UI"): ES modules with their own React, for other apps
 * of the backend (e.g. the form of the moderation app). The date picker of the Neos UI is replaced by the date inputs
 * of the browser (src/DateInput.tsx); the texts come from the XLF files (virtual module "translations"). The rich-text
 * editor is CKEditor 5, the engine of the inline editing of the Neos UI (the same major version).
 */
const TRANSLATIONS = path.resolve(__dirname, '../../Resources/Private/Translations');

/** {language: {source: {id: text}}} of all XLF files */
function readTranslations() {
	const result = {};
	for (const language of fs.readdirSync(TRANSLATIONS)) {
		result[language] = {};
		for (const file of fs.readdirSync(path.join(TRANSLATIONS, language))) {
			if (!file.endsWith('.xlf')) continue;
			const xml = fs.readFileSync(path.join(TRANSLATIONS, language, file), 'utf8');
			const units = {};
			for (const match of xml.matchAll(/<trans-unit[^>]*\sid="([^"]+)"[^>]*>([\s\S]*?)<\/trans-unit>/g)) {
				const target = /<target[^>]*>([\s\S]*?)<\/target>/.exec(match[2]);
				const source = /<source[^>]*>([\s\S]*?)<\/source>/.exec(match[2]);
				const text = (target ?? source)?.[1] ?? '';
				units[match[1]] = text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
			}
			result[language][file.replace(/\.xlf$/, '')] = units;
		}
	}
	return result;
}

const translationsPlugin = {
	name: 'translations',
	setup(build) {
		build.onResolve({ filter: /^virtual:translations$/ }, () => ({ path: 'translations', namespace: 'translations' }));
		build.onLoad({ filter: /.*/, namespace: 'translations' }, () => ({
			contents: JSON.stringify(readTranslations()),
			loader: 'json',
			watchFiles: fs.readdirSync(TRANSLATIONS).flatMap((language) =>
				fs.readdirSync(path.join(TRANSLATIONS, language)).map((file) => path.join(TRANSLATIONS, language, file))
			),
		}));
	},
};

/** @type {import("esbuild").BuildOptions} */
const options = {
	logLevel: 'info',
	bundle: true,
	minify: true,
	format: 'esm',
	legalComments: 'linked',
	target: 'es2020',
	entryPoints: { OccurrenceEditor: './src/occurrenceEditor.tsx', RichTextEditor: './src/richTextEditor.ts' },
	// the styles of the rich-text editor as text: it puts them into the page itself
	loader: { '.css': 'text' },
	outdir: '../../Resources/Public/JavaScript/Standalone',
	alias: { '@neos-project/react-ui-components': path.resolve(__dirname, 'src/reactUiComponents.ts') },
	define: { 'process.env.NODE_ENV': '"production"' },
	plugins: [translationsPlugin],
};

if (isWatch) {
	esbuild.context(options).then((ctx) => ctx.watch());
} else {
	esbuild.build(options).catch(() => process.exit(1));
}
