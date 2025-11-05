// 3D 주사위 관리 클래스

import { DicePosition, DiceRotation } from './types';
import { YachtDiceGame } from './game';

export class Dice3DManager {
  private diceArea: HTMLElement;
  private gameInstance: YachtDiceGame | null;
  private diceEntities: HTMLElement[];
  private isRolling: boolean;
  private rollAnimationId: number | null;
  private dicePositions: DicePosition[];

  constructor(_scene: HTMLElement, diceArea: HTMLElement, gameInstance: YachtDiceGame | null = null) {
    this.diceArea = diceArea;
    this.gameInstance = gameInstance;
    this.diceEntities = [];
    this.isRolling = false;
    this.rollAnimationId = null;
    
    // 주사위 위치 설정
    this.dicePositions = [
      { x: -0.5, y: 0, z: 0 },
      { x: -0.25, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 0.25, y: 0, z: 0 },
      { x: 0.5, y: 0, z: 0 }
    ];
    
    this.init();
  }

  private init(): void {
    for (let i = 0; i < 5; i++) {
      this.createDice(i);
    }
    
    setTimeout(() => {
      for (let i = 0; i < 5; i++) {
        this.setDiceValue(i, 1);
        const dice = this.diceEntities[i];
        if (dice) {
          dice.setAttribute('visible', true);
                const faces = dice.querySelectorAll('a-entity');
                faces.forEach((face) => {
                  (face as HTMLElement).setAttribute('visible', true);
                });
        }
      }
    }, 500);
  }

  private createDice(index: number): void {
    const pos = this.dicePositions[index];
    const dice = document.createElement('a-entity') as HTMLElement;
    dice.setAttribute('id', `dice-${index}`);
    dice.setAttribute('position', `${pos.x} ${pos.y} ${pos.z}`);
    dice.setAttribute('class', 'dice-3d');
    dice.setAttribute('geometry', 'primitive: box; width: 0.15; height: 0.15; depth: 0.15');
    dice.setAttribute('material', 'color: #FFE5B4; metalness: 0.3; roughness: 0.7; emissive: #FFE5B4; emissiveIntensity: 0.2; shader: standard');
    dice.setAttribute('rotation', '0 0 0');
    dice.setAttribute('scale', '1 1 1');
    
    for (let face = 0; face < 6; face++) {
      this.createDiceFace(dice, face);
    }
    
    dice.setAttribute('class', 'dice-3d clickable');
    dice.setAttribute('data-dice-index', index.toString());
    dice.setAttribute('cursor-listener', '');
    
    dice.addEventListener('click', () => {
      if (!this.isRolling && this.gameInstance) {
        this.gameInstance.toggleDice(index);
      }
    });
    
    dice.addEventListener('mouseenter', () => {
      if (!this.isRolling && !dice.classList.contains('selected')) {
        dice.setAttribute('animation__hover', {
          property: 'scale',
          to: '1.1 1.1 1.1',
          dur: 200,
          easing: 'easeOutQuad'
        });
      }
    });
    
    dice.addEventListener('mouseleave', () => {
      if (!dice.classList.contains('selected')) {
        dice.setAttribute('animation__hover', {
          property: 'scale',
          to: '1 1 1',
          dur: 200,
          easing: 'easeOutQuad'
        });
      }
    });
    
    this.diceArea.appendChild(dice);
    this.diceEntities[index] = dice;
  }

