'use strict';

const gestureNames = {
  Open_Palm: 'scatter', Closed_Fist: 'tree', Pointing_Up: 'heart', Victory: 'star', Thumb_Up: 'fireworks',
};

function classifyHands(result, aspect) {
  const [a, b] = result.landmarks;
  if (!a) return 'noHand';
  const distance = (p, q) => Math.hypot((p.x - q.x) * aspect, p.y - q.y);
  const palmSize = hand => Math.max(distance(hand[0], hand[9]), distance(hand[5], hand[17]));
  const size = palmSize(a);
  if (b) {
    // A heart has two distinct joins. Palms approaching each other alone should close the galaxy.
    const unit = (size + palmSize(b)) / 2;
    const join = (a[4].y + b[4].y - a[8].y - b[8].y) / 2;
    const heart = distance(a[8], b[8]) < unit * .62 && distance(a[4], b[4]) < unit * .62
      && join > unit * .35 && distance(a[5], b[5]) > unit * .85;
    return heart ? 'message' : 'galaxy';
  }
  const extended = tip => distance(a[tip], a[0]) > distance(a[tip - 2], a[0]) + size * .18
    && distance(a[tip], a[tip - 3]) > distance(a[tip - 2], a[tip - 3]) * 1.38;
  if (extended(12) && extended(16)) {
    if (distance(a[4], a[8]) < size * .37 && extended(20)) return 'vortex';
    if (extended(8) && !extended(20)) return 'ink';
  }
  const top = result.gestures[0]?.[0];
  return top?.score > .4 && Object.hasOwn(gestureNames, top.categoryName) ? gestureNames[top.categoryName] : 'hand';
}

