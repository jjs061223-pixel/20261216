// ==========================================
// 朱自清《背影》國文成語闖關遊戲 - sketch.js
// ==========================================

// 遊戲狀態管理：'COVER'(封面), 'RULES'(規則), 'PLAYING'(遊戲中), 'GAMEOVER_CRASH'(撞車動畫中), 'WIN'(成功闖關), 'LOSE'(闖關失敗)
let gameState = 'COVER';

// 遊戲核心變數
let score = 0;                 // 玩家目前分數 (滿分4分)
let playerX = 0;               // 朱自清（玩家）目前的 X 座標
let targetX = 0;               // 朱自清（玩家）目標移動的 X 座標
let playerY = 0;               // 朱自清（玩家）的 Y 座標
let playerScale = 1.55;        // 朱自清（玩家）放大倍率（可依喜好調整，例如 1.4 ~ 1.8）
let trainX = 0;                // 火車目前的 X 座標
let trainBaseX = 0;            // 火車初始待機位置（僅露出車頭）
let trackY = 0;                // 鐵軌的 Y 座標

// 橘子與題目狀態
let oranges = [];              // 存放 4 顆橘子的陣列
let activeQuestionIndex = -1;  // 目前正在作答的橘子編號 (-1 代表尚未觸發題目)
let canMove = true;            // 玩家是否可以透過左右鍵移動
let hintMessage = "";          // 畫面上的操作提示文字

// 視覺特效陣列
let fireworks = [];            // 成功闖關時的煙火陣列
let shakeAmount = 0;           // 撞擊時的畫面震動強度
let fallLeaves = [];           // 封面與背景飄落的秋葉

// 國文四字成語題庫（結合《背影》情境與常見成語）
const questionBank = [
  {
    prefix: "蹣跚",
    suffix: "影",
    answer: "背",
    options: ["背", "身", "人", "黑"],
    meaning: "形容走路緩慢搖擺的樣子，出自朱自清描寫父親過鐵道買橘子的經典畫面。"
  },
  {
    prefix: "禍不",
    suffix: "行",
    answer: "單",
    options: ["雙", "單", "獨", "孤"],
    meaning: "指不幸的事接二連三地發生。文中提及祖母去世、父親差使交卸正是如此。"
  },
  {
    prefix: "觸目",
    suffix: "懷",
    answer: "傷",
    options: ["感", "悲", "傷", "痛"],
    meaning: "看到眼前的景物，內心感到悲傷。形容朱自清看到家中變故時的心情。"
  },
  {
    prefix: "情鬱",
    suffix: "中",
    answer: "於",
    options: ["在", "於", "之", "其"],
    meaning: "感情積聚在心裡。形容朱自清對父親深沉的愛與愧疚交織的情感。"
  },
  {
    prefix: "晶瑩",
    suffix: "透",
    answer: "剔",
    options: ["踢", "剔", "惕", "梯"],
    meaning: "光亮而透明。常形容淚水或如寶石般珍貴的事物。"
  },
  {
    prefix: "無微",
    suffix: "至",
    answer: "不",
    options: ["沒", "無", "不", "未"],
    meaning: "形容關懷、照顧得非常細心周到，就像父親對兒子的愛。"
  }
];

// 本局隨機抽出的 4 道題目
let currentQuestions = [];

// 按鈕區塊資訊（用於滑鼠點擊偵測）
let startBtn = {};
let goBtn = {};
let retryBtn = {};
let optionBtns = [];

// 音效系統 (Web Audio API，免外部音檔)
let audioCtx;

// ==========================================
// 1. p5.js 初始化設定
// ==========================================
function setup() {
  // 建立全螢幕畫布
  createCanvas(windowWidth, windowHeight);
  // 設定文字對齊基準與中文字體
  textAlign(CENTER, CENTER);
  textFont('Microsoft JhengHei, PingFang TC, Noto Sans TC, sans-serif');

  // 初始化飄落秋葉裝飾
  for (let i = 0; i < 20; i++) {
    fallLeaves.push({
      x: random(width),
      y: random(height),
      size: random(8, 16),
      speedY: random(0.5, 1.5),
      speedX: random(-0.5, 0.5),
      angle: random(TWO_PI)
    });
  }

  // 初始化遊戲物件位置
  initGamePositions();
}

// ==========================================
// 2. 響應式視窗縮放處理
// ==========================================
function windowResized() {
  // 當瀏覽器視窗大小改變時，重新調整畫布為全螢幕
  resizeCanvas(windowWidth, windowHeight);
  // 重新計算軌道、人物、橘子與火車的相對位置
  recalculateLayout();
}

// 重新計算響應式座標（確保不同螢幕尺寸都能完美顯示）
function recalculateLayout() {
  trackY = height * 0.72; // 鐵軌位於畫面下方 72% 處
  // 角色放大後，底腳距離中心點約 26 * playerScale，微調 Y 座標讓腳剛好踩在鐵軌上
  playerY = trackY - 26 * playerScale;
  trainBaseX = width - 90; // 火車平時只在右側露出車頭

  // 若還在遊戲中，按比例更新人物與橘子位置
  let startX = width * 0.12;
  let endX = width * 0.78;

  if (oranges.length === 4) {
    for (let i = 0; i < 4; i++) {
      // 將 4 顆橘子均勻且有間隔地分布在鐵軌上
      oranges[i].x = lerp(startX + (endX - startX) * 0.18, endX, i / 3);
      oranges[i].y = trackY - 18;
    }
  }

  // 更新玩家目標位置
  if (score === 0) {
    targetX = startX;
  } else if (score <= 4) {
    targetX = oranges[score - 1].x;
  }
  playerX = targetX;
  if (gameState !== 'GAMEOVER_CRASH') {
    trainX = trainBaseX;
  }
}

