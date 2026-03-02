const levels = [
    5,6,7,8,9,
    10,11,12,13,14,
    15,16,17,18,19,
    20,22,24,26,30
];

let currentCharacter = null;
let currentLevel = 1;

// ✅ DESBLOQUEIO SEPARADO POR PERSONAGEM (sem salvar no navegador)
const unlockedByCharacter = {
    rias: 1,
    akeno: 1
};

let gridSize = 5;
let tiles = [];
let firstSelected = null;
let phraseTimer = null;
let phraseTimeout = null;

const phrases = {
    rias: [
        "Você está se saindo melhor do que eu esperava...",
        "Continue... quero ver até onde consegue chegar.",
        "Não me decepcione agora.",
        "Está ficando interessante.",
        "Gosto quando você se esforça assim."
    ],
    akeno: [
        "Hehe… está concentrado, não é?",
        "Isso está ficando divertido.",
        "Vamos ver se consegue manter esse ritmo.",
        "Não fique nervoso agora.",
        "Estou observando cada movimento..."
    ]
};

function selectCharacter(character) {
    currentCharacter = character;
    document.getElementById("startScreen").classList.remove("active");
    document.getElementById("levelScreen").classList.add("active");
    generateLevels();
}

function goBack() {
    document.getElementById("levelScreen").classList.remove("active");
    document.getElementById("startScreen").classList.add("active");
}

// ✅ voltar pro menu de níveis sem F5
function backToLevels() {
    stopPhraseSystem();
    const victory = document.getElementById("victoryScreen");
    if (victory) victory.style.display = "none";

    document.getElementById("gameScreen").classList.remove("active");
    document.getElementById("levelScreen").classList.add("active");
    generateLevels();
}

function generateLevels() {
    const container = document.getElementById("levelsContainer");
    container.innerHTML = "";

    const unlocked = unlockedByCharacter[currentCharacter] || 1;

    levels.forEach((size, index) => {
        const btn = document.createElement("button");
        btn.innerText = `Nível ${index + 1}`;
        btn.disabled = (index + 1) > unlocked;   // ✅ agora é por personagem
        btn.onclick = () => startLevel(index + 1);
        container.appendChild(btn);
    });
}

function loadProfileImage() {
    const img = document.getElementById("profileImage");
    img.src = `images/${currentCharacter}/profile.jpg`;
}

function startLevel(level) {
    currentLevel = level;
    gridSize = levels[level - 1];

    document.getElementById("levelScreen").classList.remove("active");
    document.getElementById("gameScreen").classList.add("active");

    loadProfileImage();

    createPuzzle();
    startPhraseSystem();
}

function createPuzzle() {
    const container = document.getElementById("puzzleContainer");
    container.innerHTML = "";
    firstSelected = null;

    const image = new Image();
    image.src = `images/${currentCharacter}/level${currentLevel}.jpg`;

    image.onload = function() {
        const ratio = image.width / image.height;
        let width = 800;
        let height = 800;

        if (ratio > 1) height = 800 / ratio;
        else width = 800 * ratio;

        container.style.width = width + "px";
        container.style.height = height + "px";
        container.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
        container.style.gridTemplateRows = `repeat(${gridSize}, 1fr)`;

        tiles = [];
        for (let i = 0; i < gridSize * gridSize; i++) tiles.push(i);

        shuffle(tiles);
        while (tiles.every((v,i)=>v===i)) shuffle(tiles);

        tiles.forEach((value, index) => {
            const tile = document.createElement("div");
            tile.classList.add("tile");
            tile.dataset.correct = value;
            tile.dataset.current = index;

            const x = value % gridSize;
            const y = Math.floor(value / gridSize);

            tile.style.backgroundImage = `url(${image.src})`;
            tile.style.backgroundSize = `${gridSize*100}% ${gridSize*100}%`;
            tile.style.backgroundPosition =
                `${x*(100/(gridSize-1))}% ${y*(100/(gridSize-1))}%`;

            tile.onclick = () => selectTile(tile);

            // ✅ HOVER (verde/vermelho)
            tile.addEventListener("mouseenter", () => {
                tile.classList.remove("correct-hover", "wrong-hover");
                if (tile.dataset.current === tile.dataset.correct) {
                    tile.classList.add("correct-hover");
                } else {
                    tile.classList.add("wrong-hover");
                }
            });

            tile.addEventListener("mouseleave", () => {
                tile.classList.remove("correct-hover");
                tile.classList.remove("wrong-hover");
            });

            container.appendChild(tile);
        });

        updateTilePositions();
    };
}

