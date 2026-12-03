// Canvas-drawn textures, so the museum works without any image file.
import * as THREE from 'three'

const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'
const SANS = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'
const W = 512
const H = 640

function wrapText(g, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = text.split(' ')
  const lines = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (g.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else line = test
  }
  lines.push(line)
  const shown = lines.slice(0, maxLines)
  if (lines.length > maxLines) shown[maxLines - 1] += '…'
  const top = y - ((shown.length - 1) * lineHeight) / 2
  shown.forEach((l, i) => g.fillText(l, x, top + i * lineHeight))
}

// img (optional) replaces the icon with a real picture.
export function drawPoster(canvas, artwork, room, img = null) {
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, room.color)
  grad.addColorStop(1, '#0b1030')
  g.fillStyle = grad
  g.fillRect(0, 0, W, H)
  g.fillStyle = 'rgba(8,12,40,0.3)'
  g.fillRect(0, 0, W, H)
  g.textAlign = 'center'
  g.textBaseline = 'middle'

  if (img) {
    const scale = Math.max(W / img.width, 390 / img.height)
    const iw = img.width * scale
    const ih = img.height * scale
    g.drawImage(img, (W - iw) / 2, (390 - ih) / 2, iw, ih)
  } else {
    g.font = `190px ${EMOJI}`
    g.fillText(artwork.icon, W / 2, 215)
  }

  g.fillStyle = 'rgba(8,12,40,0.88)'
  g.fillRect(0, 390, W, H - 390)
  g.fillStyle = room.color
  g.font = `800 82px ${SANS}`
  g.fillText(String(artwork.year), W / 2, 448)
  g.fillStyle = '#ffffff'
  g.font = `700 36px ${SANS}`
  wrapText(g, artwork.title, W / 2, 555, W - 56, 44)

  if (artwork.kind === 'projection') {
    g.fillStyle = '#ffe066'
    g.fillRect(0, 0, W, 56)
    g.fillStyle = '#141414'
    g.font = `800 26px ${SANS}`
    g.fillText('PROJECTION · PAS ENCORE ARRIVÉ', W / 2, 29)
  }
  return canvas
}

// "Fading memory" version: the poster is downscaled then upscaled, hence blurred.
export function drawFaded(canvas, source) {
  canvas.width = W
  canvas.height = H
  const small = document.createElement('canvas')
  small.width = 14
  small.height = 18
  small.getContext('2d').drawImage(source, 0, 0, small.width, small.height)
  const g = canvas.getContext('2d')
  g.imageSmoothingEnabled = true
  g.drawImage(small, 0, 0, W, H)
  g.fillStyle = 'rgba(14,18,52,0.5)'
  g.fillRect(0, 0, W, H)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = 'rgba(255,255,255,0.92)'
  g.font = `800 200px ${SANS}`
  g.fillText('?', W / 2, 250)
  g.font = `700 34px ${SANS}`
  g.fillText('Souvenir qui s’efface…', W / 2, 470)
  g.font = `500 28px ${SANS}`
  g.fillText('Approchez pour le fixer', W / 2, 520)
  return canvas
}

export function drawSign(text, color = '#ffd24a', width = 768, height = 160) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const g = canvas.getContext('2d')
  g.fillStyle = '#111216'
  g.fillRect(0, 0, width, height)
  g.strokeStyle = color
  g.lineWidth = 10
  g.strokeRect(5, 5, width - 10, height - 10)
  g.fillStyle = '#ffffff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  let size = 64
  do {
    g.font = `700 ${size}px ${SANS},${EMOJI}`
    size -= 4
  } while (g.measureText(text).width > width - 60 && size > 20)
  g.fillText(text, width / 2, height / 2 + 2)
  return canvas
}

export function toTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

// Hand-drawn Mnémo portrait, used when a room has no host photo.
export function drawMnemoPortrait(color = '#ffd24a') {
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 600
  const g = canvas.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 0, 600)
  grad.addColorStop(0, '#2a2b31')
  grad.addColorStop(1, '#111216')
  g.fillStyle = grad
  g.fillRect(0, 0, 480, 600)
  g.strokeStyle = color
  g.fillStyle = color
  g.lineWidth = 12
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(240, 70)
  g.lineTo(240, 150)
  g.stroke()
  g.beginPath()
  g.arc(240, 66, 22, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#e8ecff'
  g.beginPath()
  g.roundRect(90, 150, 300, 250, 110)
  g.fill()
  g.beginPath()
  g.roundRect(160, 430, 160, 170, 50)
  g.fill()
  g.fillStyle = '#0b1030'
  g.beginPath()
  g.roundRect(130, 225, 220, 96, 48)
  g.fill()
  g.fillStyle = color
  for (const x of [192, 288]) {
    g.beginPath()
    g.arc(x, 273, 24, 0, Math.PI * 2)
    g.fill()
  }
  return canvas
}

export function drawNameplate(name, role, color = '#ffd24a') {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 176
  const g = canvas.getContext('2d')
  g.fillStyle = '#111216'
  g.fillRect(0, 0, 640, 176)
  g.strokeStyle = color
  g.lineWidth = 8
  g.strokeRect(4, 4, 632, 168)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#ffffff'
  let size = 60
  do {
    g.font = `800 ${size}px ${SANS}`
    size -= 4
  } while (g.measureText(name).width > 590 && size > 24)
  g.fillText(name, 320, 66)
  g.fillStyle = color
  size = 34
  do {
    g.font = `600 ${size}px ${SANS}`
    size -= 2
  } while (g.measureText(role).width > 590 && size > 16)
  g.fillText(role, 320, 128)
  return canvas
}

// Badge above the portrait, like a quest marker: "?", "!" or "✓".
export function drawMarker(symbol, background, foreground = '#17132b') {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const g = canvas.getContext('2d')
  g.fillStyle = background
  g.beginPath()
  g.arc(64, 64, 58, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#ffffff'
  g.lineWidth = 6
  g.stroke()
  g.fillStyle = foreground
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = `900 84px ${SANS}`
  g.fillText(symbol, 64, 70)
  return canvas
}
