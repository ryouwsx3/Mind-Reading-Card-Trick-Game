// DOM Elements
const instructions = document.getElementById('instructions');
const gameBoard = document.getElementById('game-board');
const controls = document.getElementById('controls');
const resultDiv = document.getElementById('result');
const startButton = document.getElementById('start-button');
const finalCardDiv = document.getElementById('final-card');
const selectionArea = document.getElementById('card-selection-area');
const cardCountInput = document.getElementById('card-count-input');
const sidePanel = document.querySelector('.side-panel'); // Get side panel

// --- Internationalization (i18n) ---
const translations = {
    pageTitle: { en: 'Mind-Reading Card Trick', zh: '神奇纸牌魔术', ja: '読心術カードマジック', ko: '마인드 리딩 카드 마술' },
    gameTitle: { en: 'Mind-Reading Card Trick', zh: '神奇纸牌魔术', ja: '読心術カードマジック', ko: '마인드 리딩 카드 마술' },
    settingsTitle: { en: 'Game Settings', zh: '游戏设置', ja: 'ゲーム設定', ko: '게임 설정' },
    cardCountLabel: { en: 'Slide/scroll to set card count:', zh: '请滑动手指或滚动鼠标中轮设定扑克牌张数', ja: 'スライド/スクロールで枚数設定', ko: '슬라이드/스크롤로 카드 수 설정' },
    rangeHint: { en: '(Range: 8-27)', zh: '(范围: 8-27)', ja: '(範囲: 8-27)', ko: '(범위: 8-27)' },
    languageTitle: { en: 'Language', zh: '语言', ja: '言語', ko: '언어' },
    resultTitle: { en: 'The card in your mind is...', zh: '你心里的牌是...', ja: 'あなたが心に思い浮かべたカードは…', ko: '당신이 마음속으로 생각한 카드는...' },
    col1: { en: 'Column 1', zh: '第 1 列', ja: '1列目', ko: '1열' },
    col2: { en: 'Column 2', zh: '第 2 列', ja: '2列目', ko: '2열' },
    col3: { en: 'Column 3', zh: '第 3 列', ja: '3列目', ko: '3열' },
    alertRange: { en: 'Please enter a valid number between 8 and 27.', zh: '请输入8到27之间的有效数字。', ja: '8から27までの有効な数字を入力してください。', ko: '8부터 27까지 유효한 숫자를 입력하세요。' },
    instructionsPick: { en: 'Pick a card from the deck, commit it to memory, then click the button below.', zh: '请从牌阵中选择一张，牢记在心，然后点击下方按钮。', ja: 'デッキからカードを一枚選び、記憶してから下のボタンを押してください。', ko: '덱에서 카드를 한 장 골라 외운 뒤, 아래 버튼을 클릭하세요.' },
    startText: { en: "I've Picked, Start the Trick", zh: '我已选好，开始魔术', ja: '選びました、開始', ko: '선택 완료, 시작' },
    roundText: { en: 'Round {round}/{total}: In which column is your card?', zh: '第 {round}/{total} 轮：你选的牌在哪一列？', ja: 'ラウンド {round}/{total}: あなたのカードは何列目にありますか？', ko: '라운드 {round}/{total}: 당신의 카드는 몇 번째 열에 있습니까?' },
    winnerText: { en: 'The laws of the universe are clear... the card in your mind is...', zh: '宇宙的规律已然清晰，你心中的牌是...', ja: '宇宙の法則は明確です…あなたが心に思うカードは…', ko: '우주의 법칙은 명확합니다... 당신의 마음속 카드는...' },
    playAgain: { en: 'Play Again', zh: '再玩一次', ja: 'もう一度', ko: '다시하기' },
};
let currentLang = 'en';

function t(key, replacements = {}) {
    let text = translations[key]?.[currentLang] || translations[key]?.['en'] || `[${key}]`;
    for (const [k, v] of Object.entries(replacements)) {
        text = text.replace(`{${k}}`, v);
    }
    return text;
}

function changeLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('gameLanguage', lang);
    document.documentElement.lang = lang;
    
    document.querySelectorAll('[data-i18n-key]').forEach(el => {
        const key = el.dataset.i18nKey;
        el.textContent = t(key);
    });

    updateDynamicText();
}

function updateDynamicText() {
    const state = getGameState();
    switch(state) {
        case 'SELECTION':
            instructions.textContent = t('instructionsPick');
            startButton.textContent = t('startText');
            break;
        case 'GUESSING':
            instructions.textContent = t('roundText', { round: round, total: TOTAL_ROUNDS });
            break;
        case 'RESULT':
            instructions.textContent = t('winnerText');
            startButton.textContent = t('playAgain');
            break;
    }
}

function getGameState() {
    if (!resultDiv.classList.contains('hidden')) return 'RESULT';
    if (!selectionArea.classList.contains('hidden')) return 'SELECTION';
    if (!gameBoard.classList.contains('hidden')) return 'GUESSING';
    return 'INITIAL';
}
// --- End i18n ---


// Card Definitions
const SUITS = {
    spade: { symbol: '♠', color: 'black' },
    heart: { symbol: '♥', color: 'red' },
    diamond: { symbol: '♦', color: 'red' },
    club: { symbol: '♣', color: 'black' }
};
const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const FULL_DECK = Object.values(SUITS).flatMap(suit => VALUES.map(value => ({ value, suit })));

// Game State
let deck = [];
let totalDeckSize = 0;
let userCardCount = 0;
let round = 0;
const TOTAL_ROUNDS = 3;
const SHADOW_CARD = { isShadow: true };
let inputTimeout = null;


function createCardHTML(cardData) {
    if (cardData.isShadow) return '';
    return `
        <div class="card-inner ${cardData.suit.color}">
            <div class="card-top-left"><span class="value">${cardData.value}</span><span class="suit">${cardData.suit.symbol}</span></div>
            <div class="card-center suit">${cardData.suit.symbol}</div>
            <div class="card-bottom-right"><span class="value">${cardData.value}</span><span class="suit">${cardData.suit.symbol}</span></div>
        </div>
    `;
}

function calculateDeckSize(n) {
    if (n <= 9) return 9;
    let k = Math.ceil(n / 3);
    if (k % 2 === 0) k++; // k must be odd
    if (k > 9) k = 9; // Limit k to max 9 (since it must be odd and <= 10)
    return 3 * k; // T = 3 * k
}

function resetAndRender(n) {
    if (isNaN(n) || n > 28 || n < 8) {
        alert(t('alertRange'));
        cardCountInput.value = userCardCount;
        return;
    }
    
    if (n === userCardCount && round === 0) return;

    userCardCount = n;
    totalDeckSize = calculateDeckSize(userCardCount);
    const shadowCount = totalDeckSize - userCardCount;

    const realCards = [...FULL_DECK].sort(() => Math.random() - 0.5).slice(0, userCardCount);
    const shadowCards = Array(shadowCount).fill(SHADOW_CARD);
    deck = [...realCards, ...shadowCards].sort(() => Math.random() - 0.5);
    
    round = 0;
    
    sidePanel.classList.remove('hidden'); // Show side panel
    resultDiv.classList.add('hidden');
    gameBoard.classList.add('hidden');
    controls.classList.add('hidden');
    finalCardDiv.classList.remove('reveal-animation');

    selectionArea.innerHTML = '';
    realCards.forEach(cardData => {
        const cardDiv = document.createElement('div');
        cardDiv.className = 'card';
        cardDiv.innerHTML = createCardHTML(cardData);
        selectionArea.appendChild(cardDiv);
    });
    
    selectionArea.classList.remove('hidden');
    startButton.classList.remove('hidden');
    startButton.onclick = startGame;
    updateDynamicText();
}

function startGame() {
    sidePanel.classList.add('hidden'); // Hide side panel
    selectionArea.classList.add('hidden');
    startButton.classList.add('hidden');
    cardCountInput.disabled = true;
    nextRound();
}

function nextRound() {
    round++;
    dealCards();
    gameBoard.classList.remove('hidden');
    controls.classList.remove('hidden');
    updateDynamicText();
}

