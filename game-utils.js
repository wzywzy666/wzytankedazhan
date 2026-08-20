// ===== 粒子特效系统 =====
class Particle {
  constructor(x, y, config) {
    this.x = x;
    this.y = y;
    this.vx = config.vx || 0;
    this.vy = config.vy || 0;
    this.life = config.life || 1000;
    this.maxLife = this.life;
    this.color = config.color || '#1a1a2e';
    this.size = config.size || 4;
    this.alpha = 1;
    this.spread = config.spread || 'circle';
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    this.alpha = Math.max(0, this.life / this.maxLife);
    if (this.spread === 'ink') {
      // ★ 晕染：墨在水中扩散，尺寸增大 + 速度衰减 + 透明度下降
      this.size += 0.25 * dt;
      this.vx *= 0.96;
      this.vy *= 0.96;
      // 后半段淡出更自然
      this.alpha = Math.max(0, (this.life / this.maxLife) * 0.7);
    }
    if (this.spread === 'feibai') {
      this.size = Math.max(0.5, this.size - 0.02 * dt);
    }
    if (this.spread === 'track') {
      this.alpha = Math.max(0, this.life / this.maxLife);
    }
    return this.life > 0;
  }

  render(ctx) {
    ctx.save();
    if (this.spread === 'ink') {
      // ★ 水墨晕染：径向渐变，边缘柔和扩散
      const r = Math.max(1, this.size);
      const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r);
      const a = this.alpha;
      grad.addColorStop(0, `rgba(20, 20, 35, ${a * 0.8})`);
      grad.addColorStop(0.3, `rgba(30, 30, 50, ${a * 0.5})`);
      grad.addColorStop(0.6, `rgba(40, 40, 60, ${a * 0.2})`);
      grad.addColorStop(1, 'rgba(50, 50, 70, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
      ctx.fill();
      // 叠加一个不规则边缘
      ctx.globalAlpha = a * 0.3;
      ctx.fillStyle = 'rgba(20, 20, 35, 1)';
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const rr = r * (0.4 + Math.sin(ang * 2 + this.x * 0.01) * 0.15);
        const px = this.x + Math.cos(ang) * rr;
        const py = this.y + Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (this.spread === 'feibai') {
      ctx.globalAlpha = this.alpha;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      const sides = 5;
      for (let i = 0; i <= sides; i++) {
        const angle = (i / sides) * Math.PI * 2;
        const r = this.size * (0.7 + Math.random() * 0.6);
        const px = this.x + Math.cos(angle) * r;
        const py = this.y + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.globalAlpha = this.alpha;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

class ParticleSystem {
  constructor() { this.particles = []; }

  emit(x, y, count, configFn) {
    for (let i = 0; i < count; i++) {
      const cfg = typeof configFn === 'function' ? configFn() : configFn;
      this.particles.push(new Particle(x, y, cfg));
    }
  }

  update(dt) {
    this.particles = this.particles.filter(p => p.update(dt));
  }

  render(ctx) {
    this.particles.forEach(p => p.render(ctx));
  }

  clear() { this.particles = []; }
}

// ===== 摄像机（屏幕震动） =====
class Camera {
  constructor() {
    this.shakeAmount = 0;
    this.shakeDuration = 0;
    this.shakeTimer = 0;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  shake(amount, duration) {
    this.shakeAmount = amount;
    this.shakeDuration = duration;
    this.shakeTimer = 0;
  }

  update(dt) {
    if (this.shakeTimer < this.shakeDuration) {
      this.shakeTimer += dt;
      const progress = this.shakeTimer / this.shakeDuration;
      const decay = 1 - progress;
      this.offsetX = (Math.random() - 0.5) * 2 * this.shakeAmount * decay;
      this.offsetY = (Math.random() - 0.5) * 2 * this.shakeAmount * decay;
    } else {
      this.offsetX = 0;
      this.offsetY = 0;
    }
  }
}

// ===== 过渡动画管理器 =====
class TransitionManager {
  constructor() {
    this.active = false;
    this.type = 'fade';
    this.phase = 'in'; // 'in' → 'hold' → 'out'
    this.timer = 0;
    this.duration = 800;
    this.holdDuration = 0;
    this.alpha = 0;
    this.slideX = 0;
    this.text = '';
    this.textColor = '#d4a843';
    this.onComplete = null;
  }

  fade(direction, duration, onComplete) {
    this.type = 'fade';
    this.phase = direction === 'in' ? 'in' : 'out';
    this.duration = duration;
    this.timer = 0;
    this.active = true;
    this.onComplete = onComplete;
    this.alpha = direction === 'in' ? 0 : 1;
  }

  slide(text, duration, textColor, holdTime, onComplete) {
    this.type = 'slide';
    this.phase = 'in';
    this.text = text;
    this.duration = duration;
    this.holdDuration = holdTime || 1000;
    this.textColor = textColor || '#d4a843';
    this.timer = 0;
    this.active = true;
    this.slideX = -CONFIG.CANVAS_WIDTH;
    this.onComplete = onComplete;
  }

  update(dt) {
    if (!this.active) return;
    this.timer += dt;
    const canvas = document.getElementById('gameCanvas');

    if (this.type === 'fade') {
      const progress = Math.min(1, this.timer / this.duration);
      if (this.phase === 'in') {
        this.alpha = progress;
        if (progress >= 1) { this.phase = 'hold'; this.timer = 0; }
      } else if (this.phase === 'hold') {
        if (this.timer >= 100) { this.phase = 'out'; this.timer = 0; }
      } else {
        this.alpha = 1 - Math.min(1, this.timer / this.duration);
        if (this.timer >= this.duration) { this._finish(); }
      }
    } else if (this.type === 'slide') {
      if (this.phase === 'in') {
        const progress = Math.min(1, this.timer / this.duration);
        this.slideX = -CONFIG.CANVAS_WIDTH * (1 - progress);
        if (progress >= 1) { this.phase = 'hold'; this.timer = 0; }
      } else if (this.phase === 'hold') {
        if (this.timer >= this.holdDuration) { this.phase = 'out'; this.timer = 0; }
      } else {
        const progress = Math.min(1, this.timer / this.duration);
        this.slideX = CONFIG.CANVAS_WIDTH * progress;
        if (progress >= 1) { this._finish(); }
      }
    }
  }

  _finish() {
    this.active = false;
    this.alpha = 0;
    if (this.onComplete) { const cb = this.onComplete; this.onComplete = null; cb(); }
  }

  render(ctx) {
    if (!this.active && this.alpha === 0) return;
    ctx.save();
    if (this.type === 'fade') {
      ctx.fillStyle = `rgba(26, 26, 46, ${this.alpha})`;
      ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    } else if (this.type === 'slide') {
      ctx.fillStyle = 'rgba(26, 26, 46, 0.85)';
      ctx.fillRect(this.slideX, CONFIG.CANVAS_HEIGHT / 2 - 60, CONFIG.CANVAS_WIDTH, 120);
      if (this.text) {
        ctx.fillStyle = this.textColor;
        ctx.font = 'bold 48px "Noto Serif SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.text, this.slideX + CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2);
      }
    }
    ctx.restore();
  }
}

// ===== 音效管理器 =====
class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.initialized = false;
    // 背景音乐
    this.bgm = new Audio(CONFIG.BGM_FILE);
    this.bgm.loop = true;
    this.bgm.volume = CONFIG.BGM_VOLUME;
    this.bgmStarted = false;
  }

  init() {
    if (this.initialized) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.3;
    this.masterGain.connect(this.ctx.destination);
    this.initialized = true;
  }

  // ★ BGM：自动循环播放，每次开始/重来都播放
  startBGM() {
    if (!this.initialized) this.init();
    // 无论是否已启动过，都尝试播放（处理暂停后重来的情况）
    this.bgm.currentTime = 0;
    this.bgm.play().then(() => {
      this.bgmStarted = true;
    }).catch(() => {
      // 被浏览器拦截，监听首次用户交互后重试
      const retry = () => {
        this.bgm.currentTime = 0;
        this.bgm.play().then(() => {
          this.bgmStarted = true;
          document.removeEventListener('click', retry);
          document.removeEventListener('keydown', retry);
        }).catch(() => {});
      };
      document.addEventListener('click', retry, { once: false });
      document.addEventListener('keydown', retry, { once: false });
    });
  }

  pauseBGM() { this.bgm.pause(); }
  resumeBGM() {
    this.bgm.play().then(() => { this.bgmStarted = true; }).catch(() => {});
  }

  // 射击声
  playShoot() {
    if (!this.initialized) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
    osc.connect(gain).connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  // 击中声
  playHit() {
    if (!this.initialized) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1200, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);
    osc.connect(gain).connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  // 爆炸声
  playExplosion() {
    if (!this.initialized) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
    osc.connect(gain).connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.3);
    // 噪音叠加
    const bufSize = this.ctx.sampleRate * 0.2;
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const nGain = this.ctx.createGain();
    nGain.gain.value = 0.2;
    noise.connect(nGain).connect(this.masterGain);
    noise.start();
  }

  // 游戏结束声
  playGameOver() {
    if (!this.initialized) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 1.5);
    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 1.5);
    osc.connect(gain).connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 1.5);
  }

  playPowerup() {
    if (!this.initialized) return;
    [523, 659, 784].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, this.ctx.currentTime + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.2, this.ctx.currentTime + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + i * 0.08 + 0.1);
      osc.connect(gain).connect(this.masterGain);
      osc.start(this.ctx.currentTime + i * 0.08);
      osc.stop(this.ctx.currentTime + i * 0.08 + 0.1);
    });
  }

  playBossAppear() {
    if (!this.initialized) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(80, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(200, this.ctx.currentTime + 1.0);
    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 1.0);
    osc.connect(gain).connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 1.0);
  }
}

