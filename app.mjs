import { readFileSync } from 'node:fs'

function share(widthStart, widthEnd, start, end) {
  if (end <= start) return 0
  const width = widthEnd - widthStart
  if (Number.isFinite(width)) return (end - start) / width
  return (end / 2 - start / 2) / (widthEnd / 2 - widthStart / 2)
}

function analyze({ sourceEdges, counts, targetEdges }) {
  const validEdges = edges => Array.isArray(edges) && edges.length > 1 && edges.every((edge, i) => Number.isFinite(edge) && (!i || edge > edges[i - 1]))
  if (!validEdges(sourceEdges) || !validEdges(targetEdges) || !Array.isArray(counts) || counts.length !== sourceEdges.length - 1 || !counts.every(count => Number.isFinite(count) && count >= 0)) {
    throw Error('Provide strictly increasing finite edges and one nonnegative count per source bin')
  }
  const sourceCount = counts.reduce((sum, count) => sum + count, 0)
  if (!Number.isFinite(sourceCount)) throw Error('The total source count exceeds the numeric range')

  const result = Array(targetEdges.length - 1).fill(0)
  let source = 0, target = 0
  while (source < counts.length && target < result.length) {
    const start = Math.max(sourceEdges[source], targetEdges[target])
    const end = Math.min(sourceEdges[source + 1], targetEdges[target + 1])
    result[target] += counts[source] * share(sourceEdges[source], sourceEdges[source + 1], start, end)
    const sourceEnd = sourceEdges[source + 1], targetEnd = targetEdges[target + 1]
    if (sourceEnd <= targetEnd) source++
    if (targetEnd <= sourceEnd) target++
  }

  let belowCount = 0, aboveCount = 0
  for (let i = 0; i < counts.length; i++) {
    const start = sourceEdges[i], end = sourceEdges[i + 1]
    belowCount += counts[i] * share(start, end, start, Math.min(end, targetEdges[0]))
    aboveCount += counts[i] * share(start, end, Math.max(start, targetEdges.at(-1)), end)
  }
  const rounded = value => Number(value.toFixed(6))
  return {
    sourceCount: rounded(sourceCount),
    counts: result.map(rounded),
    outsideCount: rounded(belowCount + aboveCount),
    belowCount: rounded(belowCount),
    aboveCount: rounded(aboveCount),
  }
}

try {
  if (process.argv.length !== 3) throw new Error('Usage: node app.mjs input.json')
  console.log(JSON.stringify(analyze(JSON.parse(readFileSync(process.argv[2], 'utf8')))))
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}
