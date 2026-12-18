// Lists of the year's dates go from the next to come: the cards with a data-date ("MM-DD", or "easter+N", days
// after Easter Sunday) are put in that order among themselves, and a list with data-upcoming="N" shows only the
// next N. The pages are built in that order already (tools/seasons.py), for the day they were built.
(function () {
  function easter(year) {
    var a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
    var g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433);
    var month = Math.floor((h + l - 7 * m + 90) / 25);
    return new Date(year, month - 1, (h + l - 7 * m + 33 * month + 19) % 32);
  }

  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  function daysUntil(spec) {
    for (var year = today.getFullYear(); ; year++) {
      var day;
      if (spec.indexOf("easter") === 0) {
        day = easter(year);
        day.setDate(day.getDate() + parseInt(spec.slice(6), 10));
      } else {
        day = new Date(year, parseInt(spec.slice(0, 2), 10) - 1, parseInt(spec.slice(3), 10));
      }
      if (day >= today) return Math.round((day - today) / 86400000);
    }
  }

  var lists = [];
  document.querySelectorAll("[data-date]").forEach(function (card) {
    if (lists.indexOf(card.parentNode) < 0) lists.push(card.parentNode);
  });
  lists.forEach(function (list) {
    var cards = [].slice.call(list.children).filter(function (el) { return el.hasAttribute("data-date"); });
    var order = cards.slice().sort(function (a, b) { return daysUntil(a.dataset.date) - daysUntil(b.dataset.date); });
    var limit = parseInt(list.getAttribute("data-upcoming"), 10) || order.length;
    // Into the places the cards had, in the new order (other cards around them stay put).
    var places = cards.map(function (card) { var mark = document.createComment(""); list.replaceChild(mark, card); return mark; });
    places.forEach(function (mark, i) {
      list.replaceChild(order[i], mark);
      order[i].hidden = i >= limit;
    });
  });
})();
