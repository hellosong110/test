// 获取画布和上下文
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const finalScoreElement = document.getElementById('finalScore');
const gameOverElement = document.getElementById('gameOver');

// 游戏状态
let gameState = {
    running: false,
    paused: false,
    score: 0,
    gameOver: false
};

// 键盘输入状态
const keys = {};

// 玩家飞机类
class Player {
    constructor() {
        this.width = 40;
        this.height = 50;
        this.x = canvas.width / 2 - this.width / 2;
        this.y = canvas.height - this.height - 20;
        this.speed = 5;
        this.bullets = [];
        this.shootCooldown = 0;
        this.shootDelay = 15; // 射击间隔（帧数）
    }

    draw() {
        // 绘制飞机主体
        ctx.fillStyle = '#00ff00';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y);
        ctx.lineTo(this.x, this.y + this.height);
        ctx.lineTo(this.x + this.width / 2, this.y + this.height - 10);
        ctx.lineTo(this.x + this.width, this.y + this.height);
        ctx.closePath();
        ctx.fill();

        // 绘制驾驶舱
        ctx.fillStyle = '#00ffff';
        ctx.fillRect(this.x + this.width / 2 - 5, this.y + 10, 10, 15);
    }

    update() {
        // 移动控制
        if ((keys['ArrowLeft'] || keys['a'] || keys['A']) && this.x > 0) {
            this.x -= this.speed;
        }
        if ((keys['ArrowRight'] || keys['d'] || keys['D']) && this.x < canvas.width - this.width) {
            this.x += this.speed;
        }
        if ((keys['ArrowUp'] || keys['w'] || keys['W']) && this.y > 0) {
            this.y -= this.speed;
        }
        if ((keys['ArrowDown'] || keys['s'] || keys['S']) && this.y < canvas.height - this.height) {
            this.y += this.speed;
        }

        // 射击控制
        if (keys[' '] && this.shootCooldown === 0) {
            this.shoot();
            this.shootCooldown = this.shootDelay;
        }

        if (this.shootCooldown > 0) {
            this.shootCooldown--;
        }

        // 更新子弹
        this.bullets = this.bullets.filter(bullet => {
            bullet.update();
            return bullet.y > -bullet.height;
        });
    }

    shoot() {
        this.bullets.push(new Bullet(this.x + this.width / 2 - 2.5, this.y, -7));
    }

    checkCollision(enemy) {
        return this.x < enemy.x + enemy.width &&
               this.x + this.width > enemy.x &&
               this.y < enemy.y + enemy.height &&
               this.y + this.height > enemy.y;
    }
}

// 子弹类
class Bullet {
    constructor(x, y, speedY) {
        this.x = x;
        this.y = y;
        this.width = 5;
        this.height = 15;
        this.speedY = speedY;
    }

    draw() {
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    update() {
        this.y += this.speedY;
    }

    checkCollision(target) {
        return this.x < target.x + target.width &&
               this.x + this.width > target.x &&
               this.y < target.y + target.height &&
               this.y + this.height > target.y;
    }
}

// 敌人类
class Enemy {
    constructor() {
        this.width = 40;
        this.height = 40;
        this.x = Math.random() * (canvas.width - this.width);
        this.y = -this.height;
        this.speed = 2 + Math.random() * 2;
        this.health = 1;
    }

    draw() {
        // 绘制敌机
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y + this.height);
        ctx.lineTo(this.x, this.y);
        ctx.lineTo(this.x + this.width / 2, this.y + 10);
        ctx.lineTo(this.x + this.width, this.y);
        ctx.closePath();
        ctx.fill();

        // 绘制敌机窗口
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(this.x + this.width / 2 - 5, this.y + this.height - 15, 10, 10);
    }

    update() {
        this.y += this.speed;
    }

    isOffScreen() {
        return this.y > canvas.height;
    }
}

