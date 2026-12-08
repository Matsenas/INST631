"""Build the site root (index.html) from the problem profiles page, the start of the flow.

The copy keeps every asset path working through a <base> tag. A small script keeps
links back to the problem profiles page (and in-page anchors) on the root URL.
Run from the repo root after changing 80000hours-original/80000hours.org/problem-profiles/index.html.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "80000hours-original/80000hours.org/problem-profiles/index.html"
BASE = "80000hours-original/80000hours.org/problem-profiles/"

STAY_ON_ROOT = """<script data-cfasync="false" id="root-links">
(function () {
  var listPage = new URL('index.html', document.baseURI).pathname;
  var listDir = listPage.replace(/index\\.html$/, '');
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    var url = new URL(a.href);
    if (url.origin !== location.origin || (url.pathname !== listPage && url.pathname !== listDir)) return;
    e.preventDefault();
    var id = decodeURIComponent(url.hash.slice(1));
    var el = id && document.getElementById(id);
    if (el) {
      el.scrollIntoView();
      if (el.tabIndex >= 0 || el.hasAttribute('tabindex')) el.focus();
      history.replaceState(null, '', location.pathname + location.search + url.hash);
    } else if (!url.hash) {
      location.href = location.pathname + location.search;
    }
  });
})();
</script>"""

html = SRC.read_text(encoding="utf-8")
head = re.search(r"<head[^>]*>", html)
html = html[: head.end()] + f'<base href="{BASE}">' + STAY_ON_ROOT + html[head.end():]
(ROOT / "index.html").write_text(html, encoding="utf-8")
print("wrote", ROOT / "index.html")
