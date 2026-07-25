import type { Preset } from 'unocss'

export interface ImageSource {
  /**
   * 图片在本地文件系统中的入口目录，用于查找图片和读取原始宽高。
   * 相对路径以 `process.cwd()` 为基准解析，也可以传入绝对路径。
   */
  dir: string

  /**
   * 生成 CSS `url()` 时使用的浏览器访问路径前缀。
   * @example '/assets'
   */
  urlPrefix: string
}

export interface ImageSize {
  /** 图片原始宽度，单位为像素。 */
  width: number

  /** 图片原始高度，单位为像素。 */
  height: number
}

export interface TransformedImageSize {
  /** 转换后的宽度；数字会直接作为 CSS 值输出。 */
  width?: string | number

  /** 转换后的高度；数字会直接作为 CSS 值输出。 */
  height?: string | number
}

export interface TransformSizeContext {
  /** 工具类中使用的图片逻辑路径，不包含扩展名。 */
  logicalPath: string

  /** 当前图片的本地绝对路径。 */
  filePath: string

  /** 当前语言；未开启多语言时为 `null`。 */
  locale: string | null

  /** 当前处理的是基础图片还是 `-hover` 图片。 */
  variant: 'default' | 'hover'
}

export interface LanguageOptions {
  /**
   * 需要读取的语言列表。
   * 图片目录遵循 `{dir}/{locale}/{name}.{ext}`。
   */
  locales: string[]

  /**
   * 默认语言，必须包含在 `locales` 中。
   * 默认语言生成基础规则，其他语言只生成差异规则。
   */
  defaultLocale: string

  /**
   * 标识当前语言的 HTML 属性名。
   * @default 'data-lang'
   */
  attribute?: string

  /**
   * 自定义语言作用域选择器。配置后优先于 `attribute`。
   * @example locale => `:root[data-lang="${locale}"]`
   */
  selector?: (locale: string) => string
}

export interface PresetBgImageOptions {
  /**
   * 图片来源配置。`dir` 用于读取本地文件，`urlPrefix` 用于生成 CSS URL。
   */
  source: ImageSource

  /**
   * 图片扩展名的查找顺序，排在前面的格式优先匹配。
   * 扩展名可以带或不带 `.`。
   * @default ['.png', '.jpg', '.jpeg', '.svg', '.webp']
   */
  extensions?: string[]

  /**
   * 多语言图片配置。省略或设为 `false` 时不启用多语言目录。
   * @default false
   */
  languages?: false | LanguageOptions

  /**
   * 将图片原始像素宽高转换为需要输出的 CSS 尺寸。
   * 默认返回带 `px` 单位的宽高；返回 `null` 时不输出尺寸。
   */
  transformSize?: (
    size: ImageSize,
    context: TransformSizeContext,
  ) => TransformedImageSize | null

  /**
   * 是否在控制台输出图片匹配路径、URL 和转换后尺寸。
   * 缺图警告不受此选项控制。
   * @default false
   */
  debug?: boolean
}

export interface CreateImageSafelistOptions {
  /**
   * 生成 safelist 时使用的工具名称。
   * @default 'bgi'
   */
  utility?: 'bgi' | 'bgn'

  /** 可选的背景尺寸模式。 */
  mode?: 'cover' | 'contain' | 'auto'

  /** 图片逻辑路径列表，不包含扩展名。 */
  names: string[]
}

/**
 * 创建约定式背景图片 UnoCSS preset。
 */
export declare function presetBgImage(options: PresetBgImageOptions): Preset

/**
 * 生成连续编号名称。
 * @example numberVariants('text', 3, 2) // ['text2', 'text3', 'text4']
 */
export declare function numberVariants(
  name: string,
  count: number,
  start?: number,
): string[]

/**
 * 为基础名称追加一组后缀。
 * @example suffixVariants('btn', ['ok', 'cancel']) // ['btn-ok', 'btn-cancel']
 */
export declare function suffixVariants(
  name: string,
  suffixes: string[],
): string[]

/**
 * 根据图片逻辑路径生成 UnoCSS safelist。
 */
export declare function createImageSafelist(
  options: CreateImageSafelistOptions,
): string[]
