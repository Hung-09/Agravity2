// ==========================================
// 0. NHẬN DIỆN THIẾT BỊ DI ĐỘNG
// ==========================================
const IS_MOBILE = window.innerWidth <= 768 || /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

// ==========================================
// 1. CẤU HÌNH NHẠC & HÌNH ẢNH
// ==========================================
const MUSIC_URL = "./audio.mp3";
let bgMusic = new Audio();
bgMusic.src = MUSIC_URL;
bgMusic.loop = true;
bgMusic.volume = 1.0;
bgMusic.preload = 'none';

const loader = new THREE.TextureLoader();
const isFileProtocol = window.location.protocol === 'file:';
const photoFiles = [
    './1.jpg',
    './2.jpg',
    './3.jpg',
    './4.jpg',
    './5.jpg'
];
const photoTextures = [];
let photoLoadErrors = 0;

function applyPhotoAspect(index, img) {
    const mesh = photoMeshes[index];
    if (!mesh || !img || !img.width || !img.height) return;
    const ratio = img.width / img.height;
    const maxSide = 9.0;
    const w = ratio >= 1 ? maxSide : maxSide * ratio;
    const h = ratio >= 1 ? maxSide / ratio : maxSide;
    const frameW = w + 0.8;
    const frameH = h + 0.8;

    mesh.geometry.dispose();
    mesh.geometry = new THREE.PlaneGeometry(w, h);
    mesh.userData.frameW = frameW;
    mesh.userData.frameH = frameH;

    const border = mesh.userData.border;
    if (border) {
        border.geometry.dispose();
        border.geometry = new THREE.PlaneGeometry(frameW, frameH);
    }
}

function configurePhotoTexture(tex) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
}

function applyDataUrlPhoto(index, dataUrl, onDone) {
    const img = new Image();
    img.onload = () => {
        const texture = new THREE.Texture(img);
        configurePhotoTexture(texture);
        texture.needsUpdate = true;

        const prevTex = photoTextures[index];
        if (prevTex && prevTex !== texture) {
            prevTex.dispose();
        }
        photoTextures[index] = texture;

        const mesh = photoMeshes[index];
        if (mesh) {
            mesh.material.map = texture;
            mesh.material.color.setHex(0xFFFFFF);
            mesh.material.needsUpdate = true;
            applyPhotoAspect(index, img);
        }

        if (onDone) onDone();
    };
    img.src = dataUrl;
}

function loadLocalFallbackPhotos() {
    const s = document.createElement('script');
    s.src = './photos-local.js';
    s.onload = () => {
        if (!Array.isArray(window.LOCAL_PHOTOS)) return;
        window.LOCAL_PHOTOS.slice(0, photoFiles.length).forEach((dataUrl, i) => {
            if (dataUrl) applyDataUrlPhoto(i, dataUrl);
        });
    };
    // Không báo lỗi đỏ nếu người dùng chưa có file photos-local.js ở chế độ file://
    s.onerror = () => { };
    document.head.appendChild(s);
}

function loadPhotoTextures() {
    // Ở chế độ file:// tự nạp bản dự phòng base64 (tránh lỗi CORS & không hiện cảnh báo đỏ)
    if (isFileProtocol) {
        loadLocalFallbackPhotos();
        return;
    }

    photoFiles.forEach((f, i) => {
        photoTextures[i] = loader.load(
            f,
            (tex) => {
                configurePhotoTexture(tex);
                const mesh = photoMeshes[i];
                if (mesh) {
                    mesh.material.map = tex;
                    mesh.material.color.setHex(0xFFFFFF);
                    mesh.material.needsUpdate = true;
                    applyPhotoAspect(i, tex.image);
                }
            },
            undefined,
            () => {
                photoLoadErrors++;
                logError(`Không tải được ảnh: ${f}`);
            }
        );
    });
}

