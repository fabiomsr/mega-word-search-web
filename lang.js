// Every page has one URL per language, named in its <link rel="alternate" hreflang="…"> tags.
// Takes the visitor to theirs: ?lang=xx (old links) on any page; on the home page (/, English, the default)
// also the language chosen before, then the browser's. Other pages are never left by themselves:
// someone who searched in English and landed on an English page stays there.
(function () {
  var page = document.documentElement.getAttribute("lang");

  function alternate(lang) {
    if (!lang || !/^[a-z]{2}$/.test(lang)) return null;
    var link = document.querySelector('link[rel="alternate"][hreflang="' + lang + '"]');
    return link ? new URL(link.href).pathname : null;
  }

  function saved() {
    try { return localStorage.getItem("lang"); } catch (e) { return null; }
  }

  function browser() {
    var langs = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < langs.length; i++) {
      var code = String(langs[i]).slice(0, 2).toLowerCase();
      if (alternate(code)) return code;
    }
    return null;
  }

  var wanted = new URLSearchParams(location.search).get("lang");
  var home = location.pathname === "/" || location.pathname === "/index.html";
  if (!alternate(wanted) && home) wanted = saved() || browser();
  var target = wanted !== page && alternate(wanted);
  if (target) {
    location.replace(target + location.hash);
    return;
  }

  // A language picked with the links is kept for the next visit (here and on the privacy policy).
  document.addEventListener("click", function (e) {
    var link = e.target.closest("a[data-set]");
    if (!link) return;
    try { localStorage.setItem("lang", link.getAttribute("data-set")); } catch (err) {}
  });
})();
