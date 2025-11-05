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
    const dotOffset = diceSize * 0.28; // 점 간격 조정
    
    // 표준 주사위 패턴 (마주보는 면의 합 = 7)
    // face 0: 위 (Y+) -> 1
    // face 1: 아래 (Y-) -> 6
    // face 2: 오른쪽 (X+) -> 3
    // face 3: 왼쪽 (X-) -> 4
    // face 4: 앞 (Z+) -> 2
    // face 5: 뒤 (Z-) -> 5
    
    const positions = [
      // 위쪽 (Y+) - 1
      { 
        pos: `0 ${offset} 0`, 
        rot: '0 0 0', 
        value: 1, 
        dots: [[0, 0]] 
      },
      // 아래쪽 (Y-) - 6
      { 
        pos: `0 -${offset} 0`, 
        rot: '180 0 0', 
        value: 6, 
        dots: [
          [-dotOffset, -dotOffset], [-dotOffset, 0], [-dotOffset, dotOffset],
          [dotOffset, -dotOffset], [dotOffset, 0], [dotOffset, dotOffset]
        ] 
      },
      // 오른쪽 (X+) - 3
      { 
        pos: `${offset} 0 0`, 
        rot: '0 90 0', 
        value: 3, 
        dots: [
          [-dotOffset, -dotOffset], 
          [0, 0], 
          [dotOffset, dotOffset]
        ] 
      },
      // 왼쪽 (X-) - 4
      { 
        pos: `-${offset} 0 0`, 
        rot: '0 -90 0', 
        value: 4, 
        dots: [
          [-dotOffset, -dotOffset], [-dotOffset, dotOffset],
          [dotOffset, -dotOffset], [dotOffset, dotOffset]
        ] 
      },
      // 앞쪽 (Z+) - 2
      { 
        pos: `0 0 ${offset}`, 
        rot: '-90 0 0', 
        value: 2, 
        dots: [
          [-dotOffset, 0], 
          [dotOffset, 0]
        ] 
      },
      // 뒤쪽 (Z-) - 5
      { 
        pos: `0 0 -${offset}`, 
        rot: '90 0 0', 
        value: 5, 
        dots: [
          [-dotOffset, -dotOffset], [-dotOffset, dotOffset],
          [0, 0],
          [dotOffset, -dotOffset], [dotOffset, dotOffset]
        ] 
      }
    ];
    
    const config = positions[faceNumber];
    const face = document.createElement('a-entity') as HTMLElement;
    
    face.setAttribute('position', config.pos);
    face.setAttribute('rotation', config.rot);
    
    // 주사위 눈을 평평한 원형 점으로 표현
    // face 엔티티가 회전하므로, 점은 face의 로컬 좌표계에서 배치
    config.dots.forEach((dotPos) => {
      const dot = document.createElement('a-entity') as HTMLElement;
      dot.setAttribute('geometry', `primitive: sphere; radius: ${dotSize}; segmentsWidth: 16; segmentsHeight: 16`);
      dot.setAttribute('material', 'color: #000000; shader: flat; side: double; opacity: 1');
      
      // face의 로컬 좌표계에서 점 배치
      // face가 회전하므로, 점은 항상 로컬 XY 평면에서 배치하고 Z+로 살짝 올림
      dot.setAttribute('position', `${dotPos[0]} ${dotPos[1]} 0.001`);
      
      // 각 면의 회전에 따라 스케일 조정
      // 위/아래 면: XY 평면 → Z를 얇게
      // 좌/우 면: YZ 평면 → X를 얇게  
      // 앞/뒤 면: XZ 평면 → Y를 얇게
      let scaleX = 1;
      let scaleY = 1;
      let scaleZ = 0.1;
      
      if (faceNumber === 2 || faceNumber === 3) { // 좌/우 면 (X축 회전)
        scaleX = 0.1;
        scaleY = 1;
        scaleZ = 1;
      } else if (faceNumber === 4 || faceNumber === 5) { // 앞/뒤 면 (Y축 회전)
        scaleX = 1;
        scaleY = 0.1;
        scaleZ = 1;
      } else { // 위/아래 면 (Z축 회전)
        scaleX = 1;
        scaleY = 1;
        scaleZ = 0.1;
      }
      
      dot.setAttribute('scale', `${scaleX} ${scaleY} ${scaleZ}`);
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
        // 원래 위치의 Y값을 기준으로 계산
        const currentY = startPos.y + currentHeight;
        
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
        // 애니메이션 종료 후 원래 위치로 복귀
        dice.setAttribute('position', {
          x: pos.x,
          y: pos.y,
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
    // 주사위 값에 따른 회전 매핑
    // 카메라가 위에서 앞쪽으로 보는 관점 (position: 0 1.4 0.8, 주사위: 0 1.3 -1.2)
    // 주사위 면 정의 (주사위 박스 기준):
    // face 0: 위 (Y+) - 값 1, position: (0, offset, 0)
    // face 1: 아래 (Y-) - 값 6, position: (0, -offset, 0)
    // face 2: 오른쪽 (X+) - 값 3, position: (offset, 0, 0)
    // face 3: 왼쪽 (X-) - 값 4, position: (-offset, 0, 0)
    // face 4: 앞 (Z+) - 값 2, position: (0, 0, offset)
    // face 5: 뒤 (Z-) - 값 5, position: (0, 0, -offset)
    
    // 각 값을 위로 보이게 하려면 해당 면이 위로 오도록 주사위 박스를 회전
    // 주사위 박스를 회전하면 모든 면이 함께 회전
    // 기본 상태(rotation 0 0 0)에서:
    // - 위쪽(Y+) = 값 1
    // - 아래쪽(Y-) = 값 6  
    // - 오른쪽(X+) = 값 3
    // - 왼쪽(X-) = 값 4
    // - 앞쪽(Z+) = 값 2
    // - 뒤쪽(Z-) = 값 5
    const rotations: Record<number, DiceRotation> = {
      1: { x: 0, y: 0, z: 0 },         // 위쪽 면(값 1)이 위로 - 기본 상태
      6: { x: 180, y: 0, z: 0 },       // 아래쪽 면(값 6)이 위로 - X축 180도
      3: { x: 90, y: 0, z: 0 },        // 오른쪽 면(값 3)이 위로 - X축 90도
      4: { x: -90, y: 0, z: 0 },       // 왼쪽 면(값 4)이 위로 - X축 -90도
      2: { x: -90, y: 0, z: 90 },      // 앞쪽 면(값 2)이 위로 - X축 -90도 + Z축 90도
      5: { x: 90, y: 0, z: -90 }       // 뒤쪽 면(값 5)이 위로 - X축 90도 + Z축 -90도
    };
    return rotations[value] || { x: 0, y: 0, z: 0 };
  }

  setDiceValue(index: number, value: number): void {
    const dice = this.diceEntities[index];
    if (!dice) return;
    
    // 카메라 시점에서 가장 잘 보이는 면이 해당 값이 되도록 회전
    // 카메라가 위에서 앞쪽으로 기울어져 있으므로, 카메라 방향을 고려하여 회전
    const rotations = this.getDiceRotationForCameraView(value);
    dice.setAttribute('rotation', {
      x: rotations.x,
      y: rotations.y,
      z: rotations.z
    });
  }

  private getDiceRotationForCameraView(value: number): DiceRotation {
    // 카메라 위치: (0, 1.4, 0.8)
    // 주사위 중심: (0, 1.3, -1.2)
    // 카메라에서 주사위로의 방향 벡터 계산
    const cameraPos = { x: 0, y: 1.4, z: 0.8 };
    const diceWorldPos = { x: 0, y: 1.3, z: -1.2 };
    const cameraToDice = {
      x: diceWorldPos.x - cameraPos.x,
      y: diceWorldPos.y - cameraPos.y,
      z: diceWorldPos.z - cameraPos.z
    };
    
    // 정규화
    const length = Math.sqrt(
      cameraToDice.x * cameraToDice.x + 
      cameraToDice.y * cameraToDice.y + 
      cameraToDice.z * cameraToDice.z
    );
    const cameraDir = {
      x: cameraToDice.x / length,
      y: cameraToDice.y / length,
      z: cameraToDice.z / length
    };
    
    // 주사위 각 면의 법선 벡터 (월드 좌표계, 주사위가 회전하지 않은 기본 상태)
    const faceNormals = [
      { x: 0, y: 1, z: 0, value: 1 },   // 위 (Y+) - 값 1
      { x: 0, y: -1, z: 0, value: 6 },  // 아래 (Y-) - 값 6
      { x: 1, y: 0, z: 0, value: 3 },   // 오른쪽 (X+) - 값 3
      { x: -1, y: 0, z: 0, value: 4 },  // 왼쪽 (X-) - 값 4
      { x: 0, y: 0, z: 1, value: 2 },   // 앞 (Z+) - 값 2
      { x: 0, y: 0, z: -1, value: 5 }   // 뒤 (Z-) - 값 5
    ];
    
    // 각 면과 카메라 방향의 내적 계산
    // 카메라 방향 벡터와 면의 법선 벡터의 내적이 클수록 그 면이 카메라를 향하고 있음
    // 카메라가 주사위를 바라보는 방향이므로, 카메라 방향 벡터를 뒤집어서 비교
    const faceDots = faceNormals.map(face => {
      const dot = cameraDir.x * face.x + cameraDir.y * face.y + cameraDir.z * face.z;
      return { value: face.value, dot };
    });
    
    // 내적이 가장 큰 면 찾기 (카메라를 가장 많이 향하는 면)
    const bestFace = faceDots.reduce((max, face) => face.dot > max.dot ? face : max);
    
    // value에 해당하는 면을 카메라 방향으로 향하도록 회전
    // bestFace는 카메라가 가장 잘 볼 수 있는 면
    // value를 bestFace 위치로 회전시켜야 함
    
    // 카메라 방향과 가장 가까운 면이 bestFace
    // value에 해당하는 면을 bestFace 위치로 회전시키는 회전값 계산
    // 이는 value를 위로 올리는 회전값에, bestFace를 위로 올리는 회전값의 역을 적용하는 것과 같음
    
    // 간단하게: 카메라가 위에서 앞쪽으로 기울어져 있으므로,
    // 주로 위쪽(Y+) 면이 가장 잘 보이지만, 약간의 앞쪽(Z+) 성분도 있음
    // 실제 bestFace를 확인해보면 주로 위쪽(값 1) 또는 앞쪽(값 2)일 것
    
    // value를 bestFace 위치로 회전시키는 방법:
    // 1. value를 위로 올리는 회전: getDiceRotationForValue(value)
    // 2. bestFace를 위로 올리는 회전: getDiceRotationForValue(bestFace.value)
    // 3. value를 bestFace 위치로: value를 위로 올린 후, bestFace를 위로 올리는 회전의 역을 적용
    
    // 더 간단한 방법: bestFace.value 위치에 value가 오도록 회전
    // 이는 value를 bestFace.value 위치로 회전시키는 것
    
    // value에 해당하는 면을 bestFace.value 위치로 회전시켜야 함
    // 즉, value를 카메라가 가장 잘 보는 위치(bestFace.value)로 회전
    
    // 간단한 방법: bestFace.value 위치에 value가 오도록 회전
    // 이는 value를 bestFace.value 위치로 회전시키는 것
    
    // 각 면을 다른 면 위치로 회전시키는 회전 매핑
    // 키: "fromValue->toValue" 형식
    const rotationMap: Record<string, DiceRotation> = {
      // 같은 값이면 회전 없음
      '1->1': { x: 0, y: 0, z: 0 },
      '6->6': { x: 0, y: 0, z: 0 },
      '3->3': { x: 0, y: 0, z: 0 },
      '4->4': { x: 0, y: 0, z: 0 },
      '2->2': { x: 0, y: 0, z: 0 },
      '5->5': { x: 0, y: 0, z: 0 },
      
      // 값 1 위치로 다른 값 회전
      '6->1': { x: 180, y: 0, z: 0 },
      '3->1': { x: -90, y: 0, z: 0 },
      '4->1': { x: 90, y: 0, z: 0 },
      '2->1': { x: 90, y: 0, z: -90 },
      '5->1': { x: -90, y: 0, z: 90 },
      
      // 값 6 위치로 다른 값 회전
      '1->6': { x: 180, y: 0, z: 0 },
      '3->6': { x: 90, y: 0, z: 0 },
      '4->6': { x: -90, y: 0, z: 0 },
      '2->6': { x: -90, y: 0, z: -90 },
      '5->6': { x: 90, y: 0, z: 90 },
      
      // 값 3 위치로 다른 값 회전
      '1->3': { x: 90, y: 0, z: 0 },
      '6->3': { x: -90, y: 0, z: 0 },
      '4->3': { x: 180, y: 0, z: 0 },
      '2->3': { x: 90, y: 90, z: 0 },
      '5->3': { x: 90, y: -90, z: 0 },
      
      // 값 4 위치로 다른 값 회전
      '1->4': { x: -90, y: 0, z: 0 },
      '6->4': { x: 90, y: 0, z: 0 },
      '3->4': { x: 180, y: 0, z: 0 },
      '2->4': { x: -90, y: 90, z: 0 },
      '5->4': { x: -90, y: -90, z: 0 },
      
      // 값 2 위치로 다른 값 회전
      '1->2': { x: -90, y: 0, z: 90 },
      '6->2': { x: 90, y: 0, z: 90 },
      '3->2': { x: -90, y: -90, z: 90 },
      '4->2': { x: 90, y: -90, z: 90 },
      '5->2': { x: 180, y: 0, z: 0 },
      
      // 값 5 위치로 다른 값 회전
      '1->5': { x: 90, y: 0, z: -90 },
      '6->5': { x: -90, y: 0, z: -90 },
      '3->5': { x: 90, y: -90, z: -90 },
      '4->5': { x: -90, y: -90, z: -90 },
      '2->5': { x: 180, y: 0, z: 0 }
    };
    
    const key = `${value}->${bestFace.value}`;
    const rotation = rotationMap[key];
    
    if (rotation) {
      return rotation;
    }
    
    // 매핑이 없으면 기본 회전 사용
    return this.getDiceRotationForValue(value);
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

