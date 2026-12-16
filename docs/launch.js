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

// The launch links stay ordinary links, even if the site is opened offline.
// The preview only changes for hover and keyboard users.
const scenes = [...document.querySelectorAll('.scenes img')]
for (const link of document.querySelectorAll('[data-scene]')) {
  function preview() {
    scenes.forEach((image, index) => { image.hidden = index !== Number(link.dataset.scene) })
  }
  link.addEventListener('mouseenter', preview)
  link.addEventListener('focus', preview)
}

// Replace the hero in place after an explicit request. Nothing preloads
// the films, and both links can still open an MP4 without JavaScript.
const hero = document.querySelector('.hero')
const player = hero.querySelector('.player')
const video = player.querySelector('video')
const title = player.querySelector('#film-title')
const back = player.querySelector('#back')
const error = player.querySelector('.error')
const landing = [...hero.querySelectorAll('.mast, .foreground')]
let source
function closeFilm() {
  if (player.hidden) return
  video.pause()
  video.replaceChildren()
  video.removeAttribute('src')
  video.load()
  player.hidden = true
  error.hidden = true
  landing.forEach(el => { el.inert = false })
  source.focus({preventScroll:true})
}
function showError() {
  if (!player.hidden && video.hasAttribute('src')) error.hidden = false
}
for (const link of document.querySelectorAll('[data-film]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.button > 0) return
    if (!video.canPlayType('video/mp4')) return
    event.preventDefault()
    source = link
    title.textContent = link.dataset.film
    error.querySelector('a').href = link.href
    landing.forEach(el => { el.inert = true })
    player.hidden = false
    hero.scrollIntoView({block:'start'})
    back.focus({preventScroll:true})
    video.poster = link.querySelector('img').src
    video.replaceChildren()
    if (link.href.endsWith('walkthrough.mp4')) {
      const cc = document.createElement('track')
      cc.kind = 'captions'
      cc.label = 'English'
      cc.srclang = 'en'
      cc.src = './media/walkthrough.vtt'
      video.append(cc)
    }
    video.src = link.href
    video.play()?.catch(e => {
      if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') showError()
    })
  })
}
video.addEventListener('error', showError)
back.addEventListener('click', closeFilm)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !document.fullscreenElement && !video.webkitDisplayingFullscreen) closeFilm()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) video.pause()
})
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && !player.hidden) video.pause()
  }).observe(hero)
}
