
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startButton = document.getElementById("startButton");

// Game variables
let score = 0;
let ballCount = 30;
// Level system
let currentLevel = 1;
let levelHits = 0;
let levelTarget = 90;
let levelCompleted = false;

const launcherX = 200;
const launcherY = 550;
const ballRadius = 8;

const blockWidth = 90;
const blockHeight = 50;
const bottomLine = 500;

// Ball system
let balls = [];

let ballSpeed = 10;
let shotSpeedX = 1;
let shotSpeedY = 8;

// Game states
let gameStarted = false;
let gameOver = false;
let isDraggingAim = false;
let isVolleyActive = false;

// Aiming
let aimX = launcherX;
let aimY = launcherY - 100;

// Volley system
let ballsLaunched = 0;
let launchTimer = 0;

// Launch a new ball every 3 frames
const launchGap = 6;

// Blocks
let blocks = [];


// Create initial blocks
function createBlocks() {

    blocks = [];

    const initialHealth = [30, 20, 15, 25];

    for (let i = 0; i < 4; i++) {

        blocks.push({
            x: 40 + i * 80,
            y: 50,
            width: blockWidth,
            height: blockHeight,
            health: initialHealth[i]
        });
    }
}


// Create new row of blocks
function createNewRow() {

    for (let i = 0; i < 4; i++) {

        // Leave some spaces empty
        if (Math.random() < 0.25) {
            continue;
        }

        const health = Math.floor(
            Math.random() * 6 + 3
        ) * 5;

        blocks.push({
            x: 40 + i * 80,
            y: 50,
            width: blockWidth,
            height: blockHeight,
            health: health
        });
    }
}


// Draw blocks
function drawBlocks() {

    blocks.forEach(function(block) {

        if (block.health <= 0) {
            return;
        }

        ctx.fillStyle = "#f97316";

        ctx.fillRect(
            block.x,
            block.y,
            block.width,
            block.height
        );

        ctx.fillStyle = "white";
        ctx.font = "20px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillText(
            block.health,
            block.x + block.width / 2,
            block.y + block.height / 2
        );
    });
}


// Draw all moving balls
function drawBalls() {

    balls.forEach(function(ball) {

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

    // Ball count below launcher
    ctx.fillStyle = "white";
    ctx.font = "12px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        ballCount,
        launcherX,
        launcherY + 25
    );
}


// Draw aiming line
function drawAimLine() {

    if (
        !gameStarted ||
        isVolleyActive ||
        gameOver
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
    ctx.lineTo(canvas.width, bottomLine);

    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;

    ctx.stroke();

    ctx.closePath();
}


// Draw game over screen
function drawGameOver() {

    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 36px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "GAME OVER",
        canvas.width / 2,
        canvas.height / 2 - 20
    );

    ctx.fillStyle = "white";
    ctx.font = "20px Arial";

    ctx.fillText(
        "Score: " + score,
        canvas.width / 2,
        canvas.height / 2 + 25
    );
}


// Draw game
function drawGame() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    drawBlocks();
    drawBottomLine();
    drawAimLine();
    drawLauncher();
    drawBalls();

    if (gameOver) {
        drawGameOver();
    }
}


function updateLevelProgress() {

    const levelName = document.getElementById("levelName");
    const levelProgress = document.getElementById("levelProgress");
    const progressBar = document.getElementById("progressBar");

    // Update level name
    levelName.textContent = "Level " + currentLevel;

    // Update hit count
    levelProgress.textContent =
        levelHits + " / " + levelTarget;

    // Calculate progress percentage
    let percentage =
        (levelHits / levelTarget) * 100;

    if (percentage > 100) {
        percentage = 100;
    }

    // Update progress bar
    progressBar.style.width = percentage + "%";

    // Check level completion
    if (levelHits >= levelTarget) {

        levelCompleted = true;
        document.getElementById("levelCompleteScreen").style.display = "block";

        levelName.textContent =
            "Level " + currentLevel + " Completed!";
    }
}



// Get mouse or touch position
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
        isVolleyActive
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

    // Shoot only upward
    if (dy >= -10) {
        drawGame();
        return;
    }

    const distance = Math.sqrt(
        dx * dx + dy * dy
    );

    shotSpeedX = (dx / distance) * ballSpeed;
    shotSpeedY = (dy / distance) * ballSpeed;

    // Start volley
    isVolleyActive = true;

    balls = [];

    ballsLaunched = 0;
    launchTimer = 0;

    // Launch the first ball immediately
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


// Check collision between ball and blocks
function checkBlockCollision(ball, previousX, previousY) {

    for (let i = 0; i < blocks.length; i++) {

        const block = blocks[i];

        if (block.health <= 0) {
            continue;
        }

        if (
            ball.x + ballRadius > block.x &&
            ball.x - ballRadius < block.x + block.width &&
            ball.y + ballRadius > block.y &&
            ball.y - ballRadius < block.y + block.height
        ) {

            // Reduce block health
            block.health--;

            // Increase score
            score++;

            document.getElementById("score").textContent = score;

            // Increase level progress
if (!levelCompleted) {
    levelHits++;
    updateLevelProgress();
}

            // Hit from top
            if (previousY + ballRadius <= block.y) {

                ball.vy *= -1;

                ball.y = block.y - ballRadius;

            // Hit from bottom
            } else if (
                previousY - ballRadius >= block.y + block.height
            ) {

                ball.vy *= -1;

                ball.y =
                    block.y + block.height + ballRadius;

            // Hit from left
            } else if (
                previousX + ballRadius <= block.x
            ) {

                ball.vx *= -1;

                ball.x = block.x - ballRadius;

            // Hit from right
            } else if (
                previousX - ballRadius >= block.x + block.width
            ) {

                ball.vx *= -1;

                ball.x =
                    block.x + block.width + ballRadius;

            } else {

                ball.vy *= -1;
            }

            break;
        }
    }
}


// Update one ball
function updateOneBall(ball) {

    const previousX = ball.x;
    const previousY = ball.y;

    // Move ball
    ball.x += ball.vx;
    ball.y += ball.vy;

    // Left wall
    if (ball.x <= ballRadius) {

        ball.x = ballRadius;

        ball.vx *= -1;
    }

    // Right wall
    if (ball.x >= canvas.width - ballRadius) {

        ball.x = canvas.width - ballRadius;

        ball.vx *= -1;
    }

    // Top wall
    if (ball.y <= ballRadius) {

        ball.y = ballRadius;

        ball.vy *= -1;
    }

    // Block collision
    checkBlockCollision(
        ball,
        previousX,
        previousY
    );

    // Ball returns to launcher
    if (
        ball.y >= launcherY &&
        ball.vy > 0
    ) {

        return true;
    }

    return false;
}


// Move blocks down
function moveBlocksDown() {

    blocks.forEach(function(block) {

        block.y += blockHeight + 10;
    });

    // Add new row
    createNewRow();

    // Check bottom line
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
}


// Finish volley
function finishVolley() {

    isVolleyActive = false;

    balls = [];

    // Move blocks only once after all balls return
    moveBlocksDown();

    drawGame();
}


// End game
function endGame() {

    gameOver = true;
    gameStarted = false;

    isVolleyActive = false;

    balls = [];

    startButton.textContent = "Restart Game";

    drawGame();
}


// Update all balls
function updateBalls() {

    // Update every ball currently on screen
    for (let i = balls.length - 1; i >= 0; i--) {

        const ball = balls[i];

        const returned = updateOneBall(ball);

        // Remove returned ball
        if (returned) {

            balls.splice(i, 1);
        }
    }
}


// Game animation
function gameLoop() {

    if (gameStarted && !gameOver) {

        // Move all balls
        updateBalls();

        if (isVolleyActive) {

            // Launch remaining balls quickly
            if (ballsLaunched < ballCount) {

                launchTimer++;

                if (launchTimer >= launchGap) {

                    launchTimer = 0;

                    launchBall();
                }
            }

            // All balls launched and returned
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


// Start or restart game
startButton.addEventListener("click", function() {

    score = 0;
    ballCount = 30;

    // Reset level progress
levelHits = 0;
levelCompleted = false;

document.getElementById("levelCompleteScreen").style.display = "none";

updateLevelProgress();

updateLevelProgress();

    balls = [];

    shotSpeedX = 5;
    shotSpeedY = 0;

    isDraggingAim = false;
    isVolleyActive = false;

    ballsLaunched = 0;
    launchTimer = 0;

    gameOver = false;
    gameStarted = true;

    createBlocks();

    document.getElementById("score").textContent = score;

    startButton.textContent = "Game Started";

    drawGame();
});


// Initial setup
createBlocks();

updateLevelProgress();

drawGame();

gameLoop();

document.getElementById("nextLevelButton").addEventListener("click", function () {

    currentLevel = 2;
    levelHits = 0;
    levelTarget = 200;
    levelCompleted = false;

    updateLevelProgress();

    document.getElementById("levelCompleteScreen").style.display = "none";

    document.getElementById("startButton").click();

});