// ==========================================
// 3. 初始化 / 重置遊戲資料
// ==========================================
function initGamePositions() {
  score = 0;
  activeQuestionIndex = -1;
  canMove = true;
  hintMessage = "請按鍵盤【右方向鍵 →】前進撿取第一顆橘子！";
  fireworks = [];
  shakeAmount = 0;

  // 從題庫中隨機挑選 4 題不重複的題目
  let shuffled = shuffle([...questionBank]);
  currentQuestions = shuffled.slice(0, 4);

  trackY = height * 0.72;
  playerY = trackY - 26 * playerScale;

  let startX = width * 0.12;
  let endX = width * 0.78;
  playerX = startX;
  targetX = startX;

  trainBaseX = width - 90;
  trainX = trainBaseX;

  // 建立 4 顆橘子物件（有間隔地排列在軌道上）
  oranges = [];
  for (let i = 0; i < 4; i++) {
    let ox = lerp(startX + (endX - startX) * 0.18, endX, i / 3);
    oranges.push({
      index: i,
      x: ox,
      y: trackY - 18,
      collected: false, // 是否已被撿取
      question: currentQuestions[i]
    });
  }
}

// ==========================================
// 4. 主繪圖迴圈 (每秒執行約 60 次)
// ==========================================
function draw() {
  // 畫面震動效果（撞車時觸發）
  push();
  if (shakeAmount > 0) {
    translate(random(-shakeAmount, shakeAmount), random(-shakeAmount, shakeAmount));
    shakeAmount *= 0.92; // 震動逐漸減弱
    if (shakeAmount < 0.5) shakeAmount = 0;
  }

  // 根據不同遊戲狀態切換畫面
  if (gameState === 'COVER') {
    drawCoverScreen();
  } else if (gameState === 'RULES') {
    drawRulesScreen();
  } else if (gameState === 'PLAYING' || gameState === 'GAMEOVER_CRASH') {
    drawGameScene();
  } else if (gameState === 'WIN') {
    drawWinScreen();
  } else if (gameState === 'LOSE') {
    drawLoseScreen();
  }
  pop();
}

// ==========================================
// 5. 畫面繪製：精美封面 (COVER)
// ==========================================
function drawCoverScreen() {
  // 繪製復古懷舊暖陽漸層背景
  drawSunsetGradient();
  drawFallingLeaves();

  // 繪製中央精緻書卷卡片
  let cardW = min(width * 0.85, 680);
  let cardH = min(height * 0.75, 480);
  let cardX = width / 2 - cardW / 2;
  let cardY = height / 2 - cardH / 2;

  // 卡片陰影與宣紙底色
  fill(40, 25, 15, 80);
  noStroke();
  rect(cardX + 10, cardY + 12, cardW, cardH, 20);

  fill(252, 246, 232);
  stroke(160, 110, 60);
  strokeWeight(4);
  rect(cardX, cardY, cardW, cardH, 20);

  // 內框裝飾線
  noFill();
  stroke(210, 170, 120);
  strokeWeight(1.5);
  rect(cardX + 14, cardY + 14, cardW - 28, cardH - 28, 12);

  // 繪製封面主題插畫：一顆大橘子
  drawOrangeIcon(width / 2, cardY + cardH * 0.24, 34);

  // 主標題
  fill(90, 45, 20);
  noStroke();
  textSize(min(width * 0.065, 44));
  textStyle(BOLD);
  text("背影・橘子鐵道大冒險", width / 2, cardY + cardH * 0.45);

  // 副標題
  fill(140, 85, 45);
  textSize(min(width * 0.032, 20));
  textStyle(NORMAL);
  text("—— 朱自清的父愛記憶與國文成語挑戰 ——", width / 2, cardY + cardH * 0.56);

  // 裝飾分隔線
  stroke(210, 170, 120);
  line(width / 2 - 120, cardY + cardH * 0.63, width / 2 + 120, cardY + cardH * 0.63);

  // 開始遊戲按鈕
  let btnW = 220;
  let btnH = 58;
  let btnX = width / 2 - btnW / 2;
  let btnY = cardY + cardH * 0.72;
  startBtn = { x: btnX, y: btnY, w: btnW, h: btnH };

  let isHover = isMouseOver(startBtn);
  fill(isHover ? color(235, 110, 30) : color(215, 90, 20));
  noStroke();
  rect(btnX, btnY, btnW, btnH, 30);

  // 按鈕高光與文字
  fill(255);
  textSize(24);
  textStyle(BOLD);
  text("開始遊戲", width / 2, btnY + btnH / 2);
}

