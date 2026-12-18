// The buttons of a printable word search (topic pages, the daily one and the maker): print it, print it with its
// solution on a second page, and show or hide the solution.
(function () {
  var cleanup = null;

  function done() {
    if (cleanup) cleanup();
    cleanup = null;
  }
  window.addEventListener("afterprint", done);

  // Prints the puzzle unsolved; with the solution, a solved copy of its board follows on a page of its own.
  function print(puzzle, withSolution, title) {
    done();
    var solved = puzzle.classList.contains("solved");
    puzzle.classList.remove("solved");
    var key = null;
    if (withSolution) {
      key = document.createElement("div");
      key.className = "ws solved ws-key";
      var heading = document.createElement("h2");
      heading.className = "ws-title";
      heading.textContent = title;
      key.appendChild(heading);
      key.appendChild(puzzle.querySelector(".ws-grid").cloneNode(true));
      // A hidden message (the maker's): its blanks, filled in.
      var message = puzzle.querySelector(".ws-message");
      if (message) key.appendChild(message.cloneNode(true));
      puzzle.after(key);
    }
    // Only this puzzle, should the page have more than one (the count puzzles).
    document.body.classList.add("ws-printing");
    puzzle.classList.add("ws-print");
    cleanup = function () {
      if (solved) puzzle.classList.add("solved");
      if (key) key.remove();
      document.body.classList.remove("ws-printing");
      puzzle.classList.remove("ws-print");
    };
    // Undone on afterprint (the copy is hidden on screen anyway, should a browser not send it).
    window.print();
  }

  document.addEventListener("click", function (e) {
    var button = e.target.closest("[data-ws]");
    if (!button) return;
    var puzzle = button.closest(".ws");
    var action = button.getAttribute("data-ws");
    if (action === "print") {
      print(puzzle, false);
    } else if (action === "print-solution") {
      var title = puzzle.querySelector(".ws-title") || document.querySelector("h1");
      print(puzzle, true, button.getAttribute("data-title").replace("{0}", title ? title.textContent : ""));
    } else if (action === "solution") {
      var shown = puzzle.classList.toggle("solved");
      if (!button.hasAttribute("data-show")) button.setAttribute("data-show", button.textContent);
      button.textContent = button.getAttribute(shown ? "data-hide" : "data-show");
    }
  });
})();