function setupPhotoUpload() {
    const photoInput = document.getElementById('photoInput');
    const btnUpload = document.getElementById('btnUploadPhotos');
    if (!photoInput) return;

    photoInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files || [])
            .filter(file => file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name))
            .slice(0, photoFiles.length);

        if (files.length === 0) return;

        let loadedCount = 0;
        files.forEach((file, i) => {
            const reader = new FileReader();
            reader.onload = (ev) => {
                applyDataUrlPhoto(i, ev.target.result, () => {
                    loadedCount++;
                    if (btnUpload) {
                        btnUpload.innerText = `📷 Đã chọn ${loadedCount}/${files.length} ảnh`;
                    }
                    if (loadedCount === files.length) {
                        setStatus(`📷 Đã tải ${files.length} ảnh`, '#FFD700');
                    }
                });
            };
            reader.readAsDataURL(file);
        });

        // Cho phép chọn lại cùng bộ ảnh nếu muốn
        e.target.value = '';
    });
}

// --- Tạo Texture hạt ánh sáng & hộp quà ---
function createCustomTexture(type) {
    const size = IS_MOBILE ? 64 : 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size / 2;

    if (type === 'gold_glow') {
        const grd = ctx.createRadialGradient(c, c, 0, c, c, size * 0.34);
        grd.addColorStop(0, '#FFFFFF');
        grd.addColorStop(0.22, '#FFFFE0');
        grd.addColorStop(0.55, '#FFD700');
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, size, size);

    } else if (type === 'red_light') {
        const grd = ctx.createRadialGradient(c, c, 0, c, c, size * 0.42);
        grd.addColorStop(0, '#FFAAAA');
        grd.addColorStop(0.32, '#FF0040');
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, size, size);

    } else if (type === 'gift_red') {
        const pad = size * 0.16;
        const box = size - pad * 2;
        const rib = size * 0.16;
        ctx.fillStyle = '#D32F2F';
        ctx.fillRect(pad, pad, box, box);
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(c - rib / 2, pad, rib, box);
        ctx.fillRect(pad, c - rib / 2, box, rib);
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, pad, box, box);
    }
    return new THREE.CanvasTexture(canvas);
}

const textures = {
    gold: createCustomTexture('gold_glow'),
    red: createCustomTexture('red_light'),
    gift: createCustomTexture('gift_red')
};

// ==========================================
// 2. CẤU HÌNH HỆ THỐNG HẠT 3D
// ==========================================
const CONFIG = {
    goldCount: IS_MOBILE ? 1100 : 2000,
    redCount: IS_MOBILE ? 220 : 400,
    giftCount: IS_MOBILE ? 85 : 150,
    goldSize: IS_MOBILE ? 2.8 : 2.0,
    redSize: IS_MOBILE ? 4.5 : 3.5,
    giftSize: IS_MOBILE ? 3.8 : 3.0,
    explodeRadius: 65,
    photoOrbitRadius: 25,
    treeHeight: 70,
    treeBaseRadius: 35
};

let scene, camera, renderer;
let groupGold, groupRed, groupGift;
let photoMeshes = [];
let titleMesh, starMesh, loveMesh;

let state = 'TREE'; // TREE | EXPLODE | PHOTO | HEART
let selectedIndex = 0;
let handX = 0.5;
let lastHandRotY = 0;

// ==========================================
// 3. KHỞI TẠO KHÔNG GIAN 3D
// ==========================================
let is3DInitialized = false;
let isCameraStarted = false;

function updateCameraFraming() {
    if (!camera || !renderer) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;

    camera.aspect = aspect;
    // Tự lùi camera trên màn hình dọc (điện thoại) để không bị cắt cây thông & chữ
    if (aspect < 1) {
        camera.position.z = Math.min(180, Math.max(115, 70 / aspect));
        camera.position.y = -4;
    } else {
        camera.position.z = 100;
        camera.position.y = 0;
    }
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
}

function init3D() {
    if (is3DInitialized) return;
    is3DInitialized = true;

    const container = document.getElementById('canvas-container');
    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);

    renderer = new THREE.WebGLRenderer({
        antialias: !IS_MOBILE,
        alpha: true,
        powerPreference: 'high-performance'
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.25 : 1.5));
    container.appendChild(renderer.domElement);

    updateCameraFraming();

    groupGold = createParticleSystem('gold', CONFIG.goldCount, CONFIG.goldSize);
    groupRed = createParticleSystem('red', CONFIG.redCount, CONFIG.redSize);
    groupGift = createParticleSystem('gift', CONFIG.giftCount, CONFIG.giftSize);

    createPhotos();
    loadPhotoTextures();
    createDecorations();
    animate();
}

