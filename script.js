
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startButton = document.getElementById("startButton");

// Game variables
let score = 0;
let ballCount = 30;

const launcherX = 200;
const launcherY = 550;
const ballRadius = 8;

const blockWidth = 70;
const blockHeight = 50;
const blockGap = 10;

// Bottom danger line
const bottomLine = 500;

// Ball position
let ballX = launcherX;
let ballY = launcherY;

// Ball movement
let ballSpeedX = 0;
let ballSpeedY = 0;
let ballSpeed = 6;

let isShooting = false;
let gameStarted = false;
let gameOver = false;

let isDraggingAim = false;

let aimX = launcherX;
let aimY = launcherY - 100;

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


// Create a new row of blocks
function createNewRow() {

    const columns = 4;

    let blocksCreated = 0;

    for (let i = 0; i < columns; i++) {

        // Some positions may remain empty
        if (Math.random() < 0.25) {
            continue;
        }

        // Random block health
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

        blocksCreated++;
    }

    // Make sure at least one block is created
    if (blocksCreated === 0) {

        const randomColumn = Math.floor(
            Math.random() * columns
        );

        blocks.push({
            x: 40 + randomColumn * 80,
            y: 50,
            width: blockWidth,
            height: blockHeight,
            health: 20
        });
    }
}


// Draw bottom danger line
function drawBottomLine() {

    ctx.beginPath();

    ctx.moveTo(0, bottomLine);
    ctx.lineTo(canvas.width, bottomLine);

    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;

    ctx.stroke();

    ctx.closePath();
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


// Draw ball
function drawBall() {

    ctx.beginPath();

    ctx.arc(
        ballX,
        ballY,
        ballRadius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "#38bdf8";
    ctx.fill();

    ctx.closePath();

    // Ball count below the ball
    ctx.fillStyle = "white";
    ctx.font = "12px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        ballCount,
        ballX,
        ballY + 25
    );
}


// Draw aiming line
function drawAimLine() {

    if (!gameStarted || isShooting || gameOver) {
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
    drawBall();

    if (gameOver) {
        drawGameOver();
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

    if (!gameStarted || isShooting || gameOver) {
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


// Shoot ball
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

    ballSpeedX = (dx / distance) * ballSpeed;
    ballSpeedY = (dy / distance) * ballSpeed;

    isShooting = true;

    drawGame();
});


// Check block collision
function checkBlockCollision(previousX, previousY) {

    for (let i = 0; i < blocks.length; i++) {

        const block = blocks[i];

        if (block.health <= 0) {
            continue;
        }

        if (
            ballX + ballRadius > block.x &&
            ballX - ballRadius < block.x + block.width &&
            ballY + ballRadius > block.y &&
            ballY - ballRadius < block.y + block.height
        ) {

            // Reduce block health
            block.health--;

            // Increase score
            score++;

            document.getElementById("score").textContent = score;

            // Bounce ball
            if (previousY + ballRadius <= block.y) {

                ballSpeedY *= -1;
                ballY = block.y - ballRadius;

            } else if (
                previousY - ballRadius >= block.y + block.height
            ) {

                ballSpeedY *= -1;
                ballY = block.y + block.height + ballRadius;

            } else if (previousX + ballRadius <= block.x) {

                ballSpeedX *= -1;
                ballX = block.x - ballRadius;

            } else if (
                previousX - ballRadius >= block.x + block.width
            ) {

                ballSpeedX *= -1;
                ballX = block.x + block.width + ballRadius;

            } else {

                ballSpeedY *= -1;
            }

            break;
        }
    }
}


// Move blocks down
function moveBlocksDown() {

    blocks.forEach(function(block) {

        block.y += blockHeight + blockGap;
    });

    // Add new row at top
    createNewRow();

    // Check if any block reached bottom line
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


// End game
function endGame() {

    gameOver = true;
    gameStarted = false;
    isShooting = false;

    startButton.textContent = "Restart Game";

    drawGame();
}


// Update ball
function updateBall() {

    if (!isShooting) {
        return;
    }

    const previousX = ballX;
    const previousY = ballY;

    // Move ball
    ballX += ballSpeedX;
    ballY += ballSpeedY;

    // Left wall
    if (ballX <= ballRadius) {

        ballX = ballRadius;
        ballSpeedX *= -1;
    }

    // Right wall
    if (ballX >= canvas.width - ballRadius) {

        ballX = canvas.width - ballRadius;
        ballSpeedX *= -1;
    }

    // Top wall
    if (ballY <= ballRadius) {

        ballY = ballRadius;
        ballSpeedY *= -1;
    }

    // Block collision
    checkBlockCollision(previousX, previousY);

    // Ball returns to launcher
    if (ballY >= launcherY) {

        ballY = launcherY;
        ballX = launcherX;

        isShooting = false;

        ballSpeedX = 0;
        ballSpeedY = 0;

        // Move blocks after turn
        moveBlocksDown();
    }
}


// Game animation
function gameLoop() {

    updateBall();

    drawGame();

    requestAnimationFrame(gameLoop);
}


// Start or restart game
startButton.addEventListener("click", function() {

    score = 0;
    ballCount = 30;

    ballX = launcherX;
    ballY = launcherY;

    ballSpeedX = 0;
    ballSpeedY = 0;

    isShooting = false;
    isDraggingAim = false;

    gameOver = false;
    gameStarted = true;

    createBlocks();

    document.getElementById("score").textContent = score;

    startButton.textContent = "Game Started";

    drawGame();
});


// Initial setup
createBlocks();

drawGame();

gameLoop();
