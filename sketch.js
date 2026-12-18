// ============================================================
// 朱自清《背影》：月台上的橘子 — 國文填字闖關遊戲
// ============================================================

// -------------------- 遊戲狀態與全域變數 --------------------
let gameState = 'COVER'; // 目前遊戲狀態：COVER(封面), RULES(規則), PLAYING(遊玩), TRAIN_ATTACK(火車撞擊), WIN(成功), LOSE(失敗)
let score = 0;           // 玩家目前分數（滿分 4 分）
let totalOranges = 4;    // 軌道上的橘子總數（共 4 顆）
let currentTarget = 0;   // 目前正在挑戰的橘子索引（0 ~ 3）
let isQuestionOpen = false; // 是否正在顯示答題視窗
let showHint = false;    // 是否顯示提示者
let screenShake = 0;     // 畫面震動強度（火車撞擊時使用）

// 提示者動畫相關變數
let hintPresenterX = 0;       // 提示者目前的 X 座標（動態滑入）
let hintPresenterTargetX = 0; // 提示者目標 X 座標
let hintPresenterY = 0;       // 提示者 Y 座標
let hintPresenterAlpha = 0;   // 提示者透明度（淡入效果）

// 物件陣列
let oranges = [];        // 存放 4 顆橘子的座標與狀態
let askers = [];         // 存放 3 位提問者角色的資訊與動畫
let fireworks = [];      // 存放過關煙花的粒子
let leaves = [];         // 存放封面與背景飄落的秋葉
let smokeParticles = []; // 存放火車頭冒出的白煙

// 玩家（朱自清）物件
let player = {
  x: 120,                // 玩家 X 座標
  y: 0,                  // 玩家 Y 座標（隨視窗高度動態更新）
  speed: 5,              // 左右移動速度
  facing: 1,             // 面向方向（1 為右，-1 為左）
  walkCycle: 0,          // 走路擺動動畫計數器
  canMove: true          // 是否允許玩家用方向鍵移動（答題中會鎖定）
};

// 火車物件（平時在右側只露出車頭，答錯時整列衝出）
let train = {
  x: 0,                  // 火車頭前端的 X 座標
  baseX: 0,              // 火車待機時的 X 座標（僅露出車頭）
  speed: 0,              // 火車衝撞時的速度
  wheelAngle: 0          // 車輪旋轉角度
};

// 當前抽到的題目資訊
let currentQuestion = null;
let currentAsker = null;
let feedbackText = '';   // 答對時的短暫回饋文字
let feedbackTimer = 0;   // 回饋文字顯示倒數計時

// 音效環境（使用 Web Audio API 合成，不需額外下載音檔）
let audioCtx = null;

// UI 按鈕範圍（方便點擊判定）
let startBtn = { x: 0, y: 0, w: 220, h: 64 };
let rulesStartBtn = { x: 0, y: 0, w: 220, h: 60 };
let retryBtn = { x: 0, y: 0, w: 220, h: 60 };
let hintBtn = { x: 0, y: 0, w: 150, h: 42 };
let optionButtons = [];  // 存放 4 個選項按鈕的點擊區域

// -------------------- 題庫資料（3 位提問者，每位各 2 題） --------------------
// askerId 對應：0=提問者1(站長), 1=提問者2(老茶客), 2=提問者3(報童)
const questionBank = [
  // 提問者 1（月台站長）的題庫（2 題）
  {
    askerId: 0,
    word: '蹣＿而行',
    options: ['跚', '珊', '刪', '山'],
    answer: 0,
    hint: '朱自清父親穿過鐵道時步伐搖晃不穩的樣子，部首是「足」喔！'
  },
  {
    askerId: 0,
    word: '禍不＿行',
    options: ['單', '獨', '雙', '孤'],
    answer: 0,
    hint: '形容不幸的事情接二連三地發生，和「福無雙至」相對。'
  },
  // 提問者 2（老茶客）的題庫（2 題）
  {
    askerId: 1,
    word: '觸目＿懷',
    options: ['傷', '感', '心', '哀'],
    answer: 0,
    hint: '看到父親艱難的背影，心裡感到非常難過、悲痛。'
  },
  {
    askerId: 1,
    word: '情＿於中',
    options: ['鬱', '育', '裕', '癒'],
    answer: 0,
    hint: '形容感情積聚在心裡，無法排解，部首非常複雜喔！'
  },
  // 提問者 3（報童）的題庫（2 題）
  {
    askerId: 2,
    word: '＿極而泣',
    options: ['喜', '笑', '悲', '樂'],
    answer: 0,
    hint: '高興到了極點，忍不住流下眼淚，形容父親看到兒子平安時的喜悅。'
  },
  {
    askerId: 2,
    word: '晶＿剔透',
    options: ['瑩', '營', '螢', '盈'],
    answer: 0,
    hint: '形容眼淚或光亮的東西非常清澈明亮，底下是「玉」字。'
  }
];

let roundQuestions = []; // 本局遊戲從題庫中抽出來的 4 道題目

