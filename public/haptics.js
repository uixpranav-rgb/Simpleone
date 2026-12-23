// A small buzz on touch screens when something is pressed, on the landing page and the project pages.
// The car wash demo has its own, tied to the peel.
(function () {
  if (!matchMedia('(pointer: coarse)').matches) return
  // First match wins. Numbers are milliseconds: buzz, pause, buzz...
  var feels = [
    ['[data-theme-switch]', [14, 70, 9, 90, 5]], // fades out as the ink spreads
    ['.hero h1 button, .hero__ink', [6, 60, 10]], // a new thought
    ['a, button', 8],
  ]
  // iPhone browsers have no vibration, but their own switch gives a tick when a finger flips it.
  var iphone = !navigator.vibrate && 'switch' in HTMLInputElement.prototype
  function makeSwitch(css) {
    var input = document.createElement('input')
    input.type = 'checkbox'
    input.setAttribute('switch', '')
    input.setAttribute('aria-hidden', 'true')
    input.tabIndex = -1
    input.style.cssText = 'position:absolute;margin:0;opacity:0;' + css // keep its native look: without it there is no tick
    return input
  }

  // From iOS 26.5 only a real tap on the switch counts, so an invisible one lies over each button and top menu link.
  // Not over the drawing, the project cards or other links: holding a switch blocks scrolling and the long-press menu.
  if (iphone) {
    var cover = function () {
      document.querySelectorAll('button, .topbar nav a, .bar nav a').forEach(function (host) {
        if (host.querySelector('[switch]')) return
        host.style.position = 'relative'
        host.append(makeSwitch('inset:0;z-index:1;width:100%;height:100%;cursor:pointer;-webkit-tap-highlight-color:transparent'))
      })
    }
    cover()
    new MutationObserver(cover).observe(document.documentElement, { childList: true, subtree: true }) // the landing page draws itself later
  }

  var spare // everything else on an iPhone: flipped by script, which ticks up to iOS 26.4 and does nothing after
  document.addEventListener('click', function (e) {
    var host, feel = feels.find(function (f) { return (host = e.target.closest(f[0])) })
    if (!feel) return
    if (navigator.vibrate) return navigator.vibrate(feel[1])
    if (!iphone) return
    if (e.target.matches('[switch]')) { // already ticked. A button hears this tap as its own, a link has to be told
      if (host.matches('a')) { e.stopPropagation(); host.click() }
    } else if (!host.querySelector('[switch]')) {
      if (!spare) {
        spare = document.createElement('label')
        spare.style.cssText = 'position:fixed;left:-10px;top:0;width:1px;height:1px;opacity:0;pointer-events:none'
        spare.append(makeSwitch(''))
        document.body.append(spare)
      }
      spare.click()
    }
  }, true)
})()