function createParticleSystem(type, count, size) {
    const pPositions = [];
    const pExplodeTargets = [];
    const pTreeTargets = [];
    const pHeartTargets = [];

    for (let i = 0; i < count; i++) {
        // --- 1. Tọa độ hình Cây thông ---
        const h = Math.random() * CONFIG.treeHeight;
        const y = h - CONFIG.treeHeight / 2;
        const radiusRatio = (type === 'gold') ? Math.sqrt(Math.random()) : 0.9 + Math.random() * 0.1;
        const maxR = (1 - (h / CONFIG.treeHeight)) * CONFIG.treeBaseRadius;
        const r = maxR * radiusRatio;
        const theta = Math.random() * Math.PI * 2;

        const tx = r * Math.cos(theta);
        const tz = r * Math.sin(theta);
        pTreeTargets.push(tx, y, tz);

        // --- 2. Tọa độ Bung nổ (Explode) ---
        const u = Math.random();
        const v = Math.random();
        const phi = Math.acos(2 * v - 1);
        const lam = 2 * Math.PI * u;
        const radMult = (type === 'gift') ? 1.2 : 1.0;
        const rad = CONFIG.explodeRadius * Math.cbrt(Math.random()) * radMult;

        const ex = rad * Math.sin(phi) * Math.cos(lam);
        const ey = rad * Math.sin(phi) * Math.sin(lam);
        const ez = rad * Math.cos(phi);
        pExplodeTargets.push(ex, ey, ez);

        // --- 3. Tọa độ Hình Trái Tim 3D ---
        const t = Math.random() * Math.PI * 2;
        let hx = 16 * Math.pow(Math.sin(t), 3);
        let hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const fill = (type === 'red') ? (0.85 + Math.random() * 0.15) : Math.sqrt(Math.random());
        const scale = 2.0 * fill;
        hx *= scale;
        hy = (hy + 2) * scale;
        const hz = (Math.random() - 0.5) * 14 * (1 - Math.abs(fill - 0.5));
        pHeartTargets.push(hx, hy, hz);

        // Vị trí ban đầu là cây thông
        pPositions.push(tx, y, tz);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pPositions, 3));
    geo.userData = {
        tree: pTreeTargets,
        explode: pExplodeTargets,
        heart: pHeartTargets
    };

    const mat = new THREE.PointsMaterial({
        size: size,
        map: textures[type],
        transparent: true,
        opacity: 1.0,
        blending: (type === 'gift') ? THREE.NormalBlending : THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true
    });

    const points = new THREE.Points(geo, mat);
    scene.add(points);
    return points;
}

function createPhotos() {
    const borderMat = new THREE.MeshBasicMaterial({ color: 0xFFD700, side: THREE.DoubleSide });

    for (let i = 0; i < photoFiles.length; i++) {
        const geo = new THREE.PlaneGeometry(8, 8);
        const borderGeo = new THREE.PlaneGeometry(8.8, 8.8);
        const mat = new THREE.MeshBasicMaterial({
            color: 0xFFFFFF,
            side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(geo, mat);
        const border = new THREE.Mesh(borderGeo, borderMat);
        border.position.z = -0.1;
        mesh.add(border);
        mesh.userData.border = border;
        mesh.userData.frameW = 8.8;
        mesh.userData.frameH = 8.8;

        mesh.visible = false;
        mesh.scale.set(0, 0, 0);
        scene.add(mesh);
        photoMeshes.push(mesh);
    }
}

function createDecorations() {
    // 1. Chữ MERRY CHRISTMAS
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold italic 90px "Times New Roman", serif';
    ctx.fillStyle = '#FFD700';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#FF0000';
    ctx.shadowBlur = 40;
    ctx.fillText('MERRY CHRISTMAS', 512, 130);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending });
    titleMesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 15), mat);
    titleMesh.position.set(0, 50, 0);
    scene.add(titleMesh);

    // 2. Ngôi sao đỉnh cây
    const starCanvas = document.createElement('canvas');
    starCanvas.width = 128;
    starCanvas.height = 128;
    const sCtx = starCanvas.getContext('2d');
    sCtx.fillStyle = '#FFFF00';
    sCtx.shadowColor = '#FFF';
    sCtx.shadowBlur = 20;
    sCtx.beginPath();
    const cx = 64, cy = 64, outer = 50, inner = 20;
    for (let i = 0; i < 5; i++) {
        sCtx.lineTo(cx + Math.cos((18 + i * 72) / 180 * Math.PI) * outer, cy - Math.sin((18 + i * 72) / 180 * Math.PI) * outer);
        sCtx.lineTo(cx + Math.cos((54 + i * 72) / 180 * Math.PI) * inner, cy - Math.sin((54 + i * 72) / 180 * Math.PI) * inner);
    }
    sCtx.closePath();
    sCtx.fill();
    const starTex = new THREE.CanvasTexture(starCanvas);
    const starMat = new THREE.MeshBasicMaterial({ map: starTex, transparent: true, blending: THREE.AdditiveBlending });
    starMesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), starMat);
    starMesh.position.set(0, CONFIG.treeHeight / 2 + 2, 0);
    scene.add(starMesh);

    // 3. Chữ I LOVE YOU (hiện khi làm tay trái tim)
    const loveCanvas = document.createElement('canvas');
    loveCanvas.width = 1024;
    loveCanvas.height = 256;
    const lCtx = loveCanvas.getContext('2d');
    lCtx.font = 'bold 110px "Segoe UI", Arial, sans-serif';
    lCtx.fillStyle = '#FF69B4';
    lCtx.textAlign = 'center';
    lCtx.shadowColor = '#FF1493';
    lCtx.shadowBlur = 45;
    lCtx.fillText('I LOVE YOU', 512, 145);

    const loveTex = new THREE.CanvasTexture(loveCanvas);
    const loveMat = new THREE.MeshBasicMaterial({
        map: loveTex,
        transparent: true,
        blending: THREE.AdditiveBlending
    });
    loveMesh = new THREE.Mesh(new THREE.PlaneGeometry(68, 17), loveMat);
    loveMesh.position.set(0, 0, 22);
    loveMesh.visible = false;
    loveMesh.scale.set(0, 0, 0);
    scene.add(loveMesh);
}

// Vector dùng lại để tránh tạo object mới mỗi frame
const _tmpVec = new THREE.Vector3();
const _vecZero = new THREE.Vector3(0, 0, 0);
const _vecOne = new THREE.Vector3(1, 1, 1);

function updateParticleGroup(group, targetState, speed, time, isBlinking) {
    const positions = group.geometry.attributes.position.array;
    let targetKey = 'tree';
    if (targetState === 'EXPLODE' || targetState === 'PHOTO') targetKey = 'explode';
    if (targetState === 'HEART') targetKey = 'heart';

    const targets = group.geometry.userData[targetKey];
    let moved = false;

    for (let i = 0; i < positions.length; i++) {
        const diff = targets[i] - positions[i];
        if (Math.abs(diff) > 0.01) {
            positions[i] += diff * speed;
            moved = true;
        }
    }
    if (moved) {
        group.geometry.attributes.position.needsUpdate = true;
    }

    if (targetState === 'TREE') {
        group.rotation.y += 0.003;
        if (isBlinking) {
            const scale = 1 + Math.sin(time * 5) * 0.15;
            group.scale.set(scale, scale, scale);
        } else {
            group.scale.set(1, 1, 1);
        }
    } else if (targetState === 'HEART') {
        const beat = 1 + Math.sin(time * 4) * 0.06;
        group.scale.set(beat, beat, beat);
        group.rotation.y += (0 - group.rotation.y) * 0.08;
    } else {
        group.scale.set(1, 1, 1);
        group.rotation.y += (lastHandRotY - group.rotation.y) * 0.07;
    }
}