// -------------------- p5.js 初始化函式 --------------------
function setup() {
  createCanvas(windowWidth, windowHeight); // 建立全螢幕響應式畫布
  textAlign(CENTER, CENTER);               // 文字預設水平垂直置中
  initLeaves();                            // 初始化飄落的秋葉
  resetGameData();                         // 初始化遊戲角色、橘子與題庫
}

// 當瀏覽器視窗改變大小時自動調整畫布
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  updateLayoutPositions();
}

// 初始化秋葉粒子
function initLeaves() {
  leaves = [];
  for (let i = 0; i < 20; i++) {
    leaves.push({
      x: random(width),
      y: random(height),
      size: random(8, 16),
      speedX: random(-0.5, -1.5),
      speedY: random(0.6, 1.8),
      angle: random(TWO_PI),
      spin: random(-0.04, 0.04),
      color: random(['#D97724', '#C45A1A', '#E6A03C', '#9E3D14'])
    });
  }
}

// 重置遊戲所有數值與狀態
function resetGameData() {
  score = 0;
  currentTarget = 0;
  isQuestionOpen = false;
  showHint = false;
  screenShake = 0;
  feedbackText = '';
  feedbackTimer = 0;
  currentQuestion = null;
  currentAsker = null;
  fireworks = [];
  smokeParticles = [];
  hintPresenterAlpha = 0;

  player.facing = 1;
  player.canMove = true;
  player.walkCycle = 0;
  train.speed = 0;

  // 3 位提問者角色資料（保留月台辨識度與暖色插畫細節）
  askers = [
    { id: 0, role: 'stationmaster', name: '提問者1：月台站長', color: '#2E4C73', hatColor: '#1C2E47', accent: '#E2B447' },
    { id: 1, role: 'teaGuest',      name: '提問者2：老茶客',     color: '#6B4C35', hatColor: '#3A281C', accent: '#C89D66' },
    { id: 2, role: 'newsboy',       name: '提問者3：報童',       color: '#4B6B43', hatColor: '#2E4529', accent: '#F2E5C6' }
  ];

  // 從題庫中隨機洗牌並抽出 4 題
  let shuffled = [...questionBank].sort(() => random() - 0.5);
  roundQuestions = shuffled.slice(0, totalOranges);

  // 初始化 4 顆橘子狀態
  oranges = [];
  for (let i = 0; i < totalOranges; i++) {
    oranges.push({
      x: 0,
      y: 0,
      collected: false,
      question: roundQuestions[i],
      askerId: roundQuestions[i].askerId,
      bobOffset: random(TWO_PI)
    });
  }

  updateLayoutPositions();
  player.x = width * 0.1;
}

// 依據目前視窗寬高動態更新所有元素座標
function updateLayoutPositions() {
  let trackY = height * 0.72;
  player.y = trackY - 38;

  let startX = width * 0.25;
  let endX = width * 0.72;
  for (let i = 0; i < oranges.length; i++) {
    oranges[i].x = map(i, 0, totalOranges - 1, startX, endX);
    oranges[i].y = trackY - 22;
  }

  train.baseX = width - 115;
  if (gameState !== 'TRAIN_ATTACK') {
    train.x = train.baseX;
  }

  if (askers.length === 3) {
    askers[0].x = width * 0.28;
    askers[1].x = width * 0.50;
    askers[2].x = width * 0.72;
    for (let a of askers) {
      a.y = trackY - 118;
    }
  }
}

// -------------------- Web Audio 合成音效系統 --------------------
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

// 播放答對鈴聲 🔔
function playCorrectSound() {
  initAudio();
  let now = audioCtx.currentTime;
  let notes = [880, 1174.66, 1567.98];
  notes.forEach((freq, idx) => {
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.08);
    gain.gain.setValueAtTime(0.001, now + idx * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.2, now + idx * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.6);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now + idx * 0.08);
    osc.stop(now + idx * 0.08 + 0.65);
  });
}

// 播放 K.O. 音效
function playKOSound() {
  initAudio();
  let now = audioCtx.currentTime;

  let osc = audioCtx.createOscillator();
  let gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(30, now + 0.6);
  gain.gain.setValueAtTime(0.4, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.72);

  let koNotes = [520, 260];
  koNotes.forEach((freq, i) => {
    let o = audioCtx.createOscillator();
    let g = audioCtx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(freq, now + 0.1 + i * 0.18);
    g.gain.setValueAtTime(0.18, now + 0.1 + i * 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45 + i * 0.18);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(now + 0.1 + i * 0.18);
    o.stop(now + 0.5 + i * 0.18);
  });
}

