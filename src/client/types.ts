// 클라이언트 타입 정의

export interface DicePosition {
  x: number;
  y: number;
  z: number;
}

export interface DiceRotation {
  x: number;
  y: number;
  z: number;
}

export interface GameScores {
  player1: Record<string, number>;
  player2: Record<string, number>;
}

export interface GameState {
  scores: GameScores;
  currentPlayer?: number;
}

export type ScoreCategory = 
  | 'Ones' 
  | 'Twos' 
  | 'Threes' 
  | 'Fours' 
  | 'Fives' 
  | 'Sixes'
  | 'Choice' 
  | 'Four of a Kind' 
  | 'Full House' 
  | 'Small Straight'
  | 'Large Straight' 
  | 'Yacht';

// A-Frame 엔티티 타입 확장
declare global {
  interface HTMLElement {
    hasLoaded?: boolean;
    setAttribute(name: string, value: any): void;
    getAttribute(name: string): any;
    querySelectorAll(selector: string): NodeListOf<Element>;
  }
  
  interface Window {
    io: any;
    SimplePeer?: any;
  }
}

