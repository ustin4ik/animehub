const fs = require('fs')
const p =
  'C:/Users/lt_ustin4ik/.cursor/projects/d-Diplom-diplom-animeHub/agent-transcripts/a2b8732f-4c7f-4ce3-a130-291164911fce/a2b8732f-4c7f-4ce3-a130-291164911fce.jsonl'
const lines = fs.readFileSync(p, 'utf8').split('\n')

for (let i = 0; i < lines.length; i++) {
  if (!lines[i].includes('AnimeDetailsPage.jsx')) {
    continue
  }
  try {
    const o = JSON.parse(lines[i])
    for (const c of o.message?.content || []) {
      if (c.name !== 'StrReplace' || !c.input?.path?.includes('AnimeDetailsPage')) {
        continue
      }
      const text = c.input.new_string || ''
      if (
        text.includes('handleTitleRate') ||
        text.includes('reloadAnimeData') ||
        text.includes('titleUserRating') ||
        text.includes('canRate')
      ) {
        console.log('line', i + 1, 'keys', text.slice(0, 80))
        fs.appendFileSync(
          'd:/Diplom/diplom-animeHub/scripts/patch-dump.txt',
          `\n\n===== LINE ${i + 1} =====\n${text}\n`,
        )
      }
    }
  } catch {
    // skip
  }
}