// -------------------- p5.js 主繪圖迴圈 --------------------
function draw() {
  push();
  if (screenShake > 0) {
    translate(random(-screenShake, screenShake), random(-screenShake, screenShake));
    screenShake *= 0.9;
    if (screenShake < 0.5) screenShake = 0;
  }

  if (gameState === 'COVER') {
    drawCoverScreen();
  } else if (gameState === 'RULES') {
    drawRulesScreen();
  } else if (gameState === 'PLAYING' || gameState === 'TRAIN_ATTACK') {
    drawStationBackground();
    drawAskers();
    drawOranges();
    drawPlayer();
    drawTrain();
    drawHUD();

    if (gameState === 'PLAYING') {
      handlePlayerMovement();
      checkOrangeTrigger();
    } else if (gameState === 'TRAIN_ATTACK') {
      updateTrainAttack();
    }

    if (isQuestionOpen) {
      drawQuestionModal();
    }

    if (feedbackTimer > 0) {
      feedbackTimer--;
      fill(255, 245, 200, map(feedbackTimer, 0, 60, 0, 255));
      stroke(120, 60, 10);
      strokeWeight(4);
      textSize(34);
      text(feedbackText, width / 2, height * 0.35);
      noStroke();
    }
  } else if (gameState === 'WIN') {
    drawWinScreen();
  } else if (gameState === 'LOSE') {
    drawLoseScreen();
  }

  pop();
}

// -------------------- 1. 封面畫面 --------------------
function drawCoverScreen() {
  setGradient(0, 0, width, height, color('#2C3E50'), color('#C97A40'));
  drawLeaves();

  noStroke();
  fill(30, 22, 18, 120);
  rect(0, height * 0.72, width, height * 0.28);

  fill(255, 248, 232, 230);
  stroke('#8C4A1F');
  strokeWeight(4);
  rectMode(CENTER);
  rect(width / 2, height * 0.42, min(width * 0.85, 680), 270, 24);
  rectMode(CORNER);

  drawOrangeIcon(width / 2 - 220, height * 0.33, 28);
  drawOrangeIcon(width / 2 + 220, height * 0.33, 28);

  noStroke();
  fill('#5C2C10');
  textSize(min(width * 0.055, 48));
  textStyle(BOLD);
  text('朱自清《背影》', width / 2, height * 0.34);

  fill('#A84B18');
  textSize(min(width * 0.036, 30));
  text('月台上的橘子 ‧ 國文填字闖關', width / 2, height * 0.43);

  fill('#5A4634');
  textSize(18);
  textStyle(NORMAL);
  text('「我買幾個橘子去。你就在此地，不要走動。」', width / 2, height * 0.51);

  startBtn.x = width / 2;
  startBtn.y = height * 0.74;
  drawButton(startBtn, '開始遊戲', '#D96B27', '#FFFFFF');
}

// -------------------- 2. 遊戲規則畫面 --------------------
function drawRulesScreen() {
  setGradient(0, 0, width, height, color('#3B2F2F'), color('#8F5A38'));
  drawLeaves();

  let boxW = min(width * 0.86, 720);
  let boxH = min(height * 0.74, 480);

  fill(255, 250, 240, 242);
  stroke('#8C4A1F');
  strokeWeight(4);
  rectMode(CENTER);
  rect(width / 2, height * 0.46, boxW, boxH, 22);
  rectMode(CORNER);

  noStroke();
  fill('#5C2C10');
  textSize(32);
  textStyle(BOLD);
  text('遊戲規則說明', width / 2, height * 0.46 - boxH * 0.36);

  textAlign(LEFT, CENTER);
  textSize(19);
  textStyle(NORMAL);
  fill('#3E2C1E');
  let lx = width / 2 - boxW * 0.4;
  let startY = height * 0.46 - boxH * 0.2;
  let stepY = 46;

  text('1. 你將化身「朱自清」，走在充滿回憶的火車站鐵軌上。', lx, startY);
  text('2. 軌道上有 4 顆橘子，每撿到一顆會觸發提問者（共3位）出題。', lx, startY + stepY);
  text('3. 題目為四字詞語填字，從 4 個選項中選出正確答案（答對得 1 分）。', lx, startY + stepY * 2);
  text('4. 不確定時，可點擊「呼叫提示者」獲得線索說明！', lx, startY + stepY * 3);
  text('5. 答對後可用鍵盤「← / →」左右鍵移動到下一顆橘子。', lx, startY + stepY * 4);
  text('6. 警告：只要答錯任何一題，右側火車就會衝出撞擊（K.O.）！', lx, startY + stepY * 5);

  textAlign(CENTER, CENTER);

  rulesStartBtn.x = width / 2;
  rulesStartBtn.y = height * 0.85;
  drawButton(rulesStartBtn, '進入月台闖關', '#C85A17', '#FFFFFF');
}