// ===== 输入管理器 =====
class InputManager {
  constructor() {
    this.keys = {};
    this.joystick = { active: false, dx: 0, dy: 0 };
    this.firePressed = false;
    this.touchFire = false;
  }

  init(canvas) {
    // 键盘
    document.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;
      if (e.key === ' ' || e.key === 'j') {
        // ★ 阻止空格的默认行为：避免触发焦点按钮(如暂停/下一关)的 click、避免页面滚动
        e.preventDefault();
        this.firePressed = true;
      }
    });
    document.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
      if (e.key === ' ' || e.key === 'j') {
        e.preventDefault();
        this.firePressed = false;
      }
    });

    // ★ 让所有按钮点击后立刻失焦，避免空格/回车再次激活它
    document.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => btn.blur());
    });

    // 移动端摇杆（自适应尺寸：用 % 定位，随 vmin 缩放）
    const joystick = document.getElementById('joystick');
    const knob = document.getElementById('joystickKnob');
    if (joystick && knob) {
      // 计算摇杆方向（中心化 + 限幅 + knob 用 % 跟手）
      const calcJoy = (touch) => {
        const rect = joystick.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = touch.clientX - cx;
        let dy = touch.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const maxDist = rect.width * 0.3;  // 可移动半径 = 摇杆宽的 30%
        if (dist > maxDist) { dx = dx / dist * maxDist; dy = dy / dist * maxDist; }
        // knob 中心用百分比定位（配合 transform: translate(-50%,-50%)）
        knob.style.left = (50 + (dx / rect.width) * 100) + '%';
        knob.style.top = (50 + (dy / rect.height) * 100) + '%';
        this.joystick.dx = dx / maxDist;
        this.joystick.dy = dy / maxDist;
      };
      joystick.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.joystick.active = true;
        if (e.touches[0]) calcJoy(e.touches[0]);
      });
      joystick.addEventListener('touchmove', (e) => {
        e.preventDefault();
        if (!this.joystick.active) return;
        if (e.touches[0]) calcJoy(e.touches[0]);
      });
      joystick.addEventListener('touchend', () => {
        this.joystick.active = false;
        this.joystick.dx = 0;
        this.joystick.dy = 0;
        knob.style.left = '50%';
        knob.style.top = '50%';
      });
      // 鼠标兼容（桌面测试用）
      let mouseDown = false;
      joystick.addEventListener('mousedown', (e) => { e.preventDefault(); mouseDown = true; this.joystick.active = true; calcJoy(e); });
      document.addEventListener('mousemove', (e) => { if (mouseDown) calcJoy(e); });
      document.addEventListener('mouseup', () => { if (mouseDown) { mouseDown = false; this.joystick.active = false; this.joystick.dx = 0; this.joystick.dy = 0; knob.style.left = '50%'; knob.style.top = '50%'; } });
    }

    // 触摸射击
    const fireBtn = document.getElementById('fireBtn');
    if (fireBtn) {
      fireBtn.addEventListener('touchstart', (e) => { e.preventDefault(); this.touchFire = true; });
      fireBtn.addEventListener('touchend', () => { this.touchFire = false; });
      fireBtn.addEventListener('mousedown', (e) => { e.preventDefault(); this.touchFire = true; });
      document.addEventListener('mouseup', () => { this.touchFire = false; });
    }
  }

  getMoveVector() {
    let dx = 0, dy = 0;
    if (this.keys['w'] || this.keys['arrowup']) dy -= 1;
    if (this.keys['s'] || this.keys['arrowdown']) dy += 1;
    if (this.keys['a'] || this.keys['arrowleft']) dx -= 1;
    if (this.keys['d'] || this.keys['arrowright']) dx += 1;
    // 摇杆
    if (this.joystick.active) {
      dx = this.joystick.dx;
      dy = this.joystick.dy;
    }
    // 归一化
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len > 1) { dx /= len; dy /= len; }
    return { dx, dy };
  }

  isFiring() {
    return this.firePressed || this.touchFire;
  }

  isPaused() {
    return this.keys['escape'] || this.keys['p'];
  }
}
