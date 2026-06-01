// Configuración del juego
const difficulties = {
    easy: { rows: 3, cols: 4, iconSet: 'basic', name: 'Fácil' },
    medium: { rows: 4, cols: 4, iconSet: 'basic', name: 'Medio' },
    hard: { rows: 4, cols: 6, iconSet: 'extended', name: 'Difícil' }
};

// Iconos para las cartas
const basicIcons = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮'];
const extendedIcons = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐸', '🐵', '🐔', '🐧', '🐦', '🐴', '🦄', '🐌', '🐝', '🐛'];

let gameState = {
    currentDifficulty: 'medium',
    cards: [],
    flippedCards: [],
    matchedPairs: 0,
    moves: 0,
    timer: 0,
    timerInterval: null,
    gameActive: true,
    score: 0,
    totalPairs: 0,
    startTime: null
};

let records = {
    easy: localStorage.getItem('memoryRecord_easy') || null,
    medium: localStorage.getItem('memoryRecord_medium') || null,
    hard: localStorage.getItem('memoryRecord_hard') || null
};

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    initGame();
    setupEventListeners();
    updateRecordsDisplay();
    loadThemePreference();
});

function initGame() {
    const difficulty = difficulties[gameState.currentDifficulty];
    const totalCards = difficulty.rows * difficulty.cols;
    gameState.totalPairs = totalCards / 2;
    
    // Seleccionar iconos
    const iconsSet = difficulty.iconSet === 'basic' ? basicIcons : extendedIcons;
    const selectedIcons = iconsSet.slice(0, gameState.totalPairs);
    
    // Crear y mezclar cartas
    let deck = [...selectedIcons, ...selectedIcons];
    deck = shuffleArray(deck);
    
    gameState.cards = deck.map((icon, index) => ({
        id: index,
        icon: icon,
        flipped: false,
        matched: false
    }));
    
    gameState.flippedCards = [];
    gameState.matchedPairs = 0;
    gameState.moves = 0;
    gameState.score = 0;
    gameState.gameActive = true;
    gameState.startTime = Date.now();
    
    // Resetear timer
    if (gameState.timerInterval) clearInterval(gameState.timerInterval);
    gameState.timer = 0;
    startTimer();
    
    updateUI();
    renderBoard();
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function renderBoard() {
    const board = document.getElementById('gameBoard');
    const difficulty = difficulties[gameState.currentDifficulty];
    
    board.style.gridTemplateColumns = `repeat(${difficulty.cols}, minmax(70px, 100px))`;
    
    board.innerHTML = gameState.cards.map(card => `
        <div class="card ${card.flipped ? 'flipped' : ''} ${card.matched ? 'matched' : ''}" 
             data-id="${card.id}">
            ${card.flipped || card.matched ? card.icon : '?'}
        </div>
    `).join('');
    
    // Agregar event listeners
    document.querySelectorAll('.card').forEach(cardElement => {
        if (!cardElement.classList.contains('matched')) {
            cardElement.addEventListener('click', () => handleCardClick(parseInt(cardElement.dataset.id)));
        }
    });
}

function handleCardClick(id) {
    if (!gameState.gameActive) return;
    
    const card = gameState.cards.find(c => c.id === id);
    if (card.flipped || card.matched) return;
    if (gameState.flippedCards.length === 2) return;
    
    // Voltear carta
    card.flipped = true;
    gameState.flippedCards.push(card);
    renderBoard();
    
    // Verificar match
    if (gameState.flippedCards.length === 2) {
        gameState.moves++;
        updateUI();
        checkMatch();
    }
}

function checkMatch() {
    const [card1, card2] = gameState.flippedCards;
    
    if (card1.icon === card2.icon) {
        // Match encontrado
        card1.matched = true;
        card2.matched = true;
        card1.flipped = false;
        card2.flipped = false;
        
        gameState.matchedPairs++;
        gameState.score += 100;
        
        gameState.flippedCards = [];
        renderBoard();
        updateUI();
        
        // Efecto de vibración (opcional)
        if (navigator.vibrate) navigator.vibrate(100);
        
        // Verificar victoria
        if (gameState.matchedPairs === gameState.totalPairs) {
            endGame();
        }
    } else {
        // No match
        setTimeout(() => {
            card1.flipped = false;
            card2.flipped = false;
            gameState.flippedCards = [];
            renderBoard();
        }, 800);
    }
}

function updateUI() {
    document.getElementById('moves').textContent = gameState.moves;
    document.getElementById('pairs').textContent = gameState.matchedPairs;
    document.getElementById('totalPairs').textContent = `/${gameState.totalPairs}`;
    document.getElementById('score').textContent = gameState.score;
}

function startTimer() {
    gameState.timerInterval = setInterval(() => {
        if (gameState.gameActive && gameState.matchedPairs < gameState.totalPairs) {
            const elapsed = Math.floor((Date.now() - gameState.startTime) / 1000);
            const minutes = Math.floor(elapsed / 60);
            const seconds = elapsed % 60;
            document.getElementById('timer').textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
    }, 1000);
}

function endGame() {
    gameState.gameActive = false;
    if (gameState.timerInterval) clearInterval(gameState.timerInterval);
    
    const finalTime = document.getElementById('timer').textContent;
    const finalMoves = gameState.moves;
    const finalScore = calculateFinalScore();
    
    document.getElementById('finalMoves').textContent = finalMoves;
    document.getElementById('finalTime').textContent = finalTime;
    document.getElementById('finalScore').textContent = finalScore;
    
    // Verificar récord
    const difficulty = gameState.currentDifficulty;
    const currentRecord = records[difficulty];
    const isNewRecord = !currentRecord || finalScore > currentRecord;
    
    if (isNewRecord) {
        records[difficulty] = finalScore;
        localStorage.setItem(`memoryRecord_${difficulty}`, finalScore);
        document.getElementById('newRecordMsg').style.display = 'block';
        updateRecordsDisplay();
    } else {
        document.getElementById('newRecordMsg').style.display = 'none';
    }
    
    document.getElementById('victoryModal').style.display = 'flex';
}

function calculateFinalScore() {
    // Fórmula: (1000 / movimientos) * parejas + bonificación por tiempo
    const baseScore = (1000 / gameState.moves) * gameState.matchedPairs;
    const timeBonus = Math.max(0, 300 - (gameState.timer / 10));
    return Math.floor(baseScore + timeBonus);
}

function setupEventListeners() {
    // Cambiar dificultad
    document.querySelectorAll('.difficulty-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            gameState.currentDifficulty = btn.dataset.difficulty;
            initGame();
        });
    });
    
    // Nuevo juego
    document.getElementById('newGameBtn').addEventListener('click', () => initGame());
    
    // Barajar
    document.getElementById('shuffleBtn').addEventListener('click', () => {
        if (!gameState.gameActive) return;
        const currentCards = gameState.cards.filter(c => !c.matched);
        const remainingIcons = currentCards.map(c => c.icon);
        const shuffled = shuffleArray([...remainingIcons]);
        
        let iconIndex = 0;
        gameState.cards.forEach(card => {
            if (!card.matched) {
                card.icon = shuffled[iconIndex++];
                card.flipped = false;
            }
        });
        
        gameState.flippedCards = [];
        renderBoard();
    });
    
    // Modales
    document.getElementById('infoBtn').addEventListener('click', () => {
        document.getElementById('infoModal').style.display = 'flex';
    });
    
    document.getElementById('playAgainBtn').addEventListener('click', () => {
        document.getElementById('victoryModal').style.display = 'none';
        initGame();
    });
    
    document.querySelectorAll('.close-modal').forEach(close => {
        close.addEventListener('click', () => {
            document.getElementById('victoryModal').style.display = 'none';
            document.getElementById('infoModal').style.display = 'none';
        });
    });
    
    // Tema oscuro/claro
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    
    // Cerrar modal con click fuera
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
}

function updateRecordsDisplay() {
    const recordsGrid = document.getElementById('recordsGrid');
    recordsGrid.innerHTML = `
        <div class="record-item">Fácil: ${records.easy ? records.easy : '---'}</div>
        <div class="record-item">Medio: ${records.medium ? records.medium : '---'}</div>
        <div class="record-item">Difícil: ${records.hard ? records.hard : '---'}</div>
    `;
}

function toggleTheme() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    document.getElementById('themeToggle').textContent = isDark ? '☀️' : '🌙';
}

function loadThemePreference() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark');
        document.getElementById('themeToggle').textContent = '☀️';
    }
}