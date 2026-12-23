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
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-theme-switch]')) return
    function swap() {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
      try { localStorage.setItem('theme', root.dataset.theme) } catch (e) { /* storage is blocked: the choice lasts until the page closes */ }
    }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) swap()
    else document.startViewTransition(swap)
  })
})()
