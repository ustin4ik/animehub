const fs = require('fs')
const p =
  'C:/Users/lt_ustin4ik/.cursor/projects/d-Diplom-diplom-animeHub/agent-transcripts/a2b8732f-4c7f-4ce3-a130-291164911fce/a2b8732f-4c7f-4ce3-a130-291164911fce.jsonl'
const out = 'd:/Diplom/diplom-animeHub/scripts/patch-dump2.txt'
fs.writeFileSync(out, '')

const keys = [
  'formatEpisodeButtonLabel',
  'WatchPartyPanel',
  'anime-reviews-card',
  'function formatDisplayRating',
  'handleDeleteReview',
  'openReviewForm',
  'addTimelineNote',
  'watchPanelTitle',
]

for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
  if (!line.includes('AnimeDetailsPage.jsx')) {
    continue
  }
  try {
    const o = JSON.parse(line)
    for (const c of o.message?.content || []) {
      if (c.name !== 'StrReplace' || !c.input?.path?.includes('AnimeDetailsPage')) {
        continue
      }
      const text = c.input.new_string || ''
      if (keys.some((key) => text.includes(key))) {
        fs.appendFileSync(out, `\n\n===== ${keys.find((k) => text.includes(k))} =====\n${text}\n`)
      }
    }
  } catch {
    // skip
  }
}
