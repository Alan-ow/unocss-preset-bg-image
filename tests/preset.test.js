import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createGenerator, presetAttributify } from 'unocss'
import {
  createImageSafelist,
  numberVariants,
  presetBgImage,
  suffixVariants,
} from '../src/index.js'

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const fixturesDir = path.join(currentDir, 'fixtures')

async function generate(code, options = {}) {
  const generator = await createGenerator({
    presets: [
      presetAttributify(),
      presetBgImage({
        source: {
          dir: fixturesDir,
          urlPrefix: '/assets',
        },
        ...options,
      }),
    ],
  })
  return (await generator.generate(code)).css
}

test('generates bgi dimensions and computed background size', async () => {
  const css = await generate('<div class="bgi-test"></div>')

  assert.match(css, /background-image:url\("\/assets\/test\.svg"\)/)
  assert.match(css, /background-position:center/)
  assert.match(css, /background-repeat:no-repeat/)
  assert.match(css, /background-size:200px 100px/)
  assert.match(css, /width:200px/)
  assert.match(css, /height:100px/)
})

test('supports nested logical paths and background modes', async () => {
  const css = await generate('<div class="bgi-cover-[common/test]"></div>')

  assert.match(css, /\.bgi-cover-\\\[common\\\/test\\\]/)
  assert.match(css, /background-image:url\("\/assets\/common\/test\.svg"\)/)
  assert.match(css, /background-size:cover/)
  assert.doesNotMatch(css, /background-size:200px 100px/)
})

test('bgn does not read or generate image dimensions', async () => {
  const css = await generate('<div class="bgn-test"></div>')

  assert.match(css, /background-image:url\("\/assets\/test\.svg"\)/)
  assert.doesNotMatch(css, /width:200px/)
  assert.doesNotMatch(css, /height:100px/)
  assert.doesNotMatch(css, /background-size:/)
  assert.doesNotMatch(css, /background-position:/)
  assert.doesNotMatch(css, /background-repeat:/)
})

test('bgn generates positioning only when a mode is specified', async () => {
  const css = await generate('<div class="bgn-cover-test"></div>')

  assert.match(css, /background-image:url\("\/assets\/test\.svg"\)/)
  assert.match(css, /background-position:center/)
  assert.match(css, /background-repeat:no-repeat/)
  assert.match(css, /background-size:cover/)
  assert.doesNotMatch(css, /width:200px/)
  assert.doesNotMatch(css, /height:100px/)
})

test('supports attributify mode and image tokens', async () => {
  const css = await generate('<div bgi="contain common/test"></div>')

  assert.match(css, /\[bgi~="common\/test"\]/)
  assert.match(css, /background-image:url\("\/assets\/common\/test\.svg"\)/)
  assert.match(css, /\[bgi~="contain"\]\[bgi~="contain"\].*background-size:contain/)
})

test('does not treat a bare mode attribute as an image name', async () => {
  const warnings = []
  const originalWarn = console.warn
  console.warn = message => warnings.push(message)
  try {
    const css = await generate('<div bgi-cover></div>')
    assert.match(css, /background-size:cover/)
    assert.equal(warnings.length, 0)
  } finally {
    console.warn = originalWarn
  }
})

test('does not generate declarations when the image is missing', async () => {
  const warnings = []
  const originalWarn = console.warn
  console.warn = message => warnings.push(message)
  try {
    const css = await generate('<div class="bgi-missing"></div>')
    assert.equal(css, '')
    assert.match(warnings.join('\n'), /Image not found: missing/)
  } finally {
    console.warn = originalWarn
  }
})

test('generates default and localized rules with size differences', async () => {
  const warnings = []
  const originalWarn = console.warn
  console.warn = message => warnings.push(message)
  try {
    const css = await generate('<div class="bgi-[common/test]"></div>', {
      languages: {
        locales: ['en', 'ja', 'ko', 'zh-hant', 'fr'],
        defaultLocale: 'en',
      },
    })

    assert.match(css, /:root\[data-lang="en"\] \.bgi-\\\[common\\\/test\\\].*background-image:url\("\/assets\/common\/en\/test\.svg"\)/)
    assert.match(css, /:root\[data-lang="ja"\] \.bgi-\\\[common\\\/test\\\]/)
    assert.match(css, /background-image:url\("\/assets\/common\/ja\/test\.svg"\)/)
    assert.match(css, /background-size:220px 100px/)
    assert.match(css, /width:220px/)
    assert.match(css, /:root\[data-lang="ko"\].*background-size:200px 120px/)
    assert.match(css, /:root\[data-lang="ko"\].*height:120px/)
    assert.match(css, /:root\[data-lang="zh-hant"\].*background-size:220px 120px/)
    assert.match(css, /:root\[data-lang="zh-hant"\].*width:220px/)
    assert.match(css, /:root\[data-lang="zh-hant"\].*height:120px/)
    assert.match(css, /:root\[data-lang="fr"\].*background-image:url\("\/assets\/common\/en\/test\.svg"\)/)
    assert.doesNotMatch(css, /^\.bgi-\\\[common\\\/test\\\]\{[^}]*background-image/m)
    assert.match(warnings.join('\n'), /Locale: fr/)
    assert.match(warnings.join('\n'), /Fallback: en/)
  } finally {
    console.warn = originalWarn
  }
})

