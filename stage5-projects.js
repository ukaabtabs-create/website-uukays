/* Stage 5 — accessible project filtering (Stage 11 QA refinement) */
(function () {
  "use strict";

  var filters = Array.prototype.slice.call(document.querySelectorAll(".karya-filter"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".karya-card[data-category]"));
  if (!filters.length || !cards.length) return;

  var grid = cards[0].parentElement;
  var empty = document.createElement("p");
  empty.className = "s5-empty";
  empty.setAttribute("role", "status");
  empty.setAttribute("aria-live", "polite");
  empty.setAttribute("aria-atomic", "true");
  empty.hidden = true;
  empty.textContent = "No projects in this category yet. New work will appear here.";
  grid.appendChild(empty);

  function applyFilter(selected, activeButton) {
    var visible = 0;

    filters.forEach(function (button) {
      button.setAttribute("aria-pressed", String(button === activeButton));
    });

    cards.forEach(function (card) {
      var show = selected === "all" || card.getAttribute("data-category") === selected;
      card.hidden = !show;
      if (show) visible += 1;
    });

    empty.hidden = visible > 0;
    empty.textContent = visible === 0
      ? "No projects in this category yet. New work will appear here."
      : visible + (visible === 1 ? " project shown." : " projects shown.");
  }

  filters.forEach(function (button) {
    button.addEventListener("click", function () {
      applyFilter(button.getAttribute("data-filter") || "all", button);
    });
  });

  var initial = filters.find(function (button) {
    return button.getAttribute("aria-pressed") === "true";
  }) || filters[0];

  applyFilter(initial.getAttribute("data-filter") || "all", initial);
})();