// -------------------- 3. 火車站背景與軌道 --------------------
function drawStationBackground() {
  let trackY = height * 0.72;

  setGradient(0, 0, width, trackY, color('#455A64'), color('#D8A47F'));

  fill('#5C4B3B');
  noStroke();
  rect(0, trackY - 210, width, 210);

  for (let x = 80; x < width; x += 220) {
    fill('#3E3024');
    rect(x, trackY - 210, 26, 210);
    fill('#FFD97D');
    ellipse(x + 13, trackY - 175, 22, 16);
    fill(255, 217, 125, 45);
    ellipse(x + 13, trackY - 175, 70, 50);
  }

  fill('#F5E6C8');
  stroke('#4A321F');
  strokeWeight(3);
  rect(width * 0.42, trackY - 255, 160, 42, 6);
  noStroke();
  fill('#3E2614');
  textSize(18);
  textStyle(BOLD);
  text('浦 口 車 站', width * 0.42 + 80, trackY - 234);

  fill('#4A3F35');
  rect(0, trackY - 60, width, 60);
  fill('#E2B447');
  rect(0, trackY - 6, width, 6);

  fill('#3A322C');
  rect(0, trackY, width, height - trackY);
  fill('#59402C');
  for (let x = 0; x < width; x += 38) {
    rect(x, trackY + 6, 18, 22, 2);
  }
  fill('#B0BEC5');
  rect(0, trackY + 2, width, 7);
  rect(0, trackY + 24, width, 7);
}

// -------------------- 繪製 3 位提問者（修正頭身接縫 + 暖色插畫細節） --------------------
function drawAskers() {
  for (let a of askers) {
    push();
    translate(a.x, a.y);

    drawCharacterTag(0, -96, a.name, 134);

    // 1. 脖子（先畫在身體與頭部之間，確保不會斷開）
    stroke('#2B2018');
    strokeWeight(2.4);
    fill('#F6D5B0');
    rect(-8, -26, 16, 14, 4);

    // 2. 身體與服飾
    fill(a.color);
    rect(-22, -16, 44, 62, 12);

    // 領口/圍巾或襯衫細節（包住脖子交界）
    fill(a.accent);
    rect(-16, -20, 32, 11, 5);

    if (a.role === 'stationmaster') {
      fill('#E2B447');
      rect(-26, -12, 10, 6, 2);
      rect(16, -12, 10, 6, 2);
      noFill();
      stroke('#F7E7B4');
      strokeWeight(1.8);
      arc(0, -2, 18, 16, 0, PI);
    } else if (a.role === 'teaGuest') {
      fill('#B87A4B');
      stroke('#2B2018');
      strokeWeight(2);
      ellipse(-22, 14, 18, 16);
      rect(-26, 4, 8, 5, 2);
    } else if (a.role === 'newsboy') {
      fill('#F5EBD6');
      stroke('#2B2018');
      strokeWeight(2);
      rect(14, 4, 18, 24, 3);
      line(17, 10, 29, 10);
      line(17, 16, 27, 16);
    }

    // 雙腳
    fill('#251D18');
    stroke('#2B2018');
    strokeWeight(2);
    rect(-18, 46, 14, 12, 3);
    rect(4, 46, 14, 12, 3);

    // 3. 頭部
    fill('#F6D5B0');
    stroke('#2B2018');
    strokeWeight(2.5);
    ellipse(0, -44, 38, 38);

    // 五官與腮紅
    fill('#2B2018');
    noStroke();
    ellipse(-8, -45, 4.5, 4.5);
    ellipse(8, -45, 4.5, 4.5);
    fill(224, 122, 95, 115);
    ellipse(-13, -39, 8, 5);
    ellipse(13, -39, 8, 5);
    noFill();
    stroke('#6E3B2B');
    strokeWeight(2.2);
    arc(0, -36, 12, 7, 0, PI);

    // 4. 帽子
    stroke('#2B2018');
    strokeWeight(2.5);
    fill(a.hatColor);
    if (a.role === 'stationmaster') {
      arc(0, -60, 44, 26, PI, 0);
      rect(-24, -62, 48, 6, 2);
      fill('#E2B447');
      ellipse(0, -66, 10, 8);
    } else if (a.role === 'teaGuest') {
      arc(0, -58, 40, 24, PI, 0);
      rect(-20, -59, 40, 5, 2);
    } else {
      arc(0, -59, 42, 24, PI, 0);
      rect(-14, -61, 36, 5, 2);
    }

    pop();
  }
}

// -------------------- 繪製 4 顆軌道上的橘子 🍊 --------------------
function drawOranges() {
  for (let i = 0; i < oranges.length; i++) {
    let o = oranges[i];
    if (o.collected) continue;

    let bobY = sin(frameCount * 0.06 + o.bobOffset) * 5;
    if (i === currentTarget) {
      fill(255, 210, 80, 70 + sin(frameCount * 0.1) * 30);
      noStroke();
      ellipse(o.x, o.y + bobY, 56, 56);
    }
    drawOrangeIcon(o.x, o.y + bobY, 20);
  }
}

function drawOrangeIcon(x, y, r) {
  push();
  translate(x, y);
  noStroke();
  fill('#F27F1B');
  ellipse(0, 0, r * 2, r * 1.85);
  fill('#FFA64D');
  ellipse(-r * 0.3, -r * 0.3, r * 0.55, r * 0.45);
  fill('#4C9A2A');
  ellipse(r * 0.25, -r * 0.9, r * 0.7, r * 0.35);
  stroke('#5C3A21');
  strokeWeight(2);
  line(0, -r * 0.85, 0, -r * 1.15);
  pop();
}

