/**
 * Vollendete Lebensjahre an einem Tag.
 *
 * @param birthDate ISO-Datum `YYYY-MM-DD`.
 * @param today     Stichtag.
 * @returns `null` bei ungültigem Datum oder einem Geburtstag in der Zukunft.
 */
export function ageOn(birthDate: string, today: Date): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate)
  if (!match) return null
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  let age = today.getFullYear() - year
  const beforeBirthday =
    today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)
  if (beforeBirthday) age -= 1
  return age >= 0 ? age : null
}
