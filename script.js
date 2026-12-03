
// ===== FIREBASE SETUP =====

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup ,
    signOut 
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    getFirestore,
    doc,
    getDoc,
    setDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCo5mkrSafXn-343GFae8Pct3YPTp3_pAk",
    authDomain: "bounce-break-b936e.firebaseapp.com",
    projectId: "bounce-break-b936e",
    storageBucket: "bounce-break-b936e.firebasestorage.app",
    messagingSenderId: "482772992157",
    appId: "1:482772992157:web:d48a7aa4dbbc5d758d9474"
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);

const googleProvider = new GoogleAuthProvider();

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startButton = document.getElementById("startButton");
const recallButton = document.getElementById("recallButton");
const backButton = document.getElementById("backButton");
const nextLevelButton = document.getElementById("nextLevelButton");

const scoreElement = document.getElementById("score");
const levelName = document.getElementById("levelName");
const levelProgress = document.getElementById("levelProgress");
const progressBar = document.getElementById("progressBar");
const levelCompleteScreen = document.getElementById("levelCompleteScreen");

// Game settings
const GAME_WIDTH = 400;
const GAME_HEIGHT = 600;

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

const COLUMNS = 8;
const CELL_SIZE = GAME_WIDTH / COLUMNS;

const blockWidth = CELL_SIZE;
const blockHeight = CELL_SIZE;

const launcherX = GAME_WIDTH / 2;
const launcherY = 550;
const ballRadius = 8;

const bottomLine = 500;

const LEVEL_TARGET = 1000;
const MIN_BLOCK_VALUE = 20;
const MAX_BLOCK_VALUE = 50 ;

// Game variables
// Game variables
let score = 0;

let ballCount = 30;
let permanentBallCount = 30;
let halfwayRewardGiven = false;
let showBallReward = false;
let ballRewardText = "+5 BALLS";
let ballRewardTimer = 0;

let currentLevel = 1;
let completedLevels = [];


// ===== LOGIN SYSTEM =====

const loginScreen = document.getElementById("loginScreen");
const gameContainer = document.getElementById("gameContainer");
const homeScreen = document.getElementById("homeScreen");

const continueButton = document.getElementById("continueButton");
const restartLevelButton = document.getElementById("restartLevelButton");

const currentLevelText = document.getElementById("currentLevelText");
const googleLoginButton = document.getElementById("googleLoginButton");
const guestLoginButton = document.getElementById("guestLoginButton");
const loginMessage = document.getElementById("loginMessage");

let activeAccountType = null;
let guestId = null;


// ===== SAVE PLAYER PROGRESS =====

async function saveProgress(nextLevel) {
    const progressData = {
    currentLevel: nextLevel,
    completedLevels: completedLevels,
    permanentBallCount: permanentBallCount
};

    try {
        if (activeAccountType === "guest") {
            localStorage.setItem(
                "bounceBreakProgress_" + guestId,
                JSON.stringify(progressData)
            );
        }

        else if (activeAccountType === "google" && auth.currentUser) {
            await setDoc(
                doc(db, "users", auth.currentUser.uid),
                {
                    ...progressData,
                    updatedAt: new Date().toISOString()
                },
                { merge: true }
            );
        }

        console.log("Progress saved successfully!");

    } catch (error) {
        console.error("Progress save error:", error);
    }
}


// ===== OPEN GAME =====

function openGame() {
    loginScreen.style.display = "none";
    gameContainer.style.display = "none";
    homeScreen.style.display = "flex";

    resetGame();
    gameStarted = false;

    currentLevelText.textContent = "Level " + currentLevel;
}
 // ===== HOME SCREEN BUTTONS =====

backButton.addEventListener("click", function() {
    gameStarted = false;
    isDraggingAim = false;

    gameContainer.style.display = "none";
    homeScreen.style.display = "flex";

    currentLevelText.textContent = "Level " + currentLevel;
});

// Continue Playing
continueButton.addEventListener("click", function() {
    homeScreen.style.display = "none";
    gameContainer.style.display = "block";

    unlockAudio();

    gameStarted = true;
    drawGame();
});


// Restart Current Level
restartLevelButton.addEventListener("click", function() {
    homeScreen.style.display = "none";
    gameContainer.style.display = "block";
    resetGame();
    updateLevelProgress();
    drawGame();
});


