function $(id) { return document.getElementById(id); }
function clear(n) { while (n.firstChild) { n.removeChild(n.firstChild); } }
function mk(tag, txt, cls) {
  var e = document.createElement(tag);
  if (txt !== null && txt !== undefined) { e.textContent = txt; }
  if (cls) { e.className = cls; }
  return e;
}
function handle(res) {
  return res.json().catch(function () { return {}; }).then(function (d) {
    if (!res.ok) { throw new Error(d.error || ("HTTP " + res.status)); }
    return d;
  });
}
var API = {
  get: function (p) { return fetch(p).then(handle); },
  post: function (p, b) {
    return fetch(p, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(b || {})
    }).then(handle);
  }
};
function user() {
  return $("username").value.trim();
}
function requireUser() {
  var v = user();
  if (!v) {
    $("authmsg").textContent = "Entre un pseudo en haut de la page pour jouer";
    $("username").focus();
    return null;
  }
  $("authmsg").textContent = "";
  return v;
}
var SHAPES = [
  { type: "circle", color: "#2d6cdf" },
  { type: "square", color: "#16a34a" },
  { type: "triangle", color: "#7c3aed" },
  { type: "diamond", color: "#ea580c" },
  { type: "hexagon", color: "#dc2626" }
];
function svgIcon(idx) {
  var NS = "http://www.w3.org/2000/svg";
  var sh = SHAPES[idx % SHAPES.length];
  var s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 100 100");
  s.setAttribute("width", "50");
  s.setAttribute("height", "50");
  var e;
  if (sh.type === "circle") {
    e = document.createElementNS(NS, "circle");
    e.setAttribute("cx", "50");
    e.setAttribute("cy", "50");
    e.setAttribute("r", "38");
  } else if (sh.type === "square") {
    e = document.createElementNS(NS, "rect");
    e.setAttribute("x", "14");
    e.setAttribute("y", "14");
    e.setAttribute("width", "72");
    e.setAttribute("height", "72");
    e.setAttribute("rx", "10");
  } else {
    e = document.createElementNS(NS, "polygon");
    var pts = "50,10 92,88 8,88";
    if (sh.type === "diamond") { pts = "50,6 94,50 50,94 6,50"; }
    if (sh.type === "hexagon") { pts = "30,12 70,12 92,50 70,88 30,88 8,50"; }
    e.setAttribute("points", pts);
  }
  e.setAttribute("fill", sh.color);
  s.appendChild(e);
  return s;
}
function openGame(title) {
  $("game-section").hidden = false;
  $("game-title").textContent = title;
  var g = $("game");
  clear(g);
  $("game-section").scrollIntoView({ behavior: "smooth" });
  return g;
}
function disableAll(n) {
  Array.prototype.forEach.call(n.querySelectorAll("button"), function (b) { b.disabled = true; });
}
function row(s) {
  if (Array.isArray(s)) { return { username: s[0], game: s[1], score: s[2] }; }
  return { username: s.username, game: s.game, score: s.score };
}
function loadScores() {
  var box = $("scores");
  API.get("/api/scores").then(function (list) {
    clear(box);
    if (!list || !list.length) { box.appendChild(mk("p", "Aucun score pour le moment")); return; }
    var t = document.createElement("table");
    var head = document.createElement("tr");
    ["Joueur", "Jeu", "Score"].forEach(function (h) { head.appendChild(mk("th", h)); });
    t.appendChild(head);
    list.forEach(function (raw) {
      var s = row(raw);
      var tr = document.createElement("tr");
      tr.appendChild(mk("td", String(s.username)));
      tr.appendChild(mk("td", String(s.game)));
      tr.appendChild(mk("td", String(s.score)));
      t.appendChild(tr);
    });
    box.appendChild(t);
  }).catch(function (e) {
    clear(box);
    box.appendChild(mk("p", "Erreur : " + e.message));
  });
}
function saveScore(game, score) {
  return API.post("/api/scores", { username: user() || "anon", game: game, score: score }).then(loadScores);
}
function playQuiz() {
  var g = openGame("Quiz DevOps");
  API.get("/api/quiz/questions").then(function (qs) {
    var i = 0, correct = 0;
    function render() {
      clear(g);
      if (i >= qs.length) {
        g.appendChild(mk("p", "Termine : " + correct + " / " + qs.length + " bonnes reponses"));
        saveScore("quiz", correct * 20);
        return;
      }
      var q = qs[i];
      g.appendChild(mk("p", (i + 1) + ". " + q.q));
      var res = mk("p", "");
      q.options.forEach(function (opt, idx) {
        var b = mk("button", opt, "opt");
        b.addEventListener("click", function () {
          disableAll(g);
          API.post("/api/quiz/answer", { question_id: q.id, answer: idx, username: user() })
            .then(function (d) {
              if (d.correct) { correct++; res.textContent = "Correct !"; }
              else { res.textContent = "Faux. Bonne reponse : " + q.options[d.answer]; }
              setTimeout(function () { i++; render(); }, 900);
            })
            .catch(function (e) { res.textContent = "Erreur : " + e.message; });
        });
        g.appendChild(b);
      });
      g.appendChild(res);
    }
    render();
  }).catch(function (e) { g.appendChild(mk("p", "Erreur : " + e.message)); });
}
function playMemory() {
  var g = openGame("Memory");
  API.get("/api/memory/decks").then(function (decks) {
    return API.get("/api/memory/cards/" + encodeURIComponent(decks[0]));
  }).then(function (cards) {
    var tiles = [];
    cards.forEach(function (c, idx) {
      tiles.push({ k: c.id, shape: idx, term: c.term, def: c["def"] });
      tiles.push({ k: c.id, shape: idx, term: c.term, def: c["def"] });
    });
    tiles.sort(function () { return Math.random() - 0.5; });
    var open = [], found = 0, moves = 0;
    var info = mk("p", "Retrouvez les 5 paires de symboles");
    var grid = mk("div", null, "memory-grid");
    var learned = mk("ul", null, "learned");
    g.appendChild(info);
    g.appendChild(grid);
    g.appendChild(learned);
    function reveal(b, tile) {
      clear(b);
      b.appendChild(svgIcon(tile.shape));
      b.appendChild(mk("span", tile.term, "tile-label"));
      b.classList.add("open");
    }
    function hide(b) {
      clear(b);
      b.appendChild(mk("span", "?", "tile-back"));
      b.classList.remove("open");
    }
    tiles.forEach(function (tile) {
      var b = mk("button", null, "tile");
      hide(b);
      b.addEventListener("click", function () {
        if (b.disabled || open.length >= 2) { return; }
        if (open.length === 1 && open[0].b === b) { return; }
        reveal(b, tile);
        open.push({ b: b, tile: tile });
        if (open.length === 2) {
          moves++;
          var a = open[0], z = open[1];
          if (a.tile.k === z.tile.k) {
            a.b.disabled = true;
            z.b.disabled = true;
            a.b.classList.add("found");
            z.b.classList.add("found");
            learned.appendChild(mk("li", a.tile.term + " : " + a.tile.def));
            found++;
            open = [];
            if (found === cards.length) {
              var sc = Math.max(10, 120 - moves * 5);
              info.textContent = "Gagne en " + moves + " coups !";
              API.post("/api/memory/score", { username: user(), score: sc, time: "" });
              saveScore("memory", sc);
            }
          } else {
            setTimeout(function () {
              hide(a.b);
              hide(z.b);
              open = [];
            }, 900);
          }
        }
      });
      grid.appendChild(b);
    });
  }).catch(function (e) { g.appendChild(mk("p", "Erreur : " + e.message)); });
}
function playPendu() {
  var g = openGame("Pendu");
  API.post("/api/pendu/start").then(function (st) {
    var gid = st.game_id;
    var word = mk("p", st.word.split("").join(" "), "word");
    var info = mk("p", "Essais restants : " + st.tries_left);
    var kb = mk("div", null, "keyboard");
    g.appendChild(word);
    g.appendChild(info);
    g.appendChild(kb);
    "abcdefghijklmnopqrstuvwxyz".split("").forEach(function (ch) {
      var b = mk("button", ch, "key");
      b.addEventListener("click", function () {
        b.disabled = true;
        API.post("/api/pendu/guess", { game_id: gid, letter: ch }).then(function (d) {
          word.textContent = d.word.split("").join(" ");
          info.textContent = "Essais restants : " + d.tries_left;
          if (d.won) {
            info.textContent = "Gagne ! Le mot etait : " + d.word;
            saveScore("pendu", d.tries_left * 10);
            disableAll(kb);
          } else if (d.lost) {
            info.textContent = "Perdu !";
            saveScore("pendu", 0);
            disableAll(kb);
          }
        }).catch(function (e) { info.textContent = "Erreur : " + e.message; });
      });
      kb.appendChild(b);
    });
  }).catch(function (e) { g.appendChild(mk("p", "Erreur : " + e.message)); });
}
function playP4() {
  var g = openGame("Puissance 4");
  API.post("/api/puissance4/start").then(function (st) {
    var gid = st.game_id;
    var info = mk("p", "Tour : Rouge");
    var grid = mk("div", null, "p4-grid");
    g.appendChild(info);
    g.appendChild(grid);
    var board = [];
    var i, j;
    for (i = 0; i < 6; i++) {
      board.push(["", "", "", "", "", "", ""]);
    }
    function play(col) {
      API.post("/api/puissance4/play", { game_id: gid, column: col }).then(function (d) {
        if (d.board) {
          board = d.board;
          draw(d.turn, d.winner);
          if (d.winner) { saveScore("puissance4", 100); }
        } else if (d.winner) {
          draw(null, d.winner);
        }
      }).catch(function (e) { info.textContent = "Erreur : " + e.message; });
    }
    function draw(turn, winner) {
      clear(grid);
      for (i = 0; i < 6; i++) {
        for (j = 0; j < 7; j++) {
          var v = board[i][j];
          var cls = "p4-cell";
          if (v === "R") { cls = "p4-cell red"; }
          if (v === "Y") { cls = "p4-cell yellow"; }
          var cell = mk("button", "", cls);
          if (winner) { cell.disabled = true; }
          (function (col) {
            cell.addEventListener("click", function () { play(col); });
          })(j);
          grid.appendChild(cell);
        }
      }
      if (winner) {
        info.textContent = "Victoire : " + (winner === "R" ? "Rouge" : "Jaune");
      } else {
        info.textContent = "Tour : " + (turn === "R" ? "Rouge" : "Jaune");
      }
    }
    draw("R", null);
  }).catch(function (e) { g.appendChild(mk("p", "Erreur : " + e.message)); });
}
function auth(path, okMsg) {
  var u = user();
  var p = $("password").value;
  if (!u || !p) { $("authmsg").textContent = "Pseudo et mot de passe requis"; return; }
  API.post(path, { username: u, password: p }).then(function () {
    $("authmsg").textContent = okMsg;
  }).catch(function (e) {
    $("authmsg").textContent = "Erreur : " + e.message;
  });
}
$("btn-register").addEventListener("click", function () {
  auth("/api/auth/register", "Compte cree");
});
$("btn-login").addEventListener("click", function () {
  auth("/api/auth/login", "Connecte");
});
$("btn-close").addEventListener("click", function () {
  $("game-section").hidden = true;
});
var handlers = { quiz: playQuiz, memory: playMemory, pendu: playPendu, puissance4: playP4 };
Array.prototype.forEach.call(document.querySelectorAll(".card"), function (c) {
  c.addEventListener("click", function () {
    if (!requireUser()) { return; }
    var h = handlers[c.getAttribute("data-game")];
    if (h) { h(); }
  });
});
loadScores();