// -------------------- 4. 玩家角色（朱自清，修正頭身接縫） --------------------
function drawPlayer() {
  push();
  translate(player.x, player.y);
  scale(player.facing, 1);

  let legSwing = sin(player.walkCycle) * 10;

  // 雙腳
  stroke('#2B2018');
  strokeWeight(7);
  line(-8, 22, -8 + legSwing, 44);
  line(8, 22, 8 - legSwing, 44);

  // 脖子
  stroke('#2B2018');
  strokeWeight(2.4);
  fill('#F6D5B0');
  rect(-8, -26, 16, 14, 4);

  // 長袍
  fill('#4A607A');
  rect(-20, -16, 40, 46, 11);

  // 圍巾（蓋住頭身交界）
  fill('#D96B27');
  rect(-19, -22, 38, 13, 6);
  rect(4, -11, 9, 24, 4);

  // 頭部
  fill('#F6D5B0');
  ellipse(0, -40, 38, 38);

  // 頭髮
  fill('#2C221E');
  arc(0, -46, 40, 30, PI, 0);

  // 腮紅
  noStroke();
  fill(224, 122, 95, 105);
  ellipse(-12, -35, 7, 5);
  ellipse(12, -35, 7, 5);

  // 圓框眼鏡與微笑
  stroke('#2B2018');
  strokeWeight(2.2);
  noFill();
  ellipse(-7, -39, 10, 10);
  ellipse(8, -39, 10, 10);
  line(-2, -39, 3, -39);
  arc(0.5, -31, 9, 5, 0, PI);

  scale(player.facing, 1);
  drawCharacterTag(0, -76, '朱自清', 74);

  pop();
}

function handlePlayerMovement() {
  if (!player.canMove || isQuestionOpen) return;

  let moving = false;
  if (keyIsDown(RIGHT_ARROW)) {
    player.x += player.speed;
    player.facing = 1;
    moving = true;
  }
  if (keyIsDown(LEFT_ARROW)) {
    player.x -= player.speed;
    player.facing = -1;
    moving = true;
  }

  player.x = constrain(player.x, 45, train.baseX - 50);

  if (moving) {
    player.walkCycle += 0.25;
  } else {
    player.walkCycle = 0;
  }
}

function checkOrangeTrigger() {
  if (isQuestionOpen || currentTarget >= oranges.length) return;
  let o = oranges[currentTarget];
  if (!o.collected && abs(player.x - o.x) < 42) {
    isQuestionOpen = true;
    player.canMove = false;
    showHint = false;
    currentQuestion = o.question;
    currentAsker = askers[o.askerId];

    // 讓父親從對話框左側邊緣滑出（隨視窗寬度自適應）
    hintPresenterTargetX = max(95, width / 2 - min(width * 0.44, 310) - 95);
    hintPresenterX = hintPresenterTargetX - 110;
    hintPresenterY = height * 0.45 + 65;
    hintPresenterAlpha = 0;
  }
}

// -------------------- 5. 火車與衝撞動畫 --------------------
function drawTrain() {
  let trackY = height * 0.72;

  if (frameCount % 6 === 0) {
    smokeParticles.push({
      x: train.x + 28,
      y: trackY - 122,
      r: random(10, 18),
      alpha: 200
    });
  }
  for (let i = smokeParticles.length - 1; i >= 0; i--) {
    let p = smokeParticles[i];
    p.y -= 1.6;
    p.x += random(-0.5, 1.5);
    p.r += 0.5;
    p.alpha -= 3.5;
    noStroke();
    fill(235, 235, 235, p.alpha);
    ellipse(p.x, p.y, p.r * 2);
    if (p.alpha <= 0) smokeParticles.splice(i, 1);
  }

  push();
  translate(train.x, trackY);

  for (let c = 1; c <= 4; c++) {
    let cx = 135 + (c - 1) * 165;
    fill('#3B4B59');
    stroke('#222');
    strokeWeight(2);
    rect(cx, -92, 155, 76, 6);
    fill('#FFD97D');
    noStroke();
    for (let wx = cx + 18; wx < cx + 135; wx += 40) {
      rect(wx, -72, 26, 26, 4);
    }
    drawTrainWheel(cx + 32, -8, 16);
    drawTrainWheel(cx + 122, -8, 16);
  }

  fill('#262B30');
  stroke('#111');
  strokeWeight(2);
  rect(0, -82, 130, 68, 8);
  fill('#B83A2D');
  rect(0, -24, 136, 14, 3);
  fill('#1D2124');
  rect(18, -124, 24, 42, 4);
  fill('#3C434A');
  rect(75, -118, 55, 36, 4);
  fill('#FFD97D');
  noStroke();
  ellipse(0, -56, 12, 24);

  drawTrainWheel(28, -6, 16);
  drawTrainWheel(68, -6, 16);
  drawTrainWheel(108, -6, 18);

  pop();
}

function drawTrainWheel(x, y, r) {
  push();
  translate(x, y);
  rotate(train.wheelAngle);
  fill('#444');
  stroke('#B83A2D');
  strokeWeight(3);
  ellipse(0, 0, r * 2);
  line(-r, 0, r, 0);
  line(0, -r, 0, r);
  pop();
}

function updateTrainAttack() {
  train.speed += 1.6;
  train.x -= train.speed;
  train.wheelAngle -= train.speed * 0.08;

  if (train.x <= player.x + 22) {
    screenShake = 26;
    playKOSound();
    gameState = 'LOSE';
  }
}

// -------------------- 6. 答題視窗與提示者介面 --------------------
function drawQuestionModal() {
  fill(0, 0, 0, 145);
  noStroke();
  rect(0, 0, width, height);

  let mw = min(width * 0.88, 620);
  let mh = 360;
  let mx = width / 2;
  let my = height * 0.45;

  // 跑出來的提示者（父親）
  if (showHint) {
    hintPresenterTargetX = max(95, mx - mw / 2 - 95);
    hintPresenterX = lerp(hintPresenterX, hintPresenterTargetX, 0.14);
    hintPresenterAlpha = lerp(hintPresenterAlpha, 255, 0.16);

    push();
    translate(hintPresenterX, hintPresenterY);
    drawingContext.globalAlpha = hintPresenterAlpha / 255;

    drawCharacterTag(0, -116, '提示者：父親', 106);

    // 脖子與大衣（接縫完整）
    stroke('#2B2018');
    strokeWeight(2.5);
    fill('#F6D5B0');
    rect(-10, -40, 20, 18, 5);
    fill('#5A3D28');
    rect(-28, -26, 56, 86, 12);

    // 圍巾與流蘇
    fill('#D97228');
    rect(-25, -34, 50, 15, 5);
    rect(-18, -19, 12, 38, 4);
    line(-16, 19, -16, 26);
    line(-12, 19, -12, 26);
    line(-8, 19, -8, 26);

    // 橘子包袱與背帶
    noFill();
    stroke('#E8D3B0');
    strokeWeight(5);
    line(-24, -24, 18, 22);
    stroke('#2B2018');
    strokeWeight(2);
    fill('#E68A38');
    ellipse(-24, 20, 30, 22);
    noStroke();
    fill('#4C9A2A');
    ellipse(-24, 10, 11, 6);

    // 馬燈
    stroke('#FFD54F');
    strokeWeight(2);
    line(28, -14, 38, -14);
    fill('#4E342E');
    stroke('#2B2018');
    rect(31, -12, 14, 18, 3);
    noStroke();
    fill('#FFB300');
    ellipse(38, -3, 14, 14);
    fill(255, 213, 79, 75 + sin(frameCount * 0.1) * 28);
    ellipse(38, -3, 36, 36);

    // 頭部與眼鏡
    fill('#F6D5B0');
    stroke('#2B2018');
    strokeWeight(2.5);
    ellipse(0, -60, 44, 44);

    stroke('#3E2714');
    strokeWeight(2.2);
    noFill();
    ellipse(-9, -60, 12, 12);
    ellipse(9, -60, 12, 12);
    line(-3, -60, 3, -60);
    noStroke();
    fill('#3E2714');
    ellipse(-9, -60, 3, 3);
    ellipse(9, -60, 3, 3);
    noFill();
    stroke('#8D4A3A');
    strokeWeight(2.5);
    arc(0, -46, 14, 8, 0, PI);

    // 呢帽
    stroke('#2B2018');
    strokeWeight(2.4);
    fill('#6E4C35');
    arc(0, -76, 46, 28, PI, 0);
    rect(-32, -77, 64, 7, 3);

    // 雙腳
    fill('#251D18');
    rect(-22, 60, 17, 14, 4);
    rect(5, 60, 17, 14, 4);

    drawingContext.globalAlpha = 1.0;
    pop();
  }

  // 答題視窗底板
  fill('#FFF8EB');
  stroke('#8C4A1F');
  strokeWeight(4);
  rectMode(CENTER);
  rect(mx, my, mw, mh, 20);
  rectMode(CORNER);

  noStroke();
  fill(currentAsker.color);
  textSize(20);
  textStyle(BOLD);
  text(currentAsker.name + ' 提出問題：', mx, my - 135);

  fill('#3E2614');
  textSize(46);
  text(currentQuestion.word, mx, my - 72);

  optionButtons = [];
  let btnW = mw * 0.38;
  let btnH = 56;
  let startY = my + 2;
  for (let i = 0; i < 4; i++) {
    let col = i % 2;
    let row = floor(i / 2);
    let bx = mx + (col === 0 ? -mw * 0.22 : mw * 0.22);
    let by = startY + row * 72;
    let btn = { x: bx, y: by, w: btnW, h: btnH, index: i };
    optionButtons.push(btn);
    drawButton(btn, currentQuestion.options[i], '#E8833A', '#FFFFFF');
  }

  hintBtn.x = mx;
  hintBtn.y = my + 135;
  drawButton(hintBtn, showHint ? '已顯示提示' : '呼叫提示者 💡', '#4C7A57', '#FFFFFF');

  // 提示氣泡（含右下角呼應右圖的父親小頭像）
  if (showHint) {
    let boxW = mw * 0.94;
    let boxH = 68;
    let boxY = my + 212;

    fill('#FFF6DC');
    stroke('#C88A2B');
    strokeWeight(2.5);
    rectMode(CENTER);
    rect(mx, boxY, boxW, boxH, 14);
    rectMode(CORNER);

    // 氣泡小尖角
    triangle(mx - boxW * 0.28, boxY - boxH / 2, mx - boxW * 0.24, boxY - boxH / 2 - 12, mx - boxW * 0.20, boxY - boxH / 2);

    // 小頭像徽章
    drawFatherAvatar(mx - boxW * 0.41, boxY + 2, 0.72);

    noStroke();
    fill('#5A3E1B');
    textAlign(LEFT, CENTER);
    textSize(15);
    textStyle(NORMAL);
    text('提示者：' + currentQuestion.hint, mx - boxW * 0.32, boxY);
    textAlign(CENTER, CENTER);
  }
}

