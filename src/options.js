import path from 'node:path'
import { DEFAULT_EXTENSIONS } from './constants.js'

const LOCALE_RE = /^[a-zA-Z0-9_-]+$/

function normalizeLanguages(languages) {
  if (!languages) return false
  if (!Array.isArray(languages.locales) || languages.locales.length === 0) {
    throw new Error('languages.locales must be a non-empty array')
  }
  if (!languages.defaultLocale) {
    throw new Error('languages.defaultLocale is required when languages are enabled')
  }

  const locales = [...new Set(languages.locales)]
  if (locales.length !== languages.locales.length) {
    throw new Error('languages.locales must not contain duplicates')
  }
  if (!locales.includes(languages.defaultLocale)) {
    throw new Error('languages.defaultLocale must be included in languages.locales')
  }
  if (locales.some(locale => !LOCALE_RE.test(locale))) {
    throw new Error('Locale names may only contain letters, numbers, hyphens, and underscores')
  }
  if (languages.selector != null && typeof languages.selector !== 'function') {
    throw new Error('languages.selector must be a function')
  }

  return {
    locales,
    defaultLocale: languages.defaultLocale,
    attribute: languages.attribute || 'data-lang',
    selector: languages.selector,
  }
}

export function normalizeOptions(options) {
  if (!options?.source?.dir || !options?.source?.urlPrefix) {
    throw new Error('source.dir and source.urlPrefix are required')
  }
  if (options.transformSize != null && typeof options.transformSize !== 'function') {
    throw new Error('transformSize must be a function')
  }

  const extensions = options.extensions?.length
    ? options.extensions.map(extension => extension.startsWith('.') ? extension : `.${extension}`)
    : DEFAULT_EXTENSIONS

  return {
    source: {
      dir: path.resolve(process.cwd(), options.source.dir),
      urlPrefix: options.source.urlPrefix,
    },
    extensions,
    languages: normalizeLanguages(options.languages),
    transformSize: options.transformSize || (({ width, height }) => ({
      width: `${width}px`,
      height: `${height}px`,
    })),
    debug: options.debug === true,
  }
}
