// The buttons of a printable word search (topic pages and the daily one): print it, and show or hide its solution.
document.addEventListener("click", function (e) {
  var button = e.target.closest("[data-ws]");
  if (!button) return;
  var puzzle = button.closest(".ws");
  if (button.getAttribute("data-ws") === "print") {
    window.print();
  } else if (button.getAttribute("data-ws") === "solution") {
    var shown = puzzle.classList.toggle("solved");
    if (!button.hasAttribute("data-show")) button.setAttribute("data-show", button.textContent);
    button.textContent = button.getAttribute(shown ? "data-hide" : "data-show");
  }
});
