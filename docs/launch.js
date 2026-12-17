// The native range handles keyboard, touch and pointer input. Keep the
// moving border and the image clip on the same pixel even after a resize.
const frame = document.querySelector('.split')
const slider = frame.querySelector('input')
const labels = frame.querySelectorAll('.counts span')
function compare() {
  const percent = slider.valueAsNumber
  frame.style.setProperty('--at', percent + '%')
  slider.setAttribute('aria-valuetext', percent + '% without a pump, ' + (100 - percent) + '% with a pump')
  const width = frame.clientWidth
  labels[0].style.visibility = width * percent / 100 < labels[0].offsetWidth + 18 ? 'hidden' : ''
  labels[1].style.visibility = width * (100 - percent) / 100 < labels[1].offsetWidth + 18 ? 'hidden' : ''
}
slider.addEventListener('input', compare)
window.addEventListener('resize', compare)
document.fonts?.ready.then(compare)
compare()

// Keep ordinary MP4 links as a fallback. Shared #watch/... links open a
// paused player. Only an explicit click starts sound or downloads a film.
const hero = document.querySelector('.hero')
const player = hero.querySelector('.player')
const video = player.querySelector('video')
const title = player.querySelector('#film-title')
const back = player.querySelector('#back')
const copy = player.querySelector('#copy-link')
const copyLabel = copy.querySelector('span')
const copyField = player.querySelector('#film-link')
const error = player.querySelector('.error')
const landing = [...hero.querySelectorAll('.mast, .foreground')]
const playStory = player.querySelector('.play-story')
const storyPath = playStory.getAttribute('href')
const storyLabel = playStory.querySelector('span').textContent
const films = new Map()
let source, openedHere, resetCopy
function closeFilm() {
  if (player.hidden) return
  video.pause()
  video.replaceChildren()
  video.removeAttribute('src')
  video.removeAttribute('poster')
  video.load()
  player.hidden = true
  copyField.hidden = true
  error.hidden = true
  landing.forEach(el => { el.inert = false })
  source.removeAttribute('aria-current')
  source.focus()
  source = null
}
function goBack() {
  if (player.hidden) return
  if (openedHere) return history.back()
  // A shared URL may be the visitor's first page in this tab.
  history.replaceState(null, '', '#' + source.closest('section[id]').id)
  closeFilm()
}
function showError() {
  if (!player.hidden && video.hasAttribute('src')) error.hidden = false
}
function showFilm(link, play) {
  if (!source) openedHere = play
  source?.removeAttribute('aria-current')
  source = link
  link.setAttribute('aria-current', 'true')
  clearTimeout(resetCopy)
  copyLabel.textContent = 'Copy link'
  copyField.hidden = true
  title.textContent = link.dataset.film
  // The thumbnail and the player always take you to the same game and map.
  const mode = link.closest('.mode')?.querySelector('.play-mode')
  playStory.setAttribute('href', mode?.getAttribute('href') ?? storyPath)
  const suffix = mode ? mode.textContent.trim().slice('Play'.length) : storyLabel
  playStory.querySelector('span').textContent = suffix
  playStory.setAttribute('aria-label', 'Play' + suffix)
  error.hidden = true
  error.querySelector('a').href = link.href
  const film = link.pathname.split('/').pop().replace(/\.mp4$/, '')
  const save = player.querySelector('#download-film')
  const captions = player.querySelector('#download-cc')
  save.href = link.href
  captions.href = link.dataset.captions
  // Keep the download names compatible with the local How to Play player.
  const filename = {teaser:'Teaser',walkthrough:'Gameplay',forecast:'Forecast-Challenge',
    campaign:'30-Year-Campaign',missions:'Missions',sandbox:'Sandbox',
    dispatch:'01-Dispatch',rebuild:'02-Recovery',helene:'03-Helene'}[film] || film
  save.download = 'Tideway-' + filename + '.mp4'
  captions.download = 'Tideway-' + filename + '.vtt'
  landing.forEach(el => { el.inert = true })
  player.hidden = false
  hero.scrollIntoView({block:'start'})
  back.focus({preventScroll:true})
  video.poster = link.querySelector('img').src
  const cc = document.createElement('track')
  cc.kind = 'captions'
  cc.label = 'English'
  cc.srclang = 'en'
  cc.src = link.dataset.captions
  video.replaceChildren(cc)
  video.src = link.href
  if (play) video.play()?.catch(e => {
    if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') showError()
  })
}
for (const link of document.querySelectorAll('[data-film]')) {
  const hash = '#watch/' + link.pathname.split('/').pop().replace(/\.mp4$/, '')
  films.set(hash, link)
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.button > 0) return
    if (!video.canPlayType('video/mp4')) return
    event.preventDefault()
    if (source) history.replaceState(null, '', hash)
    else history.pushState(null, '', hash)
    showFilm(link, true)
  })
}
function followLink() {
  const link = films.get(location.hash)
  if (link) showFilm(link, false)
  else closeFilm()
}
window.addEventListener('hashchange', followLink)
followLink()
copy.addEventListener('click', async () => {
  const url = location.href
  try {
    await navigator.clipboard.writeText(url)
    if (url !== location.href) return
    copyLabel.textContent = 'Copied'
    clearTimeout(resetCopy)
    resetCopy = setTimeout(() => { copyLabel.textContent = 'Copy link' }, 2200)
  } catch {
    if (url !== location.href) return
    copyField.value = url
    copyField.hidden = false
    copyField.select()
  }
})
video.addEventListener('error', showError)
back.addEventListener('click', goBack)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !document.fullscreenElement && !video.webkitDisplayingFullscreen) goBack()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) video.pause()
})
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && !player.hidden) video.pause()
  }).observe(hero)
}
