// 요트다이스 게임 로직

// Socket.io 클라이언트는 전역에서 로드됨
type Socket = any;
import { ScoreCategory, GameState, GameScores } from './types';
import { Dice3DManager } from './dice3d';

export class YachtDiceGame {
  private socket: Socket;
  public dice: number[] = [0, 0, 0, 0, 0];
  public keptDice: number[] = [];
  public rollsLeft: number = 3;
  public currentPlayer: number = 1;
  public scores: GameScores = {
    player1: {},
    player2: {}
  };
  public scoreCategories: ScoreCategory[] = [
    'Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes',
    'Choice', 'Four of a Kind', 'Full House', 'Small Straight',
    'Large Straight', 'Yacht'
  ];
  public dice3D: Dice3DManager | null = null;
  public roomId: string = '';
  public playerNumber: number = 1;

  constructor(socket: Socket) {
    this.socket = socket;
    // 게임 시작 시 첫 번째 플레이어가 시작
    this.currentPlayer = 1;
    this.init();
  }

  private init(): void {
    const scene = document.getElementById('vrScene');
    const diceArea = document.getElementById('diceArea');
    if (scene && diceArea) {
      if ((scene as any).hasLoaded) {
        this.dice3D = new Dice3DManager(scene, diceArea, this);
      } else {
        scene.addEventListener('loaded', () => {
          this.dice3D = new Dice3DManager(scene, diceArea, this);
        });
      }
      setTimeout(() => {
        if (!this.dice3D && scene && diceArea) {
          this.dice3D = new Dice3DManager(scene, diceArea, this);
        }
      }, 500);
    }
    
    this.updateDiceDisplay();
    this.updateScoreboard();
    this.updateUI();
  }

  async rollDice(): Promise<void> {
    // 턴 체크를 먼저 수행
    if (this.currentPlayer !== this.playerNumber) {
      alert('현재는 상대방의 턴입니다.');
      return;
    }
    
    if (this.rollsLeft <= 0) {
      alert('더 이상 주사위를 굴릴 수 없습니다. 턴을 종료하세요.');
      return;
    }

    for (let i = 0; i < 5; i++) {
      if (!this.keptDice.includes(i)) {
        this.dice[i] = Math.floor(Math.random() * 6) + 1;
      }
    }

    this.rollsLeft--;
    
    if (this.dice3D) {
      await this.dice3D.rollDice(this.dice, this.keptDice);
    }
    
    this.updateDiceDisplay();
    this.updateUI();

    this.socket.emit('dice-roll', {
      roomId: this.roomId,
      dice: this.dice
    });
  }

  toggleDice(index: number): void {
    if (this.rollsLeft >= 3) {
      alert('주사위를 먼저 굴려주세요.');
      return;
    }
    
    if (this.currentPlayer !== this.playerNumber) {
      alert('현재는 상대방의 턴입니다.');
      return;
    }

    const idx = this.keptDice.indexOf(index);
    if (idx > -1) {
      this.keptDice.splice(idx, 1);
    } else {
      this.keptDice.push(index);
    }

    if (this.dice3D) {
      this.dice3D.updateSelectedDice(this.keptDice);
    }

    this.updateDiceDisplay();
    this.updateUI();
  }

  keepSelectedDice(): void {
    this.updateUI();
  }

  endTurn(category: ScoreCategory): void {
    if (!category) {
      alert('점수 카테고리를 선택하세요.');
      return;
    }

    const score = this.calculateScore(category);
    const playerKey = `player${this.currentPlayer}` as keyof GameScores;
    this.scores[playerKey][category] = score;

    this.updateScoreboard();
    this.resetTurn();

    this.socket.emit('game-state-update', {
      roomId: this.roomId,
      gameState: {
        scores: this.scores,
        currentPlayer: this.currentPlayer === 1 ? 2 : 1
      }
    });

    this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
    this.socket.emit('turn-change', {
      roomId: this.roomId,
      playerId: this.currentPlayer
    });

    this.updateUI();
  }

