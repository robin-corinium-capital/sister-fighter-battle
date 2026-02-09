// Sister Fighter Game - Main Game Logic

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.state = 'menu'; // menu, weaponSelect, playing, gameOver
        
        this.keys = {};
        this.setupControls();
        
        // Game settings
        this.gravity = 0.8;
        this.bedY = 450; // Y position of the bed surface
        this.loopRunning = false;
        this.selectedWeapons = { player1: null, player2: null };
        this.frameCount = 0;
        this.lastFrameTime = Date.now();
        this.fps = 60;
        
        this.weapons = {
            pillow: { damage: 15, speed: 1.2, emoji: '☁️', name: 'Pillow' },
            spatula: { damage: 20, speed: 1.0, emoji: '🍳', name: 'Spatula' },
            hairbrush: { damage: 18, speed: 1.1, emoji: '🪮', name: 'Hairbrush' },
            remote: { damage: 25, speed: 0.8, emoji: '📱', name: 'Remote' },
            shoe: { damage: 22, speed: 0.9, emoji: '👟', name: 'Shoe' },
            book: { damage: 30, speed: 0.7, emoji: '📕', name: 'Book' }
        };
        
        this.initPlayers();
    }
    
    initPlayers() {
        this.player1 = {
            x: 350,
            y: this.bedY - 120,
            width: 60,
            height: 120,
            velocityX: 0,
            velocityY: 0,
            health: 100,
            maxHealth: 100,
            isJumping: false,
            facingRight: true,
            color: '#ff006e',
            name: 'Big Sis',
            weapon: null,
            attacking: false,
            attackCooldown: 0,
            attackDuration: 0,
            stunned: false,
            stunnedTime: 0
        };
        
        this.player2 = {
            x: 750,
            y: this.bedY - 95,  // Adjusted for shorter height
            width: 55,           // Slightly narrower too
            height: 95,          // Shorter than Big Sis
            velocityX: 0,
            velocityY: 0,
            health: 100,
            maxHealth: 100,
            isJumping: false,
            facingRight: false,
            color: '#8338ec',
            name: 'Annoying Sis',
            weapon: null,
            attacking: false,
            attackCooldown: 0,
            attackDuration: 0,
            isAI: true,
            aiCooldown: 0,
            stunned: false,
            stunnedTime: 0
        };
    }
    
    setupControls() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
            
            if (e.key === ' ' && this.state === 'playing') {
                e.preventDefault();
                this.player1Attack();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
    }
    
    startWeaponSelect() {
        document.getElementById('menuScreen').style.display = 'none';
        document.getElementById('weaponSelect').style.display = 'block';
        this.state = 'weaponSelect';
    }
    
    selectWeapon(weaponType) {
        // Store weapons before starting game
        this.selectedWeapons = {
            player1: weaponType,
            player2: Object.keys(this.weapons)[Math.floor(Math.random() * Object.keys(this.weapons).length)]
        };
        
        document.getElementById('weaponSelect').style.display = 'none';
        this.startGame();
    }
    
    startGame() {
        this.state = 'playing';
        this.initPlayers();
        
        // Assign weapons after init
        this.player1.weapon = this.selectedWeapons.player1;
        this.player2.weapon = this.selectedWeapons.player2;
        
        // Start game loop if not already running
        if (!this.loopRunning) {
            this.loopRunning = true;
            this.gameLoop();
        }
    }
    
    player1Attack() {
        if (this.player1.attackCooldown <= 0 && !this.player1.stunned) {
            this.player1.attacking = true;
            this.player1.attackCooldown = 30;
            this.player1.attackDuration = 12; // Attack animation lasts 12 frames
            
            // Check if hit connects with proper directional attack
            const weapon = this.weapons[this.player1.weapon];
            const attackRange = 100;
            
            // Calculate attack hitbox based on facing direction
            let hitConnected = false;
            if (this.player1.facingRight) {
                // Attacking to the right
                hitConnected = this.player2.x >= this.player1.x && 
                              this.player2.x - this.player1.x < attackRange;
            } else {
                // Attacking to the left
                hitConnected = this.player2.x <= this.player1.x && 
                              this.player1.x - this.player2.x < attackRange;
            }
            
            if (hitConnected) {
                // Always deal damage when hit connects, even if already stunned
                this.player2.health -= weapon.damage;
                this.player2.stunned = true;
                this.player2.stunnedTime = 20; // Reset stun timer
                
                // Reduced knockback - was too strong
                const direction = this.player1.facingRight ? 1 : -1;
                this.player2.velocityX = direction * 6;
                this.player2.velocityY = -5; // Reduced upward knockback
                
                if (this.player2.health <= 0) {
                    this.endGame(this.player1);
                }
            }
        }
    }
    
    updateAI() {
        if (this.state !== 'playing') return;
        
        // Slow down while stunned and decrement stun timer
        if (this.player2.stunned) {
            this.player2.stunnedTime--;
            this.player2.velocityX *= 0.85;
            if (this.player2.stunnedTime <= 0) {
                this.player2.stunned = false;
                this.player2.velocityX = 0;
            }
            return;
        }
        
        this.player2.aiCooldown--;
        
        if (this.player2.aiCooldown <= 0) {
            const distance = this.player2.x - this.player1.x;
            const absDistance = Math.abs(distance);
            
            // Always face the player
            if (distance > 0) {
                this.player2.facingRight = false;
            } else {
                this.player2.facingRight = true;
            }
            
            // Keep optimal fighting distance
            const optimalDistance = 80;
            
            if (absDistance > optimalDistance + 20) {
                // Too far, move closer
                if (distance > 0) {
                    this.player2.velocityX = -4;
                } else {
                    this.player2.velocityX = 4;
                }
            } else if (absDistance < optimalDistance - 20) {
                // Too close, back up
                if (distance > 0) {
                    this.player2.velocityX = 3;
                } else {
                    this.player2.velocityX = -3;
                }
            } else {
                // Good distance, stop moving
                this.player2.velocityX = 0;
                
                // Attack if in good range
                if (this.player2.attackCooldown <= 0 && Math.random() > 0.2) {
                    this.player2.attacking = true;
                    this.player2.attackCooldown = 35;
                    this.player2.attackDuration = 12; // Attack animation lasts 12 frames
                    
                    const weapon = this.weapons[this.player2.weapon];
                    const attackRange = 100;
                    
                    // Check directional attack
                    let hitConnected = false;
                    if (this.player2.facingRight) {
                        hitConnected = this.player1.x >= this.player2.x && 
                                      this.player1.x - this.player2.x < attackRange;
                    } else {
                        hitConnected = this.player1.x <= this.player2.x && 
                                      this.player2.x - this.player1.x < attackRange;
                    }
                    
                    if (hitConnected) {
                        // Always deal damage when hit connects, even if already stunned
                        this.player1.health -= weapon.damage;
                        this.player1.stunned = true;
                        this.player1.stunnedTime = 20; // Reset stun timer
                        
                        // Reduced knockback - was too strong
                        const direction = this.player2.facingRight ? 1 : -1;
                        this.player1.velocityX = direction * 6;
                        this.player1.velocityY = -5;
                        
                        if (this.player1.health <= 0) {
                            this.endGame(this.player2);
                        }
                    }
                }
            }
            
            // Random jump
            if (Math.random() > 0.97 && !this.player2.isJumping) {
                this.player2.velocityY = -15;
                this.player2.isJumping = true;
            }
            
            this.player2.aiCooldown = 8;
        }
    }
    
    update() {
        if (this.state !== 'playing') return;
        
        // Safety check
        if (!this.player1 || !this.player2) {
            console.error('Players not initialized!');
            return;
        }
        
        // Update Player 1 (human)
        if (!this.player1.stunned) {
            if (this.keys['ArrowLeft']) {
                this.player1.velocityX = -5;
                this.player1.facingRight = false;
            } else if (this.keys['ArrowRight']) {
                this.player1.velocityX = 5;
                this.player1.facingRight = true;
            } else {
                this.player1.velocityX = 0;
            }
            
            if (this.keys['ArrowUp'] && !this.player1.isJumping) {
                this.player1.velocityY = -15;
                this.player1.isJumping = true;
            }
        } else {
            this.player1.stunnedTime--;
            if (this.player1.stunnedTime <= 0) {
                this.player1.stunned = false;
                this.player1.velocityX = 0; // Stop completely after stun
            } else {
                // Gradually slow down during stun
                this.player1.velocityX *= 0.85;
            }
        }
        
        // Update AI
        this.updateAI();
        
        // Apply physics to both players
        [this.player1, this.player2].forEach(player => {
            player.velocityY += this.gravity;
            player.x += player.velocityX;
            player.y += player.velocityY;
            
            // Boundary collision (bed edges - smaller bed)
            if (player.x < 280) player.x = 280;
            if (player.x > 850) player.x = 850;
            
            // Ground collision (bed surface)
            if (player.y + player.height > this.bedY) {
                player.y = this.bedY - player.height;
                player.velocityY = 0;
                player.isJumping = false;
            }
            
            // Update cooldowns and attack duration
            if (player.attackCooldown > 0) player.attackCooldown--;
            if (player.attackDuration > 0) {
                player.attackDuration--;
                if (player.attackDuration === 0) {
                    player.attacking = false;
                }
            }
        });
        
        // Player collision detection - prevent overlap
        this.handlePlayerCollision();
    }
    
    handlePlayerCollision() {
        const p1 = this.player1;
        const p2 = this.player2;
        
        if (!p1 || !p2) return; // Safety check
        
        // Calculate distance between players
        const distance = Math.abs(p1.x - p2.x);
        const minDistance = 70; // Minimum distance between players
        
        // If too close, push them apart
        if (distance < minDistance && distance > 0) {
            const overlap = minDistance - distance;
            const pushAmount = Math.min(overlap / 2, 10); // Limit push amount to prevent extreme values
            
            if (p1.x < p2.x) {
                // Player 1 is on the left
                p1.x -= pushAmount;
                p2.x += pushAmount;
                
                // Prevent moving through each other
                if (!p1.stunned && p1.velocityX > 0) p1.velocityX = 0;
                if (!p2.stunned && p2.velocityX < 0) p2.velocityX = 0;
            } else if (p1.x > p2.x) {
                // Player 2 is on the left
                p2.x -= pushAmount;
                p1.x += pushAmount;
                
                // Prevent moving through each other
                if (!p2.stunned && p2.velocityX > 0) p2.velocityX = 0;
                if (!p1.stunned && p1.velocityX < 0) p1.velocityX = 0;
            }
            
            // Ensure they stay within bounds after collision (smaller bed)
            p1.x = Math.max(280, Math.min(850, p1.x));
            p2.x = Math.max(280, Math.min(850, p2.x));
        }
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#1a1a2e';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw bedroom background
        this.drawBackground();
        
        // Draw bed
        this.drawBed();
        
        // Draw dog in front of the bed
        this.drawDog();
        
        // Draw players
        this.drawPlayer(this.player1);
        this.drawPlayer(this.player2);
        
        // Draw attack indicators
        this.drawAttackIndicators();
        
        // Draw UI
        this.drawUI();
    }
    
    drawBackground() {
        // Wall
        this.ctx.fillStyle = '#e6b3ff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.bedY - 100);
        
        // Floor
        this.ctx.fillStyle = '#ffd6a5';
        this.ctx.fillRect(0, this.bedY + 200, this.canvas.width, this.canvas.height);
        
        // Window
        this.ctx.fillStyle = '#87ceeb';
        this.ctx.fillRect(50, 100, 200, 250);
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 5;
        this.ctx.strokeRect(50, 100, 200, 250);
        this.ctx.beginPath();
        this.ctx.moveTo(150, 100);
        this.ctx.lineTo(150, 350);
        this.ctx.moveTo(50, 225);
        this.ctx.lineTo(250, 225);
        this.ctx.stroke();
        
        // Poster
        this.ctx.fillStyle = '#ff6b9d';
        this.ctx.fillRect(900, 120, 180, 220);
        this.ctx.font = 'bold 40px Comic Sans MS';
        this.ctx.fillStyle = 'white';
        this.ctx.fillText('🌟', 960, 180);
        this.ctx.font = '20px Comic Sans MS';
        this.ctx.fillText('SISTERS', 930, 250);
        this.ctx.fillText('FOREVER', 930, 280);
    }
    
    drawDog() {
        // Dog on the floor in front of the bed on the right side, facing left towards the bed/fight
        const dogX = 980;
        const dogY = this.bedY + 100; // In front of the bed, on the floor
        
        // Dog body
        this.ctx.fillStyle = '#d4a574'; // Tan color
        this.ctx.beginPath();
        this.ctx.ellipse(dogX, dogY, 35, 25, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Dog head (facing left)
        this.ctx.beginPath();
        this.ctx.ellipse(dogX - 30, dogY - 10, 25, 22, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Dog ears (floppy)
        this.ctx.fillStyle = '#b8935f';
        this.ctx.beginPath();
        this.ctx.ellipse(dogX - 20, dogY - 22, 12, 18, 0.3, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.ellipse(dogX - 40, dogY - 22, 12, 18, -0.3, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Dog snout (facing left)
        this.ctx.fillStyle = '#c9a87c';
        this.ctx.beginPath();
        this.ctx.ellipse(dogX - 42, dogY - 5, 12, 10, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Dog nose
        this.ctx.fillStyle = '#000';
        this.ctx.beginPath();
        this.ctx.ellipse(dogX - 45, dogY - 8, 5, 4, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Dog eyes (facing left)
        this.ctx.fillStyle = '#000';
        this.ctx.beginPath();
        this.ctx.arc(dogX - 22, dogY - 15, 3, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.arc(dogX - 35, dogY - 15, 3, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Dog tail (wagging to the right!)
        this.ctx.strokeStyle = '#d4a574';
        this.ctx.lineWidth = 8;
        this.ctx.beginPath();
        this.ctx.moveTo(dogX + 30, dogY + 10);
        this.ctx.quadraticCurveTo(dogX + 40, dogY - 10, dogX + 35, dogY - 25);
        this.ctx.stroke();
        
        // Dog legs (on the ground)
        this.ctx.fillStyle = '#d4a574';
        this.ctx.fillRect(dogX - 20, dogY + 5, 8, 20);
        this.ctx.fillRect(dogX - 5, dogY + 5, 8, 20);
        this.ctx.fillRect(dogX + 5, dogY + 15, 8, 20);
        this.ctx.fillRect(dogX + 15, dogY + 15, 8, 20);
        
        // Dog paws
        this.ctx.fillStyle = '#b8935f';
        this.ctx.fillRect(dogX - 22, dogY + 23, 12, 5);
        this.ctx.fillRect(dogX - 7, dogY + 23, 12, 5);
        this.ctx.fillRect(dogX + 3, dogY + 33, 12, 5);
        this.ctx.fillRect(dogX + 13, dogY + 33, 12, 5);
    }
    
    drawBed() {
        // Bed frame (smaller)
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(250, this.bedY + 10, 700, 20);
        this.ctx.fillRect(250, this.bedY + 30, 30, 170);
        this.ctx.fillRect(920, this.bedY + 30, 30, 170);
        
        // Mattress (smaller)
        this.ctx.fillStyle = '#fff';
        this.ctx.fillRect(280, this.bedY - 50, 640, 60);
        this.ctx.strokeStyle = '#ddd';
        this.ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(280 + i * 80, this.bedY - 50);
            this.ctx.lineTo(280 + i * 80, this.bedY + 10);
            this.ctx.stroke();
        }
        
        // Blanket (smaller)
        this.ctx.fillStyle = '#ff69b4';
        this.ctx.fillRect(280, this.bedY - 30, 640, 40);
        
        // Pillow on left side (smaller)
        this.ctx.fillStyle = '#e6e6fa';
        this.ctx.beginPath();
        this.ctx.ellipse(350, this.bedY - 70, 60, 25, 0, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawPlayer(player) {
        const ctx = this.ctx;
        
        // Scale factor for smaller player
        const scale = player.height / 120;
        const headSize = 25 * scale;
        const hairSize = 28 * scale;
        const faceSize = 20 * scale;
        const centerX = player.x + player.width / 2;
        
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(centerX, this.bedY - 5, player.width / 2, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Stunned stars
        if (player.stunned) {
            ctx.font = (20 * scale) + 'px Arial';
            ctx.fillText('⭐', player.x - 10, player.y - 20);
            ctx.fillText('✨', player.x + player.width, player.y - 15);
            ctx.fillText('💫', player.x + player.width / 2 - 10, player.y - 25);
        }
        
        // Body (proportional to height) - ends where legs begin
        ctx.fillStyle = player.color;
        const bodyHeight = 60 * scale; // Shorter body so legs are visible
        ctx.fillRect(player.x, player.y + (40 * scale), player.width, bodyHeight);
        
        // Head
        ctx.beginPath();
        ctx.arc(centerX, player.y + (20 * scale), headSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Hair
        ctx.fillStyle = player === this.player1 ? '#4a2020' : '#ffd700';
        ctx.beginPath();
        ctx.arc(centerX, player.y + (10 * scale), hairSize, Math.PI, Math.PI * 2);
        ctx.fill();
        
        // Face
        ctx.fillStyle = '#ffd7ba';
        ctx.beginPath();
        ctx.arc(centerX, player.y + (20 * scale), faceSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Eyes
        ctx.fillStyle = 'black';
        const eyeX = player.facingRight ? 5 * scale : -5 * scale;
        const eyeSize = 4 * scale;
        ctx.fillRect(centerX - (8 * scale) + eyeX, player.y + (15 * scale), eyeSize, eyeSize * 1.5);
        ctx.fillRect(centerX + (4 * scale) + eyeX, player.y + (15 * scale), eyeSize, eyeSize * 1.5);
        
        // Mouth
        if (player.attacking) {
            ctx.strokeStyle = 'red';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(centerX, player.y + (27 * scale), 8 * scale, 0, Math.PI);
            ctx.stroke();
        }
        
        // Arms
        ctx.fillStyle = player.color;
        const armWidth = 15 * scale;
        const armHeight = 40 * scale;
        if (player.attacking) {
            const armX = player.facingRight ? player.x + player.width : player.x - (40 * scale);
            ctx.fillRect(armX, player.y + (50 * scale), 40 * scale, armWidth);
        } else {
            ctx.fillRect(player.x + (10 * scale), player.y + (50 * scale), armWidth, armHeight);
            ctx.fillRect(player.x + player.width - (25 * scale), player.y + (50 * scale), armWidth, armHeight);
        }
        
        // Legs - dark pants that stand out from body
        const legWidth = 18 * scale;
        const legStartY = player.y + (100 * scale); // Start at bottom of body
        const legHeight = player.height - (110 * scale); // Leave room for feet
        
        // Dark pants color for clear visibility
        const pantsColor = player === this.player1 ? '#990042' : '#5020a0';
        ctx.fillStyle = pantsColor;
        
        // Left leg with rounded top
        ctx.beginPath();
        ctx.moveTo(player.x + (13 * scale), legStartY + (5 * scale));
        ctx.lineTo(player.x + (13 * scale), legStartY + legHeight);
        ctx.lineTo(player.x + (13 * scale) + legWidth, legStartY + legHeight);
        ctx.lineTo(player.x + (13 * scale) + legWidth, legStartY + (5 * scale));
        ctx.arc(player.x + (13 * scale) + legWidth / 2, legStartY + (5 * scale), legWidth / 2, 0, Math.PI, true);
        ctx.closePath();
        ctx.fill();
        
        // Right leg with rounded top
        ctx.beginPath();
        ctx.moveTo(player.x + player.width - (31 * scale), legStartY + (5 * scale));
        ctx.lineTo(player.x + player.width - (31 * scale), legStartY + legHeight);
        ctx.lineTo(player.x + player.width - (31 * scale) + legWidth, legStartY + legHeight);
        ctx.lineTo(player.x + player.width - (31 * scale) + legWidth, legStartY + (5 * scale));
        ctx.arc(player.x + player.width - (31 * scale) + legWidth / 2, legStartY + (5 * scale), legWidth / 2, 0, Math.PI, true);
        ctx.closePath();
        ctx.fill();
        
        // Shoes - rounded for better look
        ctx.fillStyle = '#222'; // Dark shoe color
        const footWidth = 24 * scale;
        const footHeight = 12 * scale;
        const footY = player.y + player.height - (8 * scale);
        
        // Left shoe (rounded)
        ctx.beginPath();
        ctx.ellipse(player.x + (22 * scale), footY, footWidth / 2, footHeight / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Right shoe (rounded)
        ctx.beginPath();
        ctx.ellipse(player.x + player.width - (22 * scale), footY, footWidth / 2, footHeight / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Weapon
        if (player.weapon && player.attacking) {
            const weapon = this.weapons[player.weapon];
            ctx.font = (40 * scale) + 'px Arial';
            const weaponX = player.facingRight ? player.x + player.width + (20 * scale) : player.x - (50 * scale);
            ctx.fillText(weapon.emoji, weaponX, player.y + (60 * scale));
        }
    }
    
    drawAttackIndicators() {
        const ctx = this.ctx;
        
        // Draw attack range indicator for player 1 when attacking
        if (this.player1.attacking) {
            ctx.fillStyle = 'rgba(255, 0, 110, 0.3)';
            const attackX = this.player1.facingRight ? 
                           this.player1.x + this.player1.width : 
                           this.player1.x - 100;
            ctx.fillRect(attackX, this.player1.y, 100, this.player1.height);
        }
        
        // Draw attack range indicator for player 2 when attacking
        if (this.player2.attacking) {
            ctx.fillStyle = 'rgba(131, 56, 236, 0.3)';
            const attackX = this.player2.facingRight ? 
                           this.player2.x + this.player2.width : 
                           this.player2.x - 100;
            ctx.fillRect(attackX, this.player2.y, 100, this.player2.height);
        }
    }
    
    drawUI() {
        const ctx = this.ctx;
        
        // Health bars background
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(50, 30, 300, 50);
        ctx.fillRect(850, 30, 300, 50);
        
        // Player 1 health
        const health1Percent = this.player1.health / this.player1.maxHealth;
        ctx.fillStyle = health1Percent > 0.5 ? '#4ade80' : health1Percent > 0.25 ? '#fbbf24' : '#ef4444';
        ctx.fillRect(60, 40, 280 * health1Percent, 30);
        
        // Player 2 health
        const health2Percent = this.player2.health / this.player2.maxHealth;
        ctx.fillStyle = health2Percent > 0.5 ? '#4ade80' : health2Percent > 0.25 ? '#fbbf24' : '#ef4444';
        ctx.fillRect(860, 40, 280 * health2Percent, 30);
        
        // Names and weapons
        ctx.font = 'bold 20px Comic Sans MS';
        ctx.fillStyle = 'white';
        ctx.fillText(this.player1.name, 60, 25);
        ctx.fillText(this.player2.name, 860, 25);
        
        if (this.player1.weapon) {
            const weapon1 = this.weapons[this.player1.weapon];
            ctx.font = '16px Comic Sans MS';
            ctx.fillText(weapon1.emoji + ' ' + weapon1.name, 60, 95);
        }
        
        if (this.player2.weapon) {
            const weapon2 = this.weapons[this.player2.weapon];
            ctx.font = '16px Comic Sans MS';
            ctx.fillText(weapon2.emoji + ' ' + weapon2.name, 860, 95);
        }
        
        // FPS counter (for debugging)
        ctx.font = '12px monospace';
        ctx.fillStyle = 'yellow';
        ctx.fillText(`FPS: ${Math.round(this.fps)}`, 10, this.canvas.height - 10);
    }
    
    endGame(winner) {
        this.state = 'gameOver';
        document.getElementById('winnerText').textContent = `${winner.name} WINS! 🎉`;
        document.getElementById('gameOver').style.display = 'block';
    }
    
    restart() {
        document.getElementById('gameOver').style.display = 'none';
        this.startWeaponSelect();
    }
    
    backToMenu() {
        document.getElementById('gameOver').style.display = 'none';
        document.getElementById('menuScreen').style.display = 'block';
        this.state = 'menu';
    }
    
    gameLoop() {
        try {
            // Calculate FPS
            const now = Date.now();
            const delta = now - this.lastFrameTime;
            this.fps = 1000 / delta;
            this.lastFrameTime = now;
            this.frameCount++;
            
            if (this.state === 'playing') {
                this.update();
            }
            this.draw();
            requestAnimationFrame(() => this.gameLoop());
        } catch (error) {
            console.error('Game loop error:', error);
            alert('Game error! Check console for details.');
            this.loopRunning = false;
        }
    }
}

// Start the game
const game = new Game();
game.draw(); // Draw initial menu screen