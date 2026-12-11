export function appPath(pathname: string, search: string, extra?: Record<string, string>) {
  const current = new URLSearchParams(search)
  const next = new URLSearchParams(extra)
  for (const key of ['mock', 'showcase']) {
    if (current.get(key) === '1') next.set(key, '1')
  }
  return pathname + (next.size ? `?${next}` : '')
}
