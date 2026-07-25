# unocss-preset-bg-image

Convention-based background image preset for UnoCSS 66.

## Installation

```bash
pnpm add -D github:<owner>/unocss-preset-bg-image#v0.1.0
```

The consuming project must install UnoCSS 66.

## Configuration

```js
import { defineConfig, presetAttributify, presetWind3 } from 'unocss'
import { presetBgImage } from 'unocss-preset-bg-image'

export default defineConfig({
  presets: [
    presetWind3(),
    presetAttributify(),
    presetBgImage({
      source: {
        dir: 'src/assets',
        urlPrefix: '/assets',
      },
    }),
  ],
})
```

`source.dir` is resolved from `process.cwd()`. `source.urlPrefix` is written to the generated CSS.

## Utilities

`bgi` generates the background image, element dimensions, and computed background size:

```html
<div class="bgi-logo"></div>
<div class="bgi-[common/logo]"></div>
<div bgi="common/logo"></div>
```

`bgn` without a mode only generates `background-image`. It leaves dimensions, position, repeat, and background size to the caller:

```html
<div class="bgn-cover-page"></div>
<div bgn="cover page"></div>
```

Both utilities support `cover`, `contain`, and `auto`:

```html
<div class="bgi-cover-logo"></div>
<div class="bgi-contain-[common/logo]"></div>
<div class="bgi-auto-logo"></div>
```

Logical image paths must not include file extensions. The default lookup order is:

```text
.png
.jpg
.jpeg
.svg
.webp
```

## Size conversion

The default output uses pixels. `transformSize` can convert both dimensions:

```js
presetBgImage({
  source: {
    dir: 'src/assets',
    urlPrefix: '/assets',
  },
  transformSize: ({ width, height }) => ({
    width: `${width / 100}rem`,
    height: `${height / 100}rem`,
  }),
})
```

## Languages

Language images use `{dir}/{locale}/{name}.{ext}`:

```text
assets/en/logo.png
assets/ja/logo.png
assets/common/en/logo.png
assets/common/ja/logo.png
```

```js
presetBgImage({
  source: {
    dir: 'src/assets',
    urlPrefix: '/assets',
  },
  languages: {
    locales: ['en', 'ja'],
    defaultLocale: 'en',
    attribute: 'data-lang',
  },
})
```

Every locale, including the default locale, uses a `:root[data-lang="<locale>"]` rule. Before the language attribute is set, localized images are not requested. Missing locale images explicitly fall back to the default image under that locale selector. A custom selector can replace the attribute selector:

Localized and common images can coexist. If the default-locale image exists, the utility uses locale directories. If it does not exist but a root image exists, the utility treats that image as common and does not generate locale overrides or missing-locale warnings.

## Editor autocomplete

The preset scans `source.dir` and provides image-aware suggestions to the UnoCSS VS Code extension. Typing `bgi-` or `bgn-` suggests existing logical image paths and the `cover`, `contain`, and `auto` variants. Locale directories and `-hover` suffixes are removed from suggestions.

```js
languages: {
  locales: ['en', 'ja'],
  defaultLocale: 'en',
  selector: locale => `body.lang-${locale}`,
}
```

## Hover images

The preset automatically detects `-hover`:

```text
assets/en/logo.png
assets/en/logo-hover.png
```

If at least one configured locale has a hover image, missing hover images for other locales produce warnings.

## Safelist helpers

```js
import {
  createImageSafelist,
  numberVariants,
} from 'unocss-preset-bg-image'

export default defineConfig({
  safelist: createImageSafelist({
    utility: 'bgi',
    names: numberVariants('text-memory', 5, 2),
  }),
})
```

## Debugging

Set `debug: true` to print resolved files, URLs, and output dimensions. Missing referenced images and unreadable `bgi` dimensions always produce deduplicated warnings.