// ===== GUEST LOGIN =====

guestLoginButton.addEventListener("click", function() {
    try {
        activeAccountType = "guest";

        guestId = localStorage.getItem("bounceBreakGuestId");

        if (!guestId) {
            guestId = "guest_" + Date.now();
            localStorage.setItem("bounceBreakGuestId", guestId);
        }

        const savedProgress = localStorage.getItem(
            "bounceBreakProgress_" + guestId
        );

        if (savedProgress) {
            const data = JSON.parse(savedProgress);

            currentLevel = data.currentLevel || 1;
            completedLevels = data.completedLevels || [];
            permanentBallCount = data.permanentBallCount ||
    (30 + completedLevels.length * 5);
            console.log("Level loaded from Firebase:", currentLevel);

        } else {
            currentLevel = 1;
            completedLevels = [];
            permanentBallCount = 30;
        }

        openGame();

    } catch (error) {
        loginMessage.textContent = "Unable to load guest progress.";
        console.error(error);
    }
});


// ===== GOOGLE LOGIN =====

googleLoginButton.addEventListener("click", async function() {
    try {
        loginMessage.textContent = "Connecting to Google...";

        const result = await signInWithPopup(auth, googleProvider);
        const user = result.user;

        activeAccountType = "google";

        const userRef = doc(db, "users", user.uid);
        const userSnapshot = await getDoc(userRef);

       if (userSnapshot.exists()) {
    const data = userSnapshot.data();

    // Restore saved game progress
    currentLevel = Number(data.currentLevel) || 1;

    completedLevels = Array.isArray(data.completedLevels)
        ? data.completedLevels
        : [];

    permanentBallCount = Number(data.permanentBallCount) ||
        (30 + completedLevels.length * 5);

} else {
    // New Google user
    currentLevel = 1;
    completedLevels = [];
    permanentBallCount = 30;
}

openGame();

    } catch (error) {
        loginMessage.textContent = error.message;
        console.error("Google login error:", error);
    }
});

// ===== LOGOUT =====

const logoutButton = document.getElementById("logoutButton");

logoutButton.addEventListener("click", async function() {
    try {
        if (activeAccountType === "google") {
            await signOut(auth);
        }

        activeAccountType = null;

homeScreen.style.display = "none";
gameContainer.style.display = "none";
loginScreen.style.display = "flex";

        loginMessage.textContent = "";

        console.log("Logged out successfully!");

    } catch (error) {
        console.error("Logout error:", error);
    }
});


let levelHits = 0;
let levelTarget = LEVEL_TARGET;
// Get maximum block value according to level
function getMaxBlockValue(level) {
    return 50 + Math.floor((level - 1) / 3) * 50;
}
function getMinBlockValue(level) {
    return 20 + Math.floor((level - 1) / 3) * 20;
}
let levelCompleted = false;

let blocks = [];
let balls = [];
let blockQueue = [];

let ballSpeed = 5;
let shotSpeedX = 0;
let shotSpeedY = 0;

let gameStarted = false;
let gameOver = false;

let isDraggingAim = false;
let isVolleyActive = false;
let isRecallingBalls = false;

let aimX = launcherX;
let aimY = launcherY - 100;

let ballsLaunched = 0;
let launchTimer = 0;

const launchGap = 6;


// ===== SOUND EFFECTS =====

let audioContext;
let lastHitSoundTime = 0;

// Start audio after user interaction
function unlockAudio() {
    if (!audioContext) {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

// Play individual notes
function playNote(frequency, startTime, duration, volume = 0.12) {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(
        volume, startTime + 0.01
    );
    gain.gain.exponentialRampToValueAtTime(
        0.001, startTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
}

// 1. Ball hits a block
function playBallHitSound() {
    if (!audioContext) return;

    const now = audioContext.currentTime;

    // Avoid too many overlapping hit sounds
    if (now - lastHitSoundTime < 0.06) return;

    lastHitSoundTime = now;

    playNote(500, now, 0.08, 0.08);
}

// 2. Extra balls reward
function playExtraBallsSound() {
    if (!audioContext) return;

    const now = audioContext.currentTime;

    playNote(600, now, 0.15);
    playNote(800, now + 0.12, 0.15);
    playNote(1100, now + 0.24, 0.25);
}

// Applause-style noise burst
function playClap(startTime) {
    if (!audioContext) return;

    const bufferSize = Math.floor(audioContext.sampleRate * 0.12);
    const buffer = audioContext.createBuffer(
        1, bufferSize, audioContext.sampleRate
    );

    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) *
            Math.pow(1 - i / bufferSize, 2);
    }

    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();

    source.buffer = buffer;

    filter.type = "highpass";
    filter.frequency.value = 700;

    gain.gain.setValueAtTime(0.15, startTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001, startTime + 0.12
    );

    source.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);

    source.start(startTime);
    source.stop(startTime + 0.12);
}

// 3. Level completed
function playLevelCompleteSound() {
    if (!audioContext) return;

    const now = audioContext.currentTime;

    // Victory melody
    playNote(523, now, 0.35);
    playNote(659, now + 0.15, 0.35);
    playNote(784, now + 0.30, 0.45);
    playNote(1046, now + 0.50, 0.65);

    // Short applause
    for (let i = 0; i < 7; i++) {
        playClap(now + 0.65 + i * 0.13);
    }
}



// Generate one block's value
function generateBlockValue() {
    const units =
        1 + Math.floor(Math.random() * (MAX_BLOCK_VALUE / MIN_BLOCK_VALUE));

    return units * MIN_BLOCK_VALUE;
}



function generateBlockValues() {

    const minUnits = getMinBlockValue(currentLevel) / 10;
    const maxUnits = getMaxBlockValue(currentLevel) / 10;

    const targetUnits = levelTarget / 10;

    // Calculate average value for current level
    const averageUnits = (minUnits + maxUnits) / 2;

    const blockCount = Math.ceil(targetUnits / averageUnits);

    // Start with minimum value
    const values = Array(blockCount).fill(minUnits);

    let remainingUnits =
        targetUnits - (blockCount * minUnits);

    // Distribute remaining value randomly
    while (remainingUnits > 0) {

        const availableIndexes = [];

        for (let i = 0; i < values.length; i++) {
            if (values[i] < maxUnits) {
                availableIndexes.push(i);
            }
        }

        if (availableIndexes.length === 0) {
            break;
        }

        const randomIndex =
            availableIndexes[
                Math.floor(Math.random() * availableIndexes.length)
            ];

        values[randomIndex]++;
        remainingUnits--;
    }

    const finalValues = values.map(function(value) {
        return value * 10;
    });

    console.log("Generated Block Values:", finalValues);
    console.log("Total Block Value:", finalValues.reduce((a, b) => a + b, 0));

    return finalValues;
}



function createBlocks() {
    blocks = [];

    // Generate all 16 block values and keep them in a queue
    blockQueue = generateBlockValues();

    // Shuffle the queue
    for (let i = blockQueue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [blockQueue[i], blockQueue[j]] =
            [blockQueue[j], blockQueue[i]];
    }

    // Show only 2 to 4 blocks initially
    spawnNewBlocks();
}


function spawnNewBlocks() {
    const availableColumns = [];

    for (let column = 0; column < COLUMNS; column++) {
        availableColumns.push(column);
    }

    // Add only 2 to 4 blocks at a time
    const blockCount = Math.min(
        2 + Math.floor(Math.random() * 3),
        blockQueue.length
    );

    for (let i = 0; i < blockCount; i++) {
        if (blockQueue.length === 0) {
            break;
        }

        const randomIndex =
            Math.floor(Math.random() * availableColumns.length);

        const column = availableColumns.splice(randomIndex, 1)[0];

        const health = blockQueue.shift();

        blocks.push({
            x: column * CELL_SIZE,
            y: 50,
            width: blockWidth,
            height: blockHeight,
            health: health
        });
    }
}