function dealCards() {
    const columns = [[], [], []];
    for (let i = 0; i < deck.length; i++) {
        columns[i % 3].push(deck[i]);
    }

    for (let i = 1; i <= 3; i++) {
        const colDiv = document.getElementById(`column-${i}`);
        colDiv.innerHTML = '';
        columns[i - 1].forEach((cardData) => {
            if (cardData.isShadow) return;
            const cardDiv = document.createElement('div');
            cardDiv.className = 'card deal-in';
            const animationDelay = (columns[0].length + columns[1].length + columns[2].length) * 10 + (i * 5);
            cardDiv.style.setProperty('--animation-delay', `${animationDelay}ms`);
            cardDiv.innerHTML = createCardHTML(cardData);
            colDiv.appendChild(cardDiv);
        });
    }
}

function selectColumn(selectedColIndex) {
    controls.style.pointerEvents = 'none';
    const columns = [[], [], []];
    for (let i = 0; i < deck.length; i++) {
        columns[i % 3].push(deck[i]);
    }
    const selectedColumn = columns[selectedColIndex - 1];
    const otherColumns = columns.filter((_, index) => index !== selectedColIndex - 1);
    deck = [...otherColumns[0], ...selectedColumn, ...otherColumns[1]];
    setTimeout(() => {
        if (round < TOTAL_ROUNDS) {
            nextRound();
        } else {
            showResult();
        }
        controls.style.pointerEvents = 'auto';
    }, 500);
}

function showResult() {
    gameBoard.classList.add('hidden');
    controls.classList.add('hidden');
    
    const magicIndex = (totalDeckSize - 1) / 2;
    const chosenCard = deck[magicIndex];
    
    finalCardDiv.innerHTML = createCardHTML(chosenCard);
    finalCardDiv.classList.add('reveal-animation');
    resultDiv.classList.remove('hidden');
    
    startButton.classList.remove('hidden');
    cardCountInput.disabled = false;
    startButton.onclick = () => resetAndRender(userCardCount);
    updateDynamicText();
}

// --- Input Listeners ---
cardCountInput.addEventListener('input', (e) => {
    clearTimeout(inputTimeout);
    inputTimeout = setTimeout(() => {
        const newCount = parseInt(e.target.value, 10);
        resetAndRender(newCount);
    }, 500);
});

cardCountInput.addEventListener('wheel', (e) => {
    e.preventDefault();
    let currentValue = parseInt(cardCountInput.value, 10);
    if (e.deltaY < 0) {
        currentValue++;
    } else {
        currentValue--;
    }
    const min = parseInt(cardCountInput.min, 10) || 1;
    const max = parseInt(cardCountInput.max, 10) || 99;
    if (currentValue > max) currentValue = max;
    if (currentValue < min) currentValue = min;
    cardCountInput.value = currentValue;
    cardCountInput.dispatchEvent(new Event('input', { bubbles: true }));
});

let touchStartY = 0;
const TOUCH_SENSITIVITY = 15;
cardCountInput.addEventListener('touchstart', (e) => {
    touchStartY = e.touches[0].clientY;
}, { passive: true });

cardCountInput.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const touchCurrentY = e.touches[0].clientY;
    const deltaY = touchStartY - touchCurrentY;
    if (Math.abs(deltaY) > TOUCH_SENSITIVITY) {
        let currentValue = parseInt(cardCountInput.value, 10);
        if (deltaY > 0) { currentValue++; } else { currentValue--; }
        const min = parseInt(cardCountInput.min, 10) || 1;
        const max = parseInt(cardCountInput.max, 10) || 99;
        if (currentValue > max) currentValue = max;
        if (currentValue < min) currentValue = min;
        if (currentValue !== parseInt(cardCountInput.value, 10)) {
            cardCountInput.value = currentValue;
            cardCountInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
        touchStartY = touchCurrentY;
    }
}, { passive: false });

cardCountInput.addEventListener('touchend', (e) => {
    touchStartY = 0;
});

// --- Initial Load ---
const savedLang = localStorage.getItem('gameLanguage') || 'zh';
changeLanguage(savedLang);
resetAndRender(15);