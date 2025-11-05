// WebRTC 화상통화 관리

// Socket.io 클라이언트는 전역에서 로드됨
type Socket = any;

interface SimplePeer {
  new (options: { initiator: boolean; trickle: boolean; stream: MediaStream | null }): SimplePeer;
  signal(data: any): void;
  on(event: string, callback: (data: any) => void): void;
  destroy(): void;
}

export class WebRTCManager {
  private socket: Socket;
  private roomId: string;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private peer: SimplePeer | null = null;
  private isInitiator: boolean = false;

  constructor(socket: Socket, roomId: string) {
    this.socket = socket;
    this.roomId = roomId;
    this.init();
  }

  private async init(): Promise<void> {
    await this.startLocalVideo();
    this.setupSocketListeners();
  }

  private async startLocalVideo(): Promise<void> {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      const localVideo = document.getElementById('localVideo') as HTMLVideoElement;
      if (localVideo) {
        localVideo.srcObject = this.localStream;
        this.setupVideoTexture(localVideo);
      }
    } catch (error) {
      console.error('비디오 스트림 가져오기 실패:', error);
      alert('카메라 및 마이크 접근 권한이 필요합니다.');
    }
  }

  private setupVideoTexture(videoElement: HTMLVideoElement): void {
    const canvas = document.getElementById('videoCanvas') as HTMLCanvasElement;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = 640;
    canvas.height = 480;

    const updateCanvas = (): void => {
      ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
      requestAnimationFrame(updateCanvas);
    };
    updateCanvas();

    const scene = document.getElementById('vrScene');
    if (scene && (scene as any).hasLoaded) {
      this.updateVideoTexture(canvas);
    } else {
      scene?.addEventListener('loaded', () => {
        this.updateVideoTexture(canvas);
      });
    }
  }

  private updateVideoTexture(canvas: HTMLCanvasElement): void {
    const videoPlane = document.getElementById('videoPlane') as HTMLElement;
    if (videoPlane) {
      const material = videoPlane.getAttribute('material');
      if (!material || !(material as any).src) {
        videoPlane.setAttribute('material', {
          shader: 'flat',
          src: canvas,
          transparent: true
        });
      }
    }
  }

  private setupSocketListeners(): void {
    this.socket.on('player-joined', (data: { playerCount: number }) => {
      if (data.playerCount === 2) {
        this.isInitiator = true;
        this.createPeerConnection(true);
      }
    });

    this.socket.on('offer', async (data: { offer: any }) => {
      if (!this.isInitiator) {
        await this.createPeerConnection(false);
        if (this.peer) {
          this.peer.signal(data.offer);
        }
      }
    });

    this.socket.on('answer', async (data: { answer: any }) => {
      if (this.peer && this.isInitiator) {
        this.peer.signal(data.answer);
      }
    });

    this.socket.on('ice-candidate', async (data: { candidate: any }) => {
      if (this.peer) {
        this.peer.signal(data.candidate);
      }
    });
  }

  private async createPeerConnection(isInitiator: boolean): Promise<void> {
    const SimplePeer = (window as any).SimplePeer;
    
    if (!SimplePeer) {
      console.error('SimplePeer가 로드되지 않았습니다.');
      return;
    }
    
    this.peer = new SimplePeer({
      initiator: isInitiator,
      trickle: false,
      stream: this.localStream
    });

    if (this.peer) {
      this.peer.on('signal', (data: any) => {
        if (data.type === 'offer') {
          this.socket.emit('offer', {
            roomId: this.roomId,
            offer: data
          });
        } else if (data.type === 'answer') {
          this.socket.emit('answer', {
            roomId: this.roomId,
            answer: data
          });
        } else if (data.type === 'candidate') {
          this.socket.emit('ice-candidate', {
            roomId: this.roomId,
            candidate: data
          });
        }
      });

      this.peer.on('stream', (remoteStream: MediaStream) => {
        this.remoteStream = remoteStream;
        const remoteVideo = document.getElementById('remoteVideo') as HTMLVideoElement;
        if (remoteVideo) {
          remoteVideo.srcObject = remoteStream;
          this.setupRemoteVideoTexture(remoteVideo);
        }
      });

      this.peer.on('error', (err: Error) => {
        console.error('Peer 연결 오류:', err);
      });

      this.peer.on('connect', () => {
        console.log('Peer 연결 성공!');
      });
    }
  }

  private setupRemoteVideoTexture(_videoElement: HTMLVideoElement): void {
    // 원격 비디오를 별도로 표시할 수 있도록 설정
  }

  cleanup(): void {
    if (this.peer) {
      this.peer.destroy();
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((track: MediaStreamTrack) => track.stop());
    }
    if (this.remoteStream) {
      this.remoteStream.getTracks().forEach((track: MediaStreamTrack) => track.stop());
    }
  }
}

