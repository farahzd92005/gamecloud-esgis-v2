fetch("/api/scores")
  .then(r => r.json())
  .then(data => {
    const el = document.getElementById("scores-list");
    if (data.length === 0) { el.textContent = "Aucun score pour le moment"; return; }
    el.innerHTML = data.map((s,i) =>
      "<div style='display:flex;justify-content:space-between;padding:.3rem 0;border-bottom:1px solid #334155'>" +
      "<span>" + (i+1) + ". " + s.username + "</span>" +
      "<span style='color:#4ade80'>" + s.game + " : " + s.score + "</span></div>"
    ).join("");
  })
  .catch(() => {
    document.getElementById("scores-list").textContent = "Service de scores non disponible";
  });