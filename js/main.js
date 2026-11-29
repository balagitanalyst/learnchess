(function () {
  "use strict";

  var NAV = [
    ["index.html", "Home"],
    ["learn-chess.html", "Learn Chess"],
    ["chess-rules.html", "Chess Rules"],
    ["chess-puzzles.html", "Chess Puzzles"],
    ["play-chess.html", "Play Chess"],
    ["chess-roadmap.html", "Chess Roadmap"],
    ["chess-academy.html", "Chess Academy"],
    ["about.html", "About Us"]
  ];

  function normalizePage(value) {
    var clean = (value || "").split(/[?#]/)[0].replace(/\/+$/, "");
    var segment = clean.split("/").pop().replace(/\.html$/i, "").toLowerCase();
    return segment || "index";
  }

  function currentPage() {
    return normalizePage(window.location.pathname);
  }

  function setMenuOpen(toggle, nav, open) {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    toggle.textContent = open ? "✕" : "☰";
  }

  function highlightNav(nav) {
    var page = currentPage();
    var links = nav.querySelectorAll("a");

    if (!links.length) {
      nav.innerHTML = NAV.map(function (item) {
        var isCurrent = normalizePage(item[0]) === page;
        return '<a href="' + item[0] + '"' + (isCurrent ? ' class="on" aria-current="page"' : "") + ">" + item[1] + "</a>";
      }).join("");
      return;
    }

    links.forEach(function (link) {
      var href = normalizePage(link.getAttribute("href"));
      var isCurrent = href === page;
      link.classList.toggle("on", isCurrent);
      if (isCurrent) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function initNavigation() {
    var toggle = document.getElementById("tg");
    var nav = document.getElementById("nav");
    if (!nav) {
      return;
    }

    highlightNav(nav);

    if (!toggle) {
      return;
    }

    toggle.addEventListener("click", function () {
      var isOpen = !nav.classList.contains("open");
      setMenuOpen(toggle, nav, isOpen);
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a") && nav.classList.contains("open")) {
        setMenuOpen(toggle, nav, false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        setMenuOpen(toggle, nav, false);
        toggle.focus();
      }
    });

    document.addEventListener("click", function (event) {
      var header = toggle.closest("header");
      if (nav.classList.contains("open") && header && !header.contains(event.target)) {
        setMenuOpen(toggle, nav, false);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", initNavigation);

  window.LearnChess = window.LearnChess || {};
  window.LearnChess.NAV = NAV;
})();