function setupCameraControls(onGesture) {
  const button = document.querySelector('#camera-toggle');
  const video = document.querySelector('#camera-preview');
  const status = document.querySelector('#camera-status');
  const fromLocalFile = location.protocol === 'file:';
  const packageUrl = fromLocalFile ? 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304' : './vendor';
  const modelUrl = fromLocalFile
    ? 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task'
    : './vendor/gesture_recognizer.task';
  let session;
  let recognizerPromise;

  async function loadRecognizer() {
    const { FilesetResolver, GestureRecognizer } = await import(`${packageUrl}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${packageUrl}/wasm`);
    return GestureRecognizer.createFromOptions(files, {
      baseOptions: { modelAssetPath: modelUrl },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: .35,
      minHandPresenceConfidence: .40,
    });
  }

  function stopTracks(stream) {
    stream.getTracks().forEach(track => track.stop());
  }

  function stop(message = '') {
    const current = session;
    session = undefined;
    if (current?.frame !== undefined) cancelAnimationFrame(current.frame);
    if (current?.stream) stopTracks(current.stream);
    onGesture('noHand');
    video.srcObject = null;
    video.hidden = true;
    button.textContent = '开启手势';
    status.textContent = message;
  }

  function recognize(current, recognizer) {
    const messages = {
      scatter: '掌心散开 · 左右快速挥手划出极光',
      tree: '握拳聚合 · 移动手掌转动视角',
      heart: '心跳 · 移动手掌拖出星尘',
      star: '五角星 · 上移到树顶，停留一秒',
      fireworks: '烟花 · 收起拇指再点赞可再次绽放',
      ink: '指尖绘画 · 移动食指，收手断笔',
      vortex: '黑洞 · 松开 OK 释放粒子',
      galaxy: '银河 · 双手拉开或靠近',
      message: '双手比心 · 在「玩法」中修改祝福',
      hand: '已检测到手，点击「玩法」查看手势',
      noHand: '请把手完整放入画面，稍微靠近镜头',
    };
    const frame = document.createElement('canvas');
    const frameContext = frame.getContext('2d', { alpha: false });
    let crop = 1;
    let misses = 0;
    let lastSample = -Infinity;
    let lastFrame = 0;
    let lastWideCheck = 0;
    let candidate;
    let confirmed;
    let samples = 0;

    function tick(now) {
      if (session !== current) return;
      // The media clock can keep advancing when the camera has stopped delivering frames.
      const frameNumber = video.getVideoPlaybackQuality().totalVideoFrames;
      if (now - lastSample >= 83 && video.readyState >= 2 && video.videoWidth && frameNumber !== lastFrame) {
        lastSample = now;
        lastFrame = frameNumber;
        let result;
        try {
          const { videoWidth: width, videoHeight: height } = video;
          const scale = Math.min(1, 640 / Math.max(width, height));
          const frameWidth = Math.round(width * scale);
          const frameHeight = Math.round(height * scale);
          if (frame.width !== frameWidth || frame.height !== frameHeight) {
            frame.width = frameWidth;
            frame.height = frameHeight;
          }
          // A second hand may enter outside the tracking crop.
          const checkWide = crop < 1 && !misses && now - lastWideCheck > 1500;
          if (checkWide) {
            lastWideCheck = now;
            crop = 1;
          }
          const cropWidth = width * crop;
          const cropHeight = height * crop;
          frameContext.drawImage(video, (width - cropWidth) / 2, (height - cropHeight) / 2, cropWidth, cropHeight,
            0, 0, frameWidth, frameHeight);
          result = recognizer.recognizeForVideo(frame, performance.now());
          if (checkWide && !result.landmarks.length) {
            // A failed wide probe is not a missing hand in the tracked crop.
            crop = .62;
            current.frame = requestAnimationFrame(tick);
            return;
          }
        } catch (error) {
          console.warn('手势识别中断', error);
          stop('手势识别中断，请重新开启。');
          recognizerPromise = undefined;
          recognizer.close();
          return;
        }

        const hand = result.landmarks[0];
        misses = hand ? 0 : misses + 1;
        // Switch between the full frame and its center after tracking is lost.
        if (misses === 6) {
          crop = crop === 1 ? .62 : 1;
          lastWideCheck = now;
          misses = 0;
        }
        const gesture = classifyHands(result, frame.width / frame.height);
        if (gesture !== candidate) {
          candidate = gesture;
          samples = 0;
        }
        const changed = ++samples === 3 && candidate !== confirmed;
        if (changed) {
          confirmed = candidate;
          status.textContent = messages[confirmed];
        }
        if (candidate !== confirmed) {
          onGesture(null);
        } else if (hand) {
          const wrist = hand[0];
          const palm = hand[9];
          // Map the cropped image back to the full frame and mirror X like the preview.
          const x = (.5 - (wrist.x + palm.x) / 2) * crop;
          const y = (.5 - (wrist.y + palm.y) / 2) * crop;
          const other = result.landmarks[1];
          const spread = other && Math.hypot(x - (.5 - (other[0].x + other[9].x) / 2) * crop,
            y - (.5 - (other[0].y + other[9].y) / 2) * crop);
          onGesture(confirmed, {
            x, y, spread, now,
            tipX: .5 + (.5 - hand[8].x) * crop,
            tipY: .5 + (hand[8].y - .5) * crop,
          }, changed);
        } else {
          onGesture('noHand');
        }
      } else if (now - lastSample > 350) {
        onGesture('noHand');
        confirmed = candidate = undefined;
      }
      current.frame = requestAnimationFrame(tick);
    }

    current.frame = requestAnimationFrame(tick);
  }

  async function start() {
    if (!window.isSecureContext) {
      status.textContent = '请通过 HTTPS 或 localhost 打开页面以使用摄像头。';
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      status.textContent = '当前浏览器无法访问摄像头。';
      return;
    }

    const current = {};
    session = current;
    button.textContent = '取消开启';
    status.textContent = '请允许访问摄像头。';

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      if (session !== current) {
        stopTracks(stream);
        return;
      }
      current.stream = stream;
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        if (session === current) stop('摄像头已断开，请重新开启。');
      });
      video.srcObject = stream;
      video.hidden = false;
      await video.play();
    } catch (error) {
      if (session !== current) return;
      const messages = {
        NotAllowedError: '请在浏览器设置中允许相机访问后重试。',
        NotFoundError: '未找到摄像头。',
        NotReadableError: '无法读取摄像头，请检查是否被其他应用占用。',
      };
      console.warn('摄像头启动失败', error.name);
      stop(messages[error.name] || '摄像头启动失败，请重试。');
      return;
    }
    if (session !== current) return;

    status.textContent = '正在加载手势识别模型…';
    recognizerPromise ??= loadRecognizer().catch(error => {
      recognizerPromise = undefined;
      throw error;
    });
    try {
      const recognizer = await recognizerPromise;
      if (session !== current) return;
      button.textContent = '关闭手势';
      status.textContent = '张开散开，握拳聚合。点击「玩法」查看全部手势。';
      recognize(current, recognizer);
    } catch (error) {
      if (session !== current) return;
      console.warn('手势识别模型加载失败', error);
      stop('手势模型加载失败，请检查网络后重试。');
    }
  }

  button.addEventListener('click', () => {
    if (session) stop();
    else void start();
  });
  window.addEventListener('pagehide', () => stop());
}
