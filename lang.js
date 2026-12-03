// The home page has one URL per language: / (English), /es/ and /de/.
// Takes the visitor to theirs: ?lang=xx (old links), then the one chosen before, then the browser's.
// Only the English page, the default, looks at the browser, so a page in another language is never left by itself.
(function () {
  var paths = { en: "/", es: "/es/", de: "/de/" };
  var page = document.documentElement.getAttribute("lang");

  function saved() {
    try { return localStorage.getItem("lang"); } catch (e) { return null; }
  }

  function browser() {
    var langs = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < langs.length; i++) {
      var code = String(langs[i]).slice(0, 2).toLowerCase();
      if (paths[code]) return code;
    }
    return null;
  }

  var wanted = new URLSearchParams(location.search).get("lang");
  if (!paths[wanted] && page === "en") wanted = saved() || browser();
  if (paths[wanted] && wanted !== page) {
    location.replace(paths[wanted] + location.hash);
    return;
  }

  // A language picked with the links is kept for the next visit (here and on the privacy policy).
  document.addEventListener("click", function (e) {
    var link = e.target.closest("a[data-set]");
    if (!link) return;
    try { localStorage.setItem("lang", link.getAttribute("data-set")); } catch (err) {}
  });
})();
