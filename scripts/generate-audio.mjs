// Generates the guide's voice with Google Cloud Text-to-Speech.
//
//   npm run audio
//
// Writes public/audio/<key>.mp3 and public/audio/manifest.json. The site picks them up
// automatically and falls back to the browser voice without them.
//
// Auth, either:
//   A. API key restricted to "Cloud Text-to-Speech API", in .env.local (git-ignored):
//        GOOGLE_TTS_API_KEY=...
//   B. gcloud: `gcloud auth login`, then in .env.local:
//        GOOGLE_CLOUD_PROJECT=project-id
//
// The key is only used here, locally, and never ships with the site.
// Optional (.env.local): GOOGLE_TTS_VOICE=fr-FR-... to force a voice.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hashText, narrationItems, splitSentences } from '../src/data/narration.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'audio')
const manifestPath = join(outDir, 'manifest.json')
const API = 'https://texttospeech.googleapis.com'

// --- config (.env.local, then environment variables) ---
const env = { ...process.env }
const envFile = join(root, '.env.local')
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (m && !(m[1] in process.env)) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const headers = { 'Content-Type': 'application/json; charset=utf-8' }
if (env.GOOGLE_TTS_API_KEY) {
  // the key is appended to each request URL, see call()
} else if (env.GOOGLE_CLOUD_PROJECT) {
  const token = execFileSync('gcloud', ['auth', 'print-access-token'], { encoding: 'utf8' }).trim()
  headers.Authorization = `Bearer ${token}`
  headers['x-goog-user-project'] = env.GOOGLE_CLOUD_PROJECT
} else {
  console.error(
    'Aucune authentification Google trouvée.\n' +
      'Ajoute GOOGLE_TTS_API_KEY=... (ou GOOGLE_CLOUD_PROJECT=...) dans .env.local, puis relance `npm run audio`.',
  )
  process.exit(1)
}

async function call(path, body, params = {}) {
  const url = new URL(API + path)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  if (env.GOOGLE_TTS_API_KEY) url.searchParams.set('key', env.GOOGLE_TTS_API_KEY)
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error?.message || `HTTP ${res.status}`)
  return json
}

// --- voice selection: the most natural French voice available ---
const { voices = [] } = await call('/v1/voices', null, { languageCode: 'fr-FR' }).catch((e) => {
  console.error(`Google a refusé la connexion : ${e.message}`)
  console.error("Vérifie la clé, et que l'API « Cloud Text-to-Speech » est activée sur le projet.")
  process.exit(1)
})
const frenchVoices = voices.filter((v) => v.languageCodes?.includes('fr-FR'))
const french = frenchVoices.map((v) => v.name)
const PREFERENCE = [/Chirp3-HD/, /Chirp-HD/, /Studio/, /Neural2/, /Wavenet/, /Standard/]
let voice = env.GOOGLE_TTS_VOICE
if (!voice) {
  for (const pattern of PREFERENCE) {
    voice = french.find((n) => pattern.test(n))
    if (voice) break
  }
}
voice ||= 'fr-FR-Neural2-A'
console.log(`Voix du guide : ${voice}`)

// One voice per character: same family as the guide's, of the requested gender, and distinct
// across characters when Google offers several. These are stock synthetic voices,
// never an imitation of a real person.
const family = PREFERENCE.find((p) => p.test(voice)) || /./
const byGender = (g) => frenchVoices.filter((v) => family.test(v.name) && v.ssmlGender === g && v.name !== voice).map((v) => v.name)
const pools = { f: byGender('FEMALE'), m: byGender('MALE') }
function voiceFor(profile) {
  if (!profile) return voice
  const pool = pools[profile.gender] || []
  return pool.length ? pool[(profile.variant || 0) % pool.length] : voice
}

const escapeXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// With SSML marks, Google returns the exact time of each sentence (synced subtitles).
// Voices that reject them (Chirp, Studio) get plain text, and the site estimates the timings.
async function synthesize(text, name = voice, profile = null) {
  const sentences = splitSentences(text)
  const audioConfig = { audioEncoding: 'MP3' }
  const voiceConfig = { languageCode: 'fr-FR', name }
  // Character pitch and rate: some voices (Chirp) reject them, so retry without.
  if (profile) {
    const tuned = { ...audioConfig, pitch: Math.round((profile.pitch - 1) * 12), speakingRate: profile.rate }
    try {
      const r = await call('/v1/text:synthesize', { input: { text }, voice: voiceConfig, audioConfig: tuned })
      return { audio: r.audioContent }
    } catch {
      /* fall through without tuning */
    }
  }
  try {
    const ssml = `<speak>${sentences.map((s, i) => `<mark name="s${i}"/>${escapeXml(s)}`).join(' ')}</speak>`
    const r = await call('/v1beta1/text:synthesize', {
      input: { ssml },
      voice: voiceConfig,
      audioConfig,
      enableTimePointing: ['SSML_MARK'],
    })
    const marks = (r.timepoints || []).map((t) => Number(t.timeSeconds.toFixed(2)))
    return { audio: r.audioContent, marks: marks.length === sentences.length ? marks : undefined }
  } catch {
    const r = await call('/v1/text:synthesize', { input: { text }, voice: voiceConfig, audioConfig })
    return { audio: r.audioContent }
  }
}

// --- generation (only new or changed texts are redone) ---
const data = JSON.parse(readFileSync(join(root, 'src', 'data', 'museum.json'), 'utf8'))
const items = narrationItems(data)
mkdirSync(outDir, { recursive: true })
const previous = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}
const manifest = {}
let made = 0
let chars = 0

for (const { key, text, voice: profile, speaker } of items) {
  const hash = hashText(text)
  const file = `${key}.mp3`
  const old = previous[key]
  const name = voiceFor(profile)
  if (old && old.hash === hash && old.voice === name && existsSync(join(outDir, file))) {
    manifest[key] = old
    continue
  }
  process.stdout.write(`  ${key}${speaker ? ` (${speaker}, ${name})` : ''}… `)
  const { audio, marks } = await synthesize(text, name, profile)
  writeFileSync(join(outDir, file), Buffer.from(audio, 'base64'))
  manifest[key] = { src: `audio/${file}`, hash, voice: name, ...(marks ? { marks } : {}) }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 1)) // save as we go
  made++
  chars += text.length
  console.log('ok')
}

writeFileSync(manifestPath, JSON.stringify(manifest, null, 1))
console.log(`\n${made} fichier(s) généré(s) (${chars} caractères), ${items.length - made} déjà à jour.`)
console.log('Relance `npm run dev` ou `npm run build` : le site utilise maintenant la voix Google.')
