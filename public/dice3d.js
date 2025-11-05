// 3D 주사위 관리 클래스

class Dice3DManager {
    constructor(scene, diceArea, gameInstance = null) {
        this.scene = scene;
        this.diceArea = diceArea;
        this.gameInstance = gameInstance; // 게임 인스턴스 참조
        this.diceEntities = [];
        this.isRolling = false;
        this.rollAnimationId = null;
        
        // 주사위 위치 설정 (5개 주사위를 나란히 배치, 카메라 앞쪽으로 더 가까이)
        // diceArea의 position이 (0, 1.3, -1.2)이므로, 상대 위치는 (0, 0, 0) 기준
        this.dicePositions = [
            { x: -0.5, y: 0, z: 0 },
            { x: -0.25, y: 0, z: 0 },
            { x: 0, y: 0, z: 0 },
            { x: 0.25, y: 0, z: 0 },
            { x: 0.5, y: 0, z: 0 }
        ];
        
        this.init();
    }

    init() {
        // 초기 주사위 생성
        for (let i = 0; i < 5; i++) {
            this.createDice(i);
        }
        
        // 초기 주사위 값 설정 (모두 1로 표시) - 더 긴 지연으로 씬 완전 로드 대기
        setTimeout(() => {
            for (let i = 0; i < 5; i++) {
                this.setDiceValue(i, 1);
                // 주사위가 보이도록 강제 업데이트
                const dice = this.diceEntities[i];
                if (dice) {
                    dice.setAttribute('visible', true);
                    // 각 면도 보이도록
                    const faces = dice.querySelectorAll('a-entity');
                    faces.forEach(face => {
                        face.setAttribute('visible', true);
                    });
                }
            }
        }, 500);
    }