function animate() {
    requestAnimationFrame(animate);
    const time = Date.now() * 0.001;
    const speed = 0.06;

    updateParticleGroup(groupGold, state, speed, time, false);
    updateParticleGroup(groupRed, state, speed, time, true);
    updateParticleGroup(groupGift, state, speed, time, false);

    if (state === 'TREE') {
        titleMesh.visible = true;
        starMesh.visible = true;
        loveMesh.visible = false;
        loveMesh.scale.set(0, 0, 0);

        titleMesh.scale.lerp(_vecOne, 0.1);
        starMesh.rotation.z -= 0.02;
        photoMeshes.forEach(m => {
            m.scale.lerp(_vecZero, 0.1);
            m.visible = false;
        });

    } else if (state === 'HEART') {
        titleMesh.visible = false;
        starMesh.visible = false;
        loveMesh.visible = true;

        const beatText = 1 + Math.sin(time * 4) * 0.08;
        _tmpVec.set(beatText, beatText, 1);
        loveMesh.scale.lerp(_tmpVec, 0.12);

        photoMeshes.forEach(m => {
            m.scale.lerp(_vecZero, 0.1);
            m.visible = false;
        });

    } else if (state === 'EXPLODE') {
        titleMesh.visible = false;
        starMesh.visible = false;
        loveMesh.visible = false;
        loveMesh.scale.set(0, 0, 0);

        const baseAngle = groupGold.rotation.y;
        const angleStep = (Math.PI * 2) / 5;
        let bestIdx = 0;
        let maxZ = -999;

        photoMeshes.forEach((mesh, i) => {
            mesh.visible = true;
            const angle = baseAngle + i * angleStep;
            const x = Math.sin(angle) * CONFIG.photoOrbitRadius;
            const z = Math.cos(angle) * CONFIG.photoOrbitRadius;
            const y = Math.sin(time + i) * 3;

            _tmpVec.set(x, y, z);
            mesh.position.lerp(_tmpVec, 0.1);
            mesh.lookAt(camera.position);

            if (z > maxZ) {
                maxZ = z;
                bestIdx = i;
            }

            if (z > 5) {
                const distScale = 1.0 + (z / CONFIG.photoOrbitRadius) * 0.8;
                _tmpVec.set(distScale, distScale, distScale);
                mesh.scale.lerp(_tmpVec, 0.1);
            } else {
                _tmpVec.set(0.6, 0.6, 0.6);
                mesh.scale.lerp(_tmpVec, 0.1);
            }
        });
        selectedIndex = bestIdx;

    } else if (state === 'PHOTO') {
        titleMesh.visible = false;
        starMesh.visible = false;
        loveMesh.visible = false;
        loveMesh.scale.set(0, 0, 0);

        const dist = 42;
        const targetZ = camera.position.z - dist;
        const visibleH = dist * 1.1547;
        const visibleW = visibleH * camera.aspect;
        const activeMesh = photoMeshes[selectedIndex];
        const frameW = (activeMesh && activeMesh.userData.frameW) ? activeMesh.userData.frameW : 9.8;
        const frameH = (activeMesh && activeMesh.userData.frameH) ? activeMesh.userData.frameH : 9.8;
        const photoScale = Math.min((visibleW * 0.84) / frameW, (visibleH * 0.72) / frameH);

        photoMeshes.forEach((mesh, i) => {
            if (i === selectedIndex) {
                mesh.visible = true;
                _tmpVec.set(0, camera.position.y, targetZ);
                mesh.position.lerp(_tmpVec, 0.1);
                _tmpVec.set(photoScale, photoScale, photoScale);
                mesh.scale.lerp(_tmpVec, 0.1);
                mesh.lookAt(camera.position);
                mesh.rotation.z = 0;
            } else {
                mesh.scale.lerp(_vecZero, 0.1);
                if (mesh.scale.x < 0.05) mesh.visible = false;
            }
        });
    }

    renderer.render(scene, camera);
}

// ==========================================
// 4. NHẬN DIỆN CỬ CHỈ TAY (MEDIAPIPE)
// ==========================================
function isTwoHandHeart(multiHandLandmarks) {
    if (multiHandLandmarks.length < 2) return false;
    const h1 = multiHandLandmarks[0];
    const h2 = multiHandLandmarks[1];

    const indexDist = Math.hypot(h1[8].x - h2[8].x, h1[8].y - h2[8].y);
    const thumbDist = Math.hypot(h1[4].x - h2[4].x, h1[4].y - h2[4].y);
    const fingersUp = (h1[8].y < h1[4].y) && (h2[8].y < h2[4].y);

    return (indexDist < 0.14 && thumbDist < 0.14 && fingersUp);
}

function setStatus(text, color) {
    const statusDiv = document.getElementById('status');
    statusDiv.innerText = text;
    statusDiv.style.color = color;
    statusDiv.style.borderColor = color;
}

