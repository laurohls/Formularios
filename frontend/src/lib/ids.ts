export function createId(prefix = 'Field'): string {
  const token = Math.random().toString(36).slice(2, 9)
  return `${prefix}_${token}`
}

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40)
}