// ==========================================
// 6. 畫面繪製：遊戲規則介紹 (RULES)
// ==========================================
function drawRulesScreen() {
  drawSunsetGradient();
  drawFallingLeaves();

  let cardW = min(width * 0.88, 720);
  let cardH = min(height * 0.82, 540);
  let cardX = width / 2 - cardW / 2;
  let cardY = height / 2 - cardH / 2;

  // 卡片底色
  fill(253, 248, 238);
  stroke(130, 85, 45);
  strokeWeight(4);
  rect(cardX, cardY, cardW, cardH, 20);

  // 標題
  fill(90, 45, 20);
  noStroke();
  textSize(min(width * 0.055, 34));
  textStyle(BOLD);
  text("📜 浦口車站・闖關規則說明", width / 2, cardY + 55);

  // 故事背景引文
  fill(242, 230, 208);
  rect(cardX + 35, cardY + 90, cardW - 70, 68, 10);
  fill(110, 65, 30);
  textSize(min(width * 0.028, 16));
  textStyle(ITALIC);
  text("「我買幾個橘子去。你就在此地，不要走動。」\n你將化身朱自清，穿越鐵道拾起父親滿滿的愛！", width / 2, cardY + 124);

  // 條列式規則說明
  textAlign(LEFT, CENTER);
  textStyle(NORMAL);
  fill(60, 40, 25);
  let fontSize = min(width * 0.03, 18);
  textSize(fontSize);

  let rules = [
    "🍊 收集橘子：軌道上有 4 顆橘子，每顆代表一道「四字成語」填字題。",
    "⌨️ 移動操作：使用鍵盤【← 左鍵】與【→ 右鍵】沿著鐵軌移動。",
    "🔔 答題得分：選出正確的缺漏字即可獲得 1 分（滿分 4 分過關）。",
    "🚂 鐵道危機：右側軌道停著一輛火車！只要答錯任何一題，火車就會",
    "      全速衝出撞飛朱自清，遊戲直接結束（K.O.）！"
  ];

  let startTextY = cardY + 195;
  let lineGap = (cardH - 290) / 4.2;
  for (let i = 0; i < rules.length; i++) {
    text(rules[i], cardX + 45, startTextY + i * lineGap);
  }

  // 恢復置中對齊並繪製「出發闖關」按鈕
  textAlign(CENTER, CENTER);
  let btnW = 230;
  let btnH = 54;
  let btnX = width / 2 - btnW / 2;
  let btnY = cardY + cardH - 78;
  goBtn = { x: btnX, y: btnY, w: btnW, h: btnH };

  let isHover = isMouseOver(goBtn);
  fill(isHover ? color(46, 139, 87) : color(34, 115, 70));
  noStroke();
  rect(btnX, btnY, btnW, btnH, 28);

  fill(255);
  textSize(22);
  textStyle(BOLD);
  text("出發闖關！", width / 2, btnY + btnH / 2);
}

// ==========================================
// 7. 畫面繪製：主要遊戲場景 (PLAYING / CRASH)
// ==========================================
function drawGameScene() {
  // 1. 繪製復古火車站背景（天空、月台、柱子、時鐘、遠景）
  drawTrainStationBackground();

  // 2. 繪製鐵軌
  drawRailwayTrack();

  // 3. 繪製 4 顆橘子
  for (let i = 0; i < oranges.length; i++) {
    let o = oranges[i];
    if (!o.collected) {
      // 橘子上下微幅漂浮動畫
      let floatY = o.y + sin(frameCount * 0.08 + i) * 4;
      drawOrangeIcon(o.x, floatY, 22);

      // 標示題號
      fill(255);
      stroke(120, 60, 10);
      strokeWeight(2);
      textSize(13);
      text(`第${i + 1}題`, o.x, floatY + 28);
    }
  }

  // 4. 更新並繪製放大的朱自清（玩家角色）
  if (gameState === 'PLAYING') {
    handlePlayerMovement();
    // 平滑移動插值
    playerX = lerp(playerX, targetX, 0.15);
    drawZhuZiqing(playerX, playerY, false);
  } else if (gameState === 'GAMEOVER_CRASH') {
    // 被火車撞飛的旋轉拋飛動畫
    playerX -= 18;
    playerY -= 8;
    drawZhuZiqing(playerX, playerY, true);
  }

  // 5. 繪製火車（平時只在最右側露出車頭；答錯時整輛衝出撞擊）
  if (gameState === 'GAMEOVER_CRASH') {
    trainX -= 28; // 火車高速向左衝撞！
    // 當火車完全衝過畫面後，切換到失敗結尾畫面
    if (trainX < -600) {
      gameState = 'LOSE';
    }
  }
  drawTrain(trainX, trackY);

  // 6. 繪製頂部計分板與提示列
  drawHUD();

  // 7. 若目前正在答題中，繪製成語填字題目彈窗
  if (gameState === 'PLAYING' && activeQuestionIndex !== -1) {
    drawQuestionModal(oranges[activeQuestionIndex]);
  }
}

// ==========================================
// 8. 處理玩家鍵盤左右移動與橘子碰撞偵測
// ==========================================
function handlePlayerMovement() {
  // 只有在沒有彈出題目視窗時，才允許玩家用左右鍵移動
  if (activeQuestionIndex !== -1 || !canMove) return;

  let moveSpeed = width * 0.0055; // 根據螢幕寬度調整移動速度

  if (keyIsDown(RIGHT_ARROW)) {
    targetX += moveSpeed;
  }
  if (keyIsDown(LEFT_ARROW)) {
    targetX -= moveSpeed;
  }

  // 限制玩家只能在安全軌道範圍內移動（考量放大後的角色寬度，避免與車頭重疊）
  let minX = width * 0.08;
  let maxX = trainBaseX - 75;
  targetX = constrain(targetX, minX, maxX);

  // 檢查是否碰到尚未收集的橘子
  for (let i = 0; i < oranges.length; i++) {
    let o = oranges[i];
    if (!o.collected && abs(playerX - o.x) < 30) {
      activeQuestionIndex = i;
      canMove = false;
      hintMessage = "請用滑鼠點選正確的成語缺字！";
      break;
    }
  }
}