test('uses a common root image when multilingual mode is enabled', async () => {
  const warnings = []
  const originalWarn = console.warn
  console.warn = message => warnings.push(message)
  try {
    const css = await generate('<div class="bgi-test"></div>', {
      languages: {
        locales: ['en', 'ja'],
        defaultLocale: 'en',
      },
    })

    assert.match(css, /background-image:url\("\/assets\/test\.svg"\)/)
    assert.doesNotMatch(css, /data-lang/)
    assert.equal(warnings.length, 0)
  } finally {
    console.warn = originalWarn
  }
})

test('generates hover and localized hover dimensions', async () => {
  const css = await generate('<div class="bgi-[common/test]"></div>', {
    languages: {
      locales: ['en', 'ja'],
      defaultLocale: 'en',
    },
  })

  assert.match(css, /:root\[data-lang="en"\] \.bgi-\\\[common\\\/test\\\]:hover/)
  assert.match(css, /:root\[data-lang="en"\].*background-image:url\("\/assets\/common\/en\/test-hover\.svg"\)/)
  assert.match(css, /:root\[data-lang="ja"\] \.bgi-\\\[common\\\/test\\\]:hover/)
  assert.match(css, /background-image:url\("\/assets\/common\/ja\/test-hover\.svg"\)/)
  assert.match(css, /background-size:230px 120px/)
  assert.match(css, /width:230px/)
  assert.match(css, /height:120px/)
})

test('scopes multilingual image requests for class and attributify bgi and bgn', async () => {
  const css = await generate(`
    <div class="bgi-[common/test] bgn-[common/test]"></div>
    <div bgi="common/test" bgn="common/test"></div>
  `, {
    languages: {
      locales: ['en', 'ja'],
      defaultLocale: 'en',
    },
  })

  assert.match(css, /:root\[data-lang="en"\] \.bgi-\\\[common\\\/test\\\].*\/common\/en\/test\.svg/)
  assert.match(css, /:root\[data-lang="ja"\] \.bgn-\\\[common\\\/test\\\].*\/common\/ja\/test\.svg/)
  assert.match(css, /:root\[data-lang="en"\] \[bgi~="common\/test"\].*\/common\/en\/test\.svg/)
  assert.match(css, /:root\[data-lang="ja"\] \[bgn~="common\/test"\].*\/common\/ja\/test\.svg/)
  assert.doesNotMatch(css, /^(?:\.bgi|\.bgn|\[bgi|\[bgn)[^{]*\{[^}]*background-image/m)
})

test('applies transformSize to dimensions and background size', async () => {
  const css = await generate('<div class="bgi-test"></div>', {
    transformSize: ({ width, height }) => ({
      width: `${width / 100}rem`,
      height: `${height / 100}rem`,
    }),
  })

  assert.match(css, /background-size:2rem 1rem/)
  assert.match(css, /width:2rem/)
  assert.match(css, /height:1rem/)
})

test('warns and blocks paths outside source.dir', async () => {
  const warnings = []
  const originalWarn = console.warn
  console.warn = message => warnings.push(message)
  try {
    const css = await generate('<div class="bgi-[../test]"></div>')
    assert.equal(css, '')
    assert.match(warnings.join('\n'), /Invalid image path/)
  } finally {
    console.warn = originalWarn
  }
})

test('builds safelist values', () => {
  assert.deepEqual(numberVariants('text', 3, 2), ['text2', 'text3', 'text4'])
  assert.deepEqual(suffixVariants('btn', ['ok', 'cancel']), ['btn-ok', 'btn-cancel'])
  assert.deepEqual(
    createImageSafelist({
      utility: 'bgi',
      mode: 'cover',
      names: ['test', 'common/test'],
    }),
    ['bgi-cover-test', 'bgi-cover-[common/test]'],
  )
})

test('provides image-aware autocomplete suggestions', async () => {
  const preset = presetBgImage({
    source: {
      dir: fixturesDir,
      urlPrefix: '/assets',
    },
    languages: {
      locales: ['en', 'ja', 'ko', 'zh-hant'],
      defaultLocale: 'en',
    },
  })
  const complete = preset.autocomplete.templates[0]
  const suggestions = await complete('bgi-')

  assert.ok(suggestions.includes('bgi-test'))
  assert.ok(suggestions.includes('bgi-[common/test]'))
  assert.ok(suggestions.includes('bgi-cover-[common/test]'))
  assert.ok(suggestions.includes('bgi-contain-[common/test]'))
  assert.ok(suggestions.includes('bgi-auto-[common/test]'))
  assert.ok(!suggestions.some(item => item.includes('/en/')))
  assert.ok(!suggestions.some(item => item.includes('-hover')))
})