function startSystem() {
    if (isCameraStarted) return;
    isCameraStarted = true;

    const btnStart = document.getElementById('btnStart');
    btnStart.style.display = 'none';
    bgMusic.play().catch(() => { /* Bỏ qua nếu chưa có file audio.mp3 hoặc trình duyệt chặn */ });
    init3D();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setStatus('Cần mở bằng HTTPS để bật Camera', '#FF5252');
        logError('Trình duyệt không hỗ trợ camera hoặc trang chưa chạy qua HTTPS.');
        btnStart.style.display = 'inline-block';
        isCameraStarted = false;
        return;
    }

    const video = document.getElementsByClassName('input_video')[0];
    const canvas = document.getElementById('camera-preview');
    const previewW = IS_MOBILE ? 120 : 160;
    const previewH = IS_MOBILE ? 90 : 120;
    canvas.width = previewW;
    canvas.height = previewH;
    canvas.style.display = 'block';
    const ctx = canvas.getContext('2d');

    let frameCnt = 0;
    let isProcessingHand = false;
    const processEvery = IS_MOBILE ? 4 : 3;

    try {
        const hands = new Hands({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });

        hands.setOptions({
            maxNumHands: 2,
            modelComplexity: 0,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });

        hands.onResults(results => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

            const landmarks = results.multiHandLandmarks;

            if (landmarks && landmarks.length > 0) {
                if (landmarks.length === 2 && isTwoHandHeart(landmarks)) {
                    state = 'HEART';
                    setStatus('💖 I LOVE YOU 💖', '#FF69B4');
                    return;
                }

                const lm = landmarks[0];
                handX = lm[9].x;
                const minX = 0.28;
                const maxX = 0.72;
                const clampedX = Math.max(minX, Math.min(maxX, handX));
                const normalizedX = ((clampedX - minX) / (maxX - minX)) * 2 - 1; // từ -1 đến +1
                lastHandRotY = normalizedX * (Math.PI * 1.4);

                const tips = [8, 12, 16, 20];
                const wrist = lm[0];
                let openDist = 0;
                tips.forEach(i => openDist += Math.hypot(lm[i].x - wrist.x, lm[i].y - wrist.y));
                const avgDist = openDist / 4;
                const pinchDist = Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y);

                if (avgDist < 0.25) {
                    state = 'TREE';
                    setStatus('✊ Thu Cây Thông', '#FFD700');
                } else if (pinchDist < 0.05) {
                    state = 'PHOTO';
                    setStatus('👌 Xem Ảnh', '#00FFFF');
                } else {
                    state = 'EXPLODE';
                    setStatus('🖐 Bung Quà & Ảnh', '#FFA500');
                }
            } else {
                // Giữ nguyên trạng thái hiện tại và góc xoay lastHandRotY khi thả tay ra
            }
        });

        const cameraUtils = new Camera(video, {
            onFrame: async () => {
                frameCnt++;
                if (frameCnt % processEvery !== 0 || isProcessingHand) return;
                isProcessingHand = true;
                try {
                    await hands.send({ image: video });
                } catch (e) {
                    console.error(e);
                } finally {
                    isProcessingHand = false;
                }
            },
            facingMode: 'user',
            width: IS_MOBILE ? 240 : 320,
            height: IS_MOBILE ? 180 : 240
        });

        cameraUtils.start().catch(err => {
            logError('Không thể mở camera: ' + (err && err.message ? err.message : err));
            setStatus('Chưa cấp quyền Camera', '#FF5252');
            canvas.style.display = 'none';
            btnStart.style.display = 'inline-block';
            isCameraStarted = false;
        });
    } catch (err) {
        logError('Lỗi khởi tạo MediaPipe: ' + (err && err.message ? err.message : err));
        setStatus('Lỗi bật Camera', '#FF5252');
        canvas.style.display = 'none';
        btnStart.style.display = 'inline-block';
        isCameraStarted = false;
    }
}

window.addEventListener('resize', updateCameraFraming);
window.addEventListener('orientationchange', () => {
    setTimeout(updateCameraFraming, 180);
});

function logError(e) {
    const errDiv = document.getElementById('error-log');
    errDiv.style.display = 'block';
    errDiv.innerText += e + '\n';
}

// Khởi tạo ngay cây thông 3D khi mở trang
setupPhotoUpload();
init3D();