// ==========================================
// 9. 繪製成語填字題目視窗
// ==========================================
function drawQuestionModal(orangeObj) {
  let q = orangeObj.question;

  // 半透明黑色遮罩
  fill(0, 0, 0, 140);
  noStroke();
  rect(0, 0, width, height);

  // 題目卡片尺寸
  let modalW = min(width * 0.88, 560);
  let modalH = min(height * 0.65, 380);
  let modalX = width / 2 - modalW / 2;
  let modalY = height * 0.14;

  // 卡片主體
  fill(255, 250, 240);
  stroke(180, 110, 45);
  strokeWeight(4);
  rect(modalX, modalY, modalW, modalH, 18);

  // 標題列
  fill(180, 95, 30);
  noStroke();
  textSize(20);
  textStyle(BOLD);
  text(`🍊 第 ${orangeObj.index + 1} 顆橘子的考驗（請選出空格中的字）`, width / 2, modalY + 38);

  // 顯示四字成語格子（三個已知字 + 一個空格）
  let fullChars = [
    q.prefix[0],
    q.prefix[1],
    "？",
    q.suffix[0]
  ];

  let boxSize = min(modalW * 0.16, 72);
  let gap = 14;
  let totalBoxesW = boxSize * 4 + gap * 3;
  let startBoxX = width / 2 - totalBoxesW / 2;
  let boxY = modalY + 75;

  for (let i = 0; i < 4; i++) {
    let bx = startBoxX + i * (boxSize + gap);
    if (i === 2) {
      // 空格特別用橘色框標示
      fill(255, 235, 205);
      stroke(230, 110, 20);
      strokeWeight(3);
    } else {
      fill(245, 238, 225);
      stroke(140, 100, 60);
      strokeWeight(2);
    }
    rect(bx, boxY, boxSize, boxSize, 10);

    fill(i === 2 ? color(230, 90, 10) : color(60, 40, 20));
    noStroke();
    textSize(boxSize * 0.55);
    textStyle(BOLD);
    text(fullChars[i], bx + boxSize / 2, boxY + boxSize / 2);
  }

  // 成語釋義提示
  fill(100, 75, 50);
  textSize(min(modalW * 0.032, 15));
  textStyle(NORMAL);
  text(q.meaning, modalX + 30, boxY + boxSize + 18, modalW - 60, 55);

  // 繪製 4 個選項按鈕 (2x2 排列)
  optionBtns = [];
  let optW = (modalW - 90) / 2;
  let optH = 52;
  let optStartY = boxY + boxSize + 85;

  for (let i = 0; i < 4; i++) {
    let col = i % 2;
    let row = floor(i / 2);
    let ox = modalX + 35 + col * (optW + 20);
    let oy = optStartY + row * (optH + 15);

    let btnObj = {
      x: ox,
      y: oy,
      w: optW,
      h: optH,
      value: q.options[i]
    };
    optionBtns.push(btnObj);

    let hover = isMouseOver(btnObj);
    fill(hover ? color(240, 140, 50) : color(255, 255, 255));
    stroke(180, 110, 45);
    strokeWeight(2.5);
    rect(ox, oy, optW, optH, 12);

    fill(hover ? 255 : color(80, 45, 20));
    noStroke();
    textSize(24);
    textStyle(BOLD);
    text(q.options[i], ox + optW / 2, oy + optH / 2);
  }
}

// ==========================================
// 10. 畫面繪製：成功闖關結尾 + 煙火 (WIN)
// ==========================================
function drawWinScreen() {
  // 夜空背景襯托燦爛煙火
  background(22, 28, 48);

  // 隨機產生煙火
  if (random(1) < 0.08) {
    fireworks.push(new Firework());
  }

  // 更新並繪製所有煙火
  for (let i = fireworks.length - 1; i >= 0; i--) {
    fireworks[i].update();
    fireworks[i].show();
    if (fireworks[i].done()) {
      fireworks.splice(i, 1);
    }
  }

  // 繪製中央半透明祝福卡片
  let cardW = min(width * 0.85, 640);
  let cardH = min(height * 0.68, 440);
  let cardX = width / 2 - cardW / 2;
  let cardY = height / 2 - cardH / 2;

  fill(255, 250, 240, 235);
  stroke(240, 170, 50);
  strokeWeight(5);
  rect(cardX, cardY, cardW, cardH, 24);

  // 繪製 4 顆閃耀的橘子徽章
  for (let i = 0; i < 4; i++) {
    let ox = width / 2 - 90 + i * 60;
    drawOrangeIcon(ox, cardY + 65, 20);
  }

  // 大大的「成功闖關」字樣
  fill(215, 75, 20);
  noStroke();
  textSize(min(width * 0.08, 54));
  textStyle(BOLD);
  text("🎉 成功闖關 🎉", width / 2, cardY + cardH * 0.36);

  // 滿分與溫馨結語
  fill(80, 50, 30);
  textSize(min(width * 0.036, 22));
  text("總分：4 / 4 分（滿分過關！）", width / 2, cardY + cardH * 0.52);

  fill(110, 75, 45);
  textSize(min(width * 0.03, 17));
  textStyle(NORMAL);
  text("你成功幫朱自清撿回了所有橘子，\n將父親深沉而溫暖的愛牢牢捧在手心！", width / 2, cardY + cardH * 0.66);

  // 再玩一次按鈕
  drawRetryButton(cardY + cardH - 75);
}