// 粒子效果类（爆炸效果）
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 5;
        this.vy = (Math.random() - 0.5) * 5;
        this.radius = Math.random() * 3 + 1;
        this.color = color;
        this.life = 30;
        this.maxLife = 30;
    }

    draw() {
        ctx.globalAlpha = this.life / this.maxLife;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
    }

    isDead() {
        return this.life <= 0;
    }
}

// 游戏对象
const player = new Player();
let enemies = [];
let particles = [];
let enemySpawnTimer = 0;
let enemySpawnRate = 60; // 每60帧生成一个敌人

// 创建爆炸效果
function createExplosion(x, y, color) {
    for (let i = 0; i < 15; i++) {
        particles.push(new Particle(x, y, color));
    }
}

// 生成敌人
function spawnEnemy() {
    enemies.push(new Enemy());
}

// 更新游戏
function update() {
    if (gameState.gameOver || gameState.paused) return;

    // 更新玩家
    player.update();

    // 生成敌人
    enemySpawnTimer++;
    if (enemySpawnTimer >= enemySpawnRate) {
        spawnEnemy();
        enemySpawnTimer = 0;
        // 逐渐增加难度
        if (enemySpawnRate > 30) {
            enemySpawnRate -= 0.5;
        }
    }

    // 更新敌人
    enemies = enemies.filter(enemy => {
        enemy.update();

        // 检查玩家碰撞
        if (player.checkCollision(enemy)) {
            endGame();
            return false;
        }

        // 检查子弹碰撞
        for (let i = player.bullets.length - 1; i >= 0; i--) {
            if (player.bullets[i].checkCollision(enemy)) {
                player.bullets.splice(i, 1);
                gameState.score += 10;
                scoreElement.textContent = gameState.score;
                createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ff6600');
                return false;
            }
        }

        return !enemy.isOffScreen();
    });

    // 更新粒子
    particles = particles.filter(particle => {
        particle.update();
        return !particle.isDead();
    });
}

// 渲染游戏
function draw() {
    // 清空画布
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制星空背景
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 50; i++) {
        const x = (i * 37) % canvas.width;
        const y = ((i * 73 + Date.now() * 0.05) % canvas.height);
        ctx.fillRect(x, y, 1, 1);
    }

    // 绘制粒子
    particles.forEach(particle => particle.draw());

    // 绘制敌人
    enemies.forEach(enemy => enemy.draw());

    // 绘制玩家
    player.draw();

    // 绘制子弹
    player.bullets.forEach(bullet => bullet.draw());

    // 绘制暂停提示
    if (gameState.paused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#fff';
        ctx.font = '48px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('暂停', canvas.width / 2, canvas.height / 2);
        ctx.textAlign = 'left';
    }
}

// 游戏主循环
function gameLoop() {
    update();
    draw();
    if (gameState.running) {
        requestAnimationFrame(gameLoop);
    }
}

// 结束游戏
function endGame() {
    gameState.gameOver = true;
    gameState.running = false;
    finalScoreElement.textContent = gameState.score;
    gameOverElement.style.display = 'block';
    createExplosion(player.x + player.width / 2, player.y + player.height / 2, '#00ff00');
}

// 重新开始游戏
function restartGame() {
    // 重置游戏状态
    gameState = {
        running: true,
        paused: false,
        score: 0,
        gameOver: false
    };

    // 重置玩家
    player.x = canvas.width / 2 - player.width / 2;
    player.y = canvas.height - player.height - 20;
    player.bullets = [];
    player.shootCooldown = 0;

    // 清空敌人和粒子
    enemies = [];
    particles = [];
    enemySpawnTimer = 0;
    enemySpawnRate = 60;

    // 更新UI
    scoreElement.textContent = '0';
    gameOverElement.style.display = 'none';

    // 开始游戏循环
    gameLoop();
}

// 键盘事件监听
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;

    // 暂停/继续
    if (e.key === 'p' || e.key === 'P') {
        if (gameState.running && !gameState.gameOver) {
            gameState.paused = !gameState.paused;
        }
    }

    // 防止空格键滚动页面
    if (e.key === ' ') {
        e.preventDefault();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// 启动游戏
gameState.running = true;
gameLoop();
