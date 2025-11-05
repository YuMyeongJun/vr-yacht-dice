# VR 요트다이스 게임 🎲

VR 환경에서 화상통화를 통해 친구와 함께 즐기는 요트다이스 게임입니다.

## 특징

- 🌐 **Web 기반 VR**: A-Frame을 사용한 브라우저 기반 VR 환경
- 📹 **화상통화**: WebRTC를 통한 실시간 화상통화 기능
- 🎮 **멀티플레이어**: Socket.io를 통한 실시간 멀티플레이어 게임
- 🎲 **요트다이스**: 클래식 요트다이스 게임 규칙 구현

## 시작하기

### 필수 요구사항

- Node.js (v14 이상)
- npm 또는 yarn
- VR 기기 (선택사항, 데스크톱에서도 플레이 가능)

### 설치

```bash
npm install
```

### 빌드

```bash
npm run build
```

### 실행

**개발 모드:**
```bash
npm run dev
```

**프로덕션 모드:**
```bash
npm start
```

서버가 실행되면 브라우저에서 `http://localhost:3000`으로 접속하세요.

## 게임 방법

1. **방 만들기 또는 참가**: 방 ID를 입력하여 방을 만들거나 참가합니다.
2. **게임 시작**: 두 명의 플레이어가 모두 준비되면 게임을 시작할 수 있습니다.
3. **주사위 굴리기**: 주사위를 굴리고 원하는 주사위를 선택하여 유지할 수 있습니다.
4. **점수 기록**: 점수판에서 원하는 카테고리를 선택하여 점수를 기록합니다.
5. **승리**: 모든 카테고리에 점수를 기록한 후 총점이 높은 플레이어가 승리합니다.

## 점수 카테고리

- **Ones ~ Sixes**: 해당 숫자의 합
- **Choice**: 모든 주사위의 합
- **Four of a Kind**: 같은 눈이 4개 이상일 때 모든 주사위의 합
- **Full House**: 같은 눈이 3개와 2개일 때 모든 주사위의 합
- **Small Straight**: 연속된 4개의 숫자 (15점)
- **Large Straight**: 연속된 5개의 숫자 (30점)
- **Yacht**: 모든 주사위가 같은 눈 (50점)

## 기술 스택

- **Frontend**: A-Frame (VR), HTML5, CSS3, TypeScript (esbuild 번들링)
- **Backend**: Node.js, Express, TypeScript
- **Networking**: Socket.io
- **WebRTC**: Simple-peer

## 라이선스

MIT