// ==========================================
// 11. 畫面繪製：闖關失敗 + 朱自清哭泣玩偶 (LOSE)
// ==========================================
function drawLoseScreen() {
  // 陰雨灰藍色懷舊背景
  background(55, 62, 75);

  // 繪製細雨效果
  stroke(180, 200, 220, 100);
  strokeWeight(1.5);
  for (let i = 0; i < 40; i++) {
    let rx = (frameCount * 3 + i * 97) % width;
    let ry = (frameCount * 9 + i * 53) % height;
    line(rx, ry, rx - 4, ry + 15);
  }

  let cardW = min(width * 0.85, 620);
  let cardH = min(height * 0.76, 490);
  let cardX = width / 2 - cardW / 2;
  let cardY = height / 2 - cardH / 2;

  fill(245, 244, 240);
  stroke(100, 110, 125);
  strokeWeight(4);
  rect(cardX, cardY, cardW, cardH, 24);

  // 標題
  fill(180, 45, 45);
  noStroke();
  textSize(min(width * 0.065, 42));
  textStyle(BOLD);
  text("闖關失敗・K.O.", width / 2, cardY + 55);

  // 繪製可愛的「朱自清哭泣玩偶」
  drawCryingZhuDoll(width / 2, cardY + cardH * 0.44);

  // 失敗提示文字
  fill(70, 75, 85);
  textSize(min(width * 0.032, 19));
  textStyle(BOLD);
  text(`本次得分：${score} / 4 分`, width / 2, cardY + cardH * 0.67);

  fill(100, 105, 115);
  textSize(min(width * 0.028, 16));
  textStyle(NORMAL);
  text("哎呀！答錯題目被急駛而來的火車撞到了，\n橘子散落一地……別灰心，再挑戰一次吧！", width / 2, cardY + cardH * 0.76);

  // 再玩一次按鈕
  drawRetryButton(cardY + cardH - 68);
}

// 繪製共用的「再玩一次」按鈕
function drawRetryButton(btnY) {
  let btnW = 210;
  let btnH = 50;
  let btnX = width / 2 - btnW / 2;
  retryBtn = { x: btnX, y: btnY, w: btnW, h: btnH };

  let hover = isMouseOver(retryBtn);
  fill(hover ? color(230, 100, 30) : color(205, 80, 20));
  noStroke();
  rect(btnX, btnY, btnW, btnH, 25);

  fill(255);
  textSize(21);
  textStyle(BOLD);
  text("再玩一次", width / 2, btnY + btnH / 2);
}

// ==========================================
// 12. 滑鼠點擊事件處理
// ==========================================
function mousePressed() {
  // 確保瀏覽器音效引擎在第一次點擊時啟動
  initAudio();

  if (gameState === 'COVER') {
    if (isMouseOver(startBtn)) {
      playBellSound(); // 播放清脆提示音
      gameState = 'RULES';
    }
  } else if (gameState === 'RULES') {
    if (isMouseOver(goBtn)) {
      playBellSound();
      initGamePositions();
      gameState = 'PLAYING';
    }
  } else if (gameState === 'PLAYING' && activeQuestionIndex !== -1) {
    // 檢查玩家點擊了哪一個成語選項
    let currentOrange = oranges[activeQuestionIndex];
    for (let i = 0; i < optionBtns.length; i++) {
      if (isMouseOver(optionBtns[i])) {
        checkAnswer(optionBtns[i].value, currentOrange);
        break;
      }
    }
  } else if (gameState === 'WIN' || gameState === 'LOSE') {
    if (isMouseOver(retryBtn)) {
      playBellSound();
      initGamePositions();
      gameState = 'PLAYING';
    }
  }
}

// 檢查答案是否正確
function checkAnswer(selectedWord, orangeObj) {
  if (selectedWord === orangeObj.question.answer) {
    // 【答對了！】
    playBellSound(); // 播放答對鈴聲 🔔
    orangeObj.collected = true;
    score++;
    activeQuestionIndex = -1;
    canMove = true;

    if (score >= 4) {
      // 4 顆橘子全數收集完成，進入成功闖關畫面！
      playWinFanfare();
      gameState = 'WIN';
    } else {
      hintMessage = `答對了！獲得 1 分（目前 ${score}/4 分），請按【右鍵 →】前往下一顆橘子！`;
    }
  } else {
    // 【答錯了！】火車整輛衝出撞擊朱自清 + K.O. 音效
    activeQuestionIndex = -1;
    canMove = false;
    shakeAmount = 22; // 觸發強烈畫面震動
    playCrashAndKOSound(); // 播放撞擊與 K.O. 音效
    gameState = 'GAMEOVER_CRASH';
  }
}

// 輔助函式：判斷滑鼠是否在指定矩形按鈕內
function isMouseOver(btn) {
  return (
    btn &&
    mouseX >= btn.x &&
    mouseX <= btn.x + btn.w &&
    mouseY >= btn.y &&
    mouseY <= btn.y + btn.h
  );
}

// ==========================================
// 13. 美術繪圖元件（車站、軌道、人物、火車、橘子、玩偶）
// ==========================================

