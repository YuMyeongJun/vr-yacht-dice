// 게임 상태 타입 정의

export interface GameState {
  scores: {
    player1: Record<string, number>;
    player2: Record<string, number>;
  };
  currentPlayer?: number;
}

export interface Room {
  players: string[];
  gameState: GameState | null;
}

export interface DiceRollData {
  roomId: string;
  dice: number[];
}

export interface GameStateUpdateData {
  roomId: string;
  gameState: GameState;
}

export interface TurnChangeData {
  roomId: string;
  playerId: number;
}

export interface WebRTCSignalData {
  roomId: string;
  offer?: any;
  answer?: any;
  candidate?: any;
  from?: string;
}

export interface PlayerJoinedData {
  playerId: string;
  playerCount: number;
}

export interface PlayerLeftData {
  playerId: string;
  playerCount: number;
}