// Draw colourful blocks
function drawBlocks() {
    const blockColors = [
        "#2892c0", // Blue
        "#37a760", // Green
        "#f3b312", // Yellow
        "#f745a1", // Pink
        "#8d6fea", // Purple
        "#bd1111" // Red
    ];

    blocks.forEach(function(block, index) {
        if (block.health <= 0) {
            return;
        }

        const gap = 2;
        const color = blockColors[index % blockColors.length];

        ctx.fillStyle = color;

        ctx.fillRect(
            block.x + gap,
            block.y + gap,
            block.width - gap * 2,
            block.height - gap * 2
        );

        ctx.fillStyle = "white";
        ctx.font = "bold 18px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillText(
            block.health,
            block.x + block.width / 2,
            block.y + block.height / 2
        );
    });
}




// Draw moving balls
function drawBalls() {
    balls.forEach(function(ball) {
        if (!ball) {
            return;
        }

        ctx.beginPath();

        ctx.arc(
            ball.x,
            ball.y,
            ballRadius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#38bdf8";
        ctx.fill();

        ctx.closePath();
    });
}


// Draw launcher
function drawLauncher() {
    ctx.beginPath();

    ctx.arc(
        launcherX,
        launcherY,
        ballRadius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "#38bdf8";
    ctx.fill();

    ctx.closePath();

    ctx.fillStyle = "white";
    ctx.font = "12px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        ballCount,
        launcherX,
        launcherY + 25
    );
}

// Draw extra ball reward popup
function drawBallReward() {
    if (!showBallReward) {
        return;
    }

    ctx.save();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        ballRewardText,
        GAME_WIDTH / 2,
        launcherY - 30
    );

    ctx.restore();

    ballRewardTimer--;

    if (ballRewardTimer <= 0) {
        showBallReward = false;
    }
}


// Draw aiming line
function drawAimLine() {
    if (
        !gameStarted ||
        gameOver ||
        isVolleyActive ||
        levelCompleted
    ) {
        return;
    }

    ctx.beginPath();

    ctx.moveTo(launcherX, launcherY);
    ctx.lineTo(aimX, aimY);

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);

    ctx.stroke();

    ctx.setLineDash([]);
    ctx.closePath();
}


// Draw bottom line
function drawBottomLine() {
    ctx.beginPath();

    ctx.moveTo(0, bottomLine);
    ctx.lineTo(GAME_WIDTH, bottomLine);

    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;

    ctx.stroke();
    ctx.closePath();
}


// Update level progress
function updateLevelProgress() {
    if (levelName) {
        levelName.textContent = "Level " + currentLevel;
    }

    if (levelProgress) {
        levelProgress.textContent =
            levelHits + " / " + levelTarget;
    }

    if (progressBar) {
        const percentage =
            Math.min((levelHits / levelTarget) * 100, 100);

        progressBar.style.width = percentage + "%";
    }

    if (levelHits >= levelTarget && !levelCompleted) {
        completeLevel();
    }
}


// Complete level
function completeLevel() {
    if (levelCompleted) {
        return;
    }

    levelCompleted = true;
    playLevelCompleteSound();

    // Save completed level
    if (!completedLevels.includes(currentLevel)) {
        completedLevels.push(currentLevel);
    }

    // Save next level
    saveProgress(currentLevel + 1);

    // Remove all blocks when level is completed
    blocks = [];
    blockQueue = [];

    isVolleyActive = false;
    isDraggingAim = false;

    balls = [];

    if (levelCompleteScreen) {
        levelCompleteScreen.style.display = "block";
    }

    if (levelName) {
        levelName.textContent =
            "Level " + currentLevel + " Completed!";
    }

    drawGame();
}


// Get pointer position
function getPointerPosition(event) {
    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY
    };
}


// Start aiming
canvas.addEventListener("pointerdown", function(event) {
    if (
        !gameStarted ||
        gameOver ||
        isVolleyActive ||
        levelCompleted
    ) {
        return;
    }

    isDraggingAim = true;

    const position = getPointerPosition(event);

    aimX = position.x;
    aimY = position.y;

    canvas.setPointerCapture(event.pointerId);

    drawGame();
});


// Move aiming line
canvas.addEventListener("pointermove", function(event) {
    if (!isDraggingAim) {
        return;
    }

    const position = getPointerPosition(event);

    aimX = position.x;
    aimY = position.y;

    drawGame();
});