// 繪製復古火車站背景
function drawTrainStationBackground() {
  // 黃昏天空漸層
  drawSunsetGradient();

  // 遠方山丘與建築剪影
  fill(175, 135, 105, 150);
  noStroke();
  ellipse(width * 0.25, trackY - 40, width * 0.6, 220);
  ellipse(width * 0.8, trackY - 30, width * 0.5, 180);

  // 車站月台雨棚與屋頂
  fill(95, 65, 45);
  rect(0, height * 0.14, width, 28);
  fill(125, 85, 55);
  triangle(0, height * 0.14, width * 0.5, height * 0.05, width, height * 0.14);

  // 月台柱子（響應式分布）
  fill(110, 75, 50);
  let pillarCount = 4;
  for (let i = 0; i < pillarCount; i++) {
    let px = lerp(width * 0.1, width * 0.9, i / (pillarCount - 1));
    rect(px - 10, height * 0.14 + 28, 20, trackY - (height * 0.14 + 28));
  }

  // 車站復古掛鐘與「浦口車站」木牌
  let clockX = width * 0.5;
  let clockY = height * 0.27;
  // 牌匾
  fill(75, 45, 25);
  stroke(210, 170, 110);
  strokeWeight(3);
  rect(clockX - 95, clockY - 68, 190, 36, 6);
  fill(245, 225, 175);
  noStroke();
  textSize(18);
  textStyle(BOLD);
  text("浦 口 車 站", clockX, clockY - 50);

  // 圓形時鐘
  fill(255, 250, 240);
  stroke(80, 50, 30);
  strokeWeight(4);
  ellipse(clockX, clockY + 10, 64, 64);
  strokeWeight(2.5);
  line(clockX, clockY + 10, clockX, clockY - 10);
  line(clockX, clockY + 10, clockX + 14, clockY + 10);

  // 月台地面
  fill(185, 175, 160);
  noStroke();
  rect(0, trackY - 12, width, height - trackY + 12);
  // 月台黃色警戒線
  fill(235, 185, 40);
  rect(0, trackY - 12, width, 6);
}

// 繪製鐵軌與枕木
function drawRailwayTrack() {
  // 碎石路基
  fill(110, 105, 100);
  noStroke();
  rect(0, trackY, width, 26);

  // 枕木
  fill(80, 52, 32);
  for (let x = 0; x < width; x += 34) {
    rect(x, trackY + 4, 20, 14, 2);
  }

  // 兩條金屬鐵軌
  stroke(210, 215, 220);
  strokeWeight(4);
  line(0, trackY + 5, width, trackY + 5);
  stroke(160, 165, 170);
  line(0, trackY + 14, width, trackY + 14);
}

// 繪製朱自清（玩家角色：戴圓眼鏡、穿深色長衫與圍巾，已放大顯示）
function drawZhuZiqing(x, y, isFlying) {
  push();
  translate(x, y);
  scale(playerScale); // 套用角色放大倍率

  if (isFlying) {
    rotate(frameCount * 0.3); // 被撞飛時旋轉
  } else if (keyIsDown(LEFT_ARROW) || keyIsDown(RIGHT_ARROW)) {
    // 走路時輕微上下晃動
    translate(0, sin(frameCount * 0.35) * 3);
  }

  // 雙腳與鞋子（方便看清角色站在鐵軌上）
  fill(35, 35, 40);
  noStroke();
  ellipse(-7, 25, 11, 7);
  ellipse(7, 25, 11, 7);

  // 身體：民國時期深藍色棉袍長衫
  fill(45, 65, 95);
  noStroke();
  rect(-14, -22, 28, 46, 8);

  // 圍巾（棕色）
  fill(150, 95, 50);
  rect(-15, -24, 30, 9, 4);
  rect(4, -20, 8, 22, 3);

  // 頭部
  fill(252, 224, 195);
  ellipse(0, -36, 26, 28);

  // 頭髮（中分復古髮型）
  fill(35, 30, 30);
  arc(0, -39, 27, 24, PI, TWO_PI);

  // 圓框眼鏡（朱自清經典特徵）
  noFill();
  stroke(40);
  strokeWeight(1.8);
  ellipse(-5, -36, 8, 8);
  ellipse(5, -36, 8, 8);
  line(-1, -36, 1, -36);

  // 角色名牌提示
  fill(255, 245, 220);
  stroke(120, 70, 30);
  strokeWeight(1.5);
  rect(-26, -68, 52, 18, 6);
  fill(90, 45, 15);
  noStroke();
  textSize(11);
  textStyle(BOLD);
  text("朱自清", 0, -59);

  pop();
}

