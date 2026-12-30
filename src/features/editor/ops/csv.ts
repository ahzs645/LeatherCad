/** Fields may be quoted, with commas, line ends and doubled quotes in them. */
export function csvRows(text: string): string[][] {
  const rows: string[][] = [[]]
  let field = ''
  let isQuoted = false
  const separator = /^[^\n",]*;/.test(text) ? ';' : /^[^\n",]*\t/.test(text) ? '\t' : ','
  const end = () => { rows[rows.length - 1].push(field.trim()); field = '' }
  for (let at = 0; at < text.length; at += 1) {
    const letter = text[at]
    if (isQuoted) {
      if (letter !== '"') field += letter
      else if (text[at + 1] === '"') { field += '"'; at += 1 } else isQuoted = false
    } else if (letter === '"') isQuoted = true
    else if (letter === separator) end()
    else if (letter === '\n') { end(); rows.push([]) } else if (letter !== '\r') field += letter
  }
  end()
  return rows.filter((row) => row.some(Boolean))
}