// Shoot balls
canvas.addEventListener("pointerup", function(event) {
    if (!isDraggingAim) {
        return;
    }

    isDraggingAim = false;

    const position = getPointerPosition(event);

    const dx = position.x - launcherX;
    const dy = position.y - launcherY;

    // Shoot upward only
if (dy >= -10) {
    console.log("Launch blocked. dy:", dy);
    drawGame();
    return;
}

console.log("Launch allowed. dy:", dy);

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance === 0) {
        drawGame();
        return;
    }

    shotSpeedX = (dx / distance) * ballSpeed;
    shotSpeedY = (dy / distance) * ballSpeed;

    isVolleyActive = true;

    balls = [];
    ballsLaunched = 0;
    launchTimer = 0;

    launchBall();
});


// Launch one ball
function launchBall() {
    if (ballsLaunched >= ballCount) {
        return;
    }

    balls.push({
        x: launcherX,
        y: launcherY,
        vx: shotSpeedX,
        vy: shotSpeedY
    });

    ballsLaunched++;
}


// Block collision
function checkBlockCollision(ball, previousX, previousY) {
    for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];

        if (block.health <= 0) {
            continue;
        }

        const collision =
            ball.x + ballRadius > block.x &&
            ball.x - ballRadius < block.x + block.width &&
            ball.y + ballRadius > block.y &&
            ball.y - ballRadius < block.y + block.height;

        if (!collision) {
            continue;
        }

        // Damage block
        block.health--;
        playBallHitSound();

        score++;

        if (scoreElement) {
            scoreElement.textContent = score;
        }
levelHits++;

if (
    !halfwayRewardGiven &&
    levelHits >= levelTarget * 0.5
) {
    permanentBallCount += 5;
ballCount = permanentBallCount;

halfwayRewardGiven = true;

// Show +5 balls popup
showBallReward = true;
ballRewardTimer = 90;
playExtraBallsSound();
}

updateLevelProgress();

        // Bounce from top
        if (previousY + ballRadius <= block.y) {
            ball.vy *= -1;
            ball.y = block.y - ballRadius;
        }

        // Bounce from bottom
        else if (
            previousY - ballRadius >=
            block.y + block.height
        ) {
            ball.vy *= -1;
            ball.y = block.y + block.height + ballRadius;
        }

        // Bounce from left
        else if (previousX + ballRadius <= block.x) {
            ball.vx *= -1;
            ball.x = block.x - ballRadius;
        }

        // Bounce from right
        else if (
            previousX - ballRadius >=
            block.x + block.width
        ) {
            ball.vx *= -1;
            ball.x = block.x + block.width + ballRadius;
        }

        else {
            ball.vy *= -1;
        }

        break;
    }
}


// Update one ball
function updateOneBall(ball) {
    const previousX = ball.x;
    const previousY = ball.y;

    ball.x += ball.vx;
    ball.y += ball.vy;

    // Left wall
    if (ball.x <= ballRadius) {
        ball.x = ballRadius;
        ball.vx *= -1;
    }

    // Right wall
    if (ball.x >= GAME_WIDTH - ballRadius) {
        ball.x = GAME_WIDTH - ballRadius;
        ball.vx *= -1;
    }

    // Top wall
    if (ball.y <= ballRadius) {
        ball.y = ballRadius;
        ball.vy *= -1;
    }

    checkBlockCollision(ball, previousX, previousY);

    // Ball returns to launcher
    if (ball.y >= launcherY && ball.vy > 0) {
        return true;
    }

    return false;
}


// Update all balls
// Update all balls
function updateBalls() {

    // Fast recall animation
    if (isRecallingBalls) {

        const recallSpeed = 24;

        for (let i = balls.length - 1; i >= 0; i--) {

            const ball = balls[i];

            if (!ball) {
                balls.splice(i, 1);
                continue;
            }

            const dx = launcherX - ball.x;
            const dy = launcherY - ball.y;

            const distance = Math.hypot(dx, dy);

            if (distance <= recallSpeed) {

                balls.splice(i, 1);

            } else {

                ball.x += (dx / distance) * recallSpeed;
                ball.y += (dy / distance) * recallSpeed;

            }
        }

        return;
    }

    // Normal ball movement
    for (let i = balls.length - 1; i >= 0; i--) {

        if (!balls[i]) {
            balls.splice(i, 1);
            continue;
        }

        const returned = updateOneBall(balls[i]);

        if (returned) {
            balls.splice(i, 1);
        }
    }
}


