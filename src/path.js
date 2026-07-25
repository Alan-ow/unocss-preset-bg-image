import path from 'node:path'

const WINDOWS_ABSOLUTE_RE = /^[a-zA-Z]:[\\/]/
const INVALID_PATH_RE = /[\0?#\s]/

export function validateLogicalPath(logicalPath, extensions) {
  if (typeof logicalPath !== 'string' || !logicalPath) {
    throw new Error('Image path must be a non-empty string')
  }
  if (
    path.posix.isAbsolute(logicalPath)
    || WINDOWS_ABSOLUTE_RE.test(logicalPath)
    || logicalPath.includes('\\')
    || INVALID_PATH_RE.test(logicalPath)
  ) {
    throw new Error(`Invalid image path: ${logicalPath}`)
  }

  const segments = logicalPath.split('/')
  if (segments.some(segment => !segment || segment === '.' || segment === '..')) {
    throw new Error(`Invalid image path: ${logicalPath}`)
  }
  if (extensions.some(extension => logicalPath.toLowerCase().endsWith(extension.toLowerCase()))) {
    throw new Error(`Image path must not include an extension: ${logicalPath}`)
  }
}

export function splitLogicalPath(logicalPath) {
  const slashIndex = logicalPath.lastIndexOf('/')
  if (slashIndex === -1) {
    return { dir: '', name: logicalPath }
  }
  return {
    dir: logicalPath.slice(0, slashIndex),
    name: logicalPath.slice(slashIndex + 1),
  }
}

export function buildRelativeImagePath(logicalPath, locale, suffix = '') {
  const { dir, name } = splitLogicalPath(logicalPath)
  return [dir, locale, `${name}${suffix}`].filter(Boolean).join('/')
}

export function resolveInside(root, relativePath) {
  const filePath = path.resolve(root, relativePath)
  const relative = path.relative(root, filePath)
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`Resolved image path is outside source.dir: ${relativePath}`)
  }
  return filePath
}

export function joinUrl(prefix, relativePath) {
  return `${prefix.replace(/\/+$/, '')}/${relativePath.replace(/^\/+/, '')}`
}
