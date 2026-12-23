// A small buzz on touch screens when something is pressed, on the landing page and the project pages.
// The car wash demo has its own, tied to the peel.
(function () {
  // First match wins. Numbers are milliseconds: buzz, pause, buzz...
  var feels = [
    ['[data-theme-switch]', [14, 70, 9, 90, 5]], // fades out as the ink spreads
    ['.hero h1 button, .hero__ink', [6, 60, 10]], // a new thought
    ['a, button', 8],
  ]
  var label
  // iPhone browsers have no vibration, but flipping one of their own switches gives a tick.
  // shortcut: reported to stop working from iOS 26.5, replace it if Safari gains a real vibration feature
  function flip() {
    if (!label) {
      label = document.createElement('label')
      label.setAttribute('aria-hidden', 'true')
      label.style.cssText = 'position:fixed;left:-10px;top:0;width:1px;height:1px;opacity:0;pointer-events:none'
      label.innerHTML = '<input type="checkbox" switch tabindex="-1">'
      document.body.append(label)
    }
    label.click()
  }
  document.addEventListener('click', function (e) {
    if (!matchMedia('(pointer: coarse)').matches || !e.target.closest) return
    var feel = feels.find(function (f) { return e.target.closest(f[0]) })
    if (!feel) return
    if (navigator.vibrate) navigator.vibrate(feel[1])
    else flip()
  }, true)
})()
