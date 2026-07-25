import { BACKGROUND_MODES } from './constants.js'
import { findImage, listImageDependencies, listImageLogicalPaths, readImageSize } from './image.js'
import { normalizeOptions } from './options.js'
import { buildRelativeImagePath, validateLogicalPath } from './path.js'

export { createImageSafelist, numberVariants, suffixVariants } from './safelist.js'

const MODE_RULE_RE = /^bg[in]-(cover|contain|auto)$/
const IMAGE_RULE_RE = /^(bgi|bgn)(?:-(cover|contain|auto))?-(?:\[([^\]\s<>"'=]+)\]|([^\s<>"'=]+))$/

function escapeClassSelector(rawSelector) {
  return `.${rawSelector.replace(/[^a-zA-Z0-9_-]/g, character => `\\${character}`)}`
}

function buildSelector(rawSelector) {
  if (rawSelector.startsWith('[')) {
    return rawSelector.replace(/"(\[)(.+?)(\])"/, '"\\[$2\\]"')
  }
  return escapeClassSelector(rawSelector)
}

function extractAttributifyPath(rawSelector) {
  const match = rawSelector.match(/^\[bg[in]~="\[?(.+?)\]?"\]$/)
  return match?.[1] || null
}

function serializeCss(css) {
  return Object.entries(css)
    .filter(([, value]) => value != null)
    .map(([property, value]) => `${property}:${value};`)
    .join('')
}

function buildRule(selector, css) {
  const body = serializeCss(css)
  return body ? `${selector}{${body}}` : ''
}

function normalizeCssSize(value, property) {
  if (value == null) return null
  if (typeof value === 'number' && Number.isFinite(value)) return `${value}px`
  if (typeof value === 'string' && value.trim()) return value.trim()
  throw new Error(`transformSize returned an invalid ${property}`)
}

function transformImageSize(image, options, context, warn) {
  if (!image) return null
  try {
    const size = readImageSize(image.filePath)
    if (!size) {
      warn(`Unable to read image size: ${image.filePath}`)
      return null
    }
    const transformed = options.transformSize(size, {
      ...context,
      filePath: image.filePath,
    })
    if (transformed == null) return null
    return {
      width: normalizeCssSize(transformed.width, 'width'),
      height: normalizeCssSize(transformed.height, 'height'),
    }
  } catch (error) {
    warn(`Unable to transform image size: ${image.filePath}\n${error.message}`)
    return null
  }
}

function backgroundSize(size) {
  if (!size || (!size.width && !size.height)) return null
  return `${size.width || 'auto'} ${size.height || 'auto'}`
}

function addSizeDiff(css, size, baseSize, includeBackgroundSize) {
  if (!size) return
  if (size.width !== baseSize?.width) css.width = size.width
  if (size.height !== baseSize?.height) css.height = size.height
  if (includeBackgroundSize && backgroundSize(size) !== backgroundSize(baseSize)) {
    css['background-size'] = backgroundSize(size)
  }
}

function languageScope(options, locale) {
  if (options.languages.selector) return options.languages.selector(locale)
  return `:root[${options.languages.attribute}="${locale}"]`
}

function collectImages(logicalPath, suffix, options, localized = null) {
  if (!options.languages || localized === false) {
    return [{
      locale: null,
      image: findImage(
        options.source,
        buildRelativeImagePath(logicalPath, null, suffix),
        options.extensions,
      ),
    }]
  }

  if (localized == null) {
    const defaultImage = findImage(
      options.source,
      buildRelativeImagePath(logicalPath, options.languages.defaultLocale, suffix),
      options.extensions,
    )
    const commonImage = findImage(
      options.source,
      buildRelativeImagePath(logicalPath, null, suffix),
      options.extensions,
    )
    if (!defaultImage && commonImage) {
      return [{ locale: null, image: commonImage }]
    }
  }

  return options.languages.locales.map(locale => ({
    locale,
    image: findImage(
      options.source,
      buildRelativeImagePath(logicalPath, locale, suffix),
      options.extensions,
    ),
  }))
}

function createReporter(options) {
  const warnings = new Set()
  return {
    warn(message) {
      if (warnings.has(message)) return
      warnings.add(message)
      console.warn(`[unocss-preset-bg-image] ${message}`)
    },
    debug(message) {
      if (options.debug) console.info(`[unocss-preset-bg-image] ${message}`)
    },
  }
}

function reportMissingBase(logicalPath, images, localized, options, reporter) {
  if (!localized) {
    if (!images[0].image) reporter.warn(`Image not found: ${logicalPath}`)
    return
  }

  const missing = images.filter(item => !item.image).map(item => item.locale)
  if (missing.length === options.languages.locales.length) {
    reporter.warn(`Image not found for all locales: ${logicalPath}\nMissing locales: ${missing.join(', ')}`)
    return
  }
  for (const locale of missing) {
    const fallback = locale === options.languages.defaultLocale
      ? 'No default image will be generated'
      : `Fallback: ${options.languages.defaultLocale}`
    reporter.warn(`Localized image not found: ${logicalPath}\nLocale: ${locale}\n${fallback}`)
  }
}

function reportMissingHover(logicalPath, images, hoverImages, localized, options, reporter) {
  const existingHover = hoverImages.filter(item => item.image)
  if (existingHover.length === 0) return false

  if (images.every(item => !item.image)) {
    reporter.warn(`Orphan hover image found: ${logicalPath}-hover`)
  }

  if (localized) {
    for (const item of hoverImages.filter(item => !item.image)) {
      const fallback = item.locale === options.languages.defaultLocale
        ? 'No default hover image will be generated'
        : `Fallback: ${options.languages.defaultLocale}`
      reporter.warn(`Localized hover image not found: ${logicalPath}-hover\nLocale: ${item.locale}\n${fallback}`)
    }
  }
  return true
}

function createImageRule(options, reporter) {
  return [
    IMAGE_RULE_RE,
    (match, { rawSelector }) => {
      const utility = match[1]
      const mode = match[2] || null
      const isAttributify = /^\[bg[in]~="/.test(rawSelector)
      const logicalPath = isAttributify
        ? extractAttributifyPath(rawSelector)
        : match[3] || match[4]

      if (!logicalPath || ['cover', 'contain', 'auto'].includes(logicalPath)) return

      try {
        validateLogicalPath(logicalPath, options.extensions)
      } catch (error) {
        reporter.warn(error.message)
        return
      }

      const selector = buildSelector(rawSelector)
      const images = collectImages(logicalPath, '', options)
      const localized = images[0]?.locale != null
      const hoverImages = collectImages(logicalPath, '-hover', options, localized)
      reportMissingBase(logicalPath, images, localized, options, reporter)
      const hasHover = reportMissingHover(logicalPath, images, hoverImages, localized, options, reporter)
      if (!images.some(item => item.image)) return

      const defaultLocale = localized ? options.languages.defaultLocale : null
      const defaultItem = images.find(item => item.locale === defaultLocale) || images[0]
      const defaultHoverItem = hoverImages.find(item => item.locale === defaultLocale) || hoverImages[0]
      const withSize = utility === 'bgi'
      const sizes = new Map()
      if (withSize) {
        for (const item of images) {
          sizes.set(item.locale, transformImageSize(item.image, options, {
            logicalPath,
            locale: item.locale,
            variant: 'default',
          }, reporter.warn))
        }
      }
      const defaultSize = sizes.get(defaultLocale) || null
      const defaultHoverSize = withSize && defaultHoverItem?.image
        ? transformImageSize(defaultHoverItem.image, options, {
            logicalPath,
            locale: defaultLocale,
            variant: 'hover',
          }, reporter.warn)
        : null

      const parts = []
      const commonCss = {
        ...(!localized && defaultItem?.image
          ? { 'background-image': `url("${defaultItem.image.url}")` }
          : {}),
      }
      if (withSize || mode) {
        commonCss['background-position'] = 'center'
        commonCss['background-repeat'] = 'no-repeat'
      }
      if (mode) {
        commonCss['background-size'] = BACKGROUND_MODES[mode]
      } else if (withSize && backgroundSize(defaultSize)) {
        commonCss['background-size'] = backgroundSize(defaultSize)
      }
      if (withSize) {
        commonCss.width = defaultSize?.width
        commonCss.height = defaultSize?.height
      }
      parts.push(buildRule(selector, commonCss))

      if (localized) {
        for (const item of images) {
          const image = item.image || defaultItem?.image
          if (!image) continue
          const css = { 'background-image': `url("${image.url}")` }
          if (withSize && item.image) {
            const size = sizes.get(item.locale)
            addSizeDiff(css, size, defaultSize, !mode)
          }
          parts.push(buildRule(`${languageScope(options, item.locale)} ${selector}`, css))
        }
      }

      if (hasHover && defaultHoverItem?.image) {
        const css = { 'background-image': `url("${defaultHoverItem.image.url}")` }
        if (withSize) addSizeDiff(css, defaultHoverSize, defaultSize, !mode)
        const hoverSelector = localized
          ? `${languageScope(options, defaultLocale)} ${selector}:hover`
          : `${selector}:hover`
        parts.push(buildRule(hoverSelector, css))
      }

      if (hasHover && localized) {
        for (const item of hoverImages) {
          if (item.locale === defaultLocale) continue
          const image = item.image || defaultHoverItem?.image
          if (!image) continue
          const css = { 'background-image': `url("${image.url}")` }
          if (withSize) {
            const localeSize = sizes.get(item.locale)
            if (item.image) {
              const size = transformImageSize(item.image, options, {
                logicalPath,
                locale: item.locale,
                variant: 'hover',
              }, reporter.warn)
              const hoverBaseline = {
                width: defaultHoverSize?.width !== defaultSize?.width
                  ? defaultHoverSize?.width
                  : localeSize?.width,
                height: defaultHoverSize?.height !== defaultSize?.height
                  ? defaultHoverSize?.height
                  : localeSize?.height,
              }
              addSizeDiff(css, size, hoverBaseline, !mode)
            } else {
              addSizeDiff(css, defaultHoverSize, localeSize, !mode)
            }
          }
          parts.push(buildRule(`${languageScope(options, item.locale)} ${selector}:hover`, css))
        }
      }

      reporter.debug(`${rawSelector}\nFile: ${defaultItem?.image?.filePath || 'not found'}\nURL: ${defaultItem?.image?.url || 'not found'}${defaultSize ? `\nOutput size: ${defaultSize.width} × ${defaultSize.height}` : ''}`)
      return parts.filter(Boolean).join('\n')
    },
  ]
}

function createAutocomplete(options) {
  const suggestions = listImageLogicalPaths(
    options.source.dir,
    options.extensions,
    options.languages,
  ).flatMap((logicalPath) => {
    const name = logicalPath.includes('/') ? `[${logicalPath}]` : logicalPath
    return ['bgi', 'bgn'].flatMap(utility => [
      `${utility}-${name}`,
      `${utility}-cover-${name}`,
      `${utility}-contain-${name}`,
      `${utility}-auto-${name}`,
    ])
  })

  return input => suggestions.filter(suggestion => suggestion.startsWith(input))
}

export function presetBgImage(userOptions) {
  const options = normalizeOptions(userOptions)
  const reporter = createReporter(options)

  return {
    name: 'unocss-preset-bg-image',
    configDeps: listImageDependencies(options.source.dir, options.extensions),
    autocomplete: {
      templates: [createAutocomplete(options)],
    },
    rules: [
      [
        MODE_RULE_RE,
        ([, mode], { rawSelector }) => {
          const selector = buildSelector(rawSelector)
          return buildRule(`${selector}${selector}`, {
            'background-position': 'center',
            'background-repeat': 'no-repeat',
            'background-size': BACKGROUND_MODES[mode],
          })
        },
      ],
      createImageRule(options, reporter),
    ],
  }
}
