const fs = require('fs')
const path = require('path')

const transcriptPath = path.join(
  process.env.USERPROFILE || '',
  '.cursor/projects/d-Diplom-diplom-animeHub/agent-transcripts/a2b8732f-4c7f-4ce3-a130-291164911fce/a2b8732f-4c7f-4ce3-a130-291164911fce.jsonl',
)

const olderTranscript = path.join(
  process.env.USERPROFILE || '',
  '.cursor/projects/d-Diplom-diplom-animeHub/agent-transcripts/00927069-e2c9-49ed-8838-fa80b439c86b/00927069-e2c9-49ed-8838-fa80b439c86b.jsonl',
)

function collectPatches(filePath) {
  const lines = fs.readFileSync(filePath, 'utf8').split('\n')
  const patches = []
  let initial = null

  for (const line of lines) {
    if (!line.includes('AnimeDetailsPage.jsx')) {
      continue
    }
    try {
      const obj = JSON.parse(line)
      for (const c of obj.message?.content || []) {
        if (c.type !== 'tool_use') {
          continue
        }
        if (c.name === 'ApplyPatch') {
          const patch = typeof c.input === 'string' ? c.input : c.input?.patch || ''
          if (!patch.includes('AnimeDetailsPage.jsx')) {
            continue
          }
          const rows = patch.split('\n').filter((row) => row.startsWith('+') && !row.startsWith('+++'))
          const body = rows.map((row) => row.slice(1)).join('\n')
          if (body.length > (initial?.length || 0)) {
            initial = body
          }
        }
        if (c.name === 'StrReplace' && c.input?.path?.includes('AnimeDetailsPage')) {
          patches.push({ old: c.input.old_string, new: c.input.new_string })
        }
      }
    } catch {
      // skip
    }
  }

  return { initial, patches }
}

const a = collectPatches(transcriptPath)
const b = collectPatches(olderTranscript)

let content = a.initial || b.initial
if (!content) {
  console.error('No initial file')
  process.exit(1)
}

const allPatches = [...b.patches, ...a.patches]
let applied = 0
let skipped = 0

for (const { old, new: newStr } of allPatches) {
  if (!old || content.includes(old)) {
    content = content.split(old).join(newStr)
    applied += 1
  } else {
    skipped += 1
  }
}

const outPath = path.join(__dirname, '../src/components/pages/AnimeDetailsPage.jsx')
fs.writeFileSync(outPath, content, 'utf8')
console.log('chars', content.length, 'applied', applied, 'skipped', skipped)
