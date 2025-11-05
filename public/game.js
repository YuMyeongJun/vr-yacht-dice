// 요트다이스 게임 로직

class YachtDiceGame {
    constructor(socket) {
        this.socket = socket;
        this.dice = [0, 0, 0, 0, 0];
        this.keptDice = [];
        this.rollsLeft = 3;
        this.currentPlayer = 1;
        this.scores = {
            player1: {},
            player2: {}
        };
        this.scoreCategories = [
            'Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes',
            'Choice', 'Four of a Kind', 'Full House', 'Small Straight',
            'Large Straight', 'Yacht'
        ];
        this.dice3D = null; // 3D 주사위 관리자
        
        this.init();
    }

    init() {
        // 3D 주사위 초기화 (게임 인스턴스 참조 전달)
        const scene = document.getElementById('vrScene');
        const diceArea = document.getElementById('diceArea');
        if (scene && diceArea) {
            // 씬이 이미 로드되었는지 확인
            if (scene.hasLoaded) {
                this.dice3D = new Dice3DManager(scene, diceArea, this);
            } else {
                scene.addEventListener('loaded', () => {
                    this.dice3D = new Dice3DManager(scene, diceArea, this);
                });
            }
            // 추가로 약간의 지연 후에도 시도 (씬이 늦게 로드되는 경우)
            setTimeout(() => {
                if (!this.dice3D && scene && diceArea) {
                    this.dice3D = new Dice3DManager(scene, diceArea, this);
                }
            }, 500);
        }
        
        this.updateDiceDisplay();
        this.updateScoreboard();
    }

    // 주사위 굴리기
    async rollDice() {
        if (this.rollsLeft <= 0) {
            alert('더 이상 주사위를 굴릴 수 없습니다. 턴을 종료하세요.');
            return;
        }

        // 유지하지 않은 주사위만 굴리기
        for (let i = 0; i < 5; i++) {
            if (!this.keptDice.includes(i)) {
                this.dice[i] = Math.floor(Math.random() * 6) + 1;
            }
        }

        this.rollsLeft--;
        
        // 3D 주사위 굴리기 애니메이션
        if (this.dice3D) {
            await this.dice3D.rollDice(this.dice, this.keptDice);
        }
        
        this.updateDiceDisplay();
        this.updateUI();

        // 서버에 주사위 결과 전송
        this.socket.emit('dice-roll', {
            roomId: this.roomId,
            dice: this.dice
        });
    }

    // 주사위 선택/해제 (주사위 클릭으로 호출됨)
    toggleDice(index) {
        if (this.rollsLeft >= 3) {
            alert('주사위를 먼저 굴려주세요.');
            return; // 첫 번째 굴림에서는 선택 불가
        }
        
        if (this.currentPlayer !== this.playerNumber) {
            alert('현재는 상대방의 턴입니다.');
            return; // 자신의 턴이 아닐 때는 선택 불가
        }

        const idx = this.keptDice.indexOf(index);
        if (idx > -1) {
            this.keptDice.splice(idx, 1);
        } else {
            this.keptDice.push(index);
        }

        // 3D 주사위 선택 상태 업데이트 (시각적 효과)
        if (this.dice3D) {
            this.dice3D.updateSelectedDice(this.keptDice);
        }

        this.updateDiceDisplay();
        this.updateUI();
    }

    // 주사위 유지 확인
    keepSelectedDice() {
        // 이미 선택된 주사위는 유지됨
        this.updateUI();
    }

    // 턴 종료 및 점수 기록
    endTurn(category) {
        if (!category) {
            alert('점수 카테고리를 선택하세요.');
            return;
        }

        const score = this.calculateScore(category);
        const playerKey = `player${this.currentPlayer}`;
        this.scores[playerKey][category] = score;

        this.updateScoreboard();
        this.resetTurn();

        // 서버에 게임 상태 업데이트
        this.socket.emit('game-state-update', {
            roomId: this.roomId,
            gameState: {
                scores: this.scores,
                currentPlayer: this.currentPlayer === 1 ? 2 : 1
            }
        });

        // 턴 변경
        this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
        this.socket.emit('turn-change', {
            roomId: this.roomId,
            playerId: this.currentPlayer
        });

        this.updateUI();
    }

    // 점수 계산
    calculateScore(category) {
        const counts = [0, 0, 0, 0, 0, 0];
        this.dice.forEach(die => {
            counts[die - 1]++;
        });

        switch (category) {
            case 'Ones': return counts[0] * 1;
            case 'Twos': return counts[1] * 2;
            case 'Threes': return counts[2] * 3;
            case 'Fours': return counts[3] * 4;
            case 'Fives': return counts[4] * 5;
            case 'Sixes': return counts[5] * 6;
            case 'Choice': return this.dice.reduce((a, b) => a + b, 0);
            case 'Four of a Kind':
                return counts.some(c => c >= 4) ? this.dice.reduce((a, b) => a + b, 0) : 0;
            case 'Full House':
                return counts.includes(3) && counts.includes(2) ? this.dice.reduce((a, b) => a + b, 0) : 0;
            case 'Small Straight':
                const sorted = [...new Set(this.dice)].sort();
                const has1234 = sorted.includes(1) && sorted.includes(2) && sorted.includes(3) && sorted.includes(4);
                const has2345 = sorted.includes(2) && sorted.includes(3) && sorted.includes(4) && sorted.includes(5);
                const has3456 = sorted.includes(3) && sorted.includes(4) && sorted.includes(5) && sorted.includes(6);
                return (has1234 || has2345 || has3456) ? 15 : 0;
            case 'Large Straight':
                const sorted2 = [...new Set(this.dice)].sort();
                const has12345 = JSON.stringify(sorted2) === JSON.stringify([1, 2, 3, 4, 5]);
                const has23456 = JSON.stringify(sorted2) === JSON.stringify([2, 3, 4, 5, 6]);
                return (has12345 || has23456) ? 30 : 0;
            case 'Yacht':
                return counts.every(c => c === 5) ? 50 : 0;
            default: return 0;
        }
    }

    // 턴 초기화
    resetTurn() {
        this.dice = [0, 0, 0, 0, 0];
        this.keptDice = [];
        this.rollsLeft = 3;
        
        // 3D 주사위 초기화
        if (this.dice3D) {
            this.dice3D.resetDice();
        }
        
        this.updateDiceDisplay();
    }

    // 주사위 표시 업데이트
    updateDiceDisplay() {
        const diceDisplay = document.getElementById('diceDisplay');
        diceDisplay.innerHTML = '';

        this.dice.forEach((value, index) => {
            const diceElement = document.createElement('div');
            diceElement.className = 'dice';
            diceElement.textContent = value || '?';
            if (this.keptDice.includes(index)) {
                diceElement.classList.add('selected');
            }
            diceElement.onclick = () => this.toggleDice(index);
            diceDisplay.appendChild(diceElement);
        });
    }

    // 점수판 업데이트
    updateScoreboard() {
        const scoreboard = document.getElementById('scoreboard');
        scoreboard.innerHTML = '<h3>점수판</h3>';

        this.scoreCategories.forEach(category => {
            const player1Score = this.scores.player1[category] || '-';
            const player2Score = this.scores.player2[category] || '-';

            const scoreItem = document.createElement('div');
            scoreItem.className = 'score-item';
            scoreItem.innerHTML = `
                <span>${category}</span>
                <span>P1: ${player1Score} | P2: ${player2Score}</span>
            `;
            scoreItem.onclick = () => {
                if (this.currentPlayer === this.playerNumber) {
                    this.endTurn(category);
                }
            };
            scoreboard.appendChild(scoreItem);
        });

        // 총점 계산
        const total1 = Object.values(this.scores.player1).reduce((a, b) => a + b, 0);
        const total2 = Object.values(this.scores.player2).reduce((a, b) => a + b, 0);
        document.getElementById('player1Score').textContent = `점수: ${total1}`;
        document.getElementById('player2Score').textContent = `점수: ${total2}`;
    }

    // UI 업데이트
    updateUI() {
        document.getElementById('currentTurn').textContent = `현재 턴: 플레이어 ${this.currentPlayer}`;
        
        const rollBtn = document.getElementById('rollDiceBtn');
        rollBtn.disabled = this.rollsLeft <= 0 || this.currentPlayer !== this.playerNumber;
        
        const keepBtn = document.getElementById('keepDiceBtn');
        keepBtn.disabled = this.keptDice.length === 0 || this.currentPlayer !== this.playerNumber;
        
        const endTurnBtn = document.getElementById('endTurnBtn');
        // 3번 굴렸을 때 (rollsLeft가 0일 때) 턴 종료 버튼 활성화
        endTurnBtn.disabled = this.rollsLeft > 0 || this.currentPlayer !== this.playerNumber;
        
        // 남은 굴림 횟수 표시
        if (this.rollsLeft <= 0 && this.currentPlayer === this.playerNumber) {
            endTurnBtn.textContent = '턴 종료 (점수 선택)';
        } else if (this.rollsLeft > 0) {
            endTurnBtn.textContent = `턴 종료 (${this.rollsLeft}회 남음)`;
        } else {
            endTurnBtn.textContent = '턴 종료';
        }
    }

    // 게임 상태 동기화
    syncGameState(gameState) {
        if (gameState.scores) {
            this.scores = gameState.scores;
        }
        if (gameState.currentPlayer) {
            this.currentPlayer = gameState.currentPlayer;
        }
        this.updateScoreboard();
        this.updateUI();
    }

    // 주사위 결과 동기화
    async syncDiceRoll(dice) {
        this.dice = dice;
        
        // 3D 주사위 애니메이션 (다른 플레이어의 굴림)
        if (this.dice3D) {
            await this.dice3D.rollDice(dice, []);
        }
        
        this.updateDiceDisplay();
    }
}

