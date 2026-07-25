import fs from 'node:fs'
import { imageSize } from 'image-size'
import { joinUrl, resolveInside } from './path.js'

const sizeCache = new Map()

export function findImage(source, relativePath, extensions) {
  for (const extension of extensions) {
    const relativeWithExtension = `${relativePath}${extension}`
    const filePath = resolveInside(source.dir, relativeWithExtension)
    if (!fs.existsSync(filePath)) continue
    return {
      filePath,
      relativePath: relativeWithExtension,
      url: joinUrl(source.urlPrefix, relativeWithExtension),
    }
  }
  return null
}

export function readImageSize(filePath) {
  const stat = fs.statSync(filePath)
  const cached = sizeCache.get(filePath)
  if (cached?.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
    return cached.value
  }

  const result = imageSize(fs.readFileSync(filePath))
  const value = result.width && result.height
    ? { width: result.width, height: result.height }
    : null

  sizeCache.set(filePath, {
    mtimeMs: stat.mtimeMs,
    size: stat.size,
    value,
  })
  return value
}

export function listImageDependencies(sourceDir, extensions) {
  const dependencies = [sourceDir]

  function walk(dir) {
    if (!fs.existsSync(dir)) return
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const filePath = resolveInside(dir, entry.name)
      if (entry.isDirectory()) {
        walk(filePath)
      } else if (extensions.some(extension => entry.name.toLowerCase().endsWith(extension.toLowerCase()))) {
        dependencies.push(filePath)
      }
    }
  }

  walk(sourceDir)
  return dependencies
}

export function listImageLogicalPaths(sourceDir, extensions, languages) {
  const logicalPaths = new Set()
  const extensionSet = new Set(extensions.map(extension => extension.toLowerCase()))
  const locales = new Set(languages?.locales || [])

  function walk(dir, relativeDir = '') {
    if (!fs.existsSync(dir)) return
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const filePath = resolveInside(dir, entry.name)
      const relativePath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        walk(filePath, relativePath)
        continue
      }

      const extension = extensions.find(item => entry.name.toLowerCase().endsWith(item.toLowerCase()))
      if (!extension || !extensionSet.has(extension.toLowerCase())) continue

      const segments = relativePath.slice(0, -extension.length).split('/')
      if (segments.at(-1).endsWith('-hover')) continue
      if (segments.length > 1 && locales.has(segments.at(-2))) {
        segments.splice(-2, 1)
      }
      logicalPaths.add(segments.join('/'))
    }
  }

  walk(sourceDir)
  return [...logicalPaths].sort()
}
