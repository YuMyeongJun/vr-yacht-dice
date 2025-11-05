import express, { Express } from 'express';
import http from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import path from 'path';
import { Room, DiceRollData, GameStateUpdateData, TurnChangeData, WebRTCSignalData } from './types';

const app: Express = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// 정적 파일 제공
app.use(express.static(path.join(__dirname, '../public')));

// 게임 룸 관리
const rooms: Map<string, Room> = new Map();

io.on('connection', (socket: Socket) => {
  console.log('새로운 사용자 연결:', socket.id);

  // 방 생성
  socket.on('create-room', (roomId: string) => {
    socket.join(roomId);
    rooms.set(roomId, {
      players: [socket.id],
      gameState: null
    });
    socket.emit('room-created', roomId);
    console.log(`방 생성: ${roomId}`);
  });

  // 방 참가
  socket.on('join-room', (roomId: string) => {
    if (rooms.has(roomId)) {
      const room = rooms.get(roomId)!;
      if (room.players.length < 2) {
        socket.join(roomId);
        room.players.push(socket.id);
        socket.emit('room-joined', roomId);
        io.to(roomId).emit('player-joined', {
          playerId: socket.id,
          playerCount: room.players.length
        });
        console.log(`사용자 ${socket.id}가 방 ${roomId}에 참가`);
      } else {
        socket.emit('room-full');
      }
    } else {
      socket.emit('room-not-found');
    }
  });

  // 게임 상태 동기화
  socket.on('game-state-update', (data: GameStateUpdateData) => {
    const { roomId, gameState } = data;
    if (rooms.has(roomId)) {
      rooms.get(roomId)!.gameState = gameState;
      socket.to(roomId).emit('game-state-update', gameState);
    }
  });

  // 주사위 결과 전송
  socket.on('dice-roll', (data: DiceRollData) => {
    const { roomId, dice } = data;
    socket.to(roomId).emit('dice-roll', dice);
  });

  // 턴 변경
  socket.on('turn-change', (data: TurnChangeData) => {
    const { roomId, playerId } = data;
    io.to(roomId).emit('turn-change', playerId);
  });

  // WebRTC 시그널링
  socket.on('offer', (data: WebRTCSignalData) => {
    socket.to(data.roomId).emit('offer', {
      offer: data.offer,
      from: socket.id
    });
  });

  socket.on('answer', (data: WebRTCSignalData) => {
    socket.to(data.roomId).emit('answer', {
      answer: data.answer,
      from: socket.id
    });
  });

  socket.on('ice-candidate', (data: WebRTCSignalData) => {
    socket.to(data.roomId).emit('ice-candidate', {
      candidate: data.candidate,
      from: socket.id
    });
  });

  // 연결 해제
  socket.on('disconnect', () => {
    console.log('사용자 연결 해제:', socket.id);
    // 방에서 플레이어 제거
    for (const [roomId, room] of rooms.entries()) {
      const index = room.players.indexOf(socket.id);
      if (index !== -1) {
        room.players.splice(index, 1);
        socket.to(roomId).emit('player-left', {
          playerId: socket.id,
          playerCount: room.players.length
        });
        if (room.players.length === 0) {
          rooms.delete(roomId);
        }
      }
    }
  });
});

const PORT: number = parseInt(process.env.PORT || '3000', 10);
server.listen(PORT, () => {
  console.log(`서버가 포트 ${PORT}에서 실행 중입니다.`);
});