// ✅ NOVO: recalcula hover depois da troca (para não “sumir”)
function updateHoverState(tile) {
    tile.classList.remove("correct-hover", "wrong-hover");

    // só aplica se o mouse estiver em cima da peça neste momento
    if (tile.matches(":hover")) {
        if (tile.dataset.current === tile.dataset.correct) {
            tile.classList.add("correct-hover");
        } else {
            tile.classList.add("wrong-hover");
        }
    }
}

function selectTile(tile) {
    if (!firstSelected) {
        firstSelected = tile;

        // ✅ amarelo via classe (não quebra o hover)
        tile.classList.add("selected");
    } else {
        swapTiles(firstSelected, tile);

        firstSelected.classList.remove("selected");
        firstSelected = null;

        checkWin();
    }
}

function swapTiles(t1, t2) {
    const temp = t1.dataset.current;
    t1.dataset.current = t2.dataset.current;
    t2.dataset.current = temp;

    updateTilePositions();

    // ✅ garante que o contorno continue correto após trocar a peça
    updateHoverState(t1);
    updateHoverState(t2);
}

function updateTilePositions() {
    document.querySelectorAll(".tile").forEach(tile=>{
        tile.style.order = tile.dataset.current;
    });
}

function checkWin() {
    let correct = true;
    document.querySelectorAll(".tile").forEach(tile=>{
        if(tile.dataset.current !== tile.dataset.correct) correct=false;
    });
    if(correct) showVictory();
}

function showVictory() {
    stopPhraseSystem();

    // ✅ desbloqueia o próximo nível SÓ do personagem atual
    const unlocked = unlockedByCharacter[currentCharacter] || 1;

    if (currentLevel < 20) {
        // libera no mínimo o currentLevel+1 (sem pular por engano)
        unlockedByCharacter[currentCharacter] = Math.min(20, Math.max(unlocked, currentLevel + 1));
    }

    const screen = document.getElementById("victoryScreen");
    const gif = document.getElementById("victoryGif");
    const msg = document.getElementById("victoryMessage");

    gif.src = `images/${currentCharacter}/victory.gif`;
    msg.innerText = currentLevel === 20
        ? "Você completou todos os níveis."
        : `Nível ${currentLevel} concluído!`;

    screen.style.display = "flex";
}

function nextLevel() {
    document.getElementById("victoryScreen").style.display = "none";
    if(currentLevel < 20) startLevel(currentLevel + 1);
}

function saveImage() {
    window.open(`images/${currentCharacter}/level${currentLevel}.jpg`, "_blank");
}

function startPhraseSystem() {
    stopPhraseSystem();
    scheduleNextPhrase();
}

function scheduleNextPhrase() {
    const delay = 20000 + Math.random()*15000;
    phraseTimer = setTimeout(()=>{
        showPhrase();
        scheduleNextPhrase();
    }, delay);
}

function showPhrase() {
    const box = document.getElementById("phraseBox");
    const list = phrases[currentCharacter];
    const text = list[Math.floor(Math.random()*list.length)];
    box.innerText = text;
    box.style.display = "block";

    phraseTimeout = setTimeout(()=>{
        box.style.display = "none";
    }, 6000);
}

function stopPhraseSystem() {
    clearTimeout(phraseTimer);
    clearTimeout(phraseTimeout);
    const box = document.getElementById("phraseBox");
    if (box) box.style.display="none";
}

function shuffle(array){
    for(let i=array.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [array[i],array[j]]=[array[j],array[i]];
    }
}
