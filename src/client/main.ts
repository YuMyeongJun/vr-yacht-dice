// 메인 애플리케이션 로직

import { Socket } from 'socket.io-client';
import { YachtDiceGame } from './game';
import { WebRTCManager } from './webrtc';

let socket: Socket;
let game: YachtDiceGame | null = null;
let webrtc: WebRTCManager | null = null;
let roomId: string = '';
let playerNumber: number = 1;

// DOM 요소
const menu = document.getElementById('menu');
const gameUI = document.getElementById('gameUI');
const vrScene = document.getElementById('vrScene');
const createRoomBtn = document.getElementById('createRoomBtn');
const joinRoomBtn = document.getElementById('joinRoomBtn');
const startGameBtn = document.getElementById('startGameBtn');
const roomIdInput = document.getElementById('roomId') as HTMLInputElement;
const statusText = document.getElementById('status');
const rollDiceBtn = document.getElementById('rollDiceBtn');
const keepDiceBtn = document.getElementById('keepDiceBtn');
const endTurnBtn = document.getElementById('endTurnBtn');

// Socket.io 연결 (전역에서 로드됨)
socket = (window as any).io();

// 방 만들기
createRoomBtn?.addEventListener('click', () => {
  roomId = roomIdInput.value.trim() || generateRoomId();
  socket.emit('create-room', roomId);
  playerNumber = 1;
  if (statusText) {
    statusText.textContent = `방 생성 중: ${roomId}`;
  }
});

// 방 참가
joinRoomBtn?.addEventListener('click', () => {
  roomId = roomIdInput.value.trim();
  if (!roomId) {
    alert('방 ID를 입력하세요.');
    return;
  }
  socket.emit('join-room', roomId);
  playerNumber = 2;
  if (statusText) {
    statusText.textContent = `방 참가 시도 중: ${roomId}`;
  }
});

// 게임 시작
startGameBtn?.addEventListener('click', () => {
  menu?.classList.add('hidden');
  gameUI?.classList.remove('hidden');
  vrScene?.classList.remove('hidden');
  
  game = new YachtDiceGame(socket);
  game.roomId = roomId;
  game.playerNumber = playerNumber;
  // 게임 시작 시 첫 번째 플레이어가 시작하도록 설정
  game.currentPlayer = 1;
  
  webrtc = new WebRTCManager(socket, roomId);
  
  setupGameControls();
  
  // UI 초기화
  game.updateUI();
});

// 게임 컨트롤 설정
function setupGameControls(): void {
  rollDiceBtn?.addEventListener('click', async () => {
    if (!game) return;
    const btn = rollDiceBtn as HTMLButtonElement;
    btn.disabled = true;
    btn.textContent = '굴리는 중...';
    await game.rollDice();
    btn.disabled = false;
    btn.textContent = '주사위 굴리기';
  });

  keepDiceBtn?.addEventListener('click', () => {
    if (game) {
      game.keepSelectedDice();
    }
  });

  endTurnBtn?.addEventListener('click', () => {
    if (!game) return;
    
    if (game.rollsLeft > 0) {
      alert(`아직 ${game.rollsLeft}번 더 굴릴 수 있습니다.`);
      return;
    }
    
    if (game.currentPlayer !== game.playerNumber) {
      alert('현재는 상대방의 턴입니다.');
      return;
    }
    
    showScoreCategoryModal();
  });
}

// Socket 이벤트 리스너
socket.on('room-created', (id: string) => {
  roomId = id;
  if (statusText) {
    statusText.textContent = `방 생성 완료: ${roomId}`;
  }
  if (roomIdInput) {
    roomIdInput.value = roomId;
  }
});

socket.on('room-joined', (id: string) => {
  if (statusText) {
    statusText.textContent = `방 참가 완료: ${id}`;
  }
});

socket.on('player-joined', (data: { playerCount: number }) => {
  if (statusText) {
    statusText.textContent = `플레이어 ${data.playerCount}/2`;
  }
  const roomInfo = document.getElementById('roomInfo');
  if (roomInfo) {
    roomInfo.textContent = `플레이어 ${data.playerCount}명`;
  }
  if (data.playerCount === 2 && startGameBtn) {
    (startGameBtn as HTMLButtonElement).disabled = false;
  }
});

