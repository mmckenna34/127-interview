export function formatPhone(value: string): string {
  const text = value.trim()
  if (!/^\+?[\d ().-]*$/.test(text)) return value

  const digits = text.replace(/\D/g, '')
  const hasPlus = text.startsWith('+')
  const hasCountryCode = digits.startsWith('1')
  if (hasPlus && !hasCountryCode) return value

  const number = hasCountryCode ? digits.slice(1) : digits
  const groups = [number.slice(0, 3), number.slice(3, 6), number.slice(6)]
  const formatted = groups.filter(Boolean).join('-')
  const prefix = hasCountryCode ? (hasPlus ? '+1' : '1') : ''

  return [prefix, formatted].filter(Boolean).join(' ')
}