// Move blocks down
function moveBlocksDown() {
    blocks.forEach(function(block) {
        if (block.health > 0) {
            block.y += blockHeight + 10;
        }
    });

    // Check if blocks reached bottom
    for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];

        if (
            block.health > 0 &&
            block.y + block.height >= bottomLine
        ) {
            endGame();
            return;
        }
    }

    // Add only a few new blocks after moving existing blocks
    if (!gameOver && !levelCompleted) {
        spawnNewBlocks();
    }
}


// Finish volley
function finishVolley() {

    isVolleyActive = false;
    isRecallingBalls = false;

    balls = [];

    if (levelCompleted) {
        return;
    }

    moveBlocksDown();

    drawGame();
}


// End game
function endGame() {
    gameOver = true;
    gameStarted = false;

    isVolleyActive = false;
    isDraggingAim = false;

    balls = [];

    startButton.textContent = "Restart Game";

    drawGame();
}


// Draw game over screen
function drawGameOver() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";

    ctx.fillRect(
        0,
        0,
        GAME_WIDTH,
        GAME_HEIGHT
    );

    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 36px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "GAME OVER",
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 - 20
    );

    ctx.fillStyle = "white";
    ctx.font = "20px Arial";

    ctx.fillText(
        "Score: " + score,
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 25
    );
}


// Draw game
function drawGame() {
    ctx.clearRect(
        0,
        0,
        GAME_WIDTH,
        GAME_HEIGHT
    );

    drawBlocks();
    drawBottomLine();
    drawAimLine();
    drawLauncher();
    drawBalls();
    drawBallReward();

    if (gameOver) {
        drawGameOver();
    }
}


// Reset game
function resetGame() {
   score = 0;

// Use saved permanent ball count
ballCount = permanentBallCount;
// Debug
console.log("Current Level:", currentLevel);
console.log("Permanent Ball Count:", permanentBallCount);
console.log("Ball Count:", ballCount);

    levelHits = 0;
levelTarget = LEVEL_TARGET * currentLevel;
levelCompleted = false;
halfwayRewardGiven = false;
    balls = [];

    shotSpeedX = 0;
    shotSpeedY = 0;

    isDraggingAim = false;
    isVolleyActive = false;
    isRecallingBalls = false;

    ballsLaunched = 0;
    launchTimer = 0;

    gameOver = false;
    gameStarted = true;

    aimX = launcherX;
    aimY = launcherY - 100;

    if (scoreElement) {
        scoreElement.textContent = score;
    }

    if (levelCompleteScreen) {
        levelCompleteScreen.style.display = "none";
    }

    startButton.textContent = "Restart";

    createBlocks();
    updateLevelProgress();
    drawGame();
}


// Start or restart current level
startButton.addEventListener("click", function() {
    unlockAudio();
    resetGame();
});

// Recall all balls and finish the current turn
function recallBalls() {

    if (
        !gameStarted ||
        gameOver ||
        levelCompleted ||
        !isVolleyActive ||
        isRecallingBalls
    ) {
        return;
    }

    // Start fast recall animation
    isRecallingBalls = true;

    // Cancel remaining ball launches
    ballsLaunched = ballCount;
    launchTimer = 0;

    // Stop aiming
    isDraggingAim = false;
}


// Recall button click
if (recallButton) {
    recallButton.addEventListener("click", recallBalls);
}




// Next level
if (nextLevelButton) {
    nextLevelButton.addEventListener("click", function() {
        if (!levelCompleted) {
            return;
        }

        currentLevel++;
updateLevelProgress();
        resetGame();
    });
}


// Initial setup
createBlocks();
resetGame();


// Game animation loop
function gameLoop() {
    if (gameStarted && !gameOver && !levelCompleted) {
        updateBalls();

        if (isVolleyActive) {
            if (ballsLaunched < ballCount) {
                launchTimer++;

                if (launchTimer >= launchGap) {
                    launchTimer = 0;
                    launchBall();
                }
            }

            if (
                ballsLaunched >= ballCount &&
                balls.length === 0
            ) {
                finishVolley();
            }
        }
    }

    drawGame();

    requestAnimationFrame(gameLoop);
}

gameLoop();