  private createDiceFace(dice: HTMLElement, faceNumber: number): void {
    const diceSize = 0.15;
    const offset = diceSize / 2 + 0.001;
    const dotSize = 0.025;
    const dotOffset = diceSize * 0.25;
    
    // 주사위 눈 패턴 (실제 주사위 패턴과 일치하도록)
    const positions = [
      { pos: `0 ${offset} 0`, rot: '0 0 0', value: 1, dots: [[0, 0]] }, // 중앙 1개
      { pos: `0 -${offset} 0`, rot: '180 0 0', value: 6, dots: [[-dotOffset, -dotOffset], [-dotOffset, 0], [-dotOffset, dotOffset], [dotOffset, -dotOffset], [dotOffset, 0], [dotOffset, dotOffset]] }, // 2x3 그리드
      { pos: `${offset} 0 0`, rot: '0 90 0', value: 3, dots: [[-dotOffset, -dotOffset], [0, 0], [dotOffset, dotOffset]] }, // 대각선 3개
      { pos: `-${offset} 0 0`, rot: '0 -90 0', value: 4, dots: [[-dotOffset, -dotOffset], [-dotOffset, dotOffset], [dotOffset, -dotOffset], [dotOffset, dotOffset]] }, // 모서리 4개
      { pos: `0 0 ${offset}`, rot: '-90 0 0', value: 2, dots: [[-dotOffset, -dotOffset], [dotOffset, dotOffset]] }, // 대각선 2개 (왼쪽 위-오른쪽 아래)
      { pos: `0 0 -${offset}`, rot: '90 0 0', value: 5, dots: [[-dotOffset, -dotOffset], [-dotOffset, dotOffset], [0, 0], [dotOffset, -dotOffset], [dotOffset, dotOffset]] } // 모서리 4개 + 중앙
    ];
    
    const config = positions[faceNumber];
    const face = document.createElement('a-entity') as HTMLElement;
    
    face.setAttribute('position', config.pos);
    face.setAttribute('rotation', config.rot);
    
    // 주사위 눈을 평평한 원형 점으로 표현 (작은 구체를 매우 얇게)
    config.dots.forEach((dotPos) => {
      const dot = document.createElement('a-entity') as HTMLElement;
      // 작은 구체를 매우 얇게 만들어서 평평하게 보이게
      dot.setAttribute('geometry', `primitive: sphere; radius: ${dotSize}; segmentsWidth: 16; segmentsHeight: 16`);
      dot.setAttribute('material', 'color: #000000; shader: flat; side: double; opacity: 1');
      dot.setAttribute('position', `${dotPos[0]} ${dotPos[1]} 0.001`);
      dot.setAttribute('scale', '1 1 0.1'); // Z축을 매우 얇게 만들어서 평평하게
      face.appendChild(dot);
    });
    
    dice.appendChild(face);
  }

  async rollDice(diceValues: number[], keptIndices: number[] = []): Promise<void> {
    if (this.isRolling) {
      return Promise.resolve();
    }
    
    this.isRolling = true;
    const rollDuration = 2000;
    
    for (let i = 0; i < 5; i++) {
      if (!keptIndices.includes(i)) {
        this.rollSingleDice(i, diceValues[i], rollDuration);
      } else {
        this.animateKeptDice(i, diceValues[i]);
      }
    }
    
    // 애니메이션 완료 대기
    await new Promise(resolve => setTimeout(resolve, rollDuration + 100));
    
    // 모든 주사위의 최종 값을 정확하게 설정
    for (let i = 0; i < 5; i++) {
      this.setDiceValue(i, diceValues[i]);
    }
    
    this.isRolling = false;
  }

  private rollSingleDice(index: number, targetValue: number, duration: number): void {
    const dice = this.diceEntities[index];
    if (!dice) return;
    
    const pos = this.dicePositions[index];
    const startPos = dice.getAttribute('position') as { x: number; y: number; z: number };
    const startRotation = dice.getAttribute('rotation') as { x: number; y: number; z: number };
    
    const angles = [0, 90, 180, 270, 360];
    const randomIndexX = Math.floor(Math.random() * angles.length);
    const randomIndexZ = Math.floor(Math.random() * angles.length);
    
    const initialRotation: DiceRotation = {
      x: angles[randomIndexX],
      y: (startRotation?.y as number) || 0,
      z: angles[randomIndexZ]
    };
    
    dice.setAttribute('rotation', `${initialRotation.x} ${initialRotation.y} ${initialRotation.z}`);
    
    const rotations = this.getDiceRotationForValue(targetValue);
    // 애니메이션 중에는 랜덤 회전을 추가하지만, 최종값은 정확해야 함
    const randomOffset: DiceRotation = {
      x: Math.random() * 360,
      y: Math.random() * 360,
      z: Math.random() * 360
    };
    
    // 최종 회전값은 정확한 값으로 설정 (랜덤 오프셋 제거)
    const finalRotation: DiceRotation = rotations;
    
    const targetRotation: DiceRotation = {
      x: rotations.x + randomOffset.x,
      y: rotations.y + randomOffset.y + Math.random() * 360,
      z: rotations.z + randomOffset.z
    };
    
    const jumpHeight = 0.5 + Math.random() * 0.3;
    const randomOffsetX = (Math.random() - 0.5) * 0.2;
    const randomOffsetZ = (Math.random() - 0.5) * 0.2;
    
    const dirX = Math.random() * 3000;
    const dirY = Math.random() * 3000;
    const dirZ = Math.random() * 3000;
    
        let startTime = Date.now();
        
        const animate = (): void => {
      const elapsed = Date.now() - startTime;
      if (elapsed < duration) {
        const progress = elapsed / duration;
        
        // 포물선 운동: 올라갔다가 떨어지도록
        const jumpProgress = Math.sin(progress * Math.PI);
        const currentHeight = jumpHeight * jumpProgress;
        // 바닥 높이 (테이블 위, diceArea의 y 위치)
        const floorY = 1.3;
        const currentY = Math.max(floorY, startPos.y + currentHeight);
        
        // 주사위가 판 안에서만 움직이도록 제한
        const shakeAmount = (1 - progress) * 0.05;
        const maxOffset = 0.3; // 판의 반 너비
        const currentX = Math.max(-maxOffset, Math.min(maxOffset, startPos.x + randomOffsetX * (1 - progress) + (Math.random() - 0.5) * shakeAmount));
        const currentZ = Math.max(-0.3, Math.min(0.3, startPos.z + randomOffsetZ * (1 - progress) + (Math.random() - 0.5) * shakeAmount));
        
        dice.setAttribute('position', {
          x: currentX,
          y: currentY,
          z: currentZ
        });
        
        const torqueEffect = (1 - progress) * 0.8;
        const currentRotation: DiceRotation = {
          x: initialRotation.x + (targetRotation.x - initialRotation.x) * progress + 
             Math.sin(elapsed * 0.01 * dirX * 0.001) * torqueEffect * 50,
          y: initialRotation.y + (targetRotation.y - initialRotation.y) * progress + 
             Math.cos(elapsed * 0.01 * dirY * 0.001) * torqueEffect * 50,
          z: initialRotation.z + (targetRotation.z - initialRotation.z) * progress + 
             Math.sin(elapsed * 0.01 * dirZ * 0.001) * torqueEffect * 50
        };
        
        dice.setAttribute('rotation', {
          x: currentRotation.x,
          y: currentRotation.y,
          z: currentRotation.z
        });
        
        this.rollAnimationId = requestAnimationFrame(animate);
      } else {
        // 애니메이션 종료 후 최종 위치 설정 (테이블 위로)
        const finalY = 1.3; // 테이블 위 높이
        dice.setAttribute('position', {
          x: pos.x,
          y: finalY,
          z: pos.z
        });
        // 최종 회전값은 정확한 값으로 설정 (랜덤 오프셋 없이)
        const finalRotations = this.getDiceRotationForValue(targetValue);
        dice.setAttribute('rotation', {
          x: finalRotations.x,
          y: finalRotations.y,
          z: finalRotations.z
        });
        this.isRolling = false;
      }
    };
    
    animate();
  }