// 提示氣泡內的父親小頭像
function drawFatherAvatar(x, y, s) {
  push();
  translate(x, y);
  scale(s);
  stroke('#2B2018');
  strokeWeight(2.4);
  fill('#3F444A');
  arc(0, 26, 56, 36, PI, 0);
  fill('#F6D5B0');
  ellipse(0, 2, 34, 34);
  stroke('#2B2018');
  strokeWeight(2);
  noFill();
  ellipse(-7, 2, 9, 9);
  ellipse(7, 2, 9, 9);
  line(-2.5, 2, 2.5, 2);
  arc(0, 12, 10, 6, 0, PI);
  fill('#2A2D30');
  arc(0, -10, 36, 22, PI, 0);
  rect(-23, -11, 46, 5, 2);
  pop();
}

function drawHUD() {
  fill(40, 28, 18, 200);
  noStroke();
  rect(20, 20, 210, 56, 12);
  fill('#FFD97D');
  textAlign(LEFT, CENTER);
  textSize(22);
  textStyle(BOLD);
  text(`橘子分數：${score} / ${totalOranges}`, 36, 48);

  textAlign(RIGHT, CENTER);
  fill(255, 250, 235, 220);
  textSize(16);
  textStyle(NORMAL);
  text('使用鍵盤 ← → 移動', width - 26, 44);
  textAlign(CENTER, CENTER);
}

// -------------------- 7. 成功闖關畫面（煙花） --------------------
function drawWinScreen() {
  setGradient(0, 0, width, height, color('#0D1B2A'), color('#2C3E50'));

  if (frameCount % 25 === 0) {
    spawnFirework(random(width * 0.15, width * 0.85), random(height * 0.15, height * 0.5));
  }
  updateAndDrawFireworks();

  fill('#FFD97D');
  stroke('#8C4A1F');
  strokeWeight(6);
  textSize(min(width * 0.08, 68));
  textStyle(BOLD);
  text('成功闖關！', width / 2, height * 0.42);

  noStroke();
  fill('#FFF8EB');
  textSize(24);
  textStyle(NORMAL);
  text(`恭喜你收集了所有 ${totalOranges} 顆父親的橘子！`, width / 2, height * 0.54);

  retryBtn.x = width / 2;
  retryBtn.y = height * 0.72;
  drawButton(retryBtn, '再玩一次', '#E8833A', '#FFFFFF');
}

function spawnFirework(x, y) {
  let c = color(random(150, 255), random(120, 255), random(100, 255));
  for (let i = 0; i < 42; i++) {
    let angle = random(TWO_PI);
    let spd = random(1.5, 6);
    fireworks.push({
      x: x,
      y: y,
      vx: cos(angle) * spd,
      vy: sin(angle) * spd,
      alpha: 255,
      col: c
    });
  }
}