// 繪製蒸汽火車（平時在右側僅露出車頭，撞擊時整輛車衝出）
function drawTrain(x, y) {
  push();
  translate(x, y - 55);

  // 1. 火車車頭主體（黑色與深紅配色）
  fill(40, 42, 48);
  noStroke();
  rect(0, 0, 140, 55, 12, 0, 0, 4);

  // 紅色保險桿與車頭燈
  fill(190, 45, 40);
  rect(-8, 42, 148, 13, 4);
  fill(255, 235, 120);
  ellipse(2, 22, 14, 18); // 發光車頭燈

  // 煙囪與冒出的白煙
  fill(30, 32, 36);
  rect(22, -22, 18, 22);
  fill(255, 255, 255, 160);
  let smokeOffset = (frameCount * 0.8) % 25;
  ellipse(31 + smokeOffset * 0.5, -30 - smokeOffset, 18, 14);

  // 2. 後方連接的多節車廂（平時在螢幕右側外面，只有撞擊衝出時才會整輛出現！）
  for (let c = 1; c <= 3; c++) {
    let cx = c * 155;
    // 車廂連接器
    fill(20);
    rect(cx - 15, 38, 15, 8);
    // 復古綠色車廂
    fill(45, 85, 65);
    rect(cx, -5, 145, 60, 6);
    // 車廂黃線與車窗
    fill(230, 190, 70);
    rect(cx, 28, 145, 5);
    fill(220, 235, 245);
    for (let w = 0; w < 3; w++) {
      rect(cx + 18 + w * 42, 6, 28, 16, 3);
    }
  }

  // 繪製火車車輪
  fill(25);
  stroke(150);
  strokeWeight(2);
  for (let wx = 20; wx < 580; wx += 45) {
    ellipse(wx, 56, 18, 18);
  }

  pop();
}

// 繪製可愛的朱自清哭泣玩偶（失敗結尾畫面專用）
function drawCryingZhuDoll(x, y) {
  push();
  translate(x, y);

  // 玩偶縫線陰影
  fill(0, 0, 0, 25);
  noStroke();
  ellipse(0, 62, 95, 20);

  // 玩偶圓滾滾的長衫身體
  fill(55, 80, 115);
  stroke(35, 50, 75);
  strokeWeight(3);
  rect(-34, 5, 68, 55, 25);

  // 玩偶手腳（Q版短手短腳）
  fill(252, 224, 195);
  ellipse(-38, 28, 20, 16);
  ellipse(38, 28, 20, 16);
  fill(40, 40, 45);
  ellipse(-18, 60, 22, 14);
  ellipse(18, 60, 22, 14);

  // 棕色小圍巾
  fill(165, 105, 55);
  noStroke();
  rect(-32, 2, 64, 14, 7);
  rect(10, 10, 14, 26, 5);

  // 玩偶大頭
  fill(252, 224, 195);
  stroke(180, 140, 110);
  strokeWeight(2.5);
  ellipse(0, -32, 76, 70);

  // 玩偶頭髮與呆毛
  fill(40, 35, 35);
  noStroke();
  arc(0, -38, 78, 62, PI, TWO_PI);

  // 委屈八字眉
  stroke(40);
  strokeWeight(3);
  line(-22, -45, -10, -40);
  line(22, -45, 10, -40);

  // 圓框眼鏡
  noFill();
  stroke(50);
  strokeWeight(2.5);
  ellipse(-15, -32, 20, 20);
  ellipse(15, -32, 20, 20);
  line(-5, -32, 5, -32);

  // 哭泣的眼睛與動畫淚水（瀑布淚）
  stroke(40);
  strokeWeight(2.5);
  line(-20, -32, -10, -32); // 緊閉的哭泣眼
  line(10, -32, 20, -32);

  // 動態流動的藍色淚水
  fill(100, 190, 255, 200);
  noStroke();
  let tearLen = 18 + sin(frameCount * 0.2) * 5;
  rect(-19, -28, 8, tearLen, 4);
  rect(11, -28, 8, tearLen, 4);
  // 飛濺的小淚珠
  let dropY = (frameCount * 2) % 25;
  ellipse(-24, -15 + dropY, 6, 6);
  ellipse(24, -15 + dropY, 6, 6);

  // 委屈嘟起的小嘴巴
  noFill();
  stroke(160, 70, 70);
  strokeWeight(2.5);
  arc(0, -14, 14, 10, PI, TWO_PI);

  pop();
}

// 繪製橘子圖示（含綠葉與光澤）
function drawOrangeIcon(x, y, r) {
  push();
  translate(x, y);
  // 橘子本體
  fill(245, 130, 20);
  stroke(195, 85, 10);
  strokeWeight(2);
  ellipse(0, 0, r * 2, r * 1.85);

  // 橘子光澤
  fill(255, 190, 90, 180);
  noStroke();
  ellipse(-r * 0.35, -r * 0.35, r * 0.55, r * 0.35);

  // 綠葉與蒂頭
  fill(50, 150, 60);
  ellipse(r * 0.25, -r * 0.95, r * 0.7, r * 0.35);
  stroke(80, 50, 20);
  strokeWeight(2.5);
  line(0, -r * 0.85, 0, -r * 1.15);
  pop();
}

// 繪製黃昏懷舊天空漸層
function drawSunsetGradient() {
  let topColor = color(235, 175, 115);
  let bottomColor = color(252, 232, 195);
  for (let y = 0; y < height; y += 4) {
    let inter = map(y, 0, height, 0, 1);
    let c = lerpColor(topColor, bottomColor, inter);
    fill(c);
    noStroke();
    rect(0, y, width, 4);
  }
}

// 繪製飄落秋葉
function drawFallingLeaves() {
  noStroke();
  for (let leaf of fallLeaves) {
    leaf.y += leaf.speedY;
    leaf.x += leaf.speedX + sin(frameCount * 0.03 + leaf.angle) * 0.5;
    if (leaf.y > height) {
      leaf.y = -10;
      leaf.x = random(width);
    }
    fill(210, 110, 40, 140);
    ellipse(leaf.x, leaf.y, leaf.size, leaf.size * 0.6);
  }
}

// 繪製遊戲上方資訊欄 (HUD)
function drawHUD() {
  // 分數板
  fill(60, 35, 20, 210);
  noStroke();
  rect(20, 20, 195, 48, 12);

  fill(255, 220, 100);
  textAlign(LEFT, CENTER);
  textSize(20);
  textStyle(BOLD);
  text(`🍊 得分：${score} / 4 分`, 36, 44);

  // 操作提示條
  textAlign(CENTER, CENTER);
  let hintW = min(width * 0.65, 520);
  fill(255, 250, 238, 230);
  stroke(160, 100, 45);
  strokeWeight(2);
  rect(width / 2 - hintW / 2, 20, hintW, 44, 12);

  fill(90, 50, 20);
  noStroke();
  textSize(min(width * 0.028, 16));
  text(hintMessage, width / 2, 42);
}

// ==========================================
// 14. 煙火粒子系統類別（成功闖關專用）
// ==========================================
class Firework {
  constructor() {
    this.hu = color(random(150, 255), random(100, 255), random(80, 255));
    this.firework = new Particle(random(width * 0.15, width * 0.85), height, this.hu, true);
    this.exploded = false;
    this.particles = [];
  }

  done() {
    return this.exploded && this.particles.length === 0;
  }

  update() {
    if (!this.exploded) {
      this.firework.applyForce(createVector(0, 0.18));
      this.firework.update();
      if (this.firework.vel.y >= 0) {
        this.exploded = true;
        this.explode();
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].applyForce(createVector(0, 0.12));
      this.particles[i].update();
      if (this.particles[i].done()) {
        this.particles.splice(i, 1);
      }
    }
  }

  explode() {
    for (let i = 0; i < 65; i++) {
      let p = new Particle(this.firework.pos.x, this.firework.pos.y, this.hu, false);
      this.particles.push(p);
    }
  }

  show() {
    if (!this.exploded) {
      this.firework.show();
    }
    for (let p of this.particles) {
      p.show();
    }
  }
}

class Particle {
  constructor(x, y, hu, firework) {
    this.pos = createVector(x, y);
    this.firework = firework;
    this.lifespan = 255;
    this.hu = hu;
    if (this.firework) {
      this.vel = createVector(0, random(-13, -9));
    } else {
      this.vel = p5.Vector.random2D();
      this.vel.mult(random(2, 8));
    }
    this.acc = createVector(0, 0);
  }

  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    if (!this.firework) {
      this.vel.mult(0.93);
      this.lifespan -= 5;
    }
    this.vel.add(this.acc);
    this.pos.add(this.vel);
    this.acc.mult(0);
  }

  done() {
    return this.lifespan < 0;
  }

  show() {
    strokeWeight(this.firework ? 5 : 3.5);
    stroke(red(this.hu), green(this.hu), blue(this.hu), this.lifespan);
    point(this.pos.x, this.pos.y);
  }
}

// ==========================================
// 15. 內建 Web Audio API 音效合成器（免外掛音檔）
// ==========================================
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

// 🔔 答對鈴聲（清脆雙音鈴響）
function playBellSound() {
  initAudio();
  const now = audioCtx.currentTime;

  // 第一聲清脆高音 (B5)
  const osc1 = audioCtx.createOscillator();
  const gain1 = audioCtx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(987.77, now);
  gain1.gain.setValueAtTime(0.3, now);
  gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
  osc1.connect(gain1);
  gain1.connect(audioCtx.destination);
  osc1.start(now);
  osc1.stop(now + 0.45);

  // 第二聲更高音 (E6)
  const osc2 = audioCtx.createOscillator();
  const gain2 = audioCtx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(1318.51, now + 0.12);
  gain2.gain.setValueAtTime(0.3, now + 0.12);
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
  osc2.connect(gain2);
  gain2.connect(audioCtx.destination);
  osc2.start(now + 0.12);
  osc2.stop(now + 0.7);
}

// 💥 火車撞擊與 K.O. 音效（鳴笛 + 低頻撞擊 + 語音合成「K.O.」）
function playCrashAndKOSound() {
  initAudio();
  const now = audioCtx.currentTime;

  // 1. 火車低頻衝撞轟鳴聲
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.exponentialRampToValueAtTime(35, now + 0.65);

  gain.gain.setValueAtTime(0.45, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.65);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.65);

  // 2. K.O. 街機格鬥雙重打擊音 + 語音朗讀 "K.O."
  const koOsc = audioCtx.createOscillator();
  const koGain = audioCtx.createGain();
  koOsc.type = 'square';
  koOsc.frequency.setValueAtTime(220, now + 0.25);
  koOsc.frequency.setValueAtTime(110, now + 0.45);
  koGain.gain.setValueAtTime(0.3, now + 0.25);
  koGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
  koOsc.connect(koGain);
  koGain.connect(audioCtx.destination);
  koOsc.start(now + 0.25);
  koOsc.stop(now + 0.8);

  // 使用瀏覽器內建語音清晰喊出 "K.O."
  if ('speechSynthesis' in window) {
    let utter = new SpeechSynthesisUtterance("K O");
    utter.rate = 0.9;
    utter.pitch = 0.7;
    window.speechSynthesis.speak(utter);
  }
}

// 🎉 過關慶祝勝利旋律
function playWinFanfare() {
  initAudio();
  const now = audioCtx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
  notes.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.12);
    gain.gain.setValueAtTime(0.25, now + idx * 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.5);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now + idx * 0.12);
    osc.stop(now + idx * 0.12 + 0.5);
  });
}