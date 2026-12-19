"""Geometry and replay checks shared by the L04 and L05 browser suites."""
from http.server import SimpleHTTPRequestHandler


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def bounds(page):
    problems = page.locator('.drawing').evaluate("""s => {
      const area = s.getBoundingClientRect()
      const items = [...s.querySelectorAll('[data-label], [data-art], [data-tile], [data-share], [data-tick], [data-ticket], [data-envelope], [data-outcome]')]
      const boxes = items.map(t => t.getBoundingClientRect())
      const issues = []
      if (document.documentElement.scrollWidth > innerWidth || document.querySelector('main').scrollWidth > innerWidth)
        issues.push('page overflow')
      for (const [i,a] of boxes.entries()) {
        if (a.left < area.left-1 || a.right > area.right+1 || a.top < area.top-1 ||
            a.bottom > area.bottom+1) issues.push(['clipped', i, a, area])
        for (const b of boxes.slice(i+1)) {
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
            issues.push(['overlap', items[i].textContent, a, b])
        }
      }
      for (const b of document.querySelectorAll('.stage button, .guide button')) {
        if (b.offsetWidth && (b.scrollWidth > b.clientWidth+1 || b.getBoundingClientRect().height < 24))
          issues.push(['button', b.outerHTML.slice(0,100)])
      }
      return issues
    }""")
    assert not problems, (page.url, page.viewport_size, problems)


def sample(page):
    cdp = page.context.new_cdp_session(page)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    try:
        return page.evaluate("""async () => {
          const longFrames = []
          const observer = new PerformanceObserver(list =>
              longFrames.push(...list.getEntries().map(e => Math.round(e.duration))))
          observer.observe({type:'long-animation-frame'})
          const start = performance.now()
          document.querySelector('[aria-label="Replay"]').click()
          await new Promise(resolve => setTimeout(resolve, 1200))
          observer.disconnect()
          return {cpuSlowdown: 4, durationMs: Math.round(performance.now()-start),
            longAnimationFramesMs: longFrames}
        }""")
    finally:
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
        cdp.detach()