function updateAndDrawFireworks() {
  noStroke();
  for (let i = fireworks.length - 1; i >= 0; i--) {
    let p = fireworks[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.06;
    p.alpha -= 4;
    fill(red(p.col), green(p.col), blue(p.col), p.alpha);
    ellipse(p.x, p.y, 6, 6);
    if (p.alpha <= 0) fireworks.splice(i, 1);
  }
}

// -------------------- 8. 闖關失敗畫面（哭泣玩偶） --------------------
function drawLoseScreen() {
  setGradient(0, 0, width, height, color('#2B2D42'), color('#4A3B3B'));

  fill('#FF8A80');
  textSize(46);
  textStyle(BOLD);
  noStroke();
  text('闖關失敗 — K.O.！', width / 2, height * 0.22);

  push();
  translate(width / 2, height * 0.48 + sin(frameCount * 0.15) * 3);

  stroke('#2B2018');
  strokeWeight(3);
  fill('#F6D5B0');
  rect(-14, 6, 28, 18, 5);
  fill('#4A607A');
  ellipse(0, 56, 88, 78);
  fill('#D96B27');
  rect(-40, 18, 80, 19, 8);
  fill('#F6D5B0');
  ellipse(0, -18, 112, 102);
  fill('#2C221E');
  arc(0, -26, 116, 86, PI, 0);

  stroke('#2B2018');
  strokeWeight(2.5);
  noFill();
  ellipse(-22, -16, 22, 22);
  ellipse(22, -16, 22, 22);
  line(-11, -16, 11, -16);
  line(-31, -16, -13, -12);
  line(31, -16, 13, -12);

  noStroke();
  fill('#64B5F6');
  let tearY = (frameCount * 2.2) % 36;
  ellipse(-22, -2 + tearY, 10, 16);
  ellipse(22, -2 + tearY, 10, 16);

  noFill();
  stroke('#8D4A3A');
  strokeWeight(4);
  arc(0, 18, 26, 18, PI, 0);
  pop();

  noStroke();
  fill('#FFF0E0');
  textSize(20);
  textStyle(NORMAL);
  text('別灰心！朱自清還在等你一起撿橘子喔。', width / 2, height * 0.68);

  retryBtn.x = width / 2;
  retryBtn.y = height * 0.8;
  drawButton(retryBtn, '再玩一次', '#D96B27', '#FFFFFF');
}

// -------------------- 滑鼠點擊互動 --------------------
function mousePressed() {
  initAudio();

  if (gameState === 'COVER') {
    if (isInside(mouseX, mouseY, startBtn)) {
      gameState = 'RULES';
    }
  } else if (gameState === 'RULES') {
    if (isInside(mouseX, mouseY, rulesStartBtn)) {
      resetGameData();
      gameState = 'PLAYING';
    }
  } else if (gameState === 'PLAYING' && isQuestionOpen) {
    if (isInside(mouseX, mouseY, hintBtn)) {
      showHint = true;
      return;
    }
    for (let btn of optionButtons) {
      if (isInside(mouseX, mouseY, btn)) {
        if (btn.index === currentQuestion.answer) {
          playCorrectSound();
          score++;
          oranges[currentTarget].collected = true;
          currentTarget++;
          isQuestionOpen = false;
          showHint = false;
          player.canMove = true;
          feedbackText = '答對了！+1 分 🔔';
          feedbackTimer = 60;

          if (score >= totalOranges) {
            gameState = 'WIN';
          }
        } else {
          isQuestionOpen = false;
          showHint = false;
          player.canMove = false;
          gameState = 'TRAIN_ATTACK';
        }
        return;
      }
    }
  } else if (gameState === 'WIN' || gameState === 'LOSE') {
    if (isInside(mouseX, mouseY, retryBtn)) {
      resetGameData();
      gameState = 'PLAYING';
    }
  }
}

// -------------------- 輔助繪圖函式 --------------------
function drawCharacterTag(x, y, label, w) {
  push();
  rectMode(CENTER);
  fill(255, 245, 220, 238);
  stroke('#8C4A1F');
  strokeWeight(2);
  rect(x, y, w, 24, 7);
  noStroke();
  fill('#4A2912');
  textSize(12.5);
  textStyle(BOLD);
  text(label, x, y);
  pop();
}

function isInside(mx, my, btn) {
  return (
    mx >= btn.x - btn.w / 2 &&
    mx <= btn.x + btn.w / 2 &&
    my >= btn.y - btn.h / 2 &&
    my <= btn.y + btn.h / 2
  );
}

function drawButton(btn, label, bgColor, textColor) {
  let hovered = isInside(mouseX, mouseY, btn);
  push();
  rectMode(CENTER);
  fill(hovered ? lerpColor(color(bgColor), color(255), 0.15) : bgColor);
  stroke('#5C2C10');
  strokeWeight(3);
  rect(btn.x, btn.y, btn.w, btn.h, 14);
  noStroke();
  fill(textColor);
  textSize(22);
  textStyle(BOLD);
  text(label, btn.x, btn.y);
  pop();
}

function setGradient(x, y, w, h, c1, c2) {
  noFill();
  for (let i = y; i <= y + h; i += 2) {
    let inter = map(i, y, y + h, 0, 1);
    let c = lerpColor(c1, c2, inter);
    stroke(c);
    strokeWeight(2);
    line(x, i, x + w, i);
  }
}

function drawLeaves() {
  noStroke();
  for (let l of leaves) {
    push();
    translate(l.x, l.y);
    rotate(l.angle);
    fill(l.color);
    ellipse(0, 0, l.size, l.size * 0.55);
    pop();

    l.x += l.speedX;
    l.y += l.speedY;
    l.angle += l.spin;

    if (l.y > height + 20) l.y = -20;
    if (l.x < -20) l.x = width + 20;
  }
}