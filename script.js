// Access gate — collects role (required) + optional email/org before entry.
// Submissions are sent to the Formspree endpoint below and also logged
// once per browser via localStorage so a visitor isn't asked twice.
const ACCESS_FORM_ENDPOINT = "https://formspree.io/f/xkjggpkk";
const ACCESS_STORAGE_KEY = "gfmAccessGranted_og";

(function setupAccessGate() {
  const gate = document.getElementById("accessGate");
  const form = document.getElementById("accessForm");

  function grantAccess() {
    gate.classList.add("hidden");
    document.body.classList.remove("gate-open");
  }

  let alreadyGranted = false;
  try {
    alreadyGranted = localStorage.getItem(ACCESS_STORAGE_KEY) === "true";
  } catch (err) {
    alreadyGranted = false;
  }

  if (alreadyGranted) {
    grantAccess();
  } else {
    document.body.classList.add("gate-open");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const role = document.getElementById("accessRole").value;
    if (!role) return;

    const email = document.getElementById("accessEmail").value.trim();
    const organization = document.getElementById("accessOrg").value.trim();

    try {
      localStorage.setItem(ACCESS_STORAGE_KEY, "true");
    } catch (err) {
      // localStorage unavailable (e.g. private browsing) — still let them in
    }

    if (ACCESS_FORM_ENDPOINT) {
      fetch(ACCESS_FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ role, email, organization, page: "Conversation Starter Cards" })
      }).catch(() => {});
    }

    grantAccess();
  });
})();

const DECK = {
  mild: [
    "What apps or platforms do you spend most of your phone time on? The least?",
    "What is the first app you tend to open when you unlock your phone and why?",
    "What types of videos make you laugh the most?",
    "If you had to choose, would you rather let go of reels/shorts or full-length videos (not including movies)?",
    "What type of social media trends do you find the most intriguing?",
    "How have your screen time habits changed over the years, if at all?",
    "Who is your favorite content creator? Why?",
    "How would you define social media? What “counts” and what doesn’t?",
    "What’s your favorite meme this week?",
    "What is an underrated social media hack that you use?",
    "What do you think it looks like when a person has “positive social media habits”?",
    "How would a social media break (detox) affect you?",
    "What should you post publicly and what should you post privately?",
    "How do you decide which app’s notifications to receive and which not to receive?",
    "Are there any features or tools that you wish social media apps would change?",
    "How can we become better digital citizens?"
  ],
  medium: [
    "Do you have phone restrictions or screen time limits set by adults in your life? How are they enforced?",
    "How often do you compare yourself to people you watch or follow online?",
    "How did the COVID-19 quarantine affect your screen time use?",
    "What role does AI-generated content play in your social media experience or your feed?",
    "What is social media’s current reputation? Do you think it’s accurate?",
    "Do you wish you got your phone earlier, later, or was it the right time?",
    "What are some of your unwritten rules for engaging with social media? (Example: Don’t post your location until you’ve left.)",
    "What do you wish you knew when you started using social media?",
    "What are ways you protect your personal safety online?",
    "Are there features you think platforms could include to prevent endless scrolling?",
    "What is one small, actionable step you can take to reevaluate your relationship with social media?",
    "How long does one need to scroll in order to fall into the ‘scroll black hole’ or brain rot?",
    "How confident are you in your ability to discern when a photo, video, or other piece of media has been edited or manipulated?",
    "How do you know when your social media habits are unhealthy?",
    "Do you think online negativity or harms impact how you see and feel about yourself?",
    "How reliable is the news or information you see in your social media feed?"
  ],
  spicy: [
    "How do your parents’ social media habits influence yours? Do you feel comfortable talking about social media with your parents?",
    "How does social media affect your view of others and yourself?",
    "What role does social media play in your education? Does it help you learn or does it distract you?",
    "What would your perfect social media platform experience look like?",
    "Do you think it’s possible for someone to become addicted to social media? Why or why not?",
    "Do you see your identity represented in the content you see?",
    "Do you often doom scroll through social media feeds? How do you stop?",
    "Would you pay for social media in order to avoid targeted advertising?",
    "How do you think your social media algorithm perceives you?",
    "How do you take control of your phone/social media use? If you don’t, what stands in your way?",
    "How does the trend of “romanticizing your life” differ from portraying “the perfect image”?",
    "How do you feel about age verification? Should it be required?",
    "How does social media affect your body image, if at all?",
    "What strategies do you use to protect your mental health when engaging with social media?",
    "What do you wish your parents knew about social media?",
    "If you could advise lawmakers, parents, and/or social media platforms, what changes would you like to see?"
  ]
};

