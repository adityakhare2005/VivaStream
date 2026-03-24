/**
 * Generates team ID in format: {COURSE_CODE}-{SEMESTER_ROMAN}-T{NUMBER}-{YEAR}
 * Example: FS-VI-T156-2026
 */
export function generateTeamId(
  courseCode: string,
  semester: string,
  teamNumber: number,
  year: string
): string {
  const paddedNum = String(teamNumber).padStart(3, '0')
  return `${courseCode.toUpperCase()}-${semester.toUpperCase()}-T${paddedNum}-${year}`
}

export function toRomanNumeral(num: number): string {
  const map: [number, string][] = [
    [8, 'VIII'], [7, 'VII'], [6, 'VI'], [5, 'V'],
    [4, 'IV'], [3, 'III'], [2, 'II'], [1, 'I'],
  ]
  for (const [val, roman] of map) {
    if (num >= val) return roman
  }
  return String(num)
}

export function parseTeamId(teamId: string) {
  const parts = teamId.split('-')
  if (parts.length !== 4) return null
  return {
    courseCode: parts[0],
    semester: parts[1],
    teamNumber: parseInt(parts[2].replace('T', '')),
    year: parts[3],
  }
}
