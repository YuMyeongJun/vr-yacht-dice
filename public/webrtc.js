// WebRTC 화상통화 관리

class WebRTCManager {
    constructor(socket, roomId) {
        this.socket = socket;
        this.roomId = roomId;
        this.localStream = null;
        this.remoteStream = null;
        this.peer = null;
        this.isInitiator = false;

        this.init();
    }

    async init() {
        await this.startLocalVideo();
        this.setupSocketListeners();
    }

    // 로컬 비디오 스트림 시작
    async startLocalVideo() {
        try {
            this.localStream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true
            });

            const localVideo = document.getElementById('localVideo');
            localVideo.srcObject = this.localStream;

            // 로컬 비디오를 캔버스에 그려서 텍스처로 사용
            this.setupVideoTexture(localVideo);
        } catch (error) {
            console.error('비디오 스트림 가져오기 실패:', error);
            alert('카메라 및 마이크 접근 권한이 필요합니다.');
        }
    }

    // 비디오 텍스처 설정 (A-Frame용)
    setupVideoTexture(videoElement) {
        const canvas = document.getElementById('videoCanvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 640;
        canvas.height = 480;

        const updateCanvas = () => {
            ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
            requestAnimationFrame(updateCanvas);
        };
        updateCanvas();

        // A-Frame 씬이 로드되면 텍스처 업데이트
        const scene = document.getElementById('vrScene');
        if (scene && scene.hasLoaded) {
            this.updateVideoTexture(canvas);
        } else {
            scene.addEventListener('loaded', () => {
                this.updateVideoTexture(canvas);
            });
        }
    }

    // A-Frame 텍스처 업데이트
    updateVideoTexture(canvas) {
        const videoPlane = document.getElementById('videoPlane');
        if (videoPlane) {
            const material = videoPlane.getAttribute('material');
            if (!material.src) {
                // 텍스처 생성
                const texture = new THREE.CanvasTexture(canvas);
                texture.needsUpdate = true;
                
                // A-Frame 컴포넌트로 텍스처 설정
                videoPlane.setAttribute('material', {
                    shader: 'flat',
                    src: canvas,
                    transparent: true
                });
            }
        }
    }

    // Socket.io 리스너 설정
    setupSocketListeners() {
        // 첫 번째 플레이어가 initiator
        this.socket.on('player-joined', (data) => {
            if (data.playerCount === 2) {
                this.isInitiator = true;
                this.createPeerConnection(true);
            }
        });

        // Offer 수신
        this.socket.on('offer', async (data) => {
            if (!this.isInitiator) {
                await this.createPeerConnection(false);
                await this.peer.signal(data.offer);
            }
        });

        // Answer 수신
        this.socket.on('answer', async (data) => {
            if (this.peer && this.isInitiator) {
                await this.peer.signal(data.answer);
            }
        });

        // ICE candidate 수신
        this.socket.on('ice-candidate', async (data) => {
            if (this.peer) {
                await this.peer.signal(data.candidate);
            }
        });
    }

    // Peer 연결 생성
    async createPeerConnection(isInitiator) {
        const SimplePeer = window.SimplePeer;
        
        if (!SimplePeer) {
            console.error('SimplePeer가 로드되지 않았습니다.');
            return;
        }
        
        this.peer = new SimplePeer({
            initiator: isInitiator,
            trickle: false,
            stream: this.localStream
        });

        this.peer.on('signal', (data) => {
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

        this.peer.on('stream', (remoteStream) => {
            this.remoteStream = remoteStream;
            const remoteVideo = document.getElementById('remoteVideo');
            remoteVideo.srcObject = remoteStream;
            
            // 원격 비디오도 텍스처로 사용할 수 있도록 설정
            this.setupRemoteVideoTexture(remoteVideo);
        });

        this.peer.on('error', (err) => {
            console.error('Peer 연결 오류:', err);
        });

        this.peer.on('connect', () => {
            console.log('Peer 연결 성공!');
        });
    }

    // 원격 비디오 텍스처 설정
    setupRemoteVideoTexture(videoElement) {
        // 원격 비디오를 별도로 표시할 수 있도록 설정
        // 필요시 A-Frame 씬에 추가 비디오 평면 추가 가능
    }

    // 연결 종료
    cleanup() {
        if (this.peer) {
            this.peer.destroy();
        }
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
        }
        if (this.remoteStream) {
            this.remoteStream.getTracks().forEach(track => track.stop());
        }
    }
}

