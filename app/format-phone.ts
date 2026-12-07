export function formatPhone(value: string): string {
  const text = value.trim()
  if (!/^[\d ().-]*$/.test(text)) return value

  const digits = text.replace(/\D/g, '')
  const groups = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)]
  return groups.filter(Boolean).join('-')
}
