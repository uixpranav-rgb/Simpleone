// Light and dark, shared by the landing page and the project pages. It loads before the page is drawn, so dark never flashes white.
(function () {
  var root = document.documentElement
  function saved() { try { return localStorage.getItem('theme') } catch (e) { return null } }
  function apply() {
    var t = saved()
    if (t !== 'dark' && t !== 'light') t = root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    root.dataset.theme = t
  }
  apply()
  addEventListener('pageshow', apply) // back to a page the browser kept in memory
  addEventListener('storage', apply) // changed in another tab

  var ink = new Image(), running = null
  ink.src = '/ink.webp' // the shape the new colours arrive in (theme.css), fetched early so it is ready on the first press
  function swap() {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
    try { localStorage.setItem('theme', root.dataset.theme) } catch (e) { /* storage is blocked: the choice lasts until the page closes */ }
  }
  document.addEventListener('click', function (e) {
    // While the ink spreads the browser sends every press to the page itself: finish at once, then pass the press on.
    if (running && e.target === root) {
      running.finished.then(function () { var hit = document.elementFromPoint(e.clientX, e.clientY); hit = hit && hit.closest('a, button'); if (hit) hit.click() })
      return running.skipTransition()
    }
    var button = e.target.closest('[data-theme-switch]')
    if (!button) return
    if (!document.startViewTransition || !ink.naturalWidth || matchMedia('(prefers-reduced-motion: reduce)').matches) return swap()
    var at = button.getBoundingClientRect(), x = at.x + at.width / 2, y = at.y + at.height / 2
    root.style.setProperty('--switch-x', x + 'px')
    root.style.setProperty('--switch-y', y + 'px')
    // the blot is solid for a sixth of its width each way, so six times the farthest corner covers everything
    root.style.setProperty('--ink-size', 6 * Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 'px')
    var mine = running = document.startViewTransition(swap)
    mine.finished.finally(function () { if (running === mine) running = null })
  })
})()
