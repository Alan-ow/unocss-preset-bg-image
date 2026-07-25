export function numberVariants(name, count, start = 0) {
  return Array.from({ length: count }, (_, index) => `${name}${start + index}`)
}

export function suffixVariants(name, suffixes) {
  return suffixes.map(suffix => `${name}-${suffix}`)
}

export function createImageSafelist({ utility = 'bgi', mode, names }) {
  if (!['bgi', 'bgn'].includes(utility)) {
    throw new Error('utility must be "bgi" or "bgn"')
  }
  if (mode && !['cover', 'contain', 'auto'].includes(mode)) {
    throw new Error('mode must be "cover", "contain", or "auto"')
  }
  if (!Array.isArray(names)) {
    throw new Error('names must be an array')
  }

  const prefix = [utility, mode].filter(Boolean).join('-')
  return names.map(name => name.includes('/')
    ? `${prefix}-[${name}]`
    : `${prefix}-${name}`)
}