socket.on('player-left', (data: { playerCount: number }) => {
  if (statusText) {
    statusText.textContent = `플레이어 ${data.playerCount}/2`;
  }
  const roomInfo = document.getElementById('roomInfo');
  if (roomInfo) {
    roomInfo.textContent = `플레이어 ${data.playerCount}명`;
  }
  if (data.playerCount < 2 && startGameBtn) {
    (startGameBtn as HTMLButtonElement).disabled = true;
  }
});

socket.on('room-full', () => {
  alert('방이 가득 찼습니다.');
  if (statusText) {
    statusText.textContent = '방이 가득 찼습니다.';
  }
});

socket.on('room-not-found', () => {
  alert('방을 찾을 수 없습니다.');
  if (statusText) {
    statusText.textContent = '방을 찾을 수 없습니다.';
  }
});

socket.on('game-state-update', (gameState: any) => {
  if (game) {
    game.syncGameState(gameState);
  }
});

socket.on('dice-roll', (dice: number[]) => {
  if (game) {
    game.syncDiceRoll(dice);
  }
});

socket.on('turn-change', (playerId: number) => {
  if (game) {
    game.currentPlayer = playerId;
    game.updateUI();
  }
});

// 유틸리티 함수
function generateRoomId(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// 점수 카테고리 선택 모달 표시
function showScoreCategoryModal(): void {
  if (!game) return;
  
  if (document.getElementById('scoreModal')) {
    return;
  }
  
  const availableCategories = game.scoreCategories.filter((category) => {
    const playerKey = `player${game.currentPlayer}` as keyof typeof game.scores;
    return !game.scores[playerKey][category];
  });
  
  if (availableCategories.length === 0) {
    alert('모든 카테고리에 점수가 기록되었습니다!');
    return;
  }
  
  const modal = document.createElement('div');
  modal.id = 'scoreModal';
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.8);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 2000;
  `;
  
  const modalContent = document.createElement('div');
  modalContent.style.cssText = `
    background: rgba(255, 255, 255, 0.95);
    padding: 30px;
    border-radius: 15px;
    max-width: 500px;
    width: 90%;
    max-height: 80vh;
    overflow-y: auto;
  `;
  
  const title = document.createElement('h2');
  title.textContent = '점수 카테고리 선택';
  title.style.cssText = 'margin-bottom: 20px; color: #333; text-align: center;';
  modalContent.appendChild(title);
  
  const categoryList = document.createElement('div');
  categoryList.style.cssText = 'display: flex; flex-direction: column; gap: 10px;';
  
  availableCategories.forEach(category => {
    const score = game!.calculateScore(category);
    const item = document.createElement('button');
    item.textContent = `${category} (${score}점)`;
    item.style.cssText = `
      padding: 15px;
      font-size: 16px;
      border: 2px solid #667eea;
      border-radius: 8px;
      background: #fff;
      color: #667eea;
      cursor: pointer;
      transition: all 0.3s;
    `;
    item.onmouseenter = () => {
      item.style.background = '#667eea';
      item.style.color = '#fff';
    };
    item.onmouseleave = () => {
      item.style.background = '#fff';
      item.style.color = '#667eea';
    };
    item.onclick = () => {
      game!.endTurn(category);
      document.body.removeChild(modal);
    };
    categoryList.appendChild(item);
  });
  
  const cancelBtn = document.createElement('button');
  cancelBtn.textContent = '취소';
  cancelBtn.style.cssText = `
    margin-top: 20px;
    padding: 12px 24px;
    font-size: 16px;
    border: 2px solid #ccc;
    border-radius: 8px;
    background: #fff;
    color: #666;
    cursor: pointer;
    width: 100%;
  `;
  cancelBtn.onclick = () => {
    document.body.removeChild(modal);
  };
  
  modalContent.appendChild(categoryList);
  modalContent.appendChild(cancelBtn);
  modal.appendChild(modalContent);
  document.body.appendChild(modal);
}

// 페이지 언로드 시 정리
window.addEventListener('beforeunload', () => {
  if (webrtc) {
    webrtc.cleanup();
  }
  if (socket) {
    socket.disconnect();
  }
});