  private animateKeptDice(index: number, value: number): void {
    const dice = this.diceEntities[index];
    if (!dice) return;
    
    dice.setAttribute('animation__shake', {
      property: 'rotation',
      to: '0 0 5',
      dur: 200,
      easing: 'easeInOutQuad',
      direction: 'alternate',
      loop: 2
    });
    
    this.setDiceValue(index, value);
  }

  private getDiceRotationForValue(value: number): DiceRotation {
    const rotations: Record<number, DiceRotation> = {
      1: { x: 0, y: 0, z: 0 },
      6: { x: 180, y: 0, z: 0 },
      3: { x: 0, y: 90, z: 0 },
      4: { x: 0, y: -90, z: 0 },
      2: { x: -90, y: 0, z: 0 },
      5: { x: 90, y: 0, z: 0 }
    };
    return rotations[value] || { x: 0, y: 0, z: 0 };
  }

  setDiceValue(index: number, value: number): void {
    const dice = this.diceEntities[index];
    if (!dice) return;
    
    const rotations = this.getDiceRotationForValue(value);
    dice.setAttribute('rotation', {
      x: rotations.x,
      y: rotations.y,
      z: rotations.z
    });
  }

  resetDice(): void {
    for (let i = 0; i < 5; i++) {
      const dice = this.diceEntities[i];
      if (dice) {
        dice.classList.remove('selected');
        dice.setAttribute('material', 'color: #FFE5B4; metalness: 0.2; roughness: 0.8; emissive: #FFE5B4; emissiveIntensity: 0.2');
        dice.setAttribute('scale', '1 1 1');
        dice.setAttribute('rotation', '0 0 0');
        dice.setAttribute('position', {
          x: this.dicePositions[i].x,
          y: this.dicePositions[i].y,
          z: this.dicePositions[i].z
        });
      }
    }
  }

  updateSelectedDice(keptIndices: number[]): void {
    for (let i = 0; i < 5; i++) {
      const dice = this.diceEntities[i];
      if (dice) {
        if (keptIndices.includes(i)) {
          if (!dice.classList.contains('selected')) {
            dice.classList.add('selected');
            dice.setAttribute('material', 'color: #FFD700; metalness: 0.5; roughness: 0.5; emissive: #FFD700; emissiveIntensity: 0.5');
            dice.setAttribute('scale', '1.2 1.2 1.2');
          }
        } else {
          if (dice.classList.contains('selected')) {
            dice.classList.remove('selected');
            dice.setAttribute('material', 'color: #FFE5B4; metalness: 0.2; roughness: 0.8; emissive: #FFE5B4; emissiveIntensity: 0.2');
            dice.setAttribute('scale', '1 1 1');
          }
        }
      }
    }
  }
}