  calculateScore(category: ScoreCategory): number {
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
      case 'Small Straight': {
        const sorted = [...new Set(this.dice)].sort();
        const has1234 = sorted.includes(1) && sorted.includes(2) && sorted.includes(3) && sorted.includes(4);
        const has2345 = sorted.includes(2) && sorted.includes(3) && sorted.includes(4) && sorted.includes(5);
        const has3456 = sorted.includes(3) && sorted.includes(4) && sorted.includes(5) && sorted.includes(6);
        return (has1234 || has2345 || has3456) ? 15 : 0;
      }
      case 'Large Straight': {
        const sorted2 = [...new Set(this.dice)].sort();
        const has12345 = JSON.stringify(sorted2) === JSON.stringify([1, 2, 3, 4, 5]);
        const has23456 = JSON.stringify(sorted2) === JSON.stringify([2, 3, 4, 5, 6]);
        return (has12345 || has23456) ? 30 : 0;
      }
      case 'Yacht':
        return counts.every(c => c === 5) ? 50 : 0;
      default: return 0;
    }
  }

  resetTurn(): void {
    this.dice = [0, 0, 0, 0, 0];
    this.keptDice = [];
    this.rollsLeft = 3;
    
    if (this.dice3D) {
      this.dice3D.resetDice();
    }
    
    this.updateDiceDisplay();
  }

  updateDiceDisplay(): void {
    const diceDisplay = document.getElementById('diceDisplay');
    if (!diceDisplay) return;
    
    diceDisplay.innerHTML = '';

    this.dice.forEach((value, index) => {
      const diceElement = document.createElement('div');
      diceElement.className = 'dice';
      diceElement.textContent = value ? value.toString() : '?';
      if (this.keptDice.includes(index)) {
        diceElement.classList.add('selected');
      }
      diceElement.onclick = () => this.toggleDice(index);
      diceDisplay.appendChild(diceElement);
    });
  }

  updateScoreboard(): void {
    const scoreboard = document.getElementById('scoreboard');
    if (!scoreboard) return;
    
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

    const total1 = Object.values(this.scores.player1).reduce((a, b) => a + b, 0);
    const total2 = Object.values(this.scores.player2).reduce((a, b) => a + b, 0);
    const player1ScoreEl = document.getElementById('player1Score');
    const player2ScoreEl = document.getElementById('player2Score');
    if (player1ScoreEl) player1ScoreEl.textContent = `점수: ${total1}`;
    if (player2ScoreEl) player2ScoreEl.textContent = `점수: ${total2}`;
  }

  updateUI(): void {
    const currentTurnEl = document.getElementById('currentTurn');
    if (currentTurnEl) {
      currentTurnEl.textContent = `현재 턴: 플레이어 ${this.currentPlayer} ${this.currentPlayer === this.playerNumber ? '(나)' : '(상대방)'}`;
    }
    
    const rollBtn = document.getElementById('rollDiceBtn') as HTMLButtonElement;
    if (rollBtn) {
      rollBtn.disabled = this.rollsLeft <= 0 || this.currentPlayer !== this.playerNumber;
    }
    
    const keepBtn = document.getElementById('keepDiceBtn') as HTMLButtonElement;
    if (keepBtn) {
      keepBtn.disabled = this.keptDice.length === 0 || this.currentPlayer !== this.playerNumber;
    }
    
    const endTurnBtn = document.getElementById('endTurnBtn') as HTMLButtonElement;
    if (endTurnBtn) {
      endTurnBtn.disabled = this.rollsLeft > 0 || this.currentPlayer !== this.playerNumber;
      
      if (this.rollsLeft <= 0 && this.currentPlayer === this.playerNumber) {
        endTurnBtn.textContent = '턴 종료 (점수 선택)';
      } else if (this.rollsLeft > 0) {
        endTurnBtn.textContent = `턴 종료 (${this.rollsLeft}회 남음)`;
      } else {
        endTurnBtn.textContent = '턴 종료';
      }
    }
  }

  syncGameState(gameState: GameState): void {
    if (gameState.scores) {
      this.scores = gameState.scores;
    }
    if (gameState.currentPlayer) {
      this.currentPlayer = gameState.currentPlayer;
    }
    this.updateScoreboard();
    this.updateUI();
  }

  async syncDiceRoll(dice: number[]): Promise<void> {
    this.dice = dice;
    
    if (this.dice3D) {
      await this.dice3D.rollDice(dice, []);
    }
    
    this.updateDiceDisplay();
  }
}