const LABELS = { mild: "Mild", medium: "Medium", spicy: "Spicy" };

let pool = buildPool("all");
let currentCard = null;
let lastIndex = -1;
let sessionHistory = [];

function buildPool(diff) {
  const diffs = diff === "all" ? ["mild", "medium", "spicy"] : [diff];
  const items = [];
  diffs.forEach(d => DECK[d].forEach((q, i) => items.push({ diff: d, text: q, num: i + 1 })));
  return items;
}

function buildPoolFromLevels(levels) {
  const items = [];
  levels.forEach(d => DECK[d].forEach((q, i) => items.push({ diff: d, text: q, num: i + 1 })));
  return items;
}

function pickCard() {
  if (pool.length === 0) return null;
  let idx;
  do {
    idx = Math.floor(Math.random() * pool.length);
  } while (pool.length > 1 && idx === lastIndex);
  lastIndex = idx;
  return pool[idx];
}

const cardEl = document.getElementById("card");
const cardContentEl = document.getElementById("cardContent");
const catTag = document.getElementById("catTag");
const questionEl = document.getElementById("question");
const numEl = document.getElementById("cardNum");
const drawBtn = document.getElementById("drawBtn");
const playProgressEl = document.getElementById("playProgress");

let isAnimating = false;
const SLIDE_MS = 320;

function renderCard(card) {
  catTag.textContent = LABELS[card.diff];
  catTag.className = "cat-tag " + card.diff;
  questionEl.textContent = card.text;
  numEl.textContent = `${LABELS[card.diff]} #${card.num}`;
}

function slideToCard(card) {
  isAnimating = true;
  cardContentEl.classList.add("slide-out");
  setTimeout(() => {
    renderCard(card);
    cardContentEl.classList.remove("slide-out");
    cardContentEl.classList.add("slide-in-prep");
    void cardContentEl.offsetWidth; // force reflow so the next class removal animates
    cardContentEl.classList.remove("slide-in-prep");
    isAnimating = false;
  }, SLIDE_MS);
}

function drawCard() {
  if (isAnimating) return;
  const card = pickCard();
  if (!card) return;
  currentCard = card;
  sessionHistory.push(card);

  if (cardEl.classList.contains("flipped")) {
    slideToCard(card);
  } else {
    renderCard(card);
    requestAnimationFrame(() => cardEl.classList.add("flipped"));
  }
  drawBtn.textContent = "Draw Next Card";
  playProgressEl.textContent = `Card ${sessionHistory.length} of ${pool.length} in this round`;
}

cardEl.addEventListener("click", () => {
  cardEl.classList.toggle("flipped");
});

drawBtn.addEventListener("click", drawCard);

// Game setup — pick levels (multi-select), then shuffle & start
const LEVELS = ["mild", "medium", "spicy"];
let selectedLevels = new Set(LEVELS);

const allLevelChip = document.querySelector('.level-chip[data-diff="all"]');
const singleLevelChips = document.querySelectorAll('.level-chip:not([data-diff="all"])');
const setupHintEl = document.getElementById("setupHint");
const startBtn = document.getElementById("startBtn");
const endGameBtn = document.getElementById("endGameBtn");
const playAgainBtn = document.getElementById("playAgainBtn");

function syncLevelChipUI() {
  singleLevelChips.forEach(chip => {
    chip.classList.toggle("active", selectedLevels.has(chip.dataset.diff));
  });
  allLevelChip.classList.toggle("active", selectedLevels.size === LEVELS.length);

  const count = buildPoolFromLevels([...selectedLevels]).length;
  if (selectedLevels.size === 0) {
    setupHintEl.textContent = "Select at least one level to play.";
  } else if (selectedLevels.size === LEVELS.length) {
    setupHintEl.textContent = `Playing with all ${count} cards.`;
  } else {
    const removed = LEVELS.filter(l => !selectedLevels.has(l)).map(l => LABELS[l]).join(" + ");
    setupHintEl.textContent = `Removed ${removed} — playing with ${count} cards.`;
  }
  startBtn.disabled = selectedLevels.size === 0;
}

allLevelChip.addEventListener("click", () => {
  selectedLevels = new Set(LEVELS);
  syncLevelChipUI();
});

singleLevelChips.forEach(chip => {
  chip.addEventListener("click", () => {
    const level = chip.dataset.diff;
    if (selectedLevels.has(level)) {
      selectedLevels.delete(level);
    } else {
      selectedLevels.add(level);
    }
    syncLevelChipUI();
  });
});

syncLevelChipUI();

function showGameView(id) {
  document.querySelectorAll(".game-view").forEach(v => v.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

startBtn.addEventListener("click", () => {
  if (selectedLevels.size === 0) return;
  pool = buildPoolFromLevels([...selectedLevels]);
  lastIndex = -1;
  sessionHistory = [];
  cardEl.classList.remove("flipped");
  drawBtn.textContent = "Shuffle";
  showGameView("gamePlay");
  drawCard();
});

function renderSummary() {
  const list = document.getElementById("summaryList");
  list.innerHTML = "";
  const countEl = document.getElementById("summaryCount");

  if (sessionHistory.length === 0) {
    countEl.textContent = "You didn't draw any cards this round.";
    return;
  }
  countEl.textContent = `You talked through ${sessionHistory.length} card${sessionHistory.length === 1 ? "" : "s"}:`;

  sessionHistory.forEach((card, i) => {
    const div = document.createElement("div");
    div.className = "summary-item";
    div.innerHTML = `
      <span class="summary-num">${i + 1}</span>
      <div class="summary-body">
        <span class="cat-tag ${card.diff}">${LABELS[card.diff]}</span>
        <p>${card.text}</p>
      </div>
    `;
    list.appendChild(div);
  });
}

endGameBtn.addEventListener("click", () => {
  renderSummary();
  showGameView("gameSummary");
});

playAgainBtn.addEventListener("click", () => {
  showGameView("gameSetup");
});

cardEl.addEventListener("click", () => {
  cardEl.classList.toggle("flipped");
});

// Mode tabs
document.querySelectorAll(".mode-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".mode-tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".mode-panel").forEach(p => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.panel).classList.add("active");
  });
});

// Theater / browse view
let theaterPool = buildPool("all");
let theaterIndex = 0;

const theaterCatTag = document.getElementById("theaterCatTag");
const theaterQuestion = document.getElementById("theaterQuestion");
const theaterIndexEl = document.getElementById("theaterIndex");
const theaterPrev = document.getElementById("theaterPrev");
const theaterNext = document.getElementById("theaterNext");
const carouselEl = document.getElementById("carousel");

function buildCarousel() {
  carouselEl.innerHTML = "";
  theaterPool.forEach((card, i) => {
    const div = document.createElement("div");
    div.className = "carousel-card " + card.diff;
    div.innerHTML = `<span class="mini-num">${LABELS[card.diff]} #${card.num}</span><span class="mini-text">${card.text}</span>`;
    div.addEventListener("click", () => setTheaterCard(i));
    carouselEl.appendChild(div);
  });
}

function setTheaterCard(index) {
  theaterIndex = index;
  const card = theaterPool[theaterIndex];
  if (!card) return;

  theaterCatTag.textContent = LABELS[card.diff];
  theaterCatTag.className = "cat-tag " + card.diff;
  theaterQuestion.textContent = card.text;
  theaterIndexEl.textContent = `Card ${theaterIndex + 1} of ${theaterPool.length}`;

  [...carouselEl.children].forEach((el, i) => {
    el.classList.toggle("active", i === theaterIndex);
  });
  const activeEl = carouselEl.children[theaterIndex];
  if (activeEl) activeEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });

  theaterPrev.disabled = theaterIndex === 0;
  theaterNext.disabled = theaterIndex === theaterPool.length - 1;
}

theaterPrev.addEventListener("click", () => {
  if (theaterIndex > 0) setTheaterCard(theaterIndex - 1);
});

theaterNext.addEventListener("click", () => {
  if (theaterIndex < theaterPool.length - 1) setTheaterCard(theaterIndex + 1);
});

document.querySelectorAll(".t-chip").forEach(chip => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".t-chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    theaterPool = buildPool(chip.dataset.diff);
    buildCarousel();
    setTheaterCard(0);
  });
});

document.addEventListener("keydown", (e) => {
  const browsePanel = document.getElementById("panel-browse");
  if (!browsePanel.classList.contains("active")) return;
  if (e.key === "ArrowLeft" && theaterIndex > 0) setTheaterCard(theaterIndex - 1);
  if (e.key === "ArrowRight" && theaterIndex < theaterPool.length - 1) setTheaterCard(theaterIndex + 1);
});

buildCarousel();
setTheaterCard(0);

const totalCards = DECK.mild.length + DECK.medium.length + DECK.spicy.length;
const cardTypesIntro = document.getElementById("cardTypesIntro");
if (cardTypesIntro) {
  cardTypesIntro.textContent = `We have a total of ${totalCards} questions, separated into 3 tiers: mild, medium, and spicy.`;
}