    // 주사위 엔티티 생성
    createDice(index) {
        const pos = this.dicePositions[index];
        const dice = document.createElement('a-entity');
        dice.setAttribute('id', `dice-${index}`);
        dice.setAttribute('position', `${pos.x} ${pos.y} ${pos.z}`);
        dice.setAttribute('class', 'dice-3d');
        // 주사위 크기 대폭 증가 (더 잘 보이도록)
        dice.setAttribute('geometry', 'primitive: box; width: 0.3; height: 0.3; depth: 0.3');
        dice.setAttribute('material', 'color: #FFE5B4; metalness: 0.2; roughness: 0.8; emissive: #FFE5B4; emissiveIntensity: 0.3');
        dice.setAttribute('rotation', '0 0 0');
        dice.setAttribute('scale', '1 1 1');
        
        // 주사위 면에 숫자 표시 (6개 면)
        for (let face = 0; face < 6; face++) {
            this.createDiceFace(dice, face);
        }
        
        // 클릭 가능하도록 설정
        dice.setAttribute('class', 'dice-3d clickable');
        dice.setAttribute('data-dice-index', index);
        dice.setAttribute('cursor-listener', ''); // A-Frame 커서 클릭 감지
        
        // 이벤트 리스너 (A-Frame 방식) - 주사위 클릭으로 선택
        dice.addEventListener('click', () => {
            if (!this.isRolling && this.gameInstance) {
                // 게임 로직의 toggleDice 호출 (실제 게임 상태 변경)
                this.gameInstance.toggleDice(index);
                // 시각적 효과는 게임 상태에 따라 자동 업데이트됨
            }
        });
        
        // 마우스 호버 효과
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

    // 주사위 면에 숫자 표시 생성 (더 크고 명확하게)
    createDiceFace(dice, faceNumber) {
        const face = document.createElement('a-entity');
        const diceSize = 0.3; // 주사위 크기에 맞춰 증가
        const offset = diceSize / 2 + 0.002; // 약간 더 앞으로
        
        const positions = [
            { pos: `0 ${offset} 0`, rot: '0 0 0', value: 1 },      // 위
            { pos: `0 -${offset} 0`, rot: '180 0 0', value: 6 },   // 아래
            { pos: `${offset} 0 0`, rot: '0 90 0', value: 3 },      // 오른쪽
            { pos: `-${offset} 0 0`, rot: '0 -90 0', value: 4 },   // 왼쪽
            { pos: `0 0 ${offset}`, rot: '-90 0 0', value: 2 },     // 앞
            { pos: `0 0 -${offset}`, rot: '90 0 0', value: 5 }      // 뒤
        ];
        
        const config = positions[faceNumber];
        
        face.setAttribute('position', config.pos);
        face.setAttribute('rotation', config.rot);
        face.setAttribute('geometry', `primitive: plane; width: ${diceSize}; height: ${diceSize}`);
        // 진한 검은색 배경으로 대비 강화 (불투명)
        face.setAttribute('material', 'color: #000000; transparent: false; opacity: 1; shader: flat; side: double');
        
        // 숫자 텍스트 (주사위 크기에 맞게 적절하게)
        const text = document.createElement('a-text');
        text.setAttribute('value', config.value.toString());
        text.setAttribute('align', 'center');
        text.setAttribute('position', '0 0 0.005'); // 더 앞으로
        text.setAttribute('scale', '2 2 2'); // 주사위 크기에 맞게 줄임 (0.3 크기 주사위에 적합)
        text.setAttribute('color', '#FFFFFF'); // 흰색 (검은 배경과 대비)
        text.setAttribute('width', '8'); // 폭 조정
        text.setAttribute('baseline', 'center');
        text.setAttribute('side', 'double'); // 양면 표시
        text.setAttribute('negate', 'false');
        face.appendChild(text);
        
        dice.appendChild(face);
    }

    // 주사위 굴리기 애니메이션
    async rollDice(diceValues, keptIndices = []) {
        if (this.isRolling) return;
        
        this.isRolling = true;
        const rollDuration = 2000; // 2초
        const startTime = Date.now();
        
        // 주사위 굴리기 애니메이션
        for (let i = 0; i < 5; i++) {
            if (!keptIndices.includes(i)) {
                this.rollSingleDice(i, diceValues[i], rollDuration);
            } else {
                // 유지된 주사위는 회전만 약간
                this.animateKeptDice(i, diceValues[i]);
            }
        }
        
        // 애니메이션 완료 대기
        await new Promise(resolve => setTimeout(resolve, rollDuration + 100));
        
        // 최종 값 설정
        for (let i = 0; i < 5; i++) {
            this.setDiceValue(i, diceValues[i]);
        }
        
        this.isRolling = false;
    }

    // 단일 주사위 굴리기 (Unity 스타일 - 위로 던지면서 회전)
    rollSingleDice(index, targetValue, duration) {
        const dice = this.diceEntities[index];
        if (!dice) return;
        
        const pos = this.dicePositions[index];
        const startPos = dice.getAttribute('position');
        const startRotation = dice.getAttribute('rotation');
        
        // Unity 스타일: 초기 회전값 랜덤 설정 (0, 90, 180, 270, 360)
        const angles = [0, 90, 180, 270, 360];
        const randomIndexX = Math.floor(Math.random() * angles.length);
        const randomIndexZ = Math.floor(Math.random() * angles.length);
        
        // 초기 회전값 설정
        const initialRotation = {
            x: angles[randomIndexX],
            y: startRotation.y || 0,
            z: angles[randomIndexZ]
        };
        
        dice.setAttribute('rotation', `${initialRotation.x} ${initialRotation.y} ${initialRotation.z}`);
        
        // 최종 목표 회전값 (랜덤 오프셋 추가)
        const rotations = this.getDiceRotationForValue(targetValue);
        const randomOffset = {
            x: Math.random() * 360,
            y: Math.random() * 360,
            z: Math.random() * 360
        };
        
        const targetRotation = {
            x: rotations.x + randomOffset.x,
            y: rotations.y + randomOffset.y + Math.random() * 360,
            z: rotations.z + randomOffset.z
        };
        
        // Unity 스타일: 위로 던지기 (AddForce 효과)
        const jumpHeight = 0.5 + Math.random() * 0.3; // 0.5 ~ 0.8
        const jumpForce = 200 + Math.random() * 100; // 200 ~ 300
        
        // 랜덤한 방향으로 약간 이동 (더 자연스러운 효과)
        const randomOffsetX = (Math.random() - 0.5) * 0.2;
        const randomOffsetZ = (Math.random() - 0.5) * 0.2;
        
        // Unity 스타일: AddTorque 효과 (랜덤 회전)
        const dirX = Math.random() * 3000;
        const dirY = Math.random() * 3000;
        const dirZ = Math.random() * 3000;
        
        // 주사위가 굴러가는 효과 (매 프레임 회전 및 위치 업데이트)
        let startTime = Date.now();
        const spinSpeed = 30; // 회전 속도 증가
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            if (elapsed < duration) {
                const progress = elapsed / duration;
                
                // Unity 스타일: 위로 던져올리기 (중력 효과 포함)
                const gravityEffect = 9.8 * (progress * progress); // 중력 가속도
                const currentHeight = jumpHeight * Math.sin(progress * Math.PI) - gravityEffect * 0.05;
                const currentY = startPos.y + Math.max(0, currentHeight);
                
                // 랜덤 이동 (떨어지면서 약간 흔들림)
                const shakeAmount = (1 - progress) * 0.1;
                const currentX = startPos.x + randomOffsetX * (1 - progress) + (Math.random() - 0.5) * shakeAmount;
                const currentZ = startPos.z + randomOffsetZ * (1 - progress) + (Math.random() - 0.5) * shakeAmount;
                
                dice.setAttribute('position', {
                    x: currentX,
                    y: currentY,
                    z: currentZ
                });
                
                // Unity 스타일: AddTorque 효과 (빠른 회전)
                const torqueEffect = (1 - progress) * 0.8; // 초반에 빠르게 회전
                const currentRotation = {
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
                // 최종 위치 및 회전 설정
                dice.setAttribute('position', {
                    x: pos.x,
                    y: pos.y,
                    z: pos.z
                });
                dice.setAttribute('rotation', {
                    x: targetRotation.x,
                    y: targetRotation.y,
                    z: targetRotation.z
                });
            }
        };
        
        animate();
    }

    // 유지된 주사위 애니메이션
    animateKeptDice(index, value) {
        const dice = this.diceEntities[index];
        if (!dice) return;
        
        // 약간의 흔들림 효과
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

    // 주사위 값에 따른 회전 각도 계산
    getDiceRotationForValue(value) {
        // 주사위 표준 배치 (위쪽이 1, 아래쪽이 6)
        // 각 면을 올바르게 보이도록 회전
        const rotations = {
            1: { x: 0, y: 0, z: 0 },           // 위
            6: { x: 180, y: 0, z: 0 },         // 아래
            3: { x: 0, y: 90, z: 0 },          // 오른쪽
            4: { x: 0, y: -90, z: 0 },         // 왼쪽
            2: { x: -90, y: 0, z: 0 },         // 앞
            5: { x: 90, y: 0, z: 0 }           // 뒤
        };
        return rotations[value] || { x: 0, y: 0, z: 0 };
    }

    // 주사위 값 설정
    setDiceValue(index, value) {
        const dice = this.diceEntities[index];
        if (!dice) return;
        
        const rotations = this.getDiceRotationForValue(value);
        dice.setAttribute('rotation', {
            x: rotations.x,
            y: rotations.y,
            z: rotations.z
        });
    }

    // 주사위 선택 토글 (개별 주사위 클릭 시 시각적 효과)
    toggleDiceSelection(index) {
        const dice = this.diceEntities[index];
        if (!dice) return;
        
        const isSelected = dice.classList.contains('selected');
        
        if (isSelected) {
            dice.classList.remove('selected');
            dice.setAttribute('material', 'color: #FFE5B4; metalness: 0.2; roughness: 0.8; emissive: #FFE5B4; emissiveIntensity: 0.2');
            
            // 해제 애니메이션
            dice.setAttribute('animation__deselect', {
                property: 'scale',
                to: '1 1 1',
                dur: 200,
                easing: 'easeOutQuad'
            });
            
            setTimeout(() => {
                dice.removeAttribute('animation__deselect');
            }, 200);
        } else {
            dice.classList.add('selected');
            dice.setAttribute('material', 'color: #FFD700; metalness: 0.7; roughness: 0.3; emissive: #FFD700; emissiveIntensity: 0.5');
            
            // 선택 애니메이션 (확대 및 하이라이트)
            dice.setAttribute('animation__select', {
                property: 'scale',
                to: '1.3 1.3 1.3',
                dur: 300,
                easing: 'easeOutElastic'
            });
            
            // 약간의 회전 효과
            dice.setAttribute('animation__rotateSelect', {
                property: 'rotation',
                to: `${dice.getAttribute('rotation').x} ${dice.getAttribute('rotation').y + 360} ${dice.getAttribute('rotation').z}`,
                dur: 300,
                easing: 'easeOutQuad'
            });
            
            setTimeout(() => {
                dice.removeAttribute('animation__select');
                dice.removeAttribute('animation__rotateSelect');
            }, 300);
        }
    }

    // 모든 주사위 초기화
    resetDice() {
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

    // 주사위 선택 상태 업데이트
    updateSelectedDice(keptIndices) {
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

