// Your Supabase Edge Function endpoint and publishable key
const FUNCTION_URL = "https://igacumqgustvcmzhywby.supabase.co/functions/v1/live-chess";
const SUPABASE_ANON_KEY = "sb_publishable_cXRAYnHoQYZbHQNoZOfUMw_8cegpZHy";

const grid = document.getElementById("board-grid");
const statusText = document.getElementById("status");

// Track previous game IDs to detect when a new game starts (Level 1 Extension)
let previousGameIds = {};

// Fetch the filtered live games from your Supabase helper
async function fetchLiveChess() {
  try {
    const res = await fetch(FUNCTION_URL, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Status ${res.status}: ${errText}`);
    }

    const data = await res.json();
    const games = data.games;

    // Find highest rating among the 3 channels (Level 1 Extension)
    const maxRating = Math.max(...games.map((g) => g.rating));

    renderGames(games, maxRating);
    statusText.textContent = `Last updated: ${new Date().toLocaleTimeString()}`;
  } catch (err) {
    console.error("Debug Error:", err);
    statusText.textContent =
      "⚠️ Live chess games are currently unavailable — retrying soon...";
  }
}

// Render or update each game card without reloading the live board iframes
function renderGames(games, maxRating) {
  games.forEach((game) => {
    const isHighest = game.rating === maxRating;
    const isNewGame =
      previousGameIds[game.slug] && previousGameIds[game.slug] !== game.gameId;

    // Save current gameId for next check
    previousGameIds[game.slug] = game.gameId;

    // Create the card once so the iframe doesn't flicker on updates
    let card = document.getElementById(`card-${game.slug}`);

    if (!card) {
      card = document.createElement("div");
      card.id = `card-${game.slug}`;
      card.innerHTML = `
        <div class="badges" id="badges-${game.slug}"></div>
        <h2>${game.mode}</h2>
        <p id="player-${game.slug}"></p>
        <iframe
          src="https://lichess.org/tv/${game.slug}/frame?theme=brown&bg=dark"
          style="width: 280px; height: 310px;"
          allowtransparency="true"
          frameborder="0">
        </iframe>
        <a id="link-${game.slug}" target="_blank" class="watch-btn">
          Watch on Lichess ↗
        </a>
      `;
      grid.appendChild(card);
    }

    // Update card border highlight for the highest-rated player
    card.className = `card ${isHighest ? "highest-rated" : ""}`;

    // Update extension badges (Highest Rated & New Game)
    document.getElementById(`badges-${game.slug}`).innerHTML = `
      ${isHighest ? '<span class="badge badge-crown">👑 Highest Rated</span>' : ""}
      ${isNewGame ? '<span class="badge badge-new">🆕 New Game!</span>' : ""}
    `;

    // Update player name, title, rating, and watch link
    document.getElementById(`player-${game.slug}`).innerHTML = `
      ${game.title ? `<span class="title-tag">${game.title}</span>` : ""}
      <strong>${game.player}</strong> (${game.rating})
    `;
    document.getElementById(`link-${game.slug}`).href = game.watchUrl;
  });
}

// Run immediately on load, then refresh every 20 seconds
fetchLiveChess();
setInterval(fetchLiveChess, 20000);