"use strict";
/* ================================================================
   ドパガキ向けアニメーション（3D版・EDM構成）
   WebGL / three.js による本物の3D描画。26シーンを、EDMの
   INTRO→BUILD→RISER→（静寂）→DROP→BREAKDOWN→GROOVE（ハウス）→
   BUILD→FAKE DROP→RISER→DROP2→CHOP（ボーカルチョップ／スタッター）→
   TRAP→BUILD→RISER→DROP3（ワブル）→FUTURE（フューチャーベース）→
   OUTRO という約117秒の構成で編成し、保持時間は
   1〜8拍で変化する。溜め（スロー／逆再生風／色を絞る／カメラを
   引く）と解放（ドロップの一斉バースト・カメラ突入）、
   マッチカット（球→リング→星→キューブ）・ズームスルー・
   回転遷移・フリーズでメリハリを作る。各シーンには4種のカメラ
   設定（ワイド／寄り／低アングル／俯瞰／横トラック／オービット／
   ロール／FOV違い等）を持たせ、再登場時は前回と違う設定＋
   ミラー反転・配色／ライティングの色相ずらし・全体エフェクト
   （グレード／グレイン／ミラー／ピクセル／グリッチ／スピード
   ライン／放射ブラー／色相回転／レターボックス／レンズ歪み／
   ハーフトーン／デュオトーン／サーマル／ポスタライズ／エコー／
   ワープ／魚眼／トゥーン／フリーズ等）の
   組み合わせを変えてループ感を減らす。タップでもカメラと
   エフェクトが切り替わる（ホイップパン遷移＋バースト）。
   曲もセクションごとに
   コード進行（2種＋終盤の転調風+2半音）・コール＆レスポンス・
   ベースのジャンル変化（裏拍／ワブル／808スライド／フューチャー
   ベースのスタブ）・ドラムフィル・ボーカルチョップ風シンセ・
   ライザー／ダウンリフター／無音を展開する。エフェクターとして
   ローパス／ハイパスのスイープ、ピンポンディレイ、リバーブ、
   コーラス／フェイザー、歪み／ビットクラッシュ風、ゲート／
   スタッター、ピッチベンド、テープストップ風、EQの開閉を
   セクションと拍に応じて自動で動かし、フィルターの開閉＝画面の
   明るさ／彩度、ディレイ＝エコートレイル、スタッター＝映像
   フリーズ、テープストップ＝カメラ／オブジェクトの減速として
   映像と同期させる。
   操作は VIZ EFF（映像エフェクトの強さ 0〜100・初期値75）と
   SND EFF（サウンドエフェクトのかかり具合 0〜100・初期値70）。
   SND EFF 0 はドライ／クリーン（フィルター全開・ウェット0・
   ゲート／ダッキング無効）、上げるほどスイープ・ディレイ・
   リバーブ・コーラス・フェイザー・歪み・スタッター・EQ開閉が
   強くなる。音作りはスマホスピーカー前提: 超低音に頼らず
   ベース／808は倍音で聞かせ、200Hz〜4kHzの芯とアタックを
   立て、モノラルでも崩れないパン／デチューン、帯域制限した
   リバーブとダンピング付きディレイで濁りを抑える。
   ゲインステージングは楽器トリム＋ウェット上限＋マスター
   トリム（0.62）でヘッドルームを確保し、グルーコンプ→
   メイクアップ→リミッター相当→天井ゲイン（0.78）→
   ソフトクリップ安全弁で、通常時はリミッターがほぼ働かず
   SND EFF 0でも100でも割れないようにしている。ノイズ／
   矩形波／鋸波の立ち上がりには数msのアタックを入れ、
   ゲート／ダッキング／コンプの開閉も緩めて波形変調による
   割れ感を抑える。スケジューラは描画から切り離して0.32秒
   先読みで予約し、処理落ちで間に合わなかったステップは
   一斉発音させず飛ばしてリズムを維持する。描画側は
   フレーム落ちを検知すると解像度→ブルーム→影→ポスト処理の
   順に落として音を優先する。
   全体エフェクトにはイコライザー背景（主役の奥に立つ3列の
   スペクトラム柱アリーナ＋発光コア＋ピークキャップ＋床映り込み）
   も含まれる。ヘッダー右端にはミニイコライザーが常駐し、
   操作パネルは無操作時に完全透明になって消える。
   背景は深いグラデーション＋遠景リングの
   レイヤーで前景を浮かせ、露出・ブルーム・霧を抑えて
   彩度とコントラストで見せる（白飛び対策）。
   インスタンシング＋解像度上限＋フレーム時間による自動品質調整。
   全面ストロボ・強い赤フラッシュは使わない。
   ================================================================ */
var errEl = document.getElementById("err");
window.addEventListener("error", function (e) {
  errEl.style.display = "block";
  errEl.textContent = "表示エラー: " + (e.message || e.type);
});

var TAU = Math.PI * 2;
var BPM = 138, BEAT = 60 / BPM;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function fract(v) { return v - Math.floor(v); }
function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
function easeIn(t) { t = clamp(t, 0, 1); return t * t * t; }
function easeInOut(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
function smoothstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function easeOutBack(t) { var c = 1.9; t = clamp(t, 0, 1); return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/* VIZ EFF: 映像エフェクトの強さ（0〜100・初期値75）。
   SND EFF: サウンドエフェクトのかかり具合（0〜100・初期値70）。
   どちらも初期値で従来の見え方／聞こえ方に一致するよう、
   効き量への変換は初期値を基準点（=1倍）にする。 */
var VIZ_DEFAULT = reduced ? 35 : 75;
var SND_DEFAULT = 70;
var stim = VIZ_DEFAULT / 100;
var sndEff = SND_DEFAULT / 100;
var playing = true, started = false, soundOn = true, audioMode = false;
var silentElapsed = 0, lastNow = performance.now();
/* VIZ の効き量: 75で0.75（従来式と一致）、0へは急に落ちて
   「0＝ほぼクリーン」がはっきり分かるようにする */
function vizAmount() {
  return stim < 0.75 ? 0.75 * Math.pow(stim / 0.75, 1.35) : stim;
}
/* SND の効き量: 70で1倍、0で0（ドライ）、100で1.22倍。
   以前は100で1.38倍まで伸びてウェット戻りが積み上がり音割れの
   一因だったため、上側のカーブを緩めた。 */
function sndAmount() {
  return sndEff <= 0.7
    ? Math.pow(sndEff / 0.7, 1.15)
    : 1 + (sndEff - 0.7) / 0.3 * 0.22;
}
/* マスタートリム: 各楽器＋ウェット戻りの合計ピークに対して
   ヘッドルームを確保する。オフライン描画の実測でピークに
   余裕があったため0.80とし、音圧感は後段のグルーコンプ＋
   メイクアップで作ってリミッターで天井を守る。
   ウェットが増える分だけさらに下げ、0〜100で跳ねないように。 */
function masterGainValue() {
  var comp = sndEff <= 0.7
    ? lerp(1.04, 1, sndEff / 0.7)
    : lerp(1, 0.90, (sndEff - 0.7) / 0.3);
  /* 0.80ではスマホスピーカー側で割れて聞こえたため0.62まで下げ、
     通常時はリミッターがほぼ働かないヘッドルームを確保する */
  return soundOn ? 0.62 * comp : 0;
}
var vizRange = document.getElementById("vizRange");
var sndRange = document.getElementById("sndRange");
var vizVal = document.getElementById("vizVal");
var sndVal = document.getElementById("sndVal");
function paintSlider(input, output) {
  var v = Math.round(+input.value);
  input.style.setProperty("--p", v + "%");
  output.textContent = String(v);
  input.setAttribute("aria-valuetext", v + " / 100");
}
function syncSliders() {
  vizRange.value = String(Math.round(stim * 100));
  sndRange.value = String(Math.round(sndEff * 100));
  paintSlider(vizRange, vizVal);
  paintSlider(sndRange, sndVal);
}
/* SND EFF を動かした瞬間に現在のセクション値へ反映する
   （次の拍頭を待たない）。lastAudioFxVals / pushAudioFx は後段で定義。 */
function applySndEffLive() {
  if (!AC) return;
  if (master) master.gain.setTargetAtTime(masterGainValue(), AC.currentTime, 0.06);
  if (lastAudioFxVals) pushAudioFx(lastAudioFxVals, AC.currentTime);
  if (masterGate && (sndAmount() < 0.02 || curSectionState !== "CHOP")) {
    /* SND EFF 0 では先読み予約済みのゲート開閉も取り消して即ドライに */
    if (sndAmount() < 0.02) masterGate.gain.cancelScheduledValues(AC.currentTime);
    masterGate.gain.setTargetAtTime(1, AC.currentTime, 0.03);
  }
}
vizRange.addEventListener("input", function () {
  stim = vizRange.value / 100;
  paintSlider(vizRange, vizVal);
});
sndRange.addEventListener("input", function () {
  sndEff = sndRange.value / 100;
  paintSlider(sndRange, sndVal);
  applySndEffLive();
});
/* ダブルクリック／ダブルタップで初期値に戻す */
function resetViz() { stim = VIZ_DEFAULT / 100; syncSliders(); }
function resetSnd() { sndEff = SND_DEFAULT / 100; syncSliders(); applySndEffLive(); }
vizRange.addEventListener("dblclick", resetViz);
sndRange.addEventListener("dblclick", resetSnd);
vizRange.parentNode.querySelector("label").addEventListener("dblclick", resetViz);
sndRange.parentNode.querySelector("label").addEventListener("dblclick", resetSnd);
syncSliders();

/* テスト用: ?scene=N でシーン固定、?beat=N で開始拍指定（通常表示には影響なし） */
var sceneOverride = -1;
try {
  var mScene = /[?&]scene=(\d+)/.exec(window.location.search || "");
  if (mScene) sceneOverride = parseInt(mScene[1], 10);
  var mBeat = /[?&]beat=([\d.]+)/.exec(window.location.search || "");
  if (mBeat) silentElapsed = parseFloat(mBeat[1]) * BEAT;
} catch (e) { /* noop */ }

/* ================================================================
   three.js セットアップ
   ================================================================ */
var canvas = document.getElementById("stage");
var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.80;
renderer.outputColorSpace = THREE.SRGBColorSpace;

var scene3 = new THREE.Scene();
scene3.background = new THREE.Color(0x14082e);
scene3.fog = new THREE.Fog(0x14082e, 34, 82);
var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 140);
camera.position.set(0, 2, 12);

/* 環境反射（クローム／キャンディの映り込み）。
   生成は初回表示の後回しにして、起動をブロックしない。 */
var envReady = false;
function initEnvironment() {
  if (envReady) return;
  envReady = true;
  try {
    var pmrem = new THREE.PMREMGenerator(renderer);
    scene3.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
    scene3.traverse(function (o) {
      if (o.material) o.material.needsUpdate = true;
    });
  } catch (e) { /* 環境マップなしでも成立する */ }
}

/* ライト：キー（影）＋フィル＋リム */
var hemi = new THREE.HemisphereLight(0xdfe8ff, 0x2a1a66, 0.17);
scene3.add(hemi);
var keyLight = new THREE.DirectionalLight(0xfff2e0, 1.42);
keyLight.position.set(6, 11, 7);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -9; keyLight.shadow.camera.right = 9;
keyLight.shadow.camera.top = 9; keyLight.shadow.camera.bottom = -9;
keyLight.shadow.camera.near = 2; keyLight.shadow.camera.far = 32;
keyLight.shadow.bias = -0.0004;
keyLight.shadow.normalBias = 0.025;
scene3.add(keyLight);
var rimLight = new THREE.PointLight(0xff5da2, 17, 60, 1.8);
rimLight.position.set(-8, 4, -6);
scene3.add(rimLight);
var fillLight = new THREE.PointLight(0x4dc9ff, 8, 60, 1.8);
fillLight.position.set(8, -2, 8);
scene3.add(fillLight);

/* ポスト処理：ブルーム＋色収差＋ビネット＋彩度 */
var composer = null, bloomPass = null, finalPass = null;
try {
  composer = new THREE.EffectComposer(renderer);
  composer.addPass(new THREE.RenderPass(scene3, camera));
  bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(960, 540), 0.20, 0.38, 0.95);
  composer.addPass(bloomPass);
  composer.addPass(new THREE.OutputPass());
  finalPass = new THREE.ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uAberr: { value: 0.0014 },
      uSat: { value: 1.24 },
      uContrast: { value: 1.10 },
      uDim: { value: 1.0 },
      /* 全体エフェクト群（組み合わせは FX_COMBOS で制御） */
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uHue: { value: 0 },
      uTint: { value: new THREE.Color(1, 1, 1) },
      uTintAmt: { value: 0 },
      uGrain: { value: 0 },
      uVig: { value: 0.78 },
      uPixel: { value: 0 },
      uGlitch: { value: 0 },
      uMirror: { value: 0 },
      uRadial: { value: 0 },
      uLens: { value: 0 },
      uLetter: { value: 0 },
      uSpeed: { value: 0 },
      uPoster: { value: 0 },
      uDuo: { value: 0 },
      uThermal: { value: 0 },
      uHalftone: { value: 0 },
      uEcho: { value: 0 },
      uWarp: { value: 0 }
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: [
      "uniform sampler2D tDiffuse;",
      "uniform float uAberr; uniform float uSat; uniform float uContrast; uniform float uDim;",
      "uniform float uTime; uniform float uAspect; uniform float uHue;",
      "uniform vec3 uTint; uniform float uTintAmt;",
      "uniform float uGrain; uniform float uVig; uniform float uPixel;",
      "uniform float uGlitch; uniform float uMirror; uniform float uRadial;",
      "uniform float uLens; uniform float uLetter; uniform float uSpeed;",
      "uniform float uPoster; uniform float uDuo; uniform float uThermal;",
      "uniform float uHalftone; uniform float uEcho; uniform float uWarp;",
      "varying vec2 vUv;",
      "float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
      "vec3 hueShift(vec3 col, float h){",
      "  float a = h * 6.2831853; vec3 k = vec3(0.57735027); float c = cos(a);",
      "  return col * c + cross(k, col) * sin(a) + k * dot(k, col) * (1.0 - c);",
      "}",
      "void main(){",
      "  vec2 uv = vUv;",
      /* グリッチスライス: 行単位の横ずれ */
      "  if (uGlitch > 0.003) {",
      "    float row = floor(uv.y * 30.0);",
      "    float g = hash21(vec2(row, floor(uTime * 17.0)));",
      "    float on = step(1.0 - uGlitch * 0.38, g);",
      "    uv.x += on * (hash21(vec2(row * 3.7, floor(uTime * 17.0))) - 0.5) * 0.11 * uGlitch;",
      "    float block = step(0.93, hash21(vec2(floor(uv.y * 7.0), floor(uTime * 9.0))));",
      "    uv.x += block * (hash21(vec2(floor(uTime * 9.0), 4.2)) - 0.5) * 0.05 * uGlitch;",
      "  }",
      /* 万華鏡ミラー（1=左右, 2=上下左右） */
      "  if (uMirror > 0.5 && uMirror < 2.5) uv.x = 0.5 + abs(uv.x - 0.5);",
      "  if (uMirror > 1.5 && uMirror < 2.5) uv.y = 0.5 + abs(uv.y - 0.5);",
      "  if (uMirror > 2.5) { vec2 mp = uv - 0.5; mp = vec2(mp.x + mp.y, mp.x - mp.y) * 0.7071;",
      "    mp = vec2(abs(mp.x), mp.y); uv = 0.5 + vec2(mp.x + mp.y, mp.x - mp.y) * 0.7071; }",
      /* ワープトンネル: 中心まわりのねじれ（半径で減衰） */
      "  if (abs(uWarp) > 0.003) {",
      "    vec2 wp = (uv - 0.5) * vec2(uAspect, 1.0);",
      "    float wr = length(wp);",
      "    float wa = uWarp * (0.85 - wr) * 1.15 + sin(uTime * 1.7) * uWarp * 0.10;",
      "    float wc = cos(wa), ws = sin(wa);",
      "    wp = mat2(wc, -ws, ws, wc) * wp;",
      "    uv = 0.5 + wp / vec2(uAspect, 1.0);",
      "  }",
      "  vec2 d = uv - 0.5;",
      "  float r2 = dot(d, d);",
      /* レンズ歪み */
      "  if (abs(uLens) > 0.003) { uv = 0.5 + d * (1.0 + uLens * (r2 - 0.16)); d = uv - 0.5; r2 = dot(d, d); }",
      /* ピクセル化 */
      "  if (uPixel > 1.0) {",
      "    vec2 grid = vec2(max(8.0, uPixel * uAspect), uPixel);",
      "    uv = (floor(uv * grid) + 0.5) / grid;",
      "    d = uv - 0.5; r2 = dot(d, d);",
      "  }",
      "  uv = clamp(uv, 0.001, 0.999);",
      "  vec2 off = d * uAberr * (1.0 + r2 * 6.0);",
      "  vec3 col;",
      /* 放射ブラー風（中心へ向かう4タップ）＋色収差 */
      "  if (uRadial > 0.003) {",
      "    col = vec3(0.0);",
      "    for (int i = 0; i < 4; i++) {",
      "      float fi = float(i);",
      "      col += texture2D(tDiffuse, clamp(uv - d * (uRadial * 0.055 * fi / 3.0), 0.001, 0.999)).rgb;",
      "    }",
      "    col *= 0.25;",
      "    col.r = mix(col.r, texture2D(tDiffuse, clamp(uv + off, 0.001, 0.999)).r, 0.65);",
      "    col.b = mix(col.b, texture2D(tDiffuse, clamp(uv - off, 0.001, 0.999)).b, 0.65);",
      "  } else {",
      "    col.r = texture2D(tDiffuse, clamp(uv + off, 0.001, 0.999)).r;",
      "    col.g = texture2D(tDiffuse, uv).g;",
      "    col.b = texture2D(tDiffuse, clamp(uv - off, 0.001, 0.999)).b;",
      "  }",
      /* エコートレイル: ディレイ反復に合わせた残像ゴースト */
      "  if (uEcho > 0.003) {",
      "    vec2 eoff = vec2(0.016, -0.010) * (0.7 + 0.3 * sin(uTime * 2.3));",
      "    vec3 g1 = texture2D(tDiffuse, clamp(uv + eoff, 0.001, 0.999)).rgb;",
      "    vec3 g2 = texture2D(tDiffuse, clamp(uv - eoff * 1.7, 0.001, 0.999)).rgb;",
      "    vec3 g3 = texture2D(tDiffuse, clamp(uv + eoff * vec2(-1.4, 1.8), 0.001, 0.999)).rgb;",
      "    col = col * (1.0 - uEcho * 0.30) + (g1 * 0.55 + g2 * 0.30 + g3 * 0.22) * uEcho * 0.42;",
      "  }",
      /* カラーグレード: 色相回転＋ティント＋彩度＋コントラスト */
      "  if (abs(uHue) > 0.0005) col = hueShift(col, uHue);",
      "  col *= mix(vec3(1.0), uTint, clamp(uTintAmt, 0.0, 1.0));",
      "  float lum = dot(col, vec3(0.299, 0.587, 0.114));",
      "  col = mix(vec3(lum), col, uSat);",
      "  col = (col - 0.5) * uContrast + 0.5;",
      /* ポスタライズ（階調を落とす。トゥーン風はこれ＋輪郭の締め） */
      "  if (uPoster > 0.5) {",
      "    float lv = max(2.0, uPoster);",
      "    col = floor(clamp(col, 0.0, 1.0) * (lv - 1.0) + 0.5) / (lv - 1.0);",
      "  }",
      /* デュオトーン: 深紫→マゼンタ→黄の2〜3色グラデーション */
      "  if (uDuo > 0.003) {",
      "    float dl = clamp(dot(col, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);",
      "    vec3 duo = mix(vec3(0.07, 0.02, 0.20), vec3(0.85, 0.16, 0.52), smoothstep(0.0, 0.55, dl));",
      "    duo = mix(duo, vec3(1.0, 0.85, 0.30), smoothstep(0.55, 1.0, dl));",
      "    col = mix(col, duo, clamp(uDuo, 0.0, 1.0));",
      "  }",
      /* サーマル風: 青→紫→ピンク→橙→黄の温度ランプ */
      "  if (uThermal > 0.003) {",
      "    float tl = clamp(dot(col, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);",
      "    vec3 th = mix(vec3(0.02, 0.08, 0.42), vec3(0.42, 0.10, 0.72), smoothstep(0.0, 0.34, tl));",
      "    th = mix(th, vec3(0.95, 0.22, 0.55), smoothstep(0.34, 0.62, tl));",
      "    th = mix(th, vec3(1.0, 0.55, 0.12), smoothstep(0.62, 0.85, tl));",
      "    th = mix(th, vec3(1.0, 0.92, 0.45), smoothstep(0.85, 1.0, tl));",
      "    col = mix(col, th, clamp(uThermal, 0.0, 1.0));",
      "  }",
      /* ハーフトーン: 明るさでドットの大きさが変わる印刷風 */
      "  if (uHalftone > 0.003) {",
      "    float hl = clamp(dot(col, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);",
      "    vec2 hp = (vUv * vec2(uAspect, 1.0)) * 64.0;",
      "    float ca = 0.7853981; float cs = cos(ca), sn = sin(ca);",
      "    hp = mat2(cs, -sn, sn, cs) * hp;",
      "    vec2 cell = fract(hp) - 0.5;",
      "    float dotR = sqrt(hl) * 0.62;",
      "    float dotM = 1.0 - smoothstep(dotR - 0.14, dotR, length(cell));",
      "    vec3 ht = col * (0.35 + dotM * 1.05);",
      "    col = mix(col, ht, clamp(uHalftone, 0.0, 1.0));",
      "  }",
      /* ビネット＋下部の締め（白飛びを戻さない） */
      "  col *= 1.0 - r2 * uVig;",
      "  col *= mix(0.82, 1.0, smoothstep(0.0, 0.42, vUv.y));",
      /* スピードライン（放射状ストリーク、控えめな加算） */
      "  if (uSpeed > 0.003) {",
      "    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);",
      "    float r = length(p);",
      "    float ang = atan(p.y, p.x);",
      "    float lines = pow(0.5 + 0.5 * sin(ang * 84.0 + sin(ang * 7.0 + uTime * 2.2) * 2.4), 9.0);",
      "    float mask = smoothstep(0.22, 0.72, r) * (1.0 - smoothstep(0.85, 1.25, r));",
      "    col += vec3(0.85, 0.92, 1.0) * lines * mask * uSpeed * 0.10;",
      "    col *= 1.0 - mask * uSpeed * 0.05;",
      "  }",
      /* フィルムグレイン */
      "  if (uGrain > 0.001) {",
      "    float n = hash21(vUv * vec2(1600.0, 900.0) + fract(uTime * 1.37) * 91.7) - 0.5;",
      "    col += n * uGrain * (1.0 - lum * 0.45);",
      "  }",
      /* レターボックス */
      "  if (uLetter > 0.001) {",
      "    float barB = 1.0 - smoothstep(uLetter - 0.018, uLetter + 0.004, vUv.y);",
      "    float barT = smoothstep(1.0 - uLetter - 0.004, 1.0 - uLetter + 0.018, vUv.y);",
      "    col *= 1.0 - clamp(barB + barT, 0.0, 1.0);",
      "  }",
      "  col *= uDim;",
      "  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);",
      "}"
    ].join("\n")
  });
  composer.addPass(finalPass);
} catch (e) { composer = null; }

/* 品質レベル：解像度上限とブルームをフレーム時間で自動調整 */
/* 処理落ち時は音とリズムを守るため、解像度→ブルーム→影→
   ポスト処理の順に描画負荷を落とす（最下段は直接描画） */
var QUALITY = [
  { dpr: 1.5, bloom: 0.20, shadow: true, post: true },
  { dpr: 1.35, bloom: 0.19, shadow: true, post: true },
  { dpr: 1.15, bloom: 0.17, shadow: true, post: true },
  { dpr: 1.0, bloom: 0.14, shadow: true, post: true },
  { dpr: 0.85, bloom: 0, shadow: false, post: true },
  { dpr: 0.7, bloom: 0, shadow: false, post: false }
];
var qualityLevel = 3, frameEMA = 16, qualityTimer = 0, qualityUpTimer = 0;
var W = 0, H = 0;
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  var dpr = Math.min(window.devicePixelRatio || 1, QUALITY[qualityLevel].dpr);
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H);
  camera.aspect = W / Math.max(1, H);
  camera.updateProjectionMatrix();
  if (composer) {
    composer.setPixelRatio(dpr);
    composer.setSize(W, H);
    bloomPass.strength = QUALITY[qualityLevel].bloom;
  }
  if (finalPass) finalPass.uniforms.uAspect.value = W / Math.max(1, H);
  if (typeof keyLight !== "undefined") keyLight.castShadow = QUALITY[qualityLevel].shadow;
}
window.addEventListener("resize", resize);

/* ================================================================
   配色：セクションごとに深い宝石色の背景グラデーション。
   前景は高彩度で分離し、白に寄せない（白飛び対策の核）。
   bg = 地平側 / bgTop = 天頂側 / ground = 床
   ================================================================ */
var PALETTES = [
  { bg: 0x2a1052, bgTop: 0x0d0424, ground: 0x1d0b3d, glow: 0xff5da2,
    colors: [0xff2e88, 0xffc400, 0x00d9a5, 0x29b6ff, 0x7c4dff, 0xff6d2e] },
  { bg: 0x3c1254, bgTop: 0x18052a, ground: 0x280b3e, glow: 0xff5da2,
    colors: [0xff2e88, 0xff9500, 0x00c896, 0x2196ff, 0x8b3dff, 0xff4757] },
  { bg: 0x0d3d38, bgTop: 0x03201d, ground: 0x082b27, glow: 0x2ee6a8,
    colors: [0xff3d7f, 0xffb300, 0x00b37e, 0x1e90ff, 0x7c4dff, 0xff6d2e] },
  { bg: 0x3d1229, bgTop: 0x190512, ground: 0x2b0b1e, glow: 0xff8a5c,
    colors: [0xff4d8d, 0xffc93d, 0x2ee6c0, 0x4dc9ff, 0x9d6bff, 0xff7b2e] },
  { bg: 0x122f66, bgTop: 0x04102a, ground: 0x0a2149, glow: 0x4dc9ff,
    colors: [0xff2e88, 0xffc400, 0x00c896, 0x1e90ff, 0x7048e8, 0xff6d2e] },
  { bg: 0x1a2158, bgTop: 0x05081f, ground: 0x121842, glow: 0x7b5dff,
    colors: [0xff2e88, 0xffd93d, 0x2ee6c8, 0x29b6ff, 0x9d7bff, 0xff8a2e] }
];
function palColor(p, i) {
  var c = new THREE.Color(PALETTES[p].colors[((i % 6) + 6) % 6]);
  c.offsetHSL(0, 0.10, -0.03);
  return c;
}

/* 質感マテリアル（キャンディ／マット／クローム／ガラス／発光） */
var matCache = {};
function mat(p, i, type) {
  var key = p + ":" + i + ":" + type;
  if (matCache[key]) return matCache[key];
  var c = palColor(p, i), m;
  if (type === "matte") {
    m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.66, metalness: 0.0, envMapIntensity: 0.26 });
  } else if (type === "chrome") {
    m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.14, metalness: 1.0, envMapIntensity: 0.88 });
  } else if (type === "glass") {
    m = new THREE.MeshPhysicalMaterial({
      color: c.clone().lerp(new THREE.Color(0xffffff), 0.18),
      roughness: 0.08, metalness: 0.0, transparent: true, opacity: 0.30,
      clearcoat: 1, clearcoatRoughness: 0.10, envMapIntensity: 0.85, depthWrite: false
    });
  } else if (type === "glow") {
    m = new THREE.MeshStandardMaterial({
      color: c.clone().multiplyScalar(0.30), emissive: c, emissiveIntensity: 1.05, roughness: 0.4
    });
  } else if (type === "candyFlat") {
    m = new THREE.MeshPhysicalMaterial({
      color: c, roughness: 0.22, metalness: 0.0, clearcoat: 0.85, clearcoatRoughness: 0.16,
      envMapIntensity: 0.34, flatShading: true
    });
  } else { /* candy */
    m = new THREE.MeshPhysicalMaterial({
      color: c, roughness: 0.23, metalness: 0.0, clearcoat: 0.85, clearcoatRoughness: 0.14,
      envMapIntensity: 0.34
    });
  }
  matCache[key] = m;
  return m;
}
/* インスタンス用（instanceColor で色付けする白ベース） */
var instMatCache = {};
function instMat(type) {
  if (instMatCache[type]) return instMatCache[type];
  var m;
  if (type === "matte") m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.66, envMapIntensity: 0.26 });
  else if (type === "chrome") m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.14, metalness: 1.0, envMapIntensity: 0.88 });
  else if (type === "glow") m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 1.05, 1.05) });
  else if (type === "ghost") m = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.16,
    depthWrite: false, blending: THREE.AdditiveBlending
  });
  else m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.23, clearcoat: 0.85, clearcoatRoughness: 0.14, envMapIntensity: 0.34
  });
  instMatCache[type] = m;
  return m;
}

/* 共有ジオメトリ */
function rbox(w, h, d, r) {
  return new THREE.RoundedBoxGeometry(w, h, d, 3, r == null ? Math.min(w, h, d) * 0.22 : r);
}
var GEO = {
  sphere: new THREE.SphereGeometry(1, 28, 20),
  sphereLo: new THREE.SphereGeometry(1, 18, 13),
  cube: rbox(1, 1, 1, 0.16),
  tile: rbox(0.94, 0.5, 0.94, 0.14),
  octa: new THREE.OctahedronGeometry(1, 0),
  tetra: new THREE.TetrahedronGeometry(1, 0),
  ico: new THREE.IcosahedronGeometry(1, 0),
  cone: new THREE.ConeGeometry(0.42, 1.5, 20),
  pyramid: new THREE.CylinderGeometry(0.02, 0.62, 1.6, 4),
  capsule: new THREE.CapsuleGeometry(0.32, 0.8, 6, 14),
  torus: new THREE.TorusGeometry(1, 0.30, 18, 56),
  ringThin: new THREE.TorusGeometry(1, 0.045, 10, 64),
  disc: new THREE.CircleGeometry(1, 48)
};
function extrudeShape(shape, depth) {
  var g = new THREE.ExtrudeGeometry(shape, {
    depth: depth, bevelEnabled: true, bevelThickness: 0.10, bevelSize: 0.09,
    bevelSegments: 3, curveSegments: 24
  });
  g.center();
  return g;
}
(function buildShapeGeos() {
  var star = new THREE.Shape();
  for (var i = 0; i < 10; i++) {
    var r = i % 2 === 0 ? 1 : 0.48, a = (i / 10) * TAU - Math.PI / 2;
    var x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) star.moveTo(x, y); else star.lineTo(x, y);
  }
  star.closePath();
  GEO.star = extrudeShape(star, 0.42);
  var heart = new THREE.Shape();
  heart.moveTo(0, -0.85);
  heart.bezierCurveTo(-1.15, -0.05, -0.72, 0.95, 0, 0.42);
  heart.bezierCurveTo(0.72, 0.95, 1.15, -0.05, 0, -0.85);
  GEO.heart = extrudeShape(heart, 0.42);
})();

/* ソフトな丸スプライト（塵・発光背景） */
function radialTexture() {
  var c = document.createElement("canvas"); c.width = c.height = 128;
  var g = c.getContext("2d");
  var grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
var softTex = radialTexture();

/* ---------- 配置ヘルパー ---------- */
function addMesh(parent, geo, p, ci, type, x, y, z, s) {
  var m = new THREE.Mesh(geo, mat(p, ci, type || "candy"));
  m.position.set(x || 0, y || 0, z || 0);
  if (s != null) m.scale.setScalar(s);
  m.castShadow = true; m.receiveShadow = false;
  parent.add(m);
  return m;
}
function addGround(parent, p, y, radius) {
  var g = new THREE.Mesh(GEO.disc, new THREE.MeshPhysicalMaterial({
    color: PALETTES[p].ground, roughness: 0.62, clearcoat: 0.18,
    clearcoatRoughness: 0.45, envMapIntensity: 0.18
  }));
  g.rotation.x = -Math.PI / 2;
  g.position.y = y;
  g.scale.setScalar(radius || 11);
  g.receiveShadow = true;
  parent.add(g);
  var R = radius || 11;
  var rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.985, 0.045, 8, 96), mat(p, 3, "glow"));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = y + 0.02;
  parent.add(rim);
  /* 床の同心リング（奥行きとデザインの線） */
  for (var ri = 0; ri < 3; ri++) {
    var fr = new THREE.Mesh(
      new THREE.TorusGeometry(R * (0.34 + ri * 0.21), 0.022, 6, 80),
      new THREE.MeshBasicMaterial({
        color: palColor(p, ri + 1), transparent: true,
        opacity: 0.24 - ri * 0.06, depthWrite: false
      }));
    fr.rotation.x = Math.PI / 2;
    fr.position.y = y + 0.015 + ri * 0.004;
    parent.add(fr);
  }
  return g;
}
/* 接触影（柔らかい丸影）：接地感を補強する。実影と重ねて使う */
var blobMatCache = {};
function blobMaterial(opacity) {
  var key = opacity.toFixed(2);
  if (!blobMatCache[key]) {
    blobMatCache[key] = new THREE.MeshBasicMaterial({
      map: softTex, color: 0x000000, transparent: true,
      opacity: opacity, depthWrite: false
    });
  }
  return blobMatCache[key];
}
function addBlobShadow(parent, r, opacity) {
  var m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blobMaterial(opacity));
  m.rotation.x = -Math.PI / 2;
  m.scale.setScalar(r);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}
/* インスタンシング：色は作成時に、行列は毎フレーム set() で */
function makeInst(parent, geo, type, count, p, colorFn, shadow) {
  var mesh = new THREE.InstancedMesh(geo, instMat(type), count);
  mesh.castShadow = shadow !== false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  var dummy = new THREE.Object3D();
  dummy.rotation.order = "YXZ";
  for (var i = 0; i < count; i++) {
    mesh.setColorAt(i, palColor(p, colorFn ? colorFn(i) : i));
    dummy.position.set(0, -100, 0); dummy.scale.setScalar(0.001);
    dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  parent.add(mesh);
  return {
    mesh: mesh, dummy: dummy, count: count,
    set: function (i, x, y, z, rx, ry, rz, sx, sy, sz) {
      var d = dummy;
      d.position.set(x, y, z);
      d.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sy == null) d.scale.setScalar(sx == null ? 1 : sx);
      else d.scale.set(sx, sy, sz == null ? sx : sz);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    },
    done: function () { mesh.instanceMatrix.needsUpdate = true; }
  };
}

/* 背景レイヤー：深いグラデーションドーム＋遠景リング＋発光＋塵。
   前景／中景／背景の分離を作り、縦画面の上部余白も絵にする。 */
var skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(72, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(PALETTES[0].bgTop) },
      uHorizon: { value: new THREE.Color(PALETTES[0].bg) },
      uGlow: { value: new THREE.Color(PALETTES[0].glow) },
      uGlowAmt: { value: 0.35 }
    },
    vertexShader: [
      "varying vec3 vPos;",
      "void main(){ vPos = position;",
      "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
    ].join("\n"),
    fragmentShader: [
      "uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGlow; uniform float uGlowAmt;",
      "varying vec3 vPos;",
      "void main(){",
      "  float h = normalize(vPos).y;",
      "  vec3 col = mix(uHorizon, uTop, smoothstep(-0.08, 0.62, h));",
      "  col = mix(col, uTop * 0.55, smoothstep(-0.15, -0.75, h));",
      "  float band = exp(-abs(h - 0.02) * 5.5);",
      "  col += uGlow * band * uGlowAmt * 0.34;",
      "  gl_FragColor = vec4(col, 1.0);",
      "}"
    ].join("\n")
  })
);
skyDome.frustumCulled = false;
skyDome.renderOrder = -10;
scene3.add(skyDome);

var backdrop = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 26),
  new THREE.MeshBasicMaterial({ map: softTex, transparent: true, opacity: 0.15, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })
);
backdrop.position.set(0, 0.5, -19);
scene3.add(backdrop);

/* 遠景の大きな薄リング（ゆっくり回る背景の記号） */
var farRings = [];
(function buildFarRings() {
  var defs = [
    { r: 9.5, x: -6.5, y: 4.6, z: -21, o: 0.22, sp: 0.05 },
    { r: 6.8, x: 7.6, y: 5.8, z: -19, o: 0.18, sp: -0.07 },
    { r: 13.5, x: 1.5, y: -3.5, z: -24, o: 0.13, sp: 0.03 }
  ];
  for (var i = 0; i < defs.length; i++) {
    var d = defs[i];
    var m = new THREE.Mesh(
      new THREE.TorusGeometry(d.r, 0.055, 8, 96),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: d.o, depthWrite: false, fog: false })
    );
    m.position.set(d.x, d.y, d.z);
    m.frustumCulled = false;
    m.renderOrder = -5;
    scene3.add(m);
    farRings.push({ mesh: m, sp: d.sp, phase: i * 2.1 });
  }
})();
var dust = (function () {
  var n = 260, pos = new Float32Array(n * 3);
  for (var i = 0; i < n; i++) {
    pos[i * 3] = (hash(i * 3.1) * 2 - 1) * 11;
    pos[i * 3 + 1] = (hash(i * 5.7) * 2 - 1) * 6.5;
    pos[i * 3 + 2] = -13 + hash(i * 7.9) * 14;
  }
  var g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  var pts = new THREE.Points(g, new THREE.PointsMaterial({
    size: 0.10, map: softTex, transparent: true, opacity: 0.30,
    depthWrite: false, blending: THREE.AdditiveBlending, color: 0xcfe4ff
  }));
  pts.frustumCulled = false;
  scene3.add(pts);
  return pts;
})();

/* カメラ設定（位置・注視点・ロール・FOV） */
var camTarget = new THREE.Vector3();
var baseCamRoll = 0; /* シーン側が指定したロール（カメラ設定の上乗せ用に保持） */
function setCam(px, py, pz, lx, ly, lz, roll, fov) {
  baseCamRoll = roll || 0;
  camera.position.set(px, py, pz);
  /* 縦画面では注視点を少し下げ、主役を画面中央〜やや上に置く
     （上部が空の余白にならないように）。トンネル系（lz が深い）は除く。 */
  var yOff = (lz || 0) > -2 ? (camera.aspect < 0.8 ? -0.62 : camera.aspect < 1.15 ? -0.3 : 0) : 0;
  camTarget.set(lx || 0, (ly || 0) + yOff, lz || 0);
  camera.lookAt(camTarget);
  if (roll) camera.rotateZ(roll);
  var f = fov || 55;
  if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
}
/* 縦画面では少し引く */
function fitDist(d) { return d * (camera.aspect < 0.8 ? 1.17 : camera.aspect < 1.15 ? 1.08 : 1); }

/* ================================================================
   カメラ設定バリエーション（各シーン4種）
   シーン側の基準カメラに対して、アングル（az=注視点まわりの回り込み、
   el=高さ、lat=横オフセット）・距離・ロール・FOV・注視点ずらし・
   ゆっくりしたドリフト／スウェイ・拍パンチを上乗せする。
   同じシーンが再登場するたびに前回と違う設定を選び、ミラー反転・
   配色／ライティングの色相ずらし・全体エフェクトも変えることで、
   ループ2周目以降も別シーンのように感じさせる。
   ================================================================ */
function camP(n, az, el, dist, roll, fov, ex) {
  var o = { n: n, az: az, el: el, dist: dist, roll: roll, fov: fov,
            lx: 0, ly: 0, lat: 0, drift: 0.10, sway: 0.14, punch: 0.035 };
  if (ex) for (var k in ex) o[k] = ex[k];
  return o;
}
var CAM_SETUPS = [
  /* 0 リングトンネル */
  [camP("ワイド突入", 0, 0.3, 1.14, 0, 6, { drift: 0.06 }),
   camP("中心寄り", 0.05, -0.2, 0.72, 0.06, -8, { punch: 0.06 }),
   camP("斜めすり抜け", 0.10, 0.95, 0.92, 0.14, 2, { lat: 1.35, ly: -0.2 }),
   camP("ロール螺旋", -0.08, -0.7, 0.98, -0.44, 4, { lat: -0.9, drift: 0.20 })],
  /* 1 ポップタイル */
  [camP("俯瞰ワイド", 0.55, 3.1, 1.16, 0, -3, { ly: -0.4 }),
   camP("低アングル寄り", -0.72, -2.3, 0.70, 0.05, 3, { ly: 0.35, punch: 0.05 }),
   camP("横トラック", 1.18, 0.4, 0.94, -0.04, 0, { drift: 0.34 }),
   camP("真上トップ", -0.30, 5.2, 0.88, 0.10, -7, { ly: -0.6, drift: 0.16 })],
  /* 2 キューブフィールド */
  [camP("ワイド飛行", 0, 0.4, 1.12, 0, 5, { drift: 0.07 }),
   camP("寄りすれ違い", 0.06, -0.3, 0.70, -0.08, -6, { lat: -0.85, punch: 0.06 }),
   camP("低空見上げ", -0.05, -1.9, 0.95, 0.10, 3, { lat: 0.95, ly: 0.65 }),
   camP("ロール横断", 0.04, 0.8, 0.90, 0.36, 4, { lat: -1.45, drift: 0.20 })],
  /* 3 スターバースト */
  [camP("正面ワイド", 0.15, 0.6, 1.14, 0, -2),
   camP("爆心寄り", -0.35, -0.4, 0.60, 0.08, -5, { punch: 0.07 }),
   camP("オービット", 1.05, 1.6, 0.92, -0.05, 0, { drift: 0.42 }),
   camP("ダッチロー", -0.85, -2.5, 0.85, 0.30, 4, { ly: 0.7 })],
  /* 4 ボクセルウェーブ */
  [camP("横トラック", 1.10, 0.2, 0.96, 0, 0, { drift: 0.36 }),
   camP("俯瞰ワイド", -0.50, 3.3, 1.15, 0.04, -4, { ly: -0.5 }),
   camP("柱間ロー寄り", 0.65, -2.4, 0.68, -0.06, 4, { ly: 0.4, punch: 0.05 }),
   camP("真上トップ", 0.25, 5.4, 0.90, -0.12, -7, { ly: -0.7, drift: 0.15 })],
  /* 5 正多面体 */
  [camP("正面ワイド", 0.10, 0.5, 1.15, 0, -3),
   camP("クローズ寄り", -0.45, -0.5, 0.58, 0.06, -6, { punch: 0.05 }),
   camP("オービット俯瞰", 1.15, 2.6, 0.95, -0.04, 0, { drift: 0.40, ly: -0.3 }),
   camP("ロー見上げ", -0.80, -2.7, 0.88, 0.16, 5, { ly: 0.75 })],
  /* 6 フリップモザイク */
  [camP("正面ワイド", 0, 0.3, 1.14, 0, -3),
   camP("斜めパース", 0.88, 1.1, 0.92, -0.06, 0, { drift: 0.20 }),
   camP("タイル寄り", -0.30, -0.8, 0.60, 0.10, -5, { lx: 0.7, punch: 0.05 }),
   camP("ダッチ俯瞰", -0.62, 2.9, 0.98, -0.28, 2, { ly: -0.4 })],
  /* 7 ヘリックス */
  [camP("正面ワイド", 0.12, 0.4, 1.16, 0, -2),
   camP("らせん寄り", -0.55, -1.2, 0.64, 0.12, -4, { ly: 0.5, punch: 0.05 }),
   camP("オービット上昇", 1.20, 1.8, 0.94, -0.05, 0, { drift: 0.44 }),
   camP("見下ろし", -0.70, 3.8, 0.96, 0.20, 3, { ly: -0.7 })],
  /* 8 トーラス */
  [camP("俯瞰ワイド", 0.45, 3.2, 1.12, 0, -4, { ly: -0.4 }),
   camP("穴寄り", -0.25, -0.6, 0.60, 0.08, -5, { punch: 0.06 }),
   camP("オービット", 1.10, 0.8, 0.92, -0.06, 0, { drift: 0.42 }),
   camP("ダッチロー", -0.90, -2.6, 0.86, -0.30, 5, { ly: 0.7 })],
  /* 9 万華鏡プリズム */
  [camP("正面ワイド", 0, 0.2, 1.15, 0, -3),
   camP("中心寄り", 0.20, -0.4, 0.62, 0.14, -5, { punch: 0.06 }),
   camP("斜め傾斜", 0.78, 1.5, 0.94, -0.10, 0, { drift: 0.22 }),
   camP("ロール回転", -0.45, -1.4, 0.96, 0.46, 4, { ly: 0.4, drift: 0.30 })],
  /* 10 チェッカーフロア */
  [camP("追従ワイド", 0.30, 1.2, 1.14, 0, -2),
   camP("低アングル寄り", -0.68, -2.2, 0.68, 0.05, 4, { ly: 0.35, punch: 0.05 }),
   camP("横トラック", 1.15, 0.3, 0.94, -0.04, 0, { drift: 0.34 }),
   camP("俯瞰トップ", -0.35, 4.6, 0.95, 0.08, -6, { ly: -0.6 })],
  /* 11 オービット */
  [camP("正面ワイド", 0.10, 0.8, 1.16, 0, -3),
   camP("惑星寄り", -0.50, -0.6, 0.62, 0.06, -5, { lx: 0.6, punch: 0.05 }),
   camP("軌道俯瞰", 0.85, 3.7, 0.98, -0.05, -2, { ly: -0.5, drift: 0.30 }),
   camP("ローオービット", -1.05, -2.2, 0.90, 0.18, 4, { ly: 0.6, drift: 0.36 })],
  /* 12 シェイプレイン */
  [camP("正面ワイド", 0.15, 0.8, 1.15, 0, -2),
   camP("落下寄り", -0.55, -1.4, 0.66, 0.06, 2, { ly: 0.6, punch: 0.05 }),
   camP("横トラック", 1.12, 0.5, 0.95, -0.05, 0, { drift: 0.34 }),
   camP("俯瞰ピット", -0.40, 4.2, 1.0, 0.10, -5, { ly: -0.8 })],
  /* 13 ワープゲート */
  [camP("正面ワイド", 0, 0.3, 1.10, 0, 7, { drift: 0.06 }),
   camP("高速寄り", 0.04, -0.3, 0.72, -0.06, 11, { punch: 0.07 }),
   camP("横オフセット", 0.12, 0.9, 0.92, 0.18, 3, { lat: 1.5, ly: -0.2 }),
   camP("ロール螺旋", -0.06, -0.8, 0.96, 0.52, 5, { lat: -0.9, drift: 0.22 })],
  /* 14 ソフトモーフ */
  [camP("正面ワイド", 0.10, 0.5, 1.15, 0, -3),
   camP("質感寄り", -0.40, -0.5, 0.60, 0.05, -6, { punch: 0.06 }),
   camP("オービット", 1.08, 1.7, 0.92, -0.05, 0, { drift: 0.40 }),
   camP("ダッチロー", -0.85, -2.5, 0.87, -0.28, 5, { ly: 0.7 })],
  /* 15 ドミノラン */
  [camP("追従ワイド", 0.38, 1.0, 1.12, 0, -2),
   camP("低アングル追従", -0.62, -1.7, 0.80, 0.05, 4, { ly: 0.3, punch: 0.05 }),
   camP("横トラック", 1.05, 0.5, 0.96, -0.04, 0, { drift: 0.26 }),
   camP("俯瞰コース", -0.28, 4.6, 1.04, 0.08, -6, { ly: -0.7 })],
  /* 16 ボールピット */
  [camP("正面ワイド", 0.24, 1.3, 1.13, 0, -3),
   camP("レーン寄り", -0.48, -1.5, 0.82, 0.05, 3, { ly: 0.3, punch: 0.05 }),
   camP("横トラック", 1.02, 0.7, 0.97, -0.04, 0, { drift: 0.24 }),
   camP("俯瞰トップ", -0.30, 4.7, 1.0, 0.08, -6, { ly: -0.7 })],
  /* 17 ターゲットヒット */
  [camP("正面ワイド", 0, 0.3, 1.14, 0, -3),
   camP("中心寄り", 0.28, -0.5, 0.58, 0.08, -5, { punch: 0.07 }),
   camP("斜めパース", 0.85, 1.3, 0.94, -0.08, 0, { drift: 0.20 }),
   camP("ダッチロー", -0.70, -2.3, 0.90, 0.32, 4, { ly: 0.6 })],
  /* 18 螺旋マーブルラン */
  [camP("俯瞰ワイド", 0.40, 3.4, 1.14, 0, -4, { ly: -0.5 }),
   camP("マーブル寄り", -0.55, -1.2, 0.64, 0.08, -3, { ly: 0.4, punch: 0.06 }),
   camP("オービット下降", 1.15, 1.2, 0.94, -0.05, 0, { drift: 0.44 }),
   camP("見上げロー", -0.85, -2.8, 0.90, 0.20, 5, { ly: 0.8 })],
  /* 19 歯車クロック */
  [camP("正面ワイド", 0.10, 0.5, 1.15, 0, -3),
   camP("歯車寄り", -0.45, -0.5, 0.60, 0.06, -5, { lx: 0.6, punch: 0.05 }),
   camP("斜めパース", 0.88, 1.4, 0.94, -0.08, 0, { drift: 0.22 }),
   camP("ダッチ俯瞰", -0.62, 2.8, 0.98, -0.30, 2, { ly: -0.4 })],
  /* 20 メタボール */
  [camP("正面ワイド", 0.10, 0.5, 1.15, 0, -3),
   camP("質感寄り", -0.40, -0.5, 0.80, 0.05, -6, { punch: 0.06 }),
   camP("オービット", 1.08, 1.7, 1.0, -0.05, 0, { drift: 0.40 }),
   camP("ダッチロー", -0.85, -2.5, 0.95, -0.28, 5, { ly: 0.7 })],
  /* 21 クリスタル洞窟 */
  [camP("洞窟ワイド", 0, 0.3, 1.12, 0, 4, { drift: 0.08 }),
   camP("結晶寄り", 0.35, -0.7, 0.66, 0.08, -4, { lat: -0.8, punch: 0.05 }),
   camP("横トラック", 1.05, 0.6, 0.95, -0.05, 0, { drift: 0.34 }),
   camP("見上げロール", -0.55, -2.4, 0.92, 0.34, 5, { ly: 0.8 })],
  /* 22 ネオンシティ */
  [camP("俯瞰ワイド", 0.45, 3.6, 1.14, 0, -4, { ly: -0.6 }),
   camP("街路ロー寄り", -0.70, -2.4, 0.68, 0.05, 4, { ly: 0.4, punch: 0.05 }),
   camP("横トラック", 1.12, 0.5, 0.95, -0.04, 0, { drift: 0.36 }),
   camP("真上トップ", 0.25, 5.6, 0.92, -0.12, -7, { ly: -0.8, drift: 0.15 })],
  /* 23 コンベア色分け */
  [camP("正面ワイド", 0.20, 1.2, 1.15, 0, -3),
   camP("仕分け寄り", -0.60, -1.6, 0.68, 0.05, 3, { lx: 0.8, ly: 0.3, punch: 0.05 }),
   camP("横トラック", 1.10, 0.6, 0.95, -0.04, 0, { drift: 0.34 }),
   camP("俯瞰トップ", -0.35, 4.8, 0.98, 0.08, -6, { ly: -0.7 })],
  /* 24 トランポリンボール */
  [camP("正面ワイド", 0.15, 0.9, 1.15, 0, -2),
   camP("跳躍寄り", -0.50, -1.4, 0.64, 0.06, 2, { ly: 0.6, punch: 0.06 }),
   camP("オービット", 1.10, 1.6, 0.94, -0.05, 0, { drift: 0.40 }),
   camP("俯瞰トップ", -0.40, 4.6, 0.98, 0.10, -6, { ly: -0.8 })],
  /* 25 リボントレイル */
  [camP("正面ワイド", 0.10, 0.6, 1.16, 0, -3),
   camP("リボン寄り", -0.45, -0.6, 0.62, 0.08, -5, { punch: 0.06 }),
   camP("オービット", 1.12, 1.8, 0.94, -0.05, 0, { drift: 0.42 }),
   camP("ロール回転", -0.70, -2.2, 0.92, 0.42, 4, { ly: 0.6, drift: 0.28 })]
];

/* ================================================================
   全体エフェクトの組み合わせ（カラーグレード／ブルーム／色収差／
   ビネット／グレイン／万華鏡ミラー／ピクセル化／グリッチ／
   スピードライン／放射ブラー／色相回転／レターボックス／レンズ歪み）
   セクションごとのプールから選び、直前と同じ組み合わせは避ける。
   強さは VIZ EFF・拍・緊張・タップで変調する。
   ================================================================ */
function fxP(n, ex) {
  var o = { n: n, hue: 0, hueSpin: 0, tint: [1, 1, 1], tintAmt: 0,
            grain: 0, vig: 0.78, pixel: 0, glitch: 0, mirror: 0,
            radial: 0, lens: 0, letter: 0, speed: 0,
            poster: 0, duo: 0, thermal: 0, halftone: 0, echo: 0,
            warp: 0, freeze: 0, eq: 0,
            bloom: 1, sat: 1, aberr: 1 };
  if (ex) for (var k in ex) o[k] = ex[k];
  return o;
}
var FX_COMBOS = [
  fxP("シネマティック", { letter: 0.105, grain: 0.045, vig: 0.95, tint: [0.78, 1.04, 1.10], tintAmt: 0.35, sat: 0.96 }),
  fxP("フィルムグレイン", { grain: 0.13, vig: 0.85, tint: [1.10, 1.0, 0.82], tintAmt: 0.30, sat: 0.98 }),
  fxP("ティールグレード", { tint: [0.72, 1.06, 1.12], tintAmt: 0.46, hue: -0.02, sat: 1.04, vig: 0.72 }),
  fxP("マゼンタグレード", { tint: [1.12, 0.80, 1.08], tintAmt: 0.42, hue: 0.05, sat: 1.06 }),
  fxP("スピードライン", { speed: 0.85, radial: 0.35, vig: 0.62, aberr: 1.3 }),
  fxP("グリッチ", { glitch: 0.85, grain: 0.04, aberr: 1.6, sat: 1.06 }),
  fxP("万華鏡ミラー", { mirror: 1, hueSpin: 0.018, sat: 1.07, vig: 0.60 }),
  fxP("四面ミラー", { mirror: 2, sat: 1.08, vig: 0.55, bloom: 1.15 }),
  fxP("ピクセル", { pixel: 105, sat: 1.12, vig: 0.65 }),
  fxP("レンズ歪み", { lens: 0.42, radial: 0.22, vig: 0.92, aberr: 1.4 }),
  fxP("放射ブラー", { radial: 0.85, speed: 0.38, aberr: 1.5, vig: 0.66 }),
  fxP("色相スピン", { hueSpin: 0.045, tint: [0.92, 0.84, 1.14], tintAmt: 0.35, sat: 1.10, bloom: 1.12 }),
  fxP("ビネット集中", { vig: 1.55, letter: 0.055, tint: [0.84, 0.92, 1.14], tintAmt: 0.35, sat: 1.04 }),
  fxP("ゴールドグレード", { tint: [1.14, 1.02, 0.74], tintAmt: 0.46, grain: 0.03, vig: 0.78, sat: 1.04 }),
  fxP("クールブルー", { tint: [0.76, 0.94, 1.16], tintAmt: 0.44, hue: -0.04, vig: 0.80 }),
  fxP("収差ブースト", { aberr: 2.4, speed: 0.32, radial: 0.18, sat: 1.08, bloom: 1.18 }),
  fxP("ハーフトーン", { halftone: 0.85, sat: 1.10, grain: 0.03, vig: 0.70 }),
  fxP("デュオトーン", { duo: 0.80, vig: 0.85, grain: 0.04 }),
  fxP("サーマル", { thermal: 0.82, vig: 0.72, sat: 1.04 }),
  fxP("ポスタライズ", { poster: 5, sat: 1.10, vig: 0.68 }),
  fxP("トゥーン輪郭", { poster: 4, sat: 1.16, vig: 1.05, grain: 0.02 }),
  fxP("エコートレイル", { echo: 0.85, radial: 0.20, aberr: 1.35, vig: 0.66 }),
  fxP("ワープトンネル", { warp: 0.85, speed: 0.55, radial: 0.45, aberr: 1.5, vig: 0.80 }),
  fxP("魚眼", { lens: -0.55, radial: 0.18, vig: 1.0, aberr: 1.45 }),
  fxP("斜めミラー", { mirror: 3, hueSpin: 0.014, sat: 1.08, vig: 0.58 }),
  fxP("フリーズフレーム", { freeze: 0.85, echo: 0.45, glitch: 0.28, vig: 0.82 }),
  fxP("RGBスプリット", { aberr: 3.4, echo: 0.38, glitch: 0.22, sat: 1.12 }),
  fxP("イコライザー背景", { eq: 1, sat: 1.06, vig: 0.64, aberr: 1.15, bloom: 1.10 }),
  fxP("イコライザー背景＋エコー", { eq: 0.9, echo: 0.55, speed: 0.30, sat: 1.08, vig: 0.62 })
];
var FX_POOLS = {
  calm:   [0, 1, 2, 3, 12, 13, 14, 16, 17, 19, 21, 27],
  build:  [2, 3, 4, 9, 11, 14, 15, 1, 21, 22, 16, 28],
  riser:  [5, 10, 4, 8, 15, 11, 22, 26],
  drop:   [5, 6, 7, 8, 4, 10, 11, 15, 3, 9, 18, 20, 21, 23, 24, 26, 27, 28],
  groove: [2, 13, 16, 21, 6, 11, 3, 19, 23, 27],
  chop:   [5, 25, 21, 8, 26, 15, 17, 27],
  trap:   [0, 12, 17, 18, 1, 14, 20],
  future: [6, 7, 11, 21, 24, 3, 22, 16, 27, 28],
  silence:[0, 12]
};
function fxPoolFor(section) {
  if (section === "DROP" || section === "DROP 2" || section === "DROP 3" ||
      section === "FAKE DROP") return FX_POOLS.drop;
  if (section === "FUTURE") return FX_POOLS.future;
  if (section === "GROOVE") return FX_POOLS.groove;
  if (section === "CHOP") return FX_POOLS.chop;
  if (section === "TRAP") return FX_POOLS.trap;
  if (section === "RISER") return FX_POOLS.riser;
  if (section === "BUILD") return FX_POOLS.build;
  if (section === "SILENCE") return FX_POOLS.silence;
  return FX_POOLS.calm;
}

/* バリエーション状態 */
var lastSetupByScene = [], lastMirrorByScene = [];
for (var vs0 = 0; vs0 < CAM_SETUPS.length; vs0++) { lastSetupByScene.push(-1); lastMirrorByScene.push(0); }
var curSetupIdx = 0, curSetup = CAM_SETUPS[5][0], fromSetup = curSetup;
var setupTransT = 9, whipDir = 1;          /* タップ切替のホイップパン遷移 */
var curFxIdx = 2, curFx = FX_COMBOS[2], lastFxIdx = -1;
var fxCur = {}, fxCurTint = new THREE.Color(1, 1, 1), huePhase = 0;
var fxTintTmp = new THREE.Color(1, 1, 1);
var FX_LERP = ["hue", "hueSpin", "tintAmt", "grain", "vig", "glitch",
               "radial", "lens", "letter", "speed", "bloom", "sat", "aberr",
               "duo", "thermal", "halftone", "echo", "warp", "freeze", "eq"];
for (var fl0 = 0; fl0 < FX_LERP.length; fl0++) fxCur[FX_LERP[fl0]] = curFx[FX_LERP[fl0]];
var curMirror = 1, curHueShift = 0, curKeyI = 1.42, curHemiI = 0.17;
var curSceneIdxState = 5, curSectionState = "INTRO";
var accentT = 9;                            /* タップ直後のエフェクト跳ね */
var camFxEl = document.getElementById("camFx");/* テスト用: ?cam=N / ?fx=N / ?mirror=1 で固定（通常表示には影響なし） */
var forceCamIdx = -1, forceFxIdx = -1, forceMirror = 0;
try {
  var mCam = /[?&]cam=(\d+)/.exec(window.location.search || "");
  if (mCam) forceCamIdx = parseInt(mCam[1], 10);
  var mFx = /[?&]fx=(\d+)/.exec(window.location.search || "");
  if (mFx) forceFxIdx = parseInt(mFx[1], 10);
  if (/[?&]mirror=1/.test(window.location.search || "")) forceMirror = -1;
} catch (e) { /* noop */ }

function pickDifferent(count, last) {
  if (count <= 1) return 0;
  var i;
  do { i = (Math.random() * count) | 0; } while (i === last);
  return i;
}
var AUDIO_FX_LABEL = {
  "INTRO": "フィルター開", "BUILD": "ディレイ", "RISER": "フィルタースイープ",
  "SILENCE": "テープストップ", "DROP": "ディレイ＋リバーブ",
  "BREAKDOWN": "リバーブ", "GROOVE": "ハウス＋コーラス",
  "FAKE DROP": "テープストップ", "DROP 2": "フェイザー",
  "CHOP": "スタッター＋チョップ", "TRAP": "808＋ハットロール",
  "DROP 3": "ワブル＋歪み", "FUTURE": "サイドチェイン", "OUTRO": "リバーブ"
};
function updateCamFxHud() {
  camFxEl.textContent = "CAM " + curSetup.n + " · FX " + curFx.n
    + (curMirror < 0 ? " · ミラー" : "")
    + " · ♪ " + (AUDIO_FX_LABEL[curSectionState] || "エフェクト");
}
function chooseFx(section) {
  var pool = fxPoolFor(section).filter(function (i) {
    return !(reduced && (FX_COMBOS[i].mirror > 0 || FX_COMBOS[i].glitch > 0.5 ||
      FX_COMBOS[i].pixel > 0 || FX_COMBOS[i].warp > 0.3 || FX_COMBOS[i].freeze > 0));
  });
  if (!pool.length) pool = FX_POOLS.calm;
  var idx;
  if (forceFxIdx >= 0) idx = forceFxIdx % FX_COMBOS.length;
  else {
    var cand = pool.filter(function (i) { return i !== lastFxIdx; });
    idx = cand[(Math.random() * cand.length) | 0];
  }
  curFxIdx = idx; curFx = FX_COMBOS[idx]; lastFxIdx = idx;
}
/* シーン登場ごとに、前回と違うカメラ設定＋ミラー／色味／FXを選ぶ */
function chooseVariation(sceneIdx, section) {
  var setups = CAM_SETUPS[sceneIdx] || CAM_SETUPS[0];
  curSetupIdx = forceCamIdx >= 0
    ? forceCamIdx % setups.length
    : pickDifferent(setups.length, lastSetupByScene[sceneIdx]);
  lastSetupByScene[sceneIdx] = curSetupIdx;
  curSetup = setups[curSetupIdx];
  fromSetup = curSetup;
  setupTransT = 9;
  if (forceMirror) curMirror = forceMirror;
  else if (lastMirrorByScene[sceneIdx] === 0) curMirror = 1;
  else curMirror = Math.random() < 0.75 ? -lastMirrorByScene[sceneIdx] : lastMirrorByScene[sceneIdx];
  lastMirrorByScene[sceneIdx] = curMirror;
  curHueShift = (Math.random() - 0.5) * 0.09;
  curKeyI = 1.30 + Math.random() * 0.28;
  curHemiI = 0.14 + Math.random() * 0.08;
  chooseFx(section);
  updateCamFxHud();
}
/* タップ: 現在シーン内で別カメラへホイップパン切替＋FXも組み替える */
function switchCameraTap() {
  if (!started) return;
  var setups = CAM_SETUPS[curSceneIdxState] || CAM_SETUPS[0];
  var next = pickDifferent(setups.length, curSetupIdx);
  fromSetup = curSetup;
  curSetupIdx = next;
  curSetup = setups[next];
  lastSetupByScene[curSceneIdxState] = next;
  whipDir = (curSetup.az - fromSetup.az) >= 0 ? 1 : -1;
  if (Math.abs(curSetup.az - fromSetup.az) < 0.08) whipDir = Math.random() < 0.5 ? -1 : 1;
  setupTransT = 0;
  accentT = 0;
  chooseFx(curSectionState);
  updateCamFxHud();
  needsRender = true;
}
/* 現在のカメラ設定（遷移中は補間＋ホイップの振り）を基準カメラへ適用 */
var SETUP_FIELDS = ["az", "el", "dist", "roll", "fov", "lx", "ly", "lat", "drift", "sway", "punch"];
function applyCameraSetup(s) {
  var eff = {}, i, f;
  var transP = clamp(setupTransT / 0.34, 0, 1);
  var whip = (setupTransT < 0.34 && !reduced) ? Math.sin(transP * Math.PI) : 0;
  var e = easeOut(transP);
  for (i = 0; i < SETUP_FIELDS.length; i++) {
    f = SETUP_FIELDS[i];
    eff[f] = lerp(fromSetup[f], curSetup[f], e);
  }
  var phase = curSetupIdx * 1.93 + curSceneIdxState * 0.71;
  var azEff = eff.az + eff.drift * Math.sin(s.t * 0.45 + phase) * s.amp
    + whip * 0.38 * whipDir;
  var elEff = eff.el + eff.sway * Math.sin(s.t * 0.8 + phase * 2.1) * s.amp;
  var distEff = eff.dist * (1 - s.pulse * eff.punch * s.pop);
  var target = camTarget.clone();
  target.x += eff.lx; target.y += eff.ly;
  var off = camera.position.clone().sub(camTarget);
  var cosA = Math.cos(azEff), sinA = Math.sin(azEff);
  var ox = off.x * cosA + off.z * sinA;
  var oz = -off.x * sinA + off.z * cosA;
  off.set(ox, off.y, oz).multiplyScalar(distEff);
  off.y += elEff;
  if (eff.lat) {
    var px = -off.z, pz = off.x;
    var pl = Math.hypot(px, pz) || 1;
    off.x += (px / pl) * eff.lat;
    off.z += (pz / pl) * eff.lat;
  }
  camera.position.copy(target).add(off);
  camTarget.copy(target);
  camera.lookAt(camTarget);
  var rollEff = baseCamRoll + eff.roll
    + Math.sin(s.t * 0.6 + phase) * 0.02 * s.amp
    + whip * 0.16 * whipDir;
  if (rollEff) camera.rotateZ(rollEff);
  var fovEff = clamp(camera.fov + eff.fov + whip * 11, 34, 92);
  if (Math.abs(camera.fov - fovEff) > 0.01) {
    camera.fov = fovEff;
    camera.updateProjectionMatrix();
  }
}

/* ================================================================
   シーン群（全26種・すべて3D）
   各シーン: { name, palette, group, update(s) }
   s = { t, sceneT, beatPhase, beatInScene, pulse, amp, pop }
   amp: カメラ振幅（VIZ EFF連動） / pop: 拍ポップ量（VIZ EFF連動）
   ================================================================ */
var SCENES = [];
/* シーンは必要になる直前に生成する（起動を速くし、初回表示を軽くする）。
   次のシーンは現在のシーン再生中に先行生成するので切替で止まらない。 */
function defScene(name, palette, build) {
  SCENES.push({ name: name, palette: palette, build: build, group: null, update: null });
}
function ensureScene(i) {
  var sc = SCENES[i];
  if (sc.group) return sc;
  sc.group = new THREE.Group();
  sc.group.visible = false;
  scene3.add(sc.group);
  sc.update = sc.build(sc.group, sc.palette);
  return sc;
}

/* 1. リングトンネル：3Dリング回廊をすり抜ける */
defScene("リングトンネル", 0, function (g, p) {
  var N = 16, SP = 2.3;
  var rings = makeInst(g, new THREE.TorusGeometry(3.15, 0.23, 16, 52), "candy", N, p,
    function (i) { return i; }, false);
  var orbs = makeInst(g, GEO.sphereLo, "glow", 56, p, function (i) { return i + 2; }, false);
  var core = addMesh(g, GEO.star, p, 1, "glow", 0, 0, -17, 1.5);
  core.castShadow = false;
  var coreBall = addMesh(g, GEO.sphere, p, 0, "candy", 0, 0, -17.4, 0.85);
  coreBall.castShadow = false;
  return function (s) {
    var off = (s.t * 5.2) % SP, i;
    for (i = 0; i < N; i++) {
      var z = 4.5 - i * SP + off;
      var near = clamp(1 - Math.abs(z - 5.5) / 6, 0, 1);
      rings.set(i, Math.sin(i * 1.9 + s.t * 0.7) * 0.28, Math.cos(i * 1.6 + s.t * 0.6) * 0.24, z,
        Math.sin(s.t * 0.9 + i * 1.3) * 0.16, Math.cos(s.t * 0.8 + i) * 0.16,
        s.t * 0.55 * (i % 2 ? 1 : -1) + i * 0.35,
        (i % 2 ? 0.84 : 1.0) * (1 + near * 0.10 + s.pulse * 0.02 * s.pop));
    }
    rings.done();
    for (i = 0; i < 56; i++) {
      var d = fract(hash(i * 3.7) + s.t * 0.16);
      var a = hash(i * 9.1) * TAU + s.t * 1.4;
      var r = 2.55 + hash(i * 4.3) * 0.5;
      orbs.set(i, Math.cos(a) * r, Math.sin(a) * r, 5 - d * 34, 0, 0, 0,
        0.10 + hash(i * 6.1) * 0.13);
    }
    orbs.done();
    core.rotation.z = s.t * 1.3;
    core.scale.setScalar(1.5 * (1 + s.pulse * 0.18 * s.pop));
    coreBall.scale.setScalar(0.85 * (1 + s.pulse * 0.25 * s.pop));
    setCam(Math.sin(s.t * 0.9) * 0.65 * s.amp, Math.cos(s.t * 0.75) * 0.45 * s.amp,
      7.4 - s.sceneT * 1.2, 0, 0, -8,
      Math.sin(s.t * 0.8) * 0.10 * s.amp, 58 + s.pulse * 5 * s.pop);
  };
});

/* 2. ポップタイル：隆起する3Dタイル＋跳ねるボール */
defScene("ポップタイル", 1, function (g, p) {
  addGround(g, p, -2.35, 10.5);
  var COLS = 9, ROWS = 7, N = COLS * ROWS;
  var tiles = makeInst(g, GEO.tile, "candy", N, p, function (i) {
    return (i % COLS) + Math.floor(i / COLS);
  });
  var balls = makeInst(g, GEO.sphere, "chrome", 12, p, function (i) { return i * 2 + 1; });
  function tileH(x, z, s) {
    var d = Math.hypot(x, z);
    var wave = Math.sin(s.t * 3.6 - d * 1.15) * 0.5 + 0.5;
    var popPhase = fract(s.beatTotal - d * 0.16);
    return -1.75 + wave * 0.85 + Math.exp(-popPhase * 4.5) * 0.75 * s.pop;
  }
  return function (s) {
    var i, j, idx = 0;
    for (j = 0; j < ROWS; j++) for (i = 0; i < COLS; i++) {
      var x = (i - (COLS - 1) / 2) * 1.06, z = (j - (ROWS - 1) / 2) * 1.06;
      var h = tileH(x, z, s);
      tiles.set(idx++, x, h, z, 0, Math.sin(s.t * 2 + i + j) * 0.05, 0,
        1, 1 + (h + 1.75) * 0.55, 1);
    }
    tiles.done();
    for (i = 0; i < 12; i++) {
      var bx = (hash(i * 7.3) * 2 - 1) * 3.6, bz = (hash(i * 3.9) * 2 - 1) * 2.6;
      var bounce = Math.abs(Math.sin(s.t * 3.4 + i * 1.7));
      balls.set(i, bx, tileH(bx, bz, s) + 0.55 + bounce * 0.85, bz,
        s.t * 2 + i, s.t * 1.6, 0, 0.34);
    }
    balls.done();
    var ang = Math.sin(s.t * 0.62) * 0.55 * s.amp;
    var dist = fitDist(10.6 - Math.sin(s.sceneT * Math.PI) * 1.5);
    setCam(Math.sin(ang) * dist, 4.1 - s.sceneT * 0.9, Math.cos(ang) * dist,
      0, -0.8, 0, Math.sin(s.t * 0.9) * 0.03 * s.amp, 52 + s.pulse * 3 * s.pop);
  };
});

/* 3. キューブフィールド：立体群の中を飛ぶ */
defScene("キューブフィールド", 5, function (g, p) {
  var cubes = makeInst(g, GEO.cube, "candy", 84, p, function (i) { return i; }, false);
  var chromes = makeInst(g, GEO.sphere, "chrome", 26, p, function (i) { return i + 2; }, false);
  var tetras = makeInst(g, GEO.tetra, "matte", 30, p, function (i) { return i + 4; }, false);
  var star = addMesh(g, GEO.star, p, 1, "glow", 0, 0, -13, 1.1);
  star.castShadow = false;
  function place(inst, n, seedBase, s, sizeBase) {
    for (var i = 0; i < n; i++) {
      var seed = seedBase + i * 13.73;
      var d = fract(hash(seed) + s.t * 0.115);
      var x = (hash(seed + 1) * 2 - 1) * 7.5;
      var y = (hash(seed + 2) * 2 - 1) * 4.6;
      if (Math.abs(x) < 1.6 && Math.abs(y) < 1.6) x += x < 0 ? -1.8 : 1.8;
      var fade = clamp((1 - d) / 0.05, 0, 1) * clamp(d / 0.06, 0, 1);
      inst.set(i, x, y + Math.sin(s.t * 1.6 + seed) * 0.25, 6.5 - d * 34,
        s.t * (0.6 + hash(seed + 3)) + seed, s.t * (0.8 + hash(seed + 4)) + seed * 2,
        s.t * 0.5, (sizeBase + hash(seed + 5) * sizeBase) * fade);
    }
    inst.done();
  }
  return function (s) {
    place(cubes, 84, 10, s, 0.42);
    place(chromes, 26, 300, s, 0.34);
    place(tetras, 30, 600, s, 0.45);
    star.rotation.z = s.t * 1.8;
    star.scale.setScalar(1.1 * (1 + s.pulse * 0.3 * s.pop));
    setCam(Math.sin(s.t * 1.05) * 1.1 * s.amp, Math.cos(s.t * 0.85) * 0.8 * s.amp,
      fitDist(8), Math.sin(s.t * 0.7) * 1.2, Math.cos(s.t * 0.6) * 0.7, -8,
      Math.sin(s.t * 0.95) * 0.13 * s.amp, 60 + s.pulse * 4 * s.pop);
  };
});

/* 4. スターバースト：3D破片の放射爆発 */
defScene("スターバースト", 3, function (g, p) {
  addGround(g, p, -3.6, 10);
  var star = addMesh(g, GEO.star, p, 1, "candy", 0, 0.2, 0, 1.55);
  var core = addMesh(g, GEO.sphere, p, 0, "glow", 0, 0.2, 0.35, 0.55);
  var N = 78;
  var shards = makeInst(g, GEO.cone, "candy", N, p, function (i) { return i; });
  var dirs = [];
  for (var i = 0; i < N; i++) {
    var u = hash(i * 3.3) * 2 - 1, th = hash(i * 7.7) * TAU;
    var rr = Math.sqrt(1 - u * u);
    dirs.push(new THREE.Vector3(rr * Math.cos(th), u * 0.82, rr * Math.sin(th)).normalize());
  }
  var rings = [];
  for (i = 0; i < 3; i++) {
    var rm = new THREE.Mesh(GEO.ringThin,
      new THREE.MeshBasicMaterial({ color: palColor(p, i + 2), transparent: true, opacity: 0.8 }));
    rm.position.y = 0.2; g.add(rm); rings.push(rm);
  }
  var up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  return function (s) {
    star.rotation.z = s.t * 1.5;
    star.rotation.y = Math.sin(s.t * 1.2) * 0.5;
    star.scale.setScalar(1.55 * (1 + s.pulse * 0.16 * s.pop));
    star.position.y = 0.2 + Math.sin(s.t * 2.2) * 0.18;
    core.scale.setScalar(0.55 * (1 + s.pulse * 0.45 * s.pop));
    core.position.y = star.position.y;
    var burst = easeOut(s.beatPhase);
    for (var i = 0; i < N; i++) {
      var dir = dirs[i];
      var rad = 1.9 + burst * (2.6 + hash(i * 5.1) * 1.7) * (0.55 + s.pop * 0.6)
        + Math.sin(s.t * 3 + i) * 0.12;
      q.setFromUnitVectors(up, dir);
      shards.dummy.quaternion.copy(q);
      shards.dummy.position.set(dir.x * rad, 0.2 + dir.y * rad, dir.z * rad);
      var sc = (0.75 + hash(i * 8.3) * 0.7) * (1 - burst * 0.35);
      shards.dummy.scale.set(sc, sc * (1.3 + s.pulse * 0.7), sc);
      shards.dummy.updateMatrix();
      shards.mesh.setMatrixAt(i, shards.dummy.matrix);
    }
    shards.done();
    for (i = 0; i < 3; i++) {
      var rp = fract(s.beatPhase + i / 3);
      rings[i].scale.setScalar(1.6 + easeOut(rp) * 4.6);
      rings[i].material.opacity = (1 - rp) * 0.75;
      rings[i].rotation.x = Math.sin(s.t * 0.8 + i) * 0.5;
      rings[i].rotation.y = s.t * 0.6 + i;
    }
    var ang = Math.sin(s.t * 0.8) * 0.7 * s.amp;
    var dist = fitDist(11 - s.pulse * 0.8 * s.pop);
    setCam(Math.sin(ang) * dist, 2.6 + Math.cos(s.t * 0.9) * 1.1 * s.amp, Math.cos(ang) * dist,
      0, 0.2, 0, (s.sceneT - 0.5) * 0.22 * s.amp, 54 + s.pulse * 6 * s.pop);
  };
});

/* 5. ボクセルウェーブ：ボクセル柱の波＋頂点ボール */
defScene("ボクセルウェーブ", 4, function (g, p) {
  addGround(g, p, -2.6, 11);
  var COLS = 12, ROWS = 7, N = COLS * ROWS;
  var cols = makeInst(g, GEO.cube, "matte", N, p, function (i) {
    return (i % COLS) + Math.floor(i / COLS) * 2;
  });
  var tops = makeInst(g, GEO.sphere, "candy", 28, p, function (i) { return i + 3; });
  function height(x, z, s) {
    var v = 0.5 + 0.5 * Math.sin(s.t * 4.6 + x * 0.85) * Math.sin(s.t * 2.4 - z * 1.1);
    return 0.55 + v * 2.5 + s.pulse * 0.55 * s.pop * (0.4 + hash(x * 10 + z));
  }
  return function (s) {
    var idx = 0, i, j;
    for (j = 0; j < ROWS; j++) for (i = 0; i < COLS; i++) {
      var x = (i - (COLS - 1) / 2) * 0.92, z = (j - (ROWS - 1) / 2) * 0.92;
      var h = height(x, z, s);
      cols.set(idx++, x, -2.6 + h / 2, z, 0, 0, 0, 0.78, h, 0.78);
    }
    cols.done();
    for (i = 0; i < 28; i++) {
      var tx = (Math.floor(hash(i * 4.7) * COLS) - (COLS - 1) / 2) * 0.92;
      var tz = (Math.floor(hash(i * 9.3) * ROWS) - (ROWS - 1) / 2) * 0.92;
      tops.set(i, tx, -2.6 + height(tx, tz, s) + 0.34, tz, s.t * 2 + i, 0, 0, 0.30);
    }
    tops.done();
    setCam(Math.sin(s.t * 0.95) * 5.2 * s.amp, 3.9 + Math.sin(s.t * 1.4) * 0.8,
      fitDist(11), 0, -0.4, 0, Math.sin(s.t * 1.2) * 0.045 * s.amp,
      52 + s.pulse * 3 * s.pop);
  };
});

/* 6. 正多面体：クローム／ガラス／衛星リング */
defScene("正多面体", 0, function (g, p) {
  addGround(g, p, -3.4, 9.5);
  var hero = addMesh(g, new THREE.IcosahedronGeometry(2.05, 0), p, 4, "candyFlat", 0, 0.15, 0);
  var wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.12, 1)),
    new THREE.LineBasicMaterial({ color: palColor(p, 1), transparent: true, opacity: 0.55 }));
  wire.position.copy(hero.position); g.add(wire);
  var inner = addMesh(g, GEO.octa, p, 1, "glass", 0, 0.15, 0, 1.25);
  inner.castShadow = false;
  var ring = addMesh(g, new THREE.TorusGeometry(3.15, 0.10, 14, 72), p, 3, "chrome", 0, 0.15, 0);
  var sats = makeInst(g, GEO.tetra, "candy", 8, p, function (i) { return i; });
  var orbs = makeInst(g, GEO.sphereLo, "glow", 16, p, function (i) { return i + 2; }, false);
  return function (s) {
    var bob = Math.sin(s.t * 1.9) * 0.22;
    var sc = 1 + s.pulse * 0.055 * s.pop;
    hero.position.y = 0.15 + bob;
    hero.rotation.set(Math.sin(s.t * 0.55) * 0.55, s.t * 1.25, 0.2);
    hero.scale.setScalar(sc);
    wire.position.y = hero.position.y;
    wire.rotation.copy(hero.rotation);
    wire.scale.setScalar(sc);
    inner.position.y = hero.position.y;
    inner.rotation.set(-s.t * 1.1, -s.t * 1.6, 0);
    inner.scale.setScalar(1.25 * sc);
    ring.position.y = hero.position.y;
    ring.rotation.set(1.15 + Math.sin(s.t * 0.7) * 0.25, s.t * 0.5, 0.3);
    var i;
    for (i = 0; i < 8; i++) {
      var a = s.t * 1.35 + (i / 8) * TAU;
      sats.set(i, Math.cos(a) * 3.9, hero.position.y + Math.sin(a * 2) * 0.65,
        Math.sin(a) * 3.9, s.t * 2.2 + i, s.t * 2.8 + i * 2, 0, 0.42);
    }
    sats.done();
    for (i = 0; i < 16; i++) {
      var a2 = -s.t * 0.9 + (i / 16) * TAU;
      orbs.set(i, Math.cos(a2) * 4.6, hero.position.y + Math.cos(a2 * 3) * 1.15,
        Math.sin(a2) * 4.6, 0, 0, 0, 0.13 + s.pulse * 0.05);
    }
    orbs.done();
    var ang = Math.sin(s.t * 0.7) * 0.65 * s.amp;
    var dist = fitDist(11.2 - Math.sin(s.sceneT * Math.PI) * 2.0);
    setCam(Math.sin(ang) * dist, 2.4 + Math.cos(s.t * 0.8) * 0.9, Math.cos(ang) * dist,
      0, 0.1, 0, Math.sin(s.t * 0.75) * 0.05 * s.amp, 52 + s.pulse * 3 * s.pop);
  };
});

/* 7. フリップモザイク：反転するタイル群 */
defScene("フリップモザイク", 2, function (g, p) {
  addGround(g, p, -3.3, 10.5);
  var COLS = 8, ROWS = 6, N = COLS * ROWS;
  var tiles = makeInst(g, rbox(0.98, 0.98, 0.30, 0.12), "candy", N, p, function (i) {
    var x = i % COLS, y = Math.floor(i / COLS);
    return (x + y) % 2 === 0 ? (x + y) % 6 : (x * 2 + y + 3) % 6;
  });
  var dots = makeInst(g, GEO.sphereLo, "glow", N, p, function (i) { return i + 3; }, false);
  return function (s) {
    var idx = 0, i, j;
    for (j = 0; j < ROWS; j++) for (i = 0; i < COLS; i++) {
      var x = (i - (COLS - 1) / 2) * 1.12;
      var y = ((ROWS - 1) / 2 - j) * 1.12 + 0.25;
      var ph = fract(s.t * 0.52 - (i + j) * 0.075);
      var flip = easeInOut(clamp(ph / 0.42, 0, 1)) * Math.PI;
      var lift = Math.sin(clamp(ph / 0.42, 0, 1) * Math.PI) * 0.55;
      tiles.set(idx, x, y, lift, flip, 0, Math.sin(s.t * 1.6 + i - j) * 0.04,
        1 + s.pulse * 0.03 * s.pop);
      /* タイル表面のドットも一緒に反転 */
      dots.set(idx, x, y + Math.sin(flip) * 0.22, lift + Math.cos(flip) * 0.24,
        0, 0, 0, 0.13);
      idx++;
    }
    tiles.done(); dots.done();
    var ang = Math.sin(s.t * 0.85) * 0.5 * s.amp;
    var dist = fitDist(11.6 - Math.sin(s.sceneT * Math.PI) * 1.4);
    setCam(Math.sin(ang) * dist, 1.6 + Math.cos(s.t * 0.7) * 1.3 * s.amp,
      Math.cos(ang) * dist, 0, 0.25, 0,
      Math.sin(s.t * 1.0) * 0.05 * s.amp, 52 + s.pulse * 3 * s.pop);
  };
});

/* 8. ヘリックス：3D二重らせんをカメラが螺旋上昇 */
defScene("ヘリックス", 5, function (g, p) {
  addGround(g, p, -4.6, 9.5);
  var PER = 46, N = PER * 2;
  var balls = makeInst(g, GEO.sphere, "candy", N, p, function (i) { return Math.floor(i / 2); });
  var strands = new THREE.Group(); g.add(strands);
  for (var k = 0; k < 2; k++) {
    var pts = [];
    for (var i = 0; i <= 90; i++) {
      var u = i / 90, a = u * (PER - 1) * 0.42 + k * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(a) * 2.25, -4.1 + u * 8.2, Math.sin(a) * 2.25));
    }
    var tube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, 0.075, 8),
      mat(p, k === 0 ? 3 : 0, "chrome"));
    tube.castShadow = true;
    strands.add(tube);
  }
  var column = addMesh(g, new THREE.CapsuleGeometry(0.55, 6.4, 8, 20), p, 4, "glass", 0, 0, 0);
  column.castShadow = false;
  var rings = makeInst(g, new THREE.TorusGeometry(3.0, 0.07, 10, 56), "glow", 5, p,
    function (i) { return i + 1; }, false);
  var heart = addMesh(g, GEO.heart, p, 0, "candy", 0, 0, 0, 0.85);
  return function (s) {
    strands.rotation.y = -s.t * 1.75;
    var idx = 0, i, k;
    for (k = 0; k < 2; k++) for (i = 0; i < PER; i++) {
      var a = i * 0.42 + k * Math.PI + s.t * 1.75;
      var y = -4.1 + (i / (PER - 1)) * 8.2;
      var sc = 0.30 + 0.13 * Math.sin(s.t * 4 + i * 0.7) + s.pulse * 0.05 * s.pop;
      balls.set(idx++, Math.cos(a) * 2.25, y, Math.sin(a) * 2.25,
        s.t * 2 + i, 0, 0, sc);
    }
    balls.done();
    for (i = 0; i < 5; i++) {
      var ry = -3.4 + i * 1.7 + Math.sin(s.t * 2.2 + i) * 0.15;
      rings.set(i, 0, ry, 0, Math.PI / 2, 0, 0,
        1 + Math.sin(s.t * 3 + i * 1.4) * 0.07 + s.pulse * 0.05 * s.pop);
    }
    rings.done();
    heart.rotation.y = s.t * 2.0;
    heart.position.y = Math.sin(s.t * 2.4) * 0.5;
    heart.scale.setScalar(0.85 * (1 + s.pulse * 0.22 * s.pop));
    var camY = lerp(-2.6, 2.6, easeInOut(s.sceneT));
    var ang = Math.sin(s.t * 0.9) * 0.75 * s.amp;
    var dist = fitDist(11.4);
    setCam(Math.sin(ang) * dist, camY + 1.2, Math.cos(ang) * dist,
      0, camY * 0.72, 0, (s.sceneT - 0.5) * 0.30 * s.amp, 54 + s.pulse * 3 * s.pop);
  };
});

/* 9. トーラス：キャンディドーナツ＋クロームの結び目 */
defScene("トーラス", 1, function (g, p) {
  addGround(g, p, -3.5, 10);
  var torus = addMesh(g, new THREE.TorusGeometry(2.25, 0.88, 26, 72), p, 0, "candy", 0, 0.25, 0);
  var knot = addMesh(g, new THREE.TorusKnotGeometry(1.28, 0.40, 130, 18), p, 3, "chrome", 0, 0.25, 0);
  var sprinkles = makeInst(g, GEO.capsule, "candy", 64, p, function (i) { return i + 1; }, false);
  var orbs = makeInst(g, GEO.sphere, "matte", 12, p, function (i) { return i; });
  var star = addMesh(g, GEO.star, p, 1, "glow", 0, 0.25, 0, 0.8);
  star.castShadow = false;
  return function (s) {
    var bob = Math.sin(s.t * 2.0) * 0.20;
    torus.position.y = 0.25 + bob;
    torus.rotation.set(1.02 + Math.sin(s.t * 0.8) * 0.36, s.t * 1.05, Math.sin(s.t * 0.5) * 0.2);
    var ts = 1 + s.pulse * 0.045 * s.pop;
    torus.scale.setScalar(ts);
    knot.position.y = torus.position.y;
    knot.rotation.set(-s.t * 0.7, s.t * 1.4, s.t * 0.4);
    knot.scale.setScalar(0.92 * ts);
    star.position.y = torus.position.y;
    star.rotation.z = s.t * 2.1;
    star.scale.setScalar(0.8 * (1 + s.pulse * 0.35 * s.pop));
    /* ドーナツ表面のスプリンクル（トーラスと一緒に回る） */
    var e = new THREE.Euler(torus.rotation.x, torus.rotation.y, torus.rotation.z);
    for (var i = 0; i < 64; i++) {
      var u = hash(i * 3.9) * TAU, v = hash(i * 7.1) * TAU;
      var R = 2.25, r = 0.90;
      var v3 = new THREE.Vector3(
        (R + r * Math.cos(v)) * Math.cos(u),
        (R + r * Math.cos(v)) * Math.sin(u),
        r * Math.sin(v)).applyEuler(e).multiplyScalar(ts);
      sprinkles.set(i, v3.x, torus.position.y + v3.y, v3.z,
        hash(i * 5.3) * TAU + s.t, hash(i * 8.7) * TAU, 0, 0.16, 0.16, 0.16);
    }
    sprinkles.done();
    for (i = 0; i < 12; i++) {
      var a = -s.t * 1.5 + (i / 12) * TAU;
      orbs.set(i, Math.cos(a) * 4.3, torus.position.y + Math.sin(a * 2 + s.t) * 0.8,
        Math.sin(a) * 4.3, 0, 0, 0, 0.34 + s.pulse * 0.06);
    }
    orbs.done();
    var ang = Math.cos(s.t * 0.75) * 0.6 * s.amp;
    var dist = fitDist(11.4 - s.pulse * 0.7 * s.pop);
    setCam(Math.sin(ang) * dist, 2.8 + Math.sin(s.t * 1.0) * 1.0, Math.cos(ang) * dist,
      0, 0.2, 0, (s.sceneT - 0.5) * 0.18 * s.amp, 52 + s.pulse * 5 * s.pop);
  };
});

/* 10. 万華鏡プリズム：ミラー配置のプリズム群 */
defScene("万華鏡プリズム", 3, function (g, p) {
  var spin = new THREE.Group(); g.add(spin);
  var SEG = 8, RINGS = 3, N = SEG * RINGS * 2;
  var prisms = makeInst(spin, GEO.pyramid, "candy", N, p, function (i) {
    return Math.floor(i / (SEG * 2));
  });
  var gems = makeInst(spin, GEO.octa, "chrome", SEG * RINGS, p, function (i) { return i + 2; });
  var center = addMesh(g, GEO.octa, p, 1, "glass", 0, 0, 0.4, 1.15);
  center.castShadow = false;
  var halo = addMesh(g, new THREE.TorusGeometry(4.35, 0.09, 12, 80), p, 4, "glow", 0, 0, -0.6);
  halo.castShadow = false;
  var halo2 = addMesh(g, new THREE.TorusGeometry(3.1, 0.06, 10, 72), p, 2, "glow", 0, 0, -0.4);
  halo2.castShadow = false;
  return function (s) {
    spin.rotation.z = s.t * 0.42;
    var idx = 0, gi = 0, seg, ring, mir;
    for (ring = 0; ring < RINGS; ring++) {
      var rad = 1.85 + ring * 1.22;
      for (seg = 0; seg < SEG; seg++) {
        var baseA = (seg / SEG) * TAU + ring * 0.20;
        for (mir = 0; mir < 2; mir++) {
          var a = baseA + (mir === 0 ? 1 : -1) * (0.16 + 0.10 * Math.sin(s.t * 1.8 + ring));
          var wob = Math.sin(s.t * 2.6 + seg * 1.3 + ring * 2) * 0.35;
          prisms.set(idx++, Math.cos(a) * rad, Math.sin(a) * rad, wob,
            s.t * (1.1 + ring * 0.4) * (mir ? -1 : 1), 0, a - Math.PI / 2,
            0.85 + ring * 0.22 + s.pulse * 0.08 * s.pop);
        }
        gems.set(gi++, Math.cos(baseA) * (rad + 0.55), Math.sin(baseA) * (rad + 0.55),
          Math.cos(s.t * 2.2 + seg) * 0.4, s.t * 2 + seg, s.t * 1.6, 0, 0.34);
      }
    }
    prisms.done(); gems.done();
    center.rotation.set(s.t * 1.2, s.t * 1.7, 0);
    center.scale.setScalar(1.15 * (1 + s.pulse * 0.20 * s.pop));
    halo.rotation.z = -s.t * 0.5;
    halo2.rotation.z = s.t * 0.8;
    var dist = fitDist(11.8 - Math.sin(s.sceneT * Math.PI) * 2.2);
    setCam(Math.sin(s.t * 0.8) * 1.4 * s.amp, Math.cos(s.t * 0.65) * 1.0 * s.amp,
      dist, 0, 0, 0, -s.t * 0.06 * s.amp % TAU * 0.2 + Math.sin(s.t * 0.9) * 0.08 * s.amp,
      52 + s.pulse * 3 * s.pop);
  };
});

/* 11. チェッカーフロア：奥行きのある床＋転がるボールとゲート */
defScene("チェッカーフロア", 4, function (g, p) {
  addGround(g, p, -2.75, 12);
  var COLS = 11, ROWS = 8, N = COLS * ROWS;
  var tiles = makeInst(g, rbox(0.96, 0.42, 0.96, 0.12), "candy", N, p, function (i) {
    var x = i % COLS, y = Math.floor(i / COLS);
    return (x + y) % 2 === 0 ? 5 : 3;
  });
  var gates = [];
  for (var gi = 0; gi < 3; gi++) {
    var gate = addMesh(g, new THREE.TorusGeometry(1.55, 0.15, 14, 48, Math.PI),
      p, gi * 2, "candy", -3.6 + gi * 3.6, -2.35, 0);
    gates.push(gate);
  }
  var ball = addMesh(g, GEO.sphere, p, 0, "candy", 0, 0, 0, 0.82);
  var stripe = addMesh(ball, GEO.ringThin, p, 1, "glow", 0, 0, 0, 1.02);
  stripe.castShadow = false;
  var ball2 = addMesh(g, GEO.sphere, p, 2, "chrome", 0, 0, 0, 0.52);
  return function (s) {
    var bx = lerp(-6.4, 6.4, easeInOut(s.sceneT));
    var bz = Math.sin(s.sceneT * Math.PI * 2) * 1.15;
    var idx = 0, i, j;
    for (j = 0; j < ROWS; j++) for (i = 0; i < COLS; i++) {
      var x = (i - (COLS - 1) / 2) * 1.04, z = (j - (ROWS - 1) / 2) * 1.04;
      var d2 = (x - bx) * (x - bx) + (z - bz) * (z - bz);
      var dip = Math.exp(-d2 * 0.55) * 0.38;
      var wave = Math.sin(s.t * 2.8 + (i - j) * 0.7) * 0.07;
      tiles.set(idx++, x, -2.35 - dip + wave, z, 0, 0, 0, 1, 1 - dip * 0.5, 1);
    }
    tiles.done();
    var bounce = Math.abs(Math.sin(s.sceneT * Math.PI * 6)) * 0.22;
    ball.position.set(bx, -1.32 + bounce, bz);
    ball.rotation.z = -bx / 0.82;
    ball.rotation.x = bz * 0.8;
    var sq = 1 + s.pulse * 0.06 * s.pop;
    ball.scale.set(0.82 * sq, 0.82 / sq, 0.82 * sq);
    var b2x = lerp(6.0, -6.0, easeInOut(fract(s.sceneT + 0.5)));
    ball2.position.set(b2x, -1.85 + Math.abs(Math.sin(s.t * 5)) * 0.3, -2.5);
    ball2.rotation.z = b2x / 0.52;
    for (i = 0; i < 3; i++) {
      var gd = Math.abs(bx - gates[i].position.x);
      var gs = 1 + Math.exp(-gd * gd * 1.4) * 0.16 * s.pop;
      gates[i].scale.setScalar(gs);
      gates[i].rotation.z = Math.sin(s.t * 2.4 + i * 2) * 0.05;
    }
    setCam(bx * 0.42 + Math.sin(s.t * 0.8) * 0.8 * s.amp, 3.5,
      fitDist(11.2), bx * 0.58, -1.2, 0,
      Math.sin(s.t * 1.1) * 0.04 * s.amp, 54 + s.pulse * 3 * s.pop);
  };
});

/* 12. オービット：球体とリングの惑星系 */
defScene("オービット", 5, function (g, p) {
  addGround(g, p, -4.0, 10);
  var center = addMesh(g, GEO.sphere, p, 1, "candy", 0, 0.1, 0, 1.65);
  var heart = addMesh(g, GEO.heart, p, 0, "glow", 0, 0.15, 1.55, 0.72);
  heart.castShadow = false;
  var planets = [], orbits = [];
  var radii = [3.0, 4.05, 5.0], tilts = [0.42, -0.30, 0.18];
  for (var o = 0; o < 3; o++) {
    var ringM = addMesh(g, new THREE.TorusGeometry(radii[o], 0.035, 8, 90), p, o + 2, "glow", 0, 0.1, 0);
    ringM.rotation.x = Math.PI / 2 + tilts[o];
    ringM.castShadow = false;
    orbits.push(ringM);
    var count = 2 + o;
    for (var k = 0; k < count; k++) {
      var pl = addMesh(g, GEO.sphere, p, o * 2 + k, k === 0 ? "chrome" : "candy",
        0, 0, 0, 0.42 - o * 0.05);
      if (o === 1 && k === 0) {
        var pr = addMesh(pl, new THREE.TorusGeometry(1.55, 0.16, 10, 40), p, 1, "candy", 0, 0, 0);
        pr.rotation.x = Math.PI / 2.4;
        pr.castShadow = false;
      }
      planets.push({ mesh: pl, orbit: o, phase: (k / count) * TAU, speed: (1.5 - o * 0.34) * (o % 2 ? -1 : 1) });
    }
  }
  var stars = makeInst(g, GEO.star, "glow", 18, p, function (i) { return i; }, false);
  return function (s) {
    center.position.y = 0.1 + Math.sin(s.t * 1.8) * 0.16;
    center.scale.setScalar(1.65 * (1 + s.pulse * 0.07 * s.pop));
    center.rotation.y = s.t * 0.6;
    heart.position.y = center.position.y + 0.05;
    heart.rotation.y = Math.sin(s.t * 1.4) * 0.45;
    heart.scale.setScalar(0.72 * (1 + s.pulse * 0.30 * s.pop));
    for (var i = 0; i < planets.length; i++) {
      var pl = planets[i], o = pl.orbit;
      var a = s.t * pl.speed + pl.phase;
      var x = Math.cos(a) * radii[o];
      var z = Math.sin(a) * radii[o];
      var y = center.position.y - Math.sin(a) * radii[o] * Math.sin(tilts[o]) * 0.9
        + Math.sin(s.t * 3 + i * 2) * 0.08;
      pl.mesh.position.set(x, y, z * Math.cos(tilts[o]));
      pl.mesh.rotation.y = s.t * 2 + i;
      var ps = (0.42 - o * 0.05) * (1 + s.pulse * 0.10 * s.pop);
      pl.mesh.scale.setScalar(ps);
    }
    for (i = 0; i < 18; i++) {
      var a2 = s.t * 0.35 + (i / 18) * TAU;
      stars.set(i, Math.cos(a2) * 6.1, Math.sin(s.t * 1.6 + i * 1.7) * 2.6,
        Math.sin(a2) * 3.2 - 1.5, 0, s.t * 2 + i, s.t * 1.5, 0.30);
    }
    stars.done();
    var ang = Math.sin(s.t * 0.65) * 0.62 * s.amp;
    var dist = fitDist(12.0 - Math.sin(s.sceneT * Math.PI) * 1.8);
    setCam(Math.sin(ang) * dist, 3.1 + Math.cos(s.t * 0.8) * 1.0, Math.cos(ang) * dist,
      0, 0.1, 0, Math.sin(s.t * 0.9) * 0.05 * s.amp, 52 + s.pulse * 3 * s.pop);
  };
});

/* 13. シェイプレイン：3Dオブジェクトの落下・跳ね・積み重なり */
defScene("シェイプレイン", 2, function (g, p) {
  addGround(g, p, -3.1, 11);
  var kinds = [
    makeInst(g, GEO.star, "candy", 20, p, function (i) { return i; }),
    makeInst(g, GEO.heart, "candy", 18, p, function (i) { return i + 2; }),
    makeInst(g, GEO.cube, "matte", 20, p, function (i) { return i + 4; }),
    makeInst(g, GEO.sphere, "chrome", 18, p, function (i) { return i + 1; })
  ];
  /* 底に積もったボールピット風の山 */
  var pile = makeInst(g, GEO.sphere, "candy", 64, p, function (i) { return i; });
  for (var i = 0; i < 64; i++) {
    var px = (hash(i * 3.1) * 2 - 1) * 5.6;
    var pz = (hash(i * 6.7) * 2 - 1) * 2.4 + 0.6;
    var layer = Math.max(0, 1 - Math.abs(px) / 5.6) * hash(i * 9.2);
    pile.set(i, px, -2.85 + layer * 0.85, pz, 0, 0, 0, 0.42 + hash(i * 4.4) * 0.22);
  }
  pile.done();
  return function (s) {
    for (var k = 0; k < kinds.length; k++) {
      var inst = kinds[k];
      for (var i = 0; i < inst.count; i++) {
        var seed = k * 100 + i * 17.31;
        var cyc = fract(hash(seed) + s.t * (0.20 + hash(seed + 1) * 0.10));
        var x = (hash(seed + 2) * 2 - 1) * 5.4 + Math.sin(s.t * 1.8 + seed) * 0.35;
        var z = (hash(seed + 3) * 2 - 1) * 2.6;
        var y, squash = 1;
        if (cyc < 0.68) {           /* 落下 */
          var fp = cyc / 0.68;
          y = lerp(6.2, -2.45, fp * fp);
        } else {                    /* 着地して跳ねる */
          var bp = (cyc - 0.68) / 0.32;
          y = -2.45 + Math.abs(Math.sin(bp * Math.PI * 2.5)) * 0.85 * (1 - bp);
          squash = 1 - Math.max(0, Math.sin(bp * Math.PI * 5)) * 0.30 * (1 - bp);
        }
        var sc = 0.42 + hash(seed + 4) * 0.30;
        inst.set(i, x, y, z, s.t * (1 + hash(seed + 5) * 2) + seed,
          s.t * 1.4 + seed, Math.sin(s.t * 2 + seed) * 0.6,
          sc * (2 - squash) * 0.92, sc * squash, sc);
      }
      inst.done();
    }
    setCam(Math.sin(s.t * 0.8) * 2.2 * s.amp,
      lerp(3.4, 0.6, easeInOut(s.sceneT)), fitDist(11.6),
      0, lerp(0.6, -0.8, s.sceneT), 0,
      Math.sin(s.t * 1.1) * 0.05 * s.amp, 53 + s.pulse * 3 * s.pop);
  };
});

/* 14. ワープゲート：ポータルをすり抜ける高速飛行 */
defScene("ワープゲート", 0, function (g, p) {
  var N = 11, SP = 3.0;
  var gates = makeInst(g, new THREE.TorusGeometry(2.9, 0.20, 16, 56), "candy", N, p,
    function (i) { return i; }, false);
  var streaks = makeInst(g, new THREE.CapsuleGeometry(0.05, 1.1, 4, 8), "glow", 76, p,
    function (i) { return i + 2; }, false);
  var shards = makeInst(g, GEO.tetra, "chrome", 34, p, function (i) { return i; }, false);
  var gem = addMesh(g, GEO.octa, p, 0, "glow", 0, 0, -15, 1.3);
  gem.castShadow = false;
  return function (s) {
    var off = (s.t * 8.5) % SP, i;
    for (i = 0; i < N; i++) {
      var z = 5 - i * SP + off;
      gates.set(i, Math.sin(i * 1.7 + s.t) * 0.35, Math.cos(i * 1.3 + s.t * 0.8) * 0.3, z,
        Math.sin(s.t * 1.2 + i) * 0.14, Math.cos(s.t + i) * 0.14,
        s.t * 1.1 * (i % 2 ? 1 : -1) + i, 1 + s.pulse * 0.03 * s.pop);
    }
    gates.done();
    for (i = 0; i < 76; i++) {
      var d = fract(hash(i * 4.9) + s.t * 0.42);
      var a = hash(i * 8.3) * TAU;
      var r = 1.5 + hash(i * 6.1) * 3.4;
      streaks.set(i, Math.cos(a) * r, Math.sin(a) * r * 0.85, 6 - d * 36,
        Math.PI / 2, 0, 0, 1, 0.8 + d * 1.6, 1);
    }
    streaks.done();
    for (i = 0; i < 34; i++) {
      var d2 = fract(hash(i * 11.7) + s.t * 0.30);
      var a2 = hash(i * 3.3) * TAU + s.t * 0.8;
      var r2 = 2.0 + hash(i * 5.9) * 2.6;
      shards.set(i, Math.cos(a2) * r2, Math.sin(a2) * r2 * 0.85, 6 - d2 * 34,
        s.t * 3 + i, s.t * 2.4, 0, 0.30 + hash(i * 7.7) * 0.3);
    }
    shards.done();
    gem.rotation.set(s.t * 1.6, s.t * 2.2, 0);
    gem.scale.setScalar(1.3 * (1 + s.pulse * 0.28 * s.pop));
    var intro = s.sceneT * s.sceneBeats * BEAT;
    setCam(Math.sin(s.t * 1.3) * 0.8 * s.amp, Math.cos(s.t * 1.1) * 0.6 * s.amp,
      7.6, 0, 0, -8, (s.sceneT - 0.5) * 0.5 * s.amp,
      56 + 17 * Math.exp(-intro * 3.2) + s.pulse * 4 * s.pop);
  };
});

/* 15. ソフトモーフ：柔らかい立体の変形 */
defScene("ソフトモーフ", 3, function (g, p) {
  addGround(g, p, -3.6, 10);
  var geo = new THREE.IcosahedronGeometry(2.05, 4);
  var base = geo.attributes.position.array.slice();
  var blobMat = new THREE.MeshPhysicalMaterial({
    color: palColor(p, 0), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.10,
    envMapIntensity: 0.55, sheen: 0.6, sheenColor: palColor(p, 4)
  });
  if ("iridescence" in blobMat) { blobMat.iridescence = 0.55; blobMat.iridescenceIOR = 1.3; }
  var blob = new THREE.Mesh(geo, blobMat);
  blob.castShadow = true;
  blob.position.y = 0.25;
  g.add(blob);
  var ring = addMesh(g, new THREE.TorusGeometry(3.3, 0.09, 12, 72), p, 2, "glass", 0, 0.25, 0);
  ring.castShadow = false;
  var minis = [];
  for (var i = 0; i < 6; i++) {
    minis.push(addMesh(g, GEO.sphere, p, i + 1, "candy", 0, 0, 0, 0.5));
  }
  var stars = makeInst(g, GEO.star, "glow", 14, p, function (i) { return i + 2; }, false);
  return function (s) {
    var pos = geo.attributes.position;
    var amp = 0.16 + s.pulse * 0.20 * s.pop + Math.sin(s.t * 1.7) * 0.05;
    for (var i = 0; i < pos.count; i++) {
      var x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      var len = Math.hypot(x, y, z) || 1;
      var nx = x / len, ny = y / len, nz = z / len;
      var n = Math.sin(nx * 3.1 + s.t * 2.3) * Math.sin(ny * 2.7 - s.t * 1.9)
            + 0.6 * Math.sin(nz * 4.2 + s.t * 2.8)
            + 0.45 * Math.sin((nx + ny) * 5.0 - s.t * 3.4);
      var r = 2.05 * (1 + amp * n * 0.55);
      pos.setXYZ(i, nx * r, ny * r * (1 + Math.sin(s.t * 2.6) * 0.05), nz * r);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    blob.position.y = 0.25 + Math.sin(s.t * 2.1) * 0.22;
    blob.rotation.y = s.t * 0.85;
    blob.rotation.z = Math.sin(s.t * 0.9) * 0.16;
    ring.position.y = blob.position.y;
    ring.rotation.set(1.25 + Math.sin(s.t * 0.8) * 0.3, s.t * 0.6, 0);
    for (i = 0; i < 6; i++) {
      var a = s.t * 1.45 + (i / 6) * TAU;
      var m = minis[i];
      m.position.set(Math.cos(a) * 3.9, blob.position.y + Math.sin(a * 2 + s.t) * 0.9,
        Math.sin(a) * 3.9);
      var sq = 1 + Math.sin(s.t * 5 + i * 2.1) * 0.28 + s.pulse * 0.15 * s.pop;
      m.scale.set(0.5 * sq, 0.5 / sq, 0.5 * sq);
    }
    for (i = 0; i < 14; i++) {
      var a2 = -s.t * 0.7 + (i / 14) * TAU;
      stars.set(i, Math.cos(a2) * 5.4, Math.cos(s.t * 1.8 + i * 1.9) * 2.4,
        Math.sin(a2) * 3.4 - 1, 0, s.t * 2.4 + i, s.t * 1.8, 0.34);
    }
    stars.done();
    var ang = Math.sin(s.t * 0.75) * 0.6 * s.amp;
    var dist = fitDist(10.6 - Math.sin(s.sceneT * Math.PI) * 1.7 - s.pulse * 0.5 * s.pop);
    setCam(Math.sin(ang) * dist, 2.2 + Math.cos(s.t * 0.9) * 0.9, Math.cos(ang) * dist,
      0, 0.2, 0, Math.sin(s.t * 0.85) * 0.05 * s.amp, 53 + s.pulse * 4 * s.pop);
  };
});

/* 16. ドミノラン：球が1枚目を倒し、連鎖の横を追走する
   球はドミノ列にめり込まないよう、接触後に跳ね返って横のレーンへ
   入り、倒れる波の少し後ろを転がる。ドミノは等間隔（弧長）配置で、
   正しい回転軸（底の前縁）で倒れ、前のドミノに寄りかかる角度で
   止まるため、倒れた同士も交差しない。 */
defScene("ドミノラン", 1, function (g, p) {
  var GY = -2.6;                       /* 床の高さ */
  addGround(g, p, GY, 11.5);
  var N = 23, DH = 1.35, DT = 0.24, DW = 0.62, FMAX = 1.10; /* 63度 */
  var MR = 0.40, LANE = 0.88;          /* 球の半径／横レーンのずれ */
  /* コース曲線と弧長テーブル（等間隔配置のため） */
  function pathRaw(u) {
    return { x: lerp(-6.1, 6.1, u), z: Math.sin(u * Math.PI * 1.85) * 1.25 };
  }
  var SAMP = 240, samp = [], cum = [0], si;
  for (si = 0; si <= SAMP; si++) samp.push(pathRaw(si / SAMP));
  for (si = 1; si <= SAMP; si++) {
    cum.push(cum[si - 1] + Math.hypot(samp[si].x - samp[si - 1].x,
                                      samp[si].z - samp[si - 1].z));
  }
  var LEN = cum[SAMP], SPACING = LEN / (N - 1);
  function posAtArc(a) {
    var aa = clamp(a, 0, LEN), lo = 0, hi = SAMP;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (cum[mid] < aa) lo = mid + 1; else hi = mid; }
    var i1 = Math.max(1, lo), seg = Math.max(1e-6, cum[i1] - cum[i1 - 1]);
    var f = clamp((aa - cum[i1 - 1]) / seg, 0, 1);
    var x = lerp(samp[i1 - 1].x, samp[i1].x, f);
    var z = lerp(samp[i1 - 1].z, samp[i1].z, f);
    var tx = samp[i1].x - samp[i1 - 1].x, tz = samp[i1].z - samp[i1 - 1].z;
    var tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    if (a < 0) { x += tx * a; z += tz * a; }
    if (a > LEN) { x += tx * (a - LEN); z += tz * (a - LEN); }
    return { x: x, z: z, tx: tx, tz: tz, nx: -tz, nz: tx };
  }
  var dominoes = makeInst(g, rbox(DW, DH, DT, 0.07), "candy", N, p,
    function (i) { return Math.floor(i / 3); });
  var pads = makeInst(g, rbox(0.80, 0.045, 0.46, 0.02), "matte", N, p,
    function (i) { return Math.floor(i / 3) + 3; }, false);
  /* 台座は色を落として、倒れたドミノと混ざらないようにする */
  pads.mesh.material = new THREE.MeshStandardMaterial({
    color: 0x6f6486, roughness: 0.85, envMapIntensity: 0.12
  });
  var pips = makeInst(g, GEO.disc, "glow", N * 2, p,
    function () { return 1; }, false);
  /* 横レーンの目印ダッシュ */
  var dashCount = Math.floor((LEN + 2.4) / 0.62);
  var dashes = makeInst(g, rbox(0.18, 0.035, 0.42, 0.015), "matte", dashCount, p,
    function () { return 1; }, false);
  for (si = 0; si < dashCount; si++) {
    var da = -1.7 + si * 0.62, dp = posAtArc(da);
    dashes.set(si, dp.x + dp.nx * LANE, GY + 0.018, dp.z + dp.nz * LANE,
      0, Math.atan2(dp.tx, dp.tz), 0, 1);
  }
  dashes.done();
  /* スタートゲート（球がくぐる） */
  var sg = posAtArc(-3.05), sgYaw = Math.atan2(sg.tx, sg.tz);
  [-0.56, 0.56].forEach(function (off) {
    var post = addMesh(g, rbox(0.16, 1.12, 0.16, 0.05), p, 3, "candy",
      sg.x + sg.nx * off, GY + 0.56, sg.z + sg.nz * off);
    post.rotation.y = sgYaw;
  });
  var bar = addMesh(g, rbox(1.30, 0.16, 0.16, 0.05), p, 1, "candy",
    sg.x, GY + 1.16, sg.z);
  bar.rotation.y = sgYaw;
  var marble = addMesh(g, GEO.sphere, p, 0, "chrome", 0, 0, 0, MR);
  var marbleBlob = addBlobShadow(g, MR * 1.25, 0.34);
  var trail = makeInst(g, GEO.sphereLo, "glow", 7, p, function () { return 0; }, false);
  var goalBall = addMesh(g, GEO.sphere, p, 4, "candy", 0, 0, 0, 0.50);
  var goalBlob = addBlobShadow(g, 0.62, 0.30);
  var starPos = posAtArc(LEN + 1.05);
  var pole = addMesh(g, rbox(0.14, 1.85, 0.14, 0.04), p, 3, "matte",
    starPos.x + starPos.nx * -0.62, GY + 0.92, starPos.z + starPos.nz * -0.62);
  pole.castShadow = false;
  var goal = addMesh(g, GEO.star, p, 1, "glow",
    starPos.x + starPos.nx * -0.62, GY + 1.95, starPos.z + starPos.nz * -0.62, 0.85);
  /* タイミング：接触 0.09 → 連鎖が最後まで 0.80 → ゴール 0.90 */
  var CONTACT_T = 0.09, STEP_T = 0.71 / (N - 1), FALL_T = 0.135;
  function fallEase(q) { return 0.55 * (1 - Math.pow(1 - q, 2)) + 0.45 * Math.pow(q, 2.2); }
  function freeAngle(sceneT, i) {
    var q = (sceneT - (CONTACT_T + i * STEP_T)) / FALL_T;
    if (q <= 0) return 0;
    if (q < 1) return FMAX * fallEase(q);
    return FMAX - Math.sin(Math.min((q - 1) * 9, Math.PI)) *
      Math.exp(-(q - 1) * 5) * 0.03;
  }
  function waveArc(sceneT) {
    return clamp((sceneT - CONTACT_T) / STEP_T, 0, N - 1) * SPACING;
  }
  /* 球の軌道（弧長 a と横ずれ lat）。ドミノには接触点でのみ触れる */
  function marbleAt(sceneT) {
    var a, lat;
    if (sceneT < CONTACT_T) {
      var q0 = clamp(sceneT / CONTACT_T, 0, 1);
      a = lerp(-3.0, -(DT / 2 + MR), Math.pow(q0, 1.3));
      lat = 0;
    } else if (sceneT < 0.20) {
      var q1 = (sceneT - CONTACT_T) / 0.11;
      a = lerp(-(DT / 2 + MR), -1.45, easeOut(q1));
      lat = LANE * smoothstep(q1);
    } else {
      var lag = 1.45;
      if (sceneT > 0.78) {
        lag = lerp(1.45, -0.42, smoothstep(clamp((sceneT - 0.78) / 0.12, 0, 1)));
      }
      var target = Math.min(waveArc(sceneT) - lag, LEN + 0.42);
      if (sceneT > 0.90) target += 0.30 * smoothstep(clamp((sceneT - 0.90) / 0.10, 0, 1));
      a = sceneT < 0.50
        ? lerp(-1.45, target, smoothstep(clamp((sceneT - 0.20) / 0.30, 0, 1)))
        : target;
      lat = LANE;
    }
    var pos = posAtArc(a);
    return {
      a: a, lat: lat,
      x: pos.x + pos.nx * lat, z: pos.z + pos.nz * lat,
      tx: pos.tx, tz: pos.tz
    };
  }
  var angles = new Array(N), lastSceneT = 0;
  return function (s) {
    var i;
    for (i = 0; i < N; i++) angles[i] = freeAngle(s.sceneT, i);
    /* 前のドミノに寄りかかる角度で止める（交差・めり込み防止） */
    for (i = N - 2; i >= 0; i--) {
      var cap = angles[i + 1] + Math.max(0.015, 0.25 - 0.225 * angles[i + 1]);
      if (angles[i] > cap) angles[i] = cap;
    }
    for (i = 0; i < N; i++) {
      var pos = posAtArc(i * SPACING);
      var yaw = Math.atan2(pos.tx, pos.tz);
      var fall = angles[i], sf = Math.sin(fall), cf = Math.cos(fall);
      var baseY = GY + 0.045;
      pads.set(i, pos.x, GY + 0.022, pos.z, 0, yaw, 0, 1);
      dominoes.set(i,
        pos.x + pos.tx * (DT / 2 * (1 - cf) + DH / 2 * sf),
        baseY + DH / 2 * cf + DT / 2 * sf,
        pos.z + pos.tz * (DT / 2 * (1 - cf) + DH / 2 * sf),
        fall, yaw, 0, 1);
      /* 表裏の丸い目印（倒れる動きが読み取りやすくなる） */
      var cx = pos.x + pos.tx * (DT / 2 * (1 - cf) + DH / 2 * sf);
      var cy = baseY + DH / 2 * cf + DT / 2 * sf;
      var cz = pos.z + pos.tz * (DT / 2 * (1 - cf) + DH / 2 * sf);
      var ux = pos.tx * sf, uy = cf, uz = pos.tz * sf;          /* 長軸方向 */
      var nx2 = -pos.tx * cf, ny2 = sf, nz2 = -pos.tz * cf;     /* 背面法線 */
      var off = DT / 2 + 0.012, up = DH * 0.20;
      pips.set(i * 2, cx + ux * up + nx2 * off, cy + uy * up + ny2 * off,
        cz + uz * up + nz2 * off, fall + Math.PI, yaw, 0, 0.14);
      pips.set(i * 2 + 1, cx + ux * up - nx2 * off, cy + uy * up - ny2 * off,
        cz + uz * up - nz2 * off, fall, yaw, 0, 0.14);
    }
    dominoes.done(); pads.done(); pips.done();
    /* 接触の瞬間に小さなバースト＋音のアクセント */
    if (started && s.sceneT > lastSceneT) {
      for (i = 0; i < N; i++) {
        var trig = CONTACT_T + i * STEP_T;
        if (lastSceneT < trig && s.sceneT >= trig) {
          var cp = posAtArc(Math.min(i * SPACING + SPACING * 0.7, LEN));
          spawnBurst3D(new THREE.Vector3(cp.x * curMirror, GY + DH * 0.82, cp.z),
            i === 0 ? 16 : 6, i === 0 ? 2.6 : 1.5, p);
          /* 音は最初の接触だけ。連鎖のたびにクリックを鳴らすと
             接触間隔（約224ms）が16分グリッド（約217ms×2）と
             少しずつずれてハットとフラムになるため鳴らさない */
          if (i === 0) sceneAccent(0.10, false);
        }
      }
      if (lastSceneT < 0.90 && s.sceneT >= 0.90) {
        var gp = posAtArc(LEN + 0.9);
        spawnBurst3D(new THREE.Vector3(gp.x * curMirror, GY + 1.3, gp.z), 34, 3.6, p);
        spawnShock(new THREE.Vector3(gp.x * curMirror, GY + 1.1, gp.z),
          palColor(p, 1), 3.2);
        /* ゴールも16分グリッド上の柔らかいアクセントだけにする
           （32分のきらめきアルペジオはBGM側のsparkleと重なる） */
        sceneAccent(0.13, true);      }
    }
    lastSceneT = s.sceneT;
    var mp = marbleAt(s.sceneT);
    marble.position.set(mp.x, GY + MR + 0.02, mp.z);
    marble.rotation.z = -mp.a / MR;
    marble.rotation.x = Math.atan2(mp.tz, Math.max(0.35, mp.tx)) * 0.35;
    marbleBlob.position.set(mp.x, GY + 0.012, mp.z);
    for (i = 0; i < 7; i++) {
      var tp = marbleAt(Math.max(0, s.sceneT - (i + 1) * 0.0075));
      var tSpeed = Math.hypot(mp.x - tp.x, mp.z - tp.z);
      trail.set(i, tp.x, GY + MR + 0.02, tp.z, 0, 0, 0,
        Math.max(0.001, 0.19 * (1 - i / 9) * clamp(tSpeed * 2.2, 0, 1)));
    }
    trail.done();
    /* ゴールボール：球に小突かれて跳ねて転がる */
    var gq = clamp((s.sceneT - 0.90) / 0.10, 0, 1);
    var gPos = posAtArc(LEN + 1.32 + 0.85 * easeOut(gq));
    var gHop = gq > 0 ? Math.abs(Math.sin(gq * Math.PI * 2.2)) * 0.42 * (1 - gq * 0.5) : 0;
    goalBall.position.set(gPos.x + gPos.nx * LANE, GY + 0.52 + gHop,
      gPos.z + gPos.nz * LANE);
    goalBall.rotation.z = -(LEN + gq * 0.85) / 0.50;
    goalBlob.position.set(goalBall.position.x, GY + 0.012, goalBall.position.z);
    goalBlob.scale.setScalar(0.62 * (1 - gHop * 0.35));
    var hit = smoothstep(clamp((s.sceneT - 0.88) / 0.09, 0, 1));
    goal.rotation.z = s.t * 1.6;
    goal.position.y = GY + 1.95 + hit * 0.35 + Math.sin(s.t * 3) * 0.06;
    goal.scale.setScalar((0.82 + hit * 0.42) * (1 + s.pulse * 0.10 * s.pop));
    var wp = posAtArc(waveArc(s.sceneT));
    var focusX = lerp(mp.x, wp.x, 0.45);
    setCam(focusX * 0.55 + Math.sin(s.t * 0.7) * 0.8 * s.amp, 3.9,
      fitDist(11.8), focusX * 0.72, -1.55, 0.30,
      Math.sin(s.t * 1.0) * 0.035 * s.amp, 53 + s.pulse * 3 * s.pop);
  };
});

/* 17. ボールピット：3つのゲートをくぐるボール＋ピット
   ゲートはレーンごとに前後・高さ・大きさをずらして分離し、
   ボールは各ゲートの中心を跳んでくぐる（リング同士も
   ボールとリングもめり込まない配置）。 */
defScene("ボールピット", 4, function (g, p) {
  var GY = -2.9, BR = 0.46, BASE_Y = GY + 0.50;  /* 床／ボール半径／転がり高さ */
  addGround(g, p, GY, 12);
  var LANES = 3, PER = 5;
  var laneZ = [-3.05, 0, 3.05], laneColor = [0, 2, 3];
  var gateX = [-2.2, 0, 2.2], gateR = [0.98, 1.10, 1.22];
  var gateY = [-1.30, -1.50, -1.30];
  var gates = [], gateSpins = [], bins = [];
  for (var l = 0; l < LANES; l++) {
    /* レーンの帯と縁の発光ライン */
    var strip = new THREE.Mesh(rbox(13.6, 0.04, 1.15, 0.02),
      new THREE.MeshStandardMaterial({
        color: palColor(p, laneColor[l]).multiplyScalar(0.30),
        roughness: 0.72, envMapIntensity: 0.18
      }));
    strip.position.set(-0.4, GY + 0.02, laneZ[l]);
    strip.receiveShadow = true;
    g.add(strip);
    [-0.60, 0.60].forEach(function (off) {
      var edge = addMesh(g, rbox(13.6, 0.045, 0.07, 0.02), p, laneColor[l],
        "glow", -0.4, GY + 0.045, laneZ[l] + off);
      edge.castShadow = false;
    });
    /* ゲート：リング＋回るビーズ＋後ろ側の支柱（ボール軌道と干渉しない） */
    var gateGroup = new THREE.Group();
    gateGroup.position.set(gateX[l], gateY[l], laneZ[l]);
    gateGroup.rotation.y = Math.PI / 2;
    g.add(gateGroup);
    var spin = new THREE.Group();
    gateGroup.add(spin);
    var torus = new THREE.Mesh(new THREE.TorusGeometry(gateR[l], 0.15, 16, 56),
      mat(p, laneColor[l], "candy"));
    torus.castShadow = true;
    spin.add(torus);
    for (var b = 0; b < 4; b++) {
      var ba = b / 4 * TAU + 0.4;
      var bead = new THREE.Mesh(GEO.sphereLo, mat(p, laneColor[l] + 1, "candy"));
      bead.position.set(Math.cos(ba) * gateR[l], Math.sin(ba) * gateR[l], 0);
      bead.scale.setScalar(0.17);
      bead.castShadow = true;
      spin.add(bead);
    }
    gates.push(gateGroup); gateSpins.push(spin);
    var pillarTop = gateY[l] - gateR[l] - 0.26;
    var pillar = addMesh(g, rbox(0.20, pillarTop - GY, 0.20, 0.05), p, 5, "matte",
      gateX[l] + 0.44, (GY + pillarTop) / 2, laneZ[l]);
    pillar.castShadow = false;
    var arm = addMesh(g, rbox(0.52, 0.13, 0.16, 0.04), p, 5, "matte",
      gateX[l] + 0.22, gateY[l] - gateR[l] - 0.245, laneZ[l]);
    arm.castShadow = false;
    var baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.10, 28),
      mat(p, laneColor[l], "matte"));
    baseDisc.position.set(gateX[l] + 0.44, GY + 0.05, laneZ[l]);
    baseDisc.receiveShadow = true;
    g.add(baseDisc);
    var gateBlob = addBlobShadow(g, 1.35, 0.24);
    gateBlob.position.set(gateX[l], GY + 0.012, laneZ[l]);
    /* 坂道（ボールが表面を転がる角度に合わせる） */
    var ramp = addMesh(g, rbox(3.1, 0.20, 1.35, 0.06), p, 5, "matte",
      -6.87, -2.07, laneZ[l]);
    ramp.rotation.z = -0.603;
    [-0.62, 0.62].forEach(function (off) {
      var rail = addMesh(g, rbox(3.1, 0.16, 0.10, 0.04), p, laneColor[l], "candy",
        -6.77, -1.92, laneZ[l] + off);
      rail.rotation.z = -0.603;
    });
    var rampPost = addMesh(g, rbox(0.22, 1.7, 1.1, 0.05), p, 5, "matte",
      -7.9, GY + 0.85, laneZ[l]);
    rampPost.castShadow = false;
    /* 回収ビン：開いた上面＋低い前面リップ（ボールが跳び込む） */
    var bin = new THREE.Group();
    bin.position.set(6.9, GY, laneZ[l]);
    g.add(bin); bins.push(bin);
    var glass = mat(p, laneColor[l], "glass");
    function binWall(w, h, d, x, y, z) {
      var m = new THREE.Mesh(rbox(w, h, d, 0.04), glass);
      m.position.set(x, y, z);
      bin.add(m);
      return m;
    }
    binWall(1.7, 0.12, 1.9, 0, 0.06, 0);
    binWall(0.12, 1.5, 1.9, 0.79, 0.75, 0);
    binWall(1.7, 1.5, 0.12, 0, 0.75, -0.89);
    binWall(1.7, 1.5, 0.12, 0, 0.75, 0.89);
    binWall(0.12, 0.55, 1.9, -0.79, 0.275, 0);
    var binBlob = addBlobShadow(g, 1.25, 0.24);
    binBlob.position.set(6.9, GY + 0.012, laneZ[l]);
  }
  var runners = makeInst(g, GEO.sphere, "candy", LANES * PER, p, function (i) {
    return laneColor[Math.floor(i / PER)];
  });
  var runnerBlobs = makeInst(g, new THREE.PlaneGeometry(2, 2), "blob",
    LANES * PER, p, function () { return 0; }, false);
  runnerBlobs.mesh.material = blobMaterial(0.30);
  runnerBlobs.mesh.renderOrder = 1;
  /* ピット：等間隔グリッドで重ならないボール列 */
  var pitRows = [4.85, 5.63, 6.41], pitPer = 15;
  var pit = makeInst(g, GEO.sphere, "candy", pitRows.length * pitPer, p,
    function (i) { return i; });
  var pitWall = addMesh(g, rbox(13.8, 0.85, 0.30, 0.12), p, 4, "matte", 0, GY + 0.425, 7.05);
  pitWall.castShadow = false;
  return function (s) {
    var idx = 0, l, k, i;
    for (l = 0; l < LANES; l++) {
      var gatePop = 1, hopH = gateY[l] - BASE_Y;
      for (k = 0; k < PER; k++) {
        var prog = fract(s.sceneT * (s.sceneBeats / 4) * 1.0 + k / PER + l * 0.17);
        var x = lerp(-7.7, 6.9, prog), y, sc = BR;
        if (x < -5.4) {
          y = -0.82 + (x + 7.7) * (-1.58 / 2.3);   /* 坂の表面を転がる */
        } else {
          var gateNear = Math.exp(-Math.pow((x - gateX[l]) / 1.55, 2));
          var bounce = 0.16 * Math.abs(Math.sin((x + 5.4) * 2.4 + l * 1.7)) *
            (1 - Math.exp(-Math.pow((x - gateX[l]) / 1.3, 2)));
          y = BASE_Y + hopH * gateNear + bounce;
          y += 1.05 * Math.exp(-Math.pow((x - 6.75) / 1.05, 2));  /* ビンへ跳ぶ */
          gatePop = Math.max(gatePop, 1 + gateNear * 0.10 * s.pop);
          sc = BR * (1 + gateNear * 0.10 * s.pop);
        }
        if (prog < 0.03) sc *= 0.35 + 0.65 * smoothstep(prog / 0.03);
        if (x > 6.55) {  /* ビンの中で小さくなって回収される */
          var drop = clamp((x - 6.55) / 0.35, 0, 1);
          y -= 0.85 * drop * drop;
          sc *= 1 - 0.55 * smoothstep(drop);
        }
        runners.set(idx, x, y, laneZ[l], 0, 0, -x / BR, sc);
        var hgt = clamp((y - BASE_Y) / 1.1, 0, 1);
        runnerBlobs.set(idx, x, GY + 0.055, laneZ[l], -Math.PI / 2, 0, 0,
          BR * 1.3 * (1 - hgt * 0.45));
        idx++;
      }
      gates[l].scale.setScalar(gatePop);
      gateSpins[l].rotation.z = s.t * 0.9 * (l % 2 ? -1 : 1) + l * 1.3;
      bins[l].scale.setScalar(1 + s.pulse * 0.025 * s.pop);
    }
    runners.done(); runnerBlobs.done();
    idx = 0;
    for (var r = 0; r < pitRows.length; r++) {
      for (i = 0; i < pitPer; i++) {
        var px = -6.3 + i * 0.9 + (r % 2) * 0.45;
        var bounce2 = Math.abs(Math.sin(s.t * 3.0 + i * 0.9 + r * 1.4)) *
          0.10 * (0.5 + s.pop * 0.5);
        pit.set(idx++, px, GY + 0.44 + bounce2, pitRows[r], 0, 0, 0, 0.44);
      }
    }
    pit.done();
    var ang = Math.sin(s.t * 0.65) * 0.30 * s.amp;
    var dist = fitDist(13.0 - Math.sin(s.sceneT * Math.PI) * 1.0);
    setCam(Math.sin(ang) * dist, 4.6, Math.cos(ang) * dist,
      0, -1.55, 0.35, Math.sin(s.t * 0.9) * 0.03 * s.amp, 52 + s.pulse * 3 * s.pop);
  };
});

/* 18. ターゲットヒット：3Dリングと球の命中演出 */
defScene("ターゲットヒット", 0, function (g, p) {
  var radii = [3.25, 2.45, 1.68, 0.95];
  var rings = [];
  for (var i = 0; i < 4; i++) {
    var r = addMesh(g, new THREE.TorusGeometry(radii[i], 0.30 - i * 0.035, 18, 72),
      p, i * 2, i % 2 ? "matte" : "candy", 0, 0.25, -i * 0.22);
    rings.push(r);
  }
  var center = addMesh(g, GEO.sphere, p, 1, "glow", 0, 0.25, 0.15, 0.58);
  center.castShadow = false;
  var heart = addMesh(g, GEO.heart, p, 0, "candy", 0, 0.25, 0.75, 0.62);
  var ball = addMesh(g, GEO.sphere, p, 2, "chrome", 0, 0, 0, 0.5);
  var trail = makeInst(g, GEO.sphereLo, "glow", 9, p, function (i) { return 2; }, false);
  var corners = makeInst(g, GEO.star, "candy", 4, p, function (i) { return i + 1; });
  return function (s) {
    var i;
    for (i = 0; i < 4; i++) {
      var ripple = Math.exp(-s.beatPhase * 3.2) * Math.sin(s.beatPhase * 14 - i * 1.2);
      rings[i].scale.setScalar(1 + ripple * 0.055 * s.pop + s.pulse * 0.02);
      rings[i].rotation.z = s.t * (i % 2 ? -0.55 : 0.55) + i * 0.4;
      rings[i].position.z = -i * 0.22 + Math.sin(s.t * 2.2 + i * 1.4) * 0.10;
    }
    center.scale.setScalar(0.58 * (1 + s.pulse * 0.5 * s.pop));
    heart.rotation.y = Math.sin(s.t * 2.0) * 0.5;
    heart.scale.setScalar(0.62 * (1 + s.pulse * 0.35 * s.pop));
    /* 拍の瞬間に命中するよう飛んでくる球 */
    var startX = [3.4, -3.4, 3.0, -3.0][s.beatInScene % 4];
    var startY = [-2.8, -2.8, 3.0, 3.0][s.beatInScene % 4];
    var fly = easeIn(clamp((s.beatPhase - 0.42) / 0.58, 0, 1));
    var bx = lerp(startX, 0, fly), by = lerp(startY, 0.25, fly);
    var bz = lerp(6.5, 0.55, fly);
    ball.position.set(bx, by + Math.sin(fly * Math.PI) * 0.7, bz);
    ball.rotation.set(s.t * 6, s.t * 4, 0);
    ball.scale.setScalar(0.5 * (1 - fly * 0.25) * (s.beatPhase < 0.42 ? 1 + Math.sin(s.t * 9) * 0.12 : 1));
    for (i = 0; i < 9; i++) {
      var tf = clamp(fly - i * 0.045, 0, 1);
      trail.set(i, lerp(startX, 0, tf), lerp(startY, 0.25, tf) + Math.sin(tf * Math.PI) * 0.7,
        lerp(6.5, 0.55, tf), 0, 0, 0, 0.20 * (1 - i / 10) * (fly > 0.02 ? 1 : 0.001));
    }
    trail.done();
    var cornerPos = [[-4.6, 3.1], [4.6, 3.1], [-4.6, -2.7], [4.6, -2.7]];
    for (i = 0; i < 4; i++) {
      var active = i === s.beatInScene % 4;
      corners.set(i, cornerPos[i][0], cornerPos[i][1], -0.5,
        0, s.t * 2.2 * (i % 2 ? -1 : 1), s.t * 1.8,
        0.55 * (active ? 1 + s.pulse * 0.55 * s.pop : 1));
    }
    corners.done();
    /* 拍ごとに四隅へ視線が跳ぶカメラ */
    var targets = [[-1, 0.7], [1, 0.7], [1, -0.7], [-1, -0.7]];
    var cur = targets[s.beatInScene % 4], prv = targets[(s.beatInScene + 3) % 4];
    var m = smoothstep(clamp(s.beatPhase * 2.4, 0, 1));
    setCam(lerp(prv[0], cur[0], m) * 1.7 * s.amp,
      0.4 + lerp(prv[1], cur[1], m) * 1.15 * s.amp,
      fitDist(11.6 - s.pulse * 0.9 * s.pop), 0, 0.25, 0,
      Math.sin(s.t * 1.2) * 0.04 * s.amp, 52 + s.pulse * 6 * s.pop);
  };
});

/* 19. 螺旋マーブルラン：らせんレールを転がり落ちるマーブル */
defScene("螺旋マーブルラン", 2, function (g, p) {
  addGround(g, p, -4.8, 10);
  var column = addMesh(g, new THREE.CapsuleGeometry(0.62, 7.2, 8, 20), p, 4, "glass", 0, 0, 0);
  column.castShadow = false;
  for (var rail = 0; rail < 2; rail++) {
    var pts = [];
    for (var i = 0; i <= 120; i++) {
      var u = i / 120, a = u * TAU * 3 + rail * 0.55;
      pts.push(new THREE.Vector3(Math.cos(a) * 2.45, 4.15 - u * 8.3 - rail * 0.22, Math.sin(a) * 2.45));
    }
    var tube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 180, 0.075, 8),
      mat(p, rail === 0 ? 3 : 0, "chrome"));
    tube.castShadow = true;
    g.add(tube);
  }
  var marbles = makeInst(g, GEO.sphere, "candy", 30, p, function (i) { return i; });
  var rings = makeInst(g, new THREE.TorusGeometry(3.15, 0.07, 10, 60), "glow", 5, p,
    function (i) { return i + 1; }, false);
  var goal = addMesh(g, GEO.star, p, 1, "glow", 0, -4.0, 0, 0.95);
  goal.castShadow = false;
  return function (s) {
    var i;
    for (i = 0; i < 30; i++) {
      var u = fract(i / 30 + s.t * 0.052);
      var a = u * TAU * 3 + 0.27;
      var fade = clamp(u / 0.04, 0, 1) * clamp((1 - u) / 0.04, 0, 1);
      marbles.set(i, Math.cos(a) * 2.45, 4.35 - u * 8.3, Math.sin(a) * 2.45,
        s.t * 4 + i, a, 0, 0.36 * fade * (1 + s.pulse * 0.08 * s.pop));
    }
    marbles.done();
    for (i = 0; i < 5; i++) {
      rings.set(i, 0, -3.3 + i * 1.65 + Math.sin(s.t * 2 + i) * 0.12, 0,
        Math.PI / 2, 0, 0, 1 + Math.sin(s.t * 2.6 + i * 1.3) * 0.05 + s.pulse * 0.04 * s.pop);
    }
    rings.done();
    goal.rotation.z = s.t * 2.0;
    goal.scale.setScalar(0.95 * (1 + s.pulse * 0.25 * s.pop));
    var camY = lerp(3.2, -1.4, easeInOut(s.sceneT));
    var ang = Math.sin(s.t * 0.75) * 0.85 * s.amp;
    var dist = fitDist(11.6);
    setCam(Math.sin(ang) * dist, camY + 1.6, Math.cos(ang) * dist,
      0, camY * 0.66, 0, (s.sceneT - 0.5) * 0.26 * s.amp, 54 + s.pulse * 3 * s.pop);
  };
});

/* 20. 歯車クロック：噛み合う歯車と時計の針 */
defScene("歯車クロック", 3, function (g, p) {
  addGround(g, p, -3.7, 10.5);
  var face = new THREE.Mesh(GEO.disc, mat(p, 4, "glass"));
  face.scale.setScalar(4.35); face.position.set(0, 0.35, -1.05);
  g.add(face);
  var gearDefs = [
    { x: 0, y: 0.35, r: 2.35, teeth: 14, speed: 0.85, ci: 1 },
    { x: -3.15, y: 2.15, r: 1.35, teeth: 10, speed: -1.48, ci: 3 },
    { x: 3.25, y: 1.95, r: 1.20, teeth: 10, speed: -1.66, ci: 0 },
    { x: -2.95, y: -2.05, r: 1.15, teeth: 10, speed: -1.74, ci: 2 },
    { x: 3.05, y: -2.15, r: 1.45, teeth: 12, speed: -1.38, ci: 5 }
  ];
  var totalTeeth = 0, gi, ti;
  for (gi = 0; gi < gearDefs.length; gi++) totalTeeth += gearDefs[gi].teeth;
  var teeth = makeInst(g, rbox(0.34, 0.52, 0.42, 0.09), "candy", totalTeeth, p,
    function (i) { return i; });
  var gearGroups = [];
  for (gi = 0; gi < gearDefs.length; gi++) {
    var d = gearDefs[gi];
    var grp = new THREE.Group();
    grp.position.set(d.x, d.y, 0);
    g.add(grp);
    var rim = addMesh(grp, new THREE.TorusGeometry(d.r, 0.20, 14, 56), p, d.ci, "candy", 0, 0, 0);
    rim.scale.setScalar(1);
    addMesh(grp, GEO.sphere, p, d.ci + 2, "chrome", 0, 0, 0.12, 0.42);
    for (var sp = 0; sp < 3; sp++) {
      var spoke = addMesh(grp, rbox(d.r * 1.72, 0.26, 0.30, 0.09), p, d.ci + 1, "matte", 0, 0, -0.05);
      spoke.rotation.z = sp * Math.PI / 3;
    }
    gearGroups.push(grp);
  }
  var hourHand = new THREE.Group(); hourHand.position.set(0, 0.35, 0.55); g.add(hourHand);
  addMesh(hourHand, rbox(0.20, 1.55, 0.14, 0.06), p, 0, "glow", 0, 0.62, 0);
  var minHand = new THREE.Group(); minHand.position.set(0, 0.35, 0.72); g.add(minHand);
  addMesh(minHand, rbox(0.14, 2.25, 0.12, 0.05), p, 3, "glow", 0, 0.95, 0);
  var orbs = makeInst(g, GEO.sphereLo, "glow", 12, p, function (i) { return i; }, false);
  return function (s) {
    var idx = 0, gi, ti;
    for (gi = 0; gi < gearDefs.length; gi++) {
      var d = gearDefs[gi];
      var rot = s.t * d.speed * (0.7 + s.pop * 0.35) + gi * 0.7;
      gearGroups[gi].rotation.z = rot;
      var gs = 1 + s.pulse * 0.025 * s.pop;
      gearGroups[gi].scale.setScalar(gs);
      for (ti = 0; ti < d.teeth; ti++) {
        var a = rot + (ti / d.teeth) * TAU;
        teeth.set(idx++, d.x + Math.cos(a) * (d.r + 0.30) * gs,
          d.y + Math.sin(a) * (d.r + 0.30) * gs, 0, 0, 0, a - Math.PI / 2, gs);
      }
    }
    teeth.done();
    hourHand.rotation.z = -s.t * 0.55;
    minHand.rotation.z = -s.beatTotal * (TAU / 12) - s.beatPhase * 0.4;
    for (ti = 0; ti < 12; ti++) {
      var a2 = (ti / 12) * TAU;
      var active = ti === (Math.floor(s.beatTotal) % 12);
      orbs.set(ti, Math.cos(a2) * 4.05, 0.35 + Math.sin(a2) * 4.05, -0.55,
        0, 0, 0, active ? 0.24 + s.pulse * 0.16 * s.pop : 0.15);
    }
    orbs.done();
    var ang = Math.sin(s.t * 0.8) * 0.55 * s.amp;
    var dist = fitDist(11.8 - Math.sin(s.sceneT * Math.PI) * 1.6);
    setCam(Math.sin(ang) * dist, 1.7 + Math.cos(s.t * 0.7) * 1.1 * s.amp,
      Math.cos(ang) * dist, 0, 0.3, 0,
      Math.sin(s.t * 0.9) * 0.05 * s.amp, 52 + s.pulse * 3 * s.pop);
  };
});

/* 21. メタボール：くっついて離れる液体の球 */
defScene("メタボール", 0, function (g, p) {
  addGround(g, p, -3.6, 10);
  var blobTypes = ["candy", "glass", "chrome", "candy", "glass", "candy", "chrome"];
  var blobs = [], cores = [];
  for (var i = 0; i < 7; i++) {
    blobs.push(addMesh(g, GEO.sphere, p, i, blobTypes[i], 0, 0, 0, 1));
    if (i % 2 === 0) {
      var core = addMesh(g, GEO.sphere, p, i + 2, "glow", 0, 0, 0, 0.4);
      core.castShadow = false;
      cores.push({ mesh: core, idx: i });
    }
  }
  var bridges = makeInst(g, GEO.sphere, "candy", 42, p, function (i) { return Math.floor(i / 6); }, false);
  var ring = addMesh(g, new THREE.TorusGeometry(3.2, 0.06, 12, 72), p, 2, "glass", 0, 0.2, 0);
  ring.castShadow = false;
  var drops = makeInst(g, GEO.sphereLo, "glow", 26, p, function (i) { return i + 1; }, false);
  return function (s) {
    var pos = [], i, k;
    for (i = 0; i < 7; i++) {
      var ph = i * 2.399;
      var pull = 0.55 + 0.45 * Math.sin(s.t * 1.15 + ph);
      var x = Math.cos(s.t * 0.9 + ph) * 2.30 * pull;
      var y = 0.25 + Math.sin(s.t * 1.35 + ph * 1.7) * 1.35 * pull;
      var z = Math.sin(s.t * 0.75 + ph) * 1.5 * pull;
      var base = i === 0 ? 1.35 : 0.72 + hash(i * 7.7) * 0.38;
      var sq = 1 + Math.sin(s.t * 4.2 + ph) * 0.20 + s.pulse * 0.14 * s.pop;
      blobs[i].position.set(x, y, z);
      blobs[i].scale.set(base * sq, base / sq, base * sq);
      blobs[i].rotation.y = s.t * (0.6 + i * 0.13);
      pos.push({ x: x, y: y, z: z, r: base });
    }
    for (i = 0; i < cores.length; i++) {
      var b = pos[cores[i].idx];
      cores[i].mesh.position.set(b.x, b.y, b.z + b.r * 0.35);
      cores[i].mesh.scale.setScalar(b.r * 0.42 * (1 + s.pulse * 0.35 * s.pop));
    }
    var idx = 0;
    for (i = 1; i < 7; i++) {
      for (k = 1; k <= 6; k++) {
        var u = k / 7;
        var d0 = Math.hypot(pos[i].x - pos[0].x, pos[i].y - pos[0].y, pos[i].z - pos[0].z);
        var sc = clamp(1.9 - d0 * 0.42, 0.05, 0.62) * Math.sin(u * Math.PI);
        bridges.set(idx++,
          lerp(pos[0].x, pos[i].x, u), lerp(pos[0].y, pos[i].y, u),
          lerp(pos[0].z, pos[i].z, u), 0, 0, 0, Math.max(0.02, sc));
      }
    }
    bridges.done();
    ring.position.y = 0.25 + Math.sin(s.t * 1.8) * 0.2;
    ring.rotation.set(1.2 + Math.sin(s.t * 0.7) * 0.3, s.t * 0.55, 0);
    for (i = 0; i < 26; i++) {
      var a = s.t * 1.1 + (i / 26) * TAU;
      drops.set(i, Math.cos(a) * (3.4 + Math.sin(s.t * 2 + i) * 0.5),
        0.25 + Math.sin(a * 3 + s.t) * 1.9, Math.sin(a) * 2.6,
        0, 0, 0, 0.11 + hash(i * 3.3) * 0.09);
    }
    drops.done();
    var ang = Math.sin(s.t * 0.75) * 0.62 * s.amp;
    var dist = fitDist(11.0 - Math.sin(s.sceneT * Math.PI) * 1.8);
    setCam(Math.sin(ang) * dist, 2.3 + Math.cos(s.t * 0.85) * 0.9, Math.cos(ang) * dist,
      0, 0.2, 0, Math.sin(s.t * 0.85) * 0.05 * s.amp, 53 + s.pulse * 4 * s.pop);
  };
});

/* 22. クリスタル洞窟：上下から生える結晶と浮遊ジェム */
defScene("クリスタル洞窟", 4, function (g, p) {
  addGround(g, p, -3.9, 11.5);
  var floor = makeInst(g, GEO.cone, "candy", 92, p, function (i) { return i; });
  var ceil = makeInst(g, GEO.cone, "candy", 44, p, function (i) { return i + 3; });
  var gems = makeInst(g, GEO.octa, "glow", 38, p, function (i) { return i + 1; }, false);
  var hero = addMesh(g, GEO.cone, p, 3, "glass", 0, -1.15, -0.6, 1);
  hero.scale.set(1.9, 3.6, 1.9);
  var core = addMesh(g, GEO.octa, p, 1, "glow", 0, 0.9, -0.6, 0.72);
  core.castShadow = false;
  var ring = addMesh(g, new THREE.TorusGeometry(2.5, 0.07, 10, 64), p, 0, "glow", 0, 0.9, -0.6);
  ring.castShadow = false;
  return function (s) {
    var i;
    for (i = 0; i < 92; i++) {
      var a = hash(i * 3.17) * TAU;
      var rad = 1.9 + hash(i * 5.71) * 5.6;
      var x = Math.cos(a) * rad, z = Math.sin(a) * rad * 0.72 - 0.6;
      var h = 0.9 + hash(i * 8.13) * 2.9;
      var grow = 1 + Math.sin(s.t * 2.2 + i * 1.7) * 0.05 + s.pulse * 0.05 * s.pop;
      floor.set(i, x, -3.9 + (h * 0.75) * grow, z,
        (hash(i * 4.3) - 0.5) * 0.55, hash(i * 6.9) * TAU, (hash(i * 7.7) - 0.5) * 0.55,
        0.55 + hash(i * 9.1) * 0.8, h * grow, 0.55 + hash(i * 9.1) * 0.8);
    }
    floor.done();
    for (i = 0; i < 44; i++) {
      var a2 = hash(i * 11.3) * TAU;
      var rad2 = 2.4 + hash(i * 13.7) * 5.2;
      var h2 = 0.8 + hash(i * 17.9) * 2.2;
      ceil.set(i, Math.cos(a2) * rad2, 5.4 - h2 * 0.72, Math.sin(a2) * rad2 * 0.7 - 0.8,
        Math.PI + (hash(i * 3.9) - 0.5) * 0.5, hash(i * 5.3) * TAU, (hash(i * 6.1) - 0.5) * 0.5,
        0.5 + hash(i * 7.3) * 0.7, h2, 0.5 + hash(i * 7.3) * 0.7);
    }
    ceil.done();
    for (i = 0; i < 38; i++) {
      var ga = s.t * 0.55 + hash(i * 4.7) * TAU;
      var gr = 1.6 + hash(i * 6.3) * 4.4;
      gems.set(i, Math.cos(ga) * gr,
        -1.8 + hash(i * 8.9) * 4.6 + Math.sin(s.t * 2.4 + i * 2.1) * 0.28,
        Math.sin(ga) * gr * 0.7 - 0.6,
        s.t * 2 + i, s.t * 1.7, 0,
        0.20 + hash(i * 3.1) * 0.22 + s.pulse * 0.05 * s.pop);
    }
    gems.done();
    hero.rotation.y = s.t * 0.5;
    hero.scale.set(1.9, 3.6 * (1 + s.pulse * 0.04 * s.pop), 1.9);
    core.rotation.set(s.t * 1.4, s.t * 1.9, 0);
    core.position.y = 0.9 + Math.sin(s.t * 2.0) * 0.24;
    core.scale.setScalar(0.72 * (1 + s.pulse * 0.32 * s.pop));
    ring.position.y = core.position.y;
    ring.rotation.set(1.25 + Math.sin(s.t * 0.8) * 0.25, s.t * 0.7, 0);
    setCam(Math.sin(s.t * 0.85) * 2.0 * s.amp,
      0.9 + Math.cos(s.t * 0.7) * 1.0 * s.amp, fitDist(11.8 - Math.sin(s.sceneT * Math.PI) * 1.6),
      0, 0.1, -0.6, Math.sin(s.t * 0.95) * 0.07 * s.amp, 55 + s.pulse * 4 * s.pop);
  };
});

/* 23. ネオンシティ：ボクセルビルとネオン窓・飛行オーブ */
defScene("ネオンシティ", 5, function (g, p) {
  addGround(g, p, -3.05, 12.5);
  var COLS = 8, ROWS = 6, N = COLS * ROWS;
  var buildings = makeInst(g, GEO.cube, "matte", N, p, function (i) {
    return (i % COLS) + Math.floor(i / COLS) * 2;
  });
  var bData = [];
  var bi;
  for (bi = 0; bi < N; bi++) {
    var bx = (bi % COLS - (COLS - 1) / 2) * 1.52;
    var bz = (Math.floor(bi / COLS) - (ROWS - 1) / 2) * 1.52;
    var centerBoost = Math.max(0, 1 - Math.hypot(bx, bz) / 6.5);
    bData.push({ x: bx, z: bz, h: 1.3 + hash(bi * 7.31) * 2.6 + centerBoost * 2.4 });
  }
  var windows = makeInst(g, rbox(0.20, 0.26, 0.06, 0.02), "glow", 150, p,
    function (i) { return i; }, false);
  var signs = makeInst(g, GEO.capsule, "glow", 18, p, function (i) { return i + 2; }, false);
  var flyers = makeInst(g, GEO.sphereLo, "glow", 16, p, function (i) { return i + 1; }, false);
  var moon = addMesh(g, GEO.sphere, p, 1, "glow", 4.6, 3.9, -5.5, 0.85);
  moon.castShadow = false;
  return function (s) {
    var i;
    for (i = 0; i < N; i++) {
      var d = bData[i];
      var h = d.h * (1 + Math.sin(s.t * 2.6 + d.x * 0.8 + d.z) * 0.03 + s.pulse * 0.035 * s.pop);
      buildings.set(i, d.x, -3.05 + h / 2, d.z, 0, 0, 0, 1.28, h, 1.28);
    }
    buildings.done();
    for (i = 0; i < 150; i++) {
      var bd = bData[Math.floor(hash(i * 3.93) * N)];
      var wy = -2.75 + hash(i * 6.17) * Math.max(0.4, bd.h - 0.5);
      var flicker = hash(i * 9.7 + Math.floor(s.t * 2.2)) > 0.16 ? 1 : 0.25;
      windows.set(i, bd.x + (hash(i * 4.71) - 0.5) * 0.85, wy, bd.z + 0.66,
        0, 0, 0, flicker * (0.8 + s.pulse * 0.25 * s.pop));
    }
    windows.done();
    for (i = 0; i < 18; i++) {
      var sd = bData[Math.floor(hash(i * 12.3) * N)];
      signs.set(i, sd.x + 0.68, -3.05 + sd.h * (0.45 + hash(i * 5.9) * 0.4), sd.z + 0.35,
        0, 0, 0, 0.30, 0.85 + Math.sin(s.t * 3 + i * 2) * 0.12, 0.30);
    }
    signs.done();
    for (i = 0; i < 16; i++) {
      var prog = fract(hash(i * 7.9) + s.t * (0.10 + hash(i * 3.3) * 0.08));
      flyers.set(i, lerp(-8.5, 8.5, prog),
        1.6 + hash(i * 5.1) * 2.6 + Math.sin(s.t * 3 + i * 2.4) * 0.22,
        -3.5 + hash(i * 8.7) * 5.5, 0, 0, 0, 0.17 + s.pulse * 0.04);
    }
    flyers.done();
    moon.scale.setScalar(0.85 * (1 + s.pulse * 0.10 * s.pop));
    var ang = Math.sin(s.t * 0.65) * 0.58 * s.amp;
    var dist = fitDist(12.6 - Math.sin(s.sceneT * Math.PI) * 1.5);
    setCam(Math.sin(ang) * dist, 4.6 + Math.cos(s.t * 0.8) * 0.8, Math.cos(ang) * dist,
      0, -0.7, 0, Math.sin(s.t * 0.9) * 0.04 * s.amp, 52 + s.pulse * 3 * s.pop);
  };
});

/* 24. コンベア色分け：流れるシェイプを3レーンへ仕分ける */
defScene("コンベア色分け", 2, function (g, p) {
  addGround(g, p, -3.25, 12);
  var belt = addMesh(g, rbox(11.6, 0.34, 2.3, 0.12), p, 5, "matte", 0, -1.95, 0);
  belt.castShadow = false;
  var railL = addMesh(g, rbox(11.6, 0.22, 0.18, 0.07), p, 3, "glow", 0, -1.68, -1.22);
  var railR = addMesh(g, rbox(11.6, 0.22, 0.18, 0.07), p, 0, "glow", 0, -1.68, 1.22);
  railL.castShadow = railR.castShadow = false;
  var rollers = makeInst(g, new THREE.CylinderGeometry(0.24, 0.24, 2.05, 14), "chrome", 15, p,
    function (i) { return i; }, false);
  var legPos = [-5.2, -2.6, 0, 2.6, 5.2];
  for (var li = 0; li < legPos.length; li++) {
    addMesh(g, rbox(0.28, 1.25, 1.9, 0.09), p, 4, "matte", legPos[li], -2.7, 0);
  }
  var laneZ = [-2.35, 0, 2.35], laneColor = [0, 2, 3];
  var gates = [], arms = [], bins = [];
  for (var l = 0; l < 3; l++) {
    var gate = addMesh(g, new THREE.TorusGeometry(1.05, 0.15, 14, 44), p, laneColor[l],
      "candy", 1.15, -1.15, laneZ[l]);
    gate.rotation.y = Math.PI / 2;
    gates.push(gate);
    var arm = new THREE.Group();
    arm.position.set(0.35, -0.55, laneZ[l]);
    g.add(arm);
    addMesh(arm, rbox(0.16, 1.25, 0.16, 0.06), p, laneColor[l], "chrome", 0, -0.55, 0);
    addMesh(arm, GEO.sphere, p, laneColor[l], "glow", 0, -1.18, 0, 0.24);
    arms.push(arm);
    var bin = new THREE.Mesh(rbox(1.75, 1.55, 1.95, 0.14), mat(p, laneColor[l], "glass"));
    bin.position.set(6.55, -2.42, laneZ[l]);
    g.add(bin); bins.push(bin);
  }
  var kinds = [
    makeInst(g, GEO.heart, "candy", 8, p, function () { return laneColor[0]; }),
    makeInst(g, GEO.cube, "candy", 8, p, function () { return laneColor[1]; }),
    makeInst(g, GEO.star, "candy", 8, p, function () { return laneColor[2]; })
  ];
  var pile = makeInst(g, GEO.sphere, "candy", 45, p, function (i) {
    return laneColor[Math.floor(i / 15)];
  });
  return function (s) {
    var i, k, l;
    for (i = 0; i < 15; i++) {
      rollers.set(i, -5.6 + i * 0.8, -2.02, 0, Math.PI / 2 + s.t * 5.2, 0, 0, 1);
    }
    rollers.done();
    for (k = 0; k < 3; k++) {
      for (i = 0; i < 8; i++) {
        var prog = fract(s.t * 0.085 + i / 8 + k * 0.045);
        var x = lerp(-6.1, 6.55, prog);
        var divert = smoothstep(clamp((x - 0.4) / 1.9, 0, 1));
        var z = laneZ[k] * divert;
        var drop = smoothstep(clamp((x - 5.55) / 0.85, 0, 1));
        var y = -1.28 + Math.abs(Math.sin(s.t * 6 + i * 1.8 + k)) * 0.10 - drop * 1.05;
        var sc = 0.50 * clamp(prog / 0.035, 0, 1) * (1 - drop * 0.35)
          * (1 + Math.exp(-Math.pow((x - 1.15) * 1.1, 2)) * 0.30 * s.pop);
        kinds[k].set(i, x, y, z, s.t * 2.2 + i, s.t * 1.8 + k, Math.sin(s.t * 3 + i) * 0.4, sc);
      }
      kinds[k].done();
      gates[k].scale.setScalar(1 + s.pulse * 0.07 * s.pop);
      gates[k].rotation.x = Math.sin(s.t * 2.8 + k * 2.1) * 0.08;
      arms[k].rotation.z = Math.sin(s.t * 3.4 + k * 2.2) * 0.55 * (0.5 + s.pop * 0.6);
      bins[k].scale.setScalar(1 + s.pulse * 0.03 * s.pop);
    }
    for (i = 0; i < 45; i++) {
      l = Math.floor(i / 15);
      pile.set(i, 6.55 + (hash(i * 3.7) - 0.5) * 1.15,
        -2.95 + hash(i * 6.3) * 0.62 + Math.abs(Math.sin(s.t * 3.4 + i)) * 0.10,
        laneZ[l] + (hash(i * 8.1) - 0.5) * 1.25, 0, 0, 0, 0.34 + hash(i * 4.9) * 0.14);
    }
    pile.done();
    var ang = Math.sin(s.t * 0.7) * 0.45 * s.amp;
    var dist = fitDist(12.6 - Math.sin(s.sceneT * Math.PI) * 1.3);
    setCam(Math.sin(ang) * dist, 4.1, Math.cos(ang) * dist,
      0.4, -1.35, 0, Math.sin(s.t * 0.9) * 0.035 * s.amp, 52 + s.pulse * 3 * s.pop);
  };
});

/* 25. トランポリンボール：跳ねるボールと沈む膜 */
defScene("トランポリンボール", 1, function (g, p) {
  addGround(g, p, -3.45, 11.5);
  function trampoline(x, z, r, ci) {
    var grp = new THREE.Group();
    grp.position.set(x, 0, z);
    g.add(grp);
    var membrane = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, 0.26, 40),
      mat(p, ci, "matte"));
    membrane.position.y = -2.25;
    membrane.castShadow = true; membrane.receiveShadow = true;
    grp.add(membrane);
    var rim = addMesh(grp, new THREE.TorusGeometry(r, 0.17, 14, 56), p, ci + 2, "candy", 0, -2.12, 0);
    rim.rotation.x = Math.PI / 2;
    for (var li = 0; li < 4; li++) {
      var la = li * Math.PI / 2 + 0.4;
      var leg = addMesh(grp, rbox(0.22, 1.15, 0.22, 0.07), p, 5, "chrome",
        Math.cos(la) * r * 0.78, -2.9, Math.sin(la) * r * 0.78);
      leg.rotation.z = Math.cos(la) * 0.22;
      leg.rotation.x = -Math.sin(la) * 0.22;
    }
    return { grp: grp, membrane: membrane, rim: rim, r: r };
  }
  var main = trampoline(0, 0, 2.75, 0);
  var sideL = trampoline(-4.35, 1.15, 1.45, 2);
  var sideR = trampoline(4.35, 1.15, 1.45, 3);
  var hero = addMesh(g, GEO.sphere, p, 1, "chrome", 0, 0, 0, 0.92);
  var stripe = addMesh(hero, GEO.ringThin, p, 0, "glow", 0, 0, 0, 1.03);
  stripe.castShadow = false;
  var balls = makeInst(g, GEO.sphere, "candy", 18, p, function (i) { return i; });
  var stars = makeInst(g, GEO.star, "glow", 14, p, function (i) { return i + 2; }, false);
  return function (s) {
    var hop = Math.sin(s.beatPhase * Math.PI);
    var land = Math.exp(-s.beatPhase * 7) + Math.exp(-(1 - s.beatPhase) * 7) * 0.6;
    hero.position.set(Math.sin(s.t * 1.3) * 0.55, -1.05 + hop * 2.85, Math.cos(s.t * 1.1) * 0.4);
    var sq = 1 - land * 0.30 * s.pop + hop * 0.10;
    hero.scale.set(0.92 / Math.sqrt(Math.max(0.5, sq)), 0.92 * sq, 0.92 / Math.sqrt(Math.max(0.5, sq)));
    hero.rotation.z = s.t * 2.4;
    main.membrane.scale.set(1 + land * 0.05, 1 - land * 0.55 * s.pop, 1 + land * 0.05);
    main.membrane.position.y = -2.25 - land * 0.20 * s.pop;
    main.rim.scale.setScalar(1 + land * 0.045 * s.pop);
    var sides = [sideL, sideR];
    for (var si = 0; si < 2; si++) {
      var ph = fract(s.beatTotal * 0.5 + si * 0.5);
      var dip = Math.exp(-ph * 6);
      sides[si].membrane.scale.set(1, 1 - dip * 0.45 * s.pop, 1);
      sides[si].rim.scale.setScalar(1 + dip * 0.05 * s.pop);
    }
    for (var i = 0; i < 18; i++) {
      var onSide = i >= 12;
      var cx = onSide ? (i % 2 ? 4.35 : -4.35) : (hash(i * 3.7) - 0.5) * 3.9;
      var cz = onSide ? 1.15 + (hash(i * 5.3) - 0.5) * 1.5 : (hash(i * 6.9) - 0.5) * 3.6;
      var bp = fract(s.t * (0.55 + hash(i * 4.1) * 0.35) + hash(i * 8.3));
      var by = -1.72 + Math.sin(bp * Math.PI) * (1.5 + hash(i * 9.7) * 1.7);
      var bsq = 1 - Math.exp(-bp * 9) * 0.32;
      var br = 0.34 + hash(i * 2.9) * 0.20;
      balls.set(i, cx, by, cz, s.t * 3 + i, 0, s.t * 2, br / Math.sqrt(bsq), br * bsq, br / Math.sqrt(bsq));
    }
    balls.done();
    for (i = 0; i < 14; i++) {
      var a = (i / 14) * TAU + s.t * 0.8;
      stars.set(i, Math.cos(a) * (3.3 + land * 0.7), -1.75 + land * 0.9 + Math.sin(s.t * 3 + i) * 0.2,
        Math.sin(a) * 3.3, 0, s.t * 2.4 + i, s.t * 1.8,
        0.30 * (0.55 + land * 0.9 * s.pop));
    }
    stars.done();
    var ang = Math.sin(s.t * 0.8) * 0.6 * s.amp;
    var dist = fitDist(11.8 - hop * 0.8 * s.pop);
    setCam(Math.sin(ang) * dist, 2.5 + hop * 0.9, Math.cos(ang) * dist,
      0, -0.55, 0, Math.sin(s.t * 1.0) * 0.045 * s.amp, 53 + s.pulse * 4 * s.pop);
  };
});

/* 26. リボントレイル：流れる3本のリボンとハート */
defScene("リボントレイル", 3, function (g, p) {
  addGround(g, p, -3.9, 11);
  var ribbons = [];
  for (var r = 0; r < 3; r++) {
    ribbons.push(makeInst(g, rbox(0.58, 0.09, 0.34, 0.04), "candy", 46, p,
      function () { return r * 2; }, false));
  }
  var heart = addMesh(g, GEO.heart, p, 0, "candy", 0, 0.35, 0, 1.05);
  var halo = addMesh(g, new THREE.TorusGeometry(2.15, 0.08, 12, 64), p, 1, "glow", 0, 0.35, -0.5);
  halo.castShadow = false;
  var heads = makeInst(g, GEO.sphere, "glow", 3, p, function (i) { return i * 2; }, false);
  var sparkles = makeInst(g, GEO.star, "glow", 20, p, function (i) { return i + 1; }, false);
  function ribbonPos(r, u, s) {
    var x = lerp(-6.6, 6.6, u);
    var ph = r * 2.1;
    return {
      x: x,
      y: 0.25 + Math.sin(x * 0.85 - s.t * 3.1 + ph) * 1.45 + (r - 1) * 0.85,
      z: Math.cos(x * 0.62 - s.t * 2.4 + ph) * 1.55,
      slope: Math.cos(x * 0.85 - s.t * 3.1 + ph) * 0.85 * 1.45
    };
  }
  return function (s) {
    var r, i;
    for (r = 0; r < 3; r++) {
      for (i = 0; i < 46; i++) {
        var u = i / 45;
        var pos = ribbonPos(r, u, s);
        var waveScale = 0.75 + 0.45 * Math.sin(u * Math.PI) + s.pulse * 0.12 * s.pop;
        ribbons[r].set(i, pos.x, pos.y, pos.z,
          Math.sin(s.t * 3 + u * 9 + r) * 0.65, 0, Math.atan(pos.slope) * 0.72,
          waveScale, 1, waveScale);
      }
      ribbons[r].done();
      var headU = fract(s.t * 0.16 + r * 0.33);
      var hp = ribbonPos(r, headU, s);
      heads.set(r, hp.x, hp.y, hp.z, 0, 0, 0, 0.34 + s.pulse * 0.10 * s.pop);
    }
    heads.done();
    heart.position.y = 0.35 + Math.sin(s.t * 2.2) * 0.28;
    heart.rotation.y = Math.sin(s.t * 1.6) * 0.55;
    heart.scale.setScalar(1.05 * (1 + s.pulse * 0.20 * s.pop));
    halo.position.y = heart.position.y;
    halo.rotation.set(1.2 + Math.sin(s.t * 0.8) * 0.3, s.t * 0.65, 0);
    for (i = 0; i < 20; i++) {
      var a = s.t * 0.9 + (i / 20) * TAU;
      sparkles.set(i, Math.cos(a) * 4.9, 0.3 + Math.sin(s.t * 2.1 + i * 1.9) * 2.3,
        Math.sin(a) * 3.0 - 0.8, 0, s.t * 2.4 + i, s.t * 1.7, 0.30);
    }
    sparkles.done();
    var ang = Math.sin(s.t * 0.72) * 0.62 * s.amp;
    var dist = fitDist(11.6 - Math.sin(s.sceneT * Math.PI) * 1.7);
    setCam(Math.sin(ang) * dist, 2.4 + Math.cos(s.t * 0.85) * 0.9, Math.cos(ang) * dist,
      0, 0.25, 0, Math.sin(s.t * 0.9) * 0.06 * s.amp, 53 + s.pulse * 4 * s.pop);
  };
});

/* ================================================================
   EDM構成タイムライン（全268拍 ≈ 117秒ループ）
   scene: SCENES の添字 / beats: 保持拍数 / section: 曲と同期する区間
   trans: 入り方（match=形を受け継ぐ / zoom=突入 / spin=回転 /
          cut=高速カット / none=継続） hero: マッチカットの形ペア
   ================================================================ */
var TIMELINE = [
  /* INTRO: 静かな提示（ロングテイク） */
  { scene: 5,  beats: 8, section: "INTRO",     trans: "spin" },
  { scene: 20, beats: 8, section: "INTRO",     trans: "match", hero: ["octa", "sphere"] },
  /* BUILD: カットが加速していく */
  { scene: 1,  beats: 4, section: "BUILD",     trans: "zoom" },
  { scene: 4,  beats: 4, section: "BUILD",     trans: "cut" },
  { scene: 21, beats: 2, section: "BUILD",     trans: "match", hero: ["cube", "octa"] },
  { scene: 10, beats: 2, section: "BUILD",     trans: "cut" },
  { scene: 2,  beats: 2, section: "BUILD",     trans: "zoom" },
  { scene: 13, beats: 2, section: "BUILD",     trans: "zoom" },
  /* RISER → 静寂（フリーズ／テープストップ） */
  { scene: 0,  beats: 7, section: "RISER",     trans: "spin" },
  { scene: 0,  beats: 1, section: "SILENCE",   trans: "none" },
  /* DROP 1: 解放 */
  { scene: 3,  beats: 4, section: "DROP",      trans: "match", hero: ["sphere", "star"] },
  { scene: 24, beats: 4, section: "DROP",      trans: "zoom" },
  { scene: 15, beats: 8, section: "DROP",      trans: "zoom" },
  { scene: 12, beats: 4, section: "DROP",      trans: "cut" },
  { scene: 23, beats: 4, section: "DROP",      trans: "cut" },
  { scene: 17, beats: 4, section: "DROP",      trans: "match", hero: ["star", "heart"] },
  { scene: 13, beats: 2, section: "DROP",      trans: "zoom" },
  { scene: 2,  beats: 2, section: "DROP",      trans: "cut" },
  /* BREAKDOWN: 落として聴かせる */
  { scene: 14, beats: 8, section: "BREAKDOWN", trans: "spin" },
  { scene: 8,  beats: 8, section: "BREAKDOWN", trans: "match", hero: ["heart", "ring"] },
  /* GROOVE: ハウス風の裏拍で踊らせる */
  { scene: 22, beats: 8, section: "GROOVE",    trans: "zoom" },
  { scene: 11, beats: 4, section: "GROOVE",    trans: "spin" },
  { scene: 25, beats: 4, section: "GROOVE",    trans: "match", hero: ["ring", "heart"] },
  /* BUILD 2 */
  { scene: 9,  beats: 8, section: "BUILD",     trans: "spin" },
  { scene: 1,  beats: 4, section: "BUILD",     trans: "zoom" },
  { scene: 19, beats: 2, section: "BUILD",     trans: "cut" },
  { scene: 6,  beats: 2, section: "BUILD",     trans: "match", hero: ["cube", "octa"] },
  /* FAKE DROP: 一瞬だけ落として裏切る */
  { scene: 3,  beats: 2, section: "FAKE DROP", trans: "match", hero: ["sphere", "star"] },
  { scene: 14, beats: 2, section: "FAKE DROP", trans: "cut" },
  /* RISER 2 → 静寂 */
  { scene: 7,  beats: 4, section: "RISER",     trans: "spin" },
  { scene: 13, beats: 3, section: "RISER",     trans: "zoom" },
  { scene: 13, beats: 1, section: "SILENCE",   trans: "none" },
  /* DROP 2: 高速カット＋連鎖のロングテイク */
  { scene: 1,  beats: 2, section: "DROP 2",    trans: "match", hero: ["ring", "cube"] },
  { scene: 4,  beats: 2, section: "DROP 2",    trans: "cut" },
  { scene: 6,  beats: 2, section: "DROP 2",    trans: "cut" },
  { scene: 10, beats: 2, section: "DROP 2",    trans: "match", hero: ["sphere", "ring"] },
  { scene: 3,  beats: 4, section: "DROP 2",    trans: "zoom" },
  { scene: 15, beats: 8, section: "DROP 2",    trans: "zoom" },
  { scene: 16, beats: 4, section: "DROP 2",    trans: "cut" },
  { scene: 17, beats: 2, section: "DROP 2",    trans: "match", hero: ["star", "heart"] },
  { scene: 11, beats: 2, section: "DROP 2",    trans: "spin" },
  { scene: 13, beats: 2, section: "DROP 2",    trans: "zoom" },
  { scene: 2,  beats: 2, section: "DROP 2",    trans: "cut" },
  /* CHOP: ボーカルチョップ＋スタッター／ゲート */
  { scene: 18, beats: 8, section: "CHOP",      trans: "match", hero: ["sphere", "star"] },
  { scene: 23, beats: 4, section: "CHOP",      trans: "cut" },
  { scene: 6,  beats: 4, section: "CHOP",      trans: "cut" },
  /* TRAP: ハーフタイム＋808スライド＋ハットロール */
  { scene: 21, beats: 8, section: "TRAP",      trans: "spin" },
  { scene: 19, beats: 8, section: "TRAP",      trans: "match", hero: ["octa", "cube"] },
  /* BUILD 3: 終盤へ加速 */
  { scene: 25, beats: 4, section: "BUILD",     trans: "zoom" },
  { scene: 23, beats: 4, section: "BUILD",     trans: "cut" },
  { scene: 4,  beats: 2, section: "BUILD",     trans: "cut" },
  { scene: 23, beats: 2, section: "BUILD",     trans: "zoom" },
  { scene: 10, beats: 2, section: "BUILD",     trans: "cut" },
  { scene: 2,  beats: 2, section: "BUILD",     trans: "zoom" },
  /* RISER 3 → 静寂（転調前の溜め） */
  { scene: 0,  beats: 7, section: "RISER",     trans: "spin" },
  { scene: 0,  beats: 1, section: "SILENCE",   trans: "none" },
  /* DROP 3: 転調風+2半音＋ワブルベース */
  { scene: 22, beats: 4, section: "DROP 3",    trans: "match", hero: ["sphere", "cube"] },
  { scene: 3,  beats: 4, section: "DROP 3",    trans: "zoom" },
  { scene: 18, beats: 8, section: "DROP 3",    trans: "zoom" },
  /* FUTURE: フューチャーベースのスタブ＋サイドチェイン */
  { scene: 24, beats: 4, section: "FUTURE",    trans: "cut" },
  { scene: 12, beats: 4, section: "FUTURE",    trans: "cut" },
  { scene: 20, beats: 4, section: "FUTURE",    trans: "match", hero: ["heart", "sphere"] },
  { scene: 13, beats: 2, section: "FUTURE",    trans: "zoom" },
  { scene: 2,  beats: 2, section: "FUTURE",    trans: "cut" },
  /* OUTRO: INTRO の正多面体へ戻ってループ */
  { scene: 5,  beats: 8, section: "OUTRO",     trans: "spin" },
  { scene: 14, beats: 8, section: "OUTRO",     trans: "match", hero: ["octa", "heart"] }
]
var TOTAL_BEATS = 0;
(function layoutTimeline() {
  var acc = 0, i, e;
  for (i = 0; i < TIMELINE.length; i++) {
    e = TIMELINE[i];
    e.start = acc;
    acc += e.beats;
    e.end = acc;
  }
  TOTAL_BEATS = acc;
  /* 同じ section の連続区間（セクション内進行 secT 用） */
  for (i = 0; i < TIMELINE.length; i++) {
    e = TIMELINE[i];
    var a = i, b = i;
    while (a > 0 && TIMELINE[a - 1].section === e.section) a--;
    while (b < TIMELINE.length - 1 && TIMELINE[b + 1].section === e.section) b++;
    e.secStart = TIMELINE[a].start;
    e.secEnd = TIMELINE[b].end;
    e.secFirst = a === i;
  }
})();
function entryAtBeat(loopBeat) {
  for (var i = 0; i < TIMELINE.length; i++) {
    if (loopBeat < TIMELINE[i].end) return i;
  }
  return TIMELINE.length - 1;
}
var SECTION_FLASH = {
  "INTRO":     { sym: "●", word: "INTRO" },
  "BUILD":     { sym: "▲", word: "BUILD UP" },
  "RISER":     { sym: "≫", word: "RISER" },
  "DROP":      { sym: "★", word: "DROP" },
  "BREAKDOWN": { sym: "◆", word: "BREAKDOWN" },
  "FAKE DROP": { sym: "✦", word: "FAKE DROP" },
  "DROP 2":    { sym: "★★", word: "DROP 2" },
  "GROOVE":    { sym: "♪", word: "GROOVE" },
  "CHOP":      { sym: "✂", word: "CHOP" },
  "TRAP":      { sym: "◆", word: "TRAP" },
  "DROP 3":    { sym: "★★★", word: "DROP 3" },
  "FUTURE":    { sym: "✦", word: "FUTURE" },
  "OUTRO":     { sym: "●", word: "OUTRO" }
};

/* セクションごとのエネルギー／緊張／時間の流れ。
   溜め: build・riser で色を絞り、カメラを引き、動きを止めていく。
   解放: drop 冒頭で一気に開く。 */
function sectionParams(entry, loopBeat) {
  var secT = clamp((loopBeat - entry.secStart) / Math.max(1, entry.secEnd - entry.secStart), 0, 1);
  var intoSec = loopBeat - entry.secStart;
  var p = { energy: 0.6, tension: 0, gather: 0, timeScale: 1, dim: 1, satMul: 1, secT: secT,
            filterOpen: 0.85, echo: 0.25, stutter: 0, tape: 0 };
  var beatFrac = loopBeat - Math.floor(loopBeat);
  var beatsLeft = entry.secEnd - loopBeat;
  switch (entry.section) {
    case "INTRO":
      p.energy = 0.30 + secT * 0.28; p.timeScale = 0.82; p.satMul = 0.92;
      p.filterOpen = 0.28 + secT * 0.55; p.echo = 0.45;
      break;
    case "BUILD":
      p.energy = 0.48 + secT * 0.42; p.tension = secT * 0.75;
      p.gather = secT * 0.55; p.satMul = 1 - secT * 0.22;
      p.filterOpen = 0.55 + secT * 0.45; p.echo = 0.35 + secT * 0.3;
      break;
    case "RISER":
      p.energy = 0.88; p.tension = 0.72 + secT * 0.28;
      p.gather = 0.55 + secT * 0.45; p.satMul = 0.78 - secT * 0.30;
      p.filterOpen = 0.35 + secT * 0.65; p.echo = 0.3 + secT * 0.55;
      p.timeScale = 1 - Math.pow(secT, 2) * 0.72;
      /* 終盤は逆再生風に巻き戻る */
      if (secT > 0.78 && !reduced) p.timeScale = lerp(0.30, -0.85, (secT - 0.78) / 0.22);
      break;
    case "SILENCE":
      p.energy = 0.12; p.tension = 1; p.gather = 1;
      p.timeScale = 0.0; p.dim = 0.72; p.satMul = 0.42;
      p.filterOpen = 0.06; p.echo = 0.08; p.tape = 1;
      break;
    case "DROP":
    case "DROP 2":
    case "DROP 3":
      p.energy = 1; p.tension = 0;
      p.timeScale = intoSec < 2 ? 1.22 : 1.05;
      p.satMul = 1.10;
      p.filterOpen = 1; p.echo = entry.section === "DROP 3" ? 0.55 : 0.4;
      break;
    case "FUTURE":
      p.energy = 0.96; p.timeScale = intoSec < 2 ? 1.18 : 1.04;
      p.satMul = 1.12; p.filterOpen = 1; p.echo = 0.65;
      break;
    case "GROOVE":
      p.energy = 0.78; p.timeScale = 1.0; p.satMul = 1.05;
      p.filterOpen = 0.72 + 0.28 * Math.sin(secT * Math.PI * 4);
      p.echo = 0.35;
      break;
    case "CHOP":
      /* スタッター: 拍の後半で映像もフリーズし、前半で取り戻す */
      p.energy = 0.88; p.satMul = 1.06; p.filterOpen = 0.9; p.echo = 0.7;
      p.stutter = (!reduced && beatFrac > 0.52 && beatFrac < 0.78) ? 1 : 0;
      p.timeScale = p.stutter ? 0 : 1.38;
      if (beatsLeft < 1 && !reduced) { /* 終盤テープストップ */
        p.tape = 1 - beatsLeft;
        p.timeScale = Math.max(0.04, beatsLeft * 0.9);
        p.filterOpen = 0.9 * beatsLeft + 0.08;
        p.dim = 0.82 + beatsLeft * 0.18;
      }
      break;
    case "TRAP":
      p.energy = 0.62; p.timeScale = 0.78; p.satMul = 0.98; p.dim = 0.97;
      p.filterOpen = 0.55 + secT * 0.3; p.echo = 0.5;
      if (beatsLeft < 1 && !reduced) {
        p.tape = 1 - beatsLeft;
        p.timeScale = Math.max(0.05, beatsLeft * 0.75);
        p.filterOpen = 0.7 * beatsLeft + 0.08;
        p.dim = 0.85 + beatsLeft * 0.15;
      }
      break;
    case "BREAKDOWN":
      p.energy = 0.34; p.timeScale = 0.68; p.satMul = 0.94; p.dim = 0.96;
      p.filterOpen = 0.42; p.echo = 0.75;
      break;
    case "FAKE DROP":
      if (intoSec < 2) { p.energy = 1; p.timeScale = 1.18; p.satMul = 1.08; }
      else { p.energy = 0.30; p.timeScale = 0.55; p.satMul = 0.85; p.dim = 0.90; }
      break;
    case "OUTRO":
      p.energy = 0.42 - secT * 0.14; p.timeScale = 0.80; p.satMul = 0.94;
      p.filterOpen = 0.75 - secT * 0.45; p.echo = 0.7;
      break;
  }
  if (reduced) {
    p.timeScale = clamp(p.timeScale, 0.55, 1);
    p.gather *= 0.4;
  }
  return p;
}

/* マッチカットの主役シェイプ（球→星、星→ハート等、形を受け継ぐ） */
var heroMeshes = {};
(function buildHeroes() {
  var geos = {
    sphere: GEO.sphere, star: GEO.star, heart: GEO.heart,
    cube: GEO.cube, octa: GEO.octa,
    ring: new THREE.TorusGeometry(0.92, 0.30, 18, 56)
  };
  for (var k in geos) {
    var m = new THREE.Mesh(geos[k], new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.24, clearcoat: 0.9, clearcoatRoughness: 0.16,
      envMapIntensity: 0.45, transparent: true, opacity: 0
    }));
    m.visible = false;
    m.frustumCulled = false;
    m.renderOrder = 8;
    scene3.add(m);    heroMeshes[k] = m;
  }
})();
var heroState = { key: null };
function showHero(key, scale, opacity, color, spin) {
  for (var k in heroMeshes) heroMeshes[k].visible = k === key;
  if (!key) { heroState.key = null; return; }
  var m = heroMeshes[key];
  heroState.key = key;
  /* カメラと注視点の間に置き、画面中央で形が受け継がれる */
  var dir = camera.position.clone().sub(camTarget);
  var dist = dir.length();
  m.position.copy(camTarget).addScaledVector(dir.normalize(), dist * 0.52);
  m.lookAt(camera.position);
  m.rotateZ(spin);
  m.scale.setScalar(scale * clamp(dist / 11, 0.75, 1.35));
  m.material.color.copy(color);
  m.material.opacity = opacity;
}

/* ================================================================
   3D紙吹雪バースト＆衝撃波リング（拍・切替・タップの報酬）
   ================================================================ */
var CONFETTI_N = 240;
var confetti = makeInst(scene3, rbox(0.17, 0.24, 0.035, 0.02), "candy", CONFETTI_N, 0,
  function (i) { return i; }, false);
var confettiParts = [];
for (var ci0 = 0; ci0 < CONFETTI_N; ci0++) {
  confettiParts.push({
    pos: new THREE.Vector3(0, -100, 0), vel: new THREE.Vector3(),
    rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0,
    life: 9, max: 1, scale: 1
  });
}
var confettiCursor = 0;
function spawnBurst3D(point, count, power, paletteIdx) {
  count = Math.round(count * (0.06 + vizAmount() * 1.30));
  for (var i = 0; i < count; i++) {
    var pt = confettiParts[confettiCursor];
    confetti.mesh.setColorAt(confettiCursor, palColor(paletteIdx, (Math.random() * 6) | 0));
    confettiCursor = (confettiCursor + 1) % CONFETTI_N;
    pt.pos.copy(point);
    var th = Math.random() * TAU, ph = Math.acos(Math.random() * 2 - 1);
    var sp = power * (0.35 + Math.random() * 0.95);
    pt.vel.set(
      Math.sin(ph) * Math.cos(th) * sp,
      Math.abs(Math.cos(ph)) * sp * 0.9 + power * 0.55,
      Math.sin(ph) * Math.sin(th) * sp * 0.7);
    pt.rx = Math.random() * TAU; pt.ry = Math.random() * TAU; pt.rz = Math.random() * TAU;
    pt.vrx = (Math.random() - 0.5) * 14; pt.vry = (Math.random() - 0.5) * 14;
    pt.vrz = (Math.random() - 0.5) * 14;
    pt.life = 0; pt.max = 0.85 + Math.random() * 0.9;
    pt.scale = 0.8 + Math.random() * 0.9;
  }
  if (confetti.mesh.instanceColor) confetti.mesh.instanceColor.needsUpdate = true;
}
function updateConfetti(dt) {
  for (var i = 0; i < CONFETTI_N; i++) {
    var pt = confettiParts[i];
    if (pt.life >= pt.max) {
      confetti.set(i, 0, -100, 0, 0, 0, 0, 0.001);
      continue;
    }
    pt.life += dt;
    pt.vel.y -= 6.5 * dt;
    pt.vel.multiplyScalar(Math.max(0, 1 - 1.5 * dt));
    pt.pos.addScaledVector(pt.vel, dt);
    pt.rx += pt.vrx * dt; pt.ry += pt.vry * dt; pt.rz += pt.vrz * dt;
    var t = pt.life / pt.max;
    var sc = pt.scale * (t < 0.14 ? easeOutBack(t / 0.14) : 1 - Math.max(0, t - 0.7) / 0.3 * 0.8);
    confetti.set(i, pt.pos.x, pt.pos.y, pt.pos.z, pt.rx, pt.ry, pt.rz, Math.max(0.001, sc));
  }
  confetti.done();
}

var shockwaves = [];
for (var sw0 = 0; sw0 < 7; sw0++) {
  var swMesh = new THREE.Mesh(GEO.ringThin, new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0, depthWrite: false
  }));
  swMesh.visible = false;
  swMesh.frustumCulled = false;
  scene3.add(swMesh);
  shockwaves.push({ mesh: swMesh, t: 9, maxR: 4 });
}
var shockCursor = 0;
function spawnShock(point, color, maxR) {
  var sw = shockwaves[shockCursor];
  shockCursor = (shockCursor + 1) % shockwaves.length;
  sw.mesh.position.copy(point);
  sw.mesh.material.color.copy(color);
  sw.mesh.visible = true;
  sw.t = 0; sw.maxR = maxR;
}
function updateShockwaves(dt) {
  for (var i = 0; i < shockwaves.length; i++) {
    var sw = shockwaves[i];
    if (sw.t >= 1) { sw.mesh.visible = false; continue; }
    sw.t += dt * 1.9;
    var e = easeOut(clamp(sw.t, 0, 1));
    sw.mesh.scale.setScalar(0.3 + e * sw.maxR);
    sw.mesh.material.opacity = (1 - clamp(sw.t, 0, 1)) * 0.68;
    sw.mesh.lookAt(camera.position);
  }
}


/* ================================================================
   イコライザー背景（全体エフェクトのひとつ）＋常駐ミニイコライザー
   画面手前にバーは並べない。主役の奥に、奥行きのある3列の
   スペクトラム柱が弧を描いて立つ「アリーナ」として空間の一部に
   する。中央が低域・両端が高域の対称スカイラインで、発光コア、
   ピークキャップ、足元の光帯、床への映り込みを持つ。柱列は
   カメラの反対側（主役の背後）にワールド座標で置き、カメラの
   回り込みには少し遅れて追従するので視差が生まれる。色は
   落として半透明にし、主役や操作パネルを邪魔しない。
   音が出ているときはマスター後段のアナライザー実測、無音／
   ミュート時は拍とセクション（エネルギー・フィルター開閉）から
   合成した帯域レベルを使う。帯域レベルは常時更新し、ヘッダー
   右端のミニイコライザーにも同じ値を流す（音なしでも拍に同期）。
   ================================================================ */
var EQ_N = 26;
var eqGroup = new THREE.Group();
eqGroup.visible = false;
eqGroup.frustumCulled = false;
scene3.add(eqGroup);
function eqBarColor(i) {
  var stops = [palColor(0, 3), palColor(0, 2), palColor(0, 1), palColor(0, 0)];
  var u = clamp(i / (EQ_N - 1), 0, 1) * (stops.length - 1);
  var a = Math.min(stops.length - 2, Math.floor(u));
  return stops[a].clone().lerp(stops[a + 1], u - a);
}
/* 柱の3列: 奥ほど高く薄く、手前（それでも主役の背後）ほど低く濃い */
var EQ_ROWS = [
  { n: 44, r: 17.8, span: 2.40, maxH: 11.0, w: 0.54, bandOff: 0.07, op: 0.30, shade: 0.50 },
  { n: 36, r: 15.3, span: 2.24, maxH: 8.8,  w: 0.68, bandOff: 0.00, op: 0.48, shade: 0.72 },
  { n: 28, r: 13.1, span: 2.02, maxH: 6.3,  w: 0.84, bandOff: -0.05, op: 0.58, shade: 0.92 }
];
var EQ_BASE_Y = -3.65;
var EQ_TOTAL = 0;
for (var eqr0 = 0; eqr0 < EQ_ROWS.length; eqr0++) EQ_TOTAL += EQ_ROWS[eqr0].n;
function eqMakeInst(geo, material, count, order) {
  var mesh = new THREE.InstancedMesh(geo, material, count);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  eqGroup.add(mesh);
  return { mesh: mesh, dummy: new THREE.Object3D() };
}
function eqSetInst(inst, i, x, y, z, ry, sx, sy, sz) {
  var d = inst.dummy;
  d.position.set(x, y, z);
  d.rotation.set(0, ry, 0);
  d.scale.set(sx, sy, sz);
  d.updateMatrix();
  inst.mesh.setMatrixAt(i, d.matrix);
}
var eqColGeo = rbox(1, 1, 1, 0.10);
var eqRowInsts = [], eqRowMats = [];
for (var eqr1 = 0; eqr1 < EQ_ROWS.length; eqr1++) {
  var eqRowMat = new THREE.MeshBasicMaterial({
    transparent: true, opacity: 0, depthWrite: false
  });
  eqRowMats.push(eqRowMat);
  eqRowInsts.push(eqMakeInst(eqColGeo, eqRowMat, EQ_ROWS[eqr1].n, -2));
}
var eqCoreMat = new THREE.MeshBasicMaterial({
  transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
});
var eqReflMat = new THREE.MeshBasicMaterial({
  transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
});
var eqCapMat = new THREE.MeshBasicMaterial({
  transparent: true, opacity: 0, depthWrite: false
});
var eqCores = eqMakeInst(eqColGeo, eqCoreMat, EQ_TOTAL, -1);
var eqRefl = eqMakeInst(eqColGeo, eqReflMat, EQ_TOTAL, -3);
var eqFeet = eqMakeInst(eqColGeo, eqCoreMat, EQ_TOTAL, -1);
var eqCaps = eqMakeInst(GEO.sphereLo, eqCapMat, EQ_ROWS[1].n, -1);
/* 柱の配置（角度・帯域・色・高さの個体差）を先に決めておく */
var eqCols = [];
(function buildEqCols() {
  var idx = 0;
  for (var r = 0; r < EQ_ROWS.length; r++) {
    var row = EQ_ROWS[r];
    for (var i = 0; i < row.n; i++) {
      var u = row.n > 1 ? i / (row.n - 1) : 0.5;
      var ang = (u - 0.5) * row.span;
      var band = clamp(Math.abs(u * 2 - 1) + row.bandOff, 0, 1);
      var col = eqBarColor(band * (EQ_N - 1));
      eqCols.push({
        row: r, i: i, idx: idx, ang: ang, band: band,
        x: Math.sin(ang) * row.r, z: -Math.cos(ang) * row.r,
        jitter: 0.90 + hash(r * 91.7 + i * 3.3) * 0.20
      });
      eqRowInsts[r].mesh.setColorAt(i, col.clone().multiplyScalar(row.shade));
      eqCores.mesh.setColorAt(idx, col.clone().lerp(new THREE.Color(0xffffff), 0.42)
        .multiplyScalar(0.85));
      eqFeet.mesh.setColorAt(idx, col.clone().lerp(new THREE.Color(0xffffff), 0.25)
        .multiplyScalar(0.70));
      eqRefl.mesh.setColorAt(idx, col.clone().multiplyScalar(0.80));
      if (r === 1) {
        eqCaps.mesh.setColorAt(i, col.clone().lerp(new THREE.Color(0xffffff), 0.62));
      }
      idx++;
    }
  }
  var all = eqRowInsts.concat([eqCores, eqRefl, eqFeet, eqCaps]);
  for (var k = 0; k < all.length; k++) {
    if (all[k].mesh.instanceColor) all[k].mesh.instanceColor.needsUpdate = true;
  }
})();
var eqLevels = [], eqPeaks = [];
for (var eqi1 = 0; eqi1 < EQ_N; eqi1++) { eqLevels.push(0); eqPeaks.push(0); }
var eqYaw = 0, eqYawInit = false;
/* ヘッダー右端の常駐ミニイコライザー（12本・左が低域） */
var miniEqBars = document.querySelectorAll("#miniEq i");
var miniLevels = [];
for (var eqm0 = 0; eqm0 < miniEqBars.length; eqm0++) {
  miniLevels.push(0.08);
  var miniCol = eqBarColor(eqm0 / Math.max(1, miniEqBars.length - 1) * (EQ_N - 1));
  miniEqBars[eqm0].style.background = "#" + miniCol.getHexString();
}
function eqLevelAt(band) {
  var pos = clamp(band, 0, 1) * (EQ_N - 1);
  var a = Math.floor(pos), b = Math.min(EQ_N - 1, a + 1);
  return lerp(eqLevels[a], eqLevels[b], pos - a);
}
function eqPeakAt(band) {
  var pos = clamp(band, 0, 1) * (EQ_N - 1);
  var a = Math.floor(pos), b = Math.min(EQ_N - 1, a + 1);
  return lerp(eqPeaks[a], eqPeaks[b], pos - a);
}
function updateMiniEq(dt) {
  var attack = 1 - Math.exp(-dt * 26), release = 1 - Math.exp(-dt * 8);
  var damp = reduced ? 0.45 : 1;
  for (var i = 0; i < miniEqBars.length; i++) {
    var band = i / Math.max(1, miniEqBars.length - 1);
    var t = 0.08 + clamp(eqLevelAt(band), 0, 1.15) * 0.82 * damp;
    miniLevels[i] += (t - miniLevels[i]) * (t > miniLevels[i] ? attack : release);
    miniEqBars[i].style.transform =
      "scaleY(" + clamp(miniLevels[i], 0.06, 1).toFixed(3) + ")";
  }
}

function eqTargetLevels(par, beatPhase, beatTotal, pulse, section) {
  var targets = [], i, u;
  /* 実測: アナライザー（マスターEQ／フィルター後段）から対数帯域で読む */
  if (eqAnalyser && eqFreqData && audioMode && soundOn && playing) {
    eqAnalyser.getByteFrequencyData(eqFreqData);
    var nyq = AC.sampleRate / 2, maxV = 0;
    for (i = 0; i < EQ_N; i++) {
      u = i / (EQ_N - 1);
      var freq = 45 * Math.pow(11000 / 45, u);
      var bin = Math.round(freq / nyq * eqFreqData.length);
      var v = 0;
      for (var b = Math.max(0, bin - 1); b <= Math.min(eqFreqData.length - 1, bin + 1); b++) {
        v = Math.max(v, eqFreqData[b]);
      }
      var lv = Math.min(1.2, Math.pow(v / 255, 1.05) * (1.05 + u * 0.65));
      targets.push(lv);
      if (lv > maxV) maxV = lv;
    }
    if (maxV > 0.04) return targets;
    targets = [];
  }
  /* 合成: 無音でも拍・エネルギー・フィルター開閉に同期して跳ねる。
     高域はフィルターが開くほど、SND EFF が高いほど伸びる。 */
  var step16 = Math.floor(beatTotal * 4);
  var sndBoost = 0.75 + 0.35 * Math.min(sndAmount(), 1.3);
  for (i = 0; i < EQ_N; i++) {
    u = i / (EQ_N - 1);
    var bass = Math.exp(-u * 3.2) * (0.35 + 0.90 * pulse);
    var mid = Math.exp(-Math.pow(u - 0.45, 2) / 0.08)
      * (0.30 + 0.50 * hash(step16 * 7.3 + i * 3.1)) * (0.5 + par.energy * 0.6);
    var hatOn = (beatPhase > 0.45 && beatPhase < 0.72) ? 0.80 : 0.30;
    var high = Math.exp(-Math.pow(u - 0.85, 2) / 0.05) * hatOn
      * (0.30 + par.filterOpen * 0.80) * sndBoost;
    var wave = 0.16 + 0.14 * Math.sin(beatTotal * TAU * 0.5 - u * 9);
    var lv2 = (bass + mid + high + wave) * (0.35 + par.energy * 0.75);
    if (section === "SILENCE") lv2 *= 0.22;
    targets.push(clamp(lv2, 0.04, 1.15));
  }
  return targets;
}
function updateEqualizer(dt, par, beatPhase, beatTotal, pulse, section) {
  /* 帯域レベルは常時更新（ミニイコライザーが常駐のため） */
  var targets = eqTargetLevels(par, beatPhase, beatTotal, pulse, section);
  var attack = 1 - Math.exp(-dt * 22), release = 1 - Math.exp(-dt * 7);
  for (var li = 0; li < EQ_N; li++) {
    var t = targets[li];
    eqLevels[li] += (t - eqLevels[li]) * (t > eqLevels[li] ? attack : release);
    if (eqLevels[li] > eqPeaks[li]) eqPeaks[li] = eqLevels[li];
    else eqPeaks[li] = Math.max(eqLevels[li], eqPeaks[li] - dt * 0.55);
  }
  updateMiniEq(dt);

  var amt = clamp(fxCur.eq, 0, 1) * clamp(vizAmount() / 0.75, 0, 1.25);
  if (reduced) amt *= 0.55;
  if (amt < 0.03) { eqGroup.visible = false; eqYawInit = false; return; }
  eqGroup.visible = true;
  var fade = smoothstep(clamp(amt, 0, 1));
  /* 柱列は主役の背後。カメラの回り込みへ少し遅れて追従し視差を作る */
  var targetYaw = Math.atan2(camera.position.x, camera.position.z);
  if (!eqYawInit) { eqYaw = targetYaw; eqYawInit = true; }
  var yawDiff = targetYaw - eqYaw;
  yawDiff = Math.atan2(Math.sin(yawDiff), Math.cos(yawDiff));
  eqYaw += yawDiff * (1 - Math.exp(-dt * 2.4));
  eqGroup.rotation.y = eqYaw + Math.sin(beatTotal * 0.35) * 0.015;
  for (var r = 0; r < EQ_ROWS.length; r++) {
    eqRowMats[r].opacity = EQ_ROWS[r].op * fade;
  }
  eqCoreMat.opacity = 0.50 * fade;
  eqReflMat.opacity = 0.16 * fade;
  eqCapMat.opacity = 0.85 * fade;
  var hScale = (0.30 + 0.70 * fade) * Math.min(amt, 1.15);
  for (var ci = 0; ci < eqCols.length; ci++) {
    var c = eqCols[ci], row = EQ_ROWS[c.row];
    var lv = eqLevelAt(c.band);
    var h = Math.max(0.06, (0.38 + lv * row.maxH) * c.jitter * hScale);
    var ry = -c.ang;
    eqSetInst(eqRowInsts[c.row], c.i, c.x, EQ_BASE_Y + h / 2, c.z, ry,
      row.w, h, 0.58);
    /* 発光コア: 柱の内側（主役側）の細い光の筋 */
    var coreR = row.r - 0.36;
    eqSetInst(eqCores, c.idx, Math.sin(c.ang) * coreR, EQ_BASE_Y + h * 0.46,
      -Math.cos(c.ang) * coreR, ry, 0.10, h * 0.92, 0.06);
    /* 足元の光帯 */
    eqSetInst(eqFeet, c.idx, c.x, EQ_BASE_Y + 0.045, c.z, ry,
      row.w * 1.7, 0.09, 1.05);
    /* 床への映り込み（基部から下へ短く伸びる残光） */
    eqSetInst(eqRefl, c.idx, c.x, EQ_BASE_Y - h * 0.15, c.z, ry,
      row.w * 0.92, h * 0.30, 0.50);
    if (c.row === 1) {
      var ph = Math.max(0.06,
        (0.38 + eqPeakAt(c.band) * row.maxH) * c.jitter * hScale);
      eqSetInst(eqCaps, c.i, c.x, EQ_BASE_Y + ph + 0.30, c.z, ry,
        0.17, 0.17, 0.17);
    }
  }
  for (var k = 0; k < eqRowInsts.length; k++) {
    eqRowInsts[k].mesh.instanceMatrix.needsUpdate = true;
  }
  eqCores.mesh.instanceMatrix.needsUpdate = true;
  eqFeet.mesh.instanceMatrix.needsUpdate = true;
  eqRefl.mesh.instanceMatrix.needsUpdate = true;
  eqCaps.mesh.instanceMatrix.needsUpdate = true;
}

/* ================================================================
   Web Audio：音楽と効果音を生成（BPM138・拍に同期）
   ================================================================ */
var AC = null, master = null, duckBus = null, delaySend = null, noiseBuf = null;
/* エフェクター群（セクション／拍に応じて自動で動く） */
var masterGate = null, masterHP = null, masterLP = null, masterShelf = null;
var masterLow = null, masterMid = null;   /* EQ帯域（低域シェルフ／中域ピーキング） */
var eqAnalyser = null, eqFreqData = null; /* イコライザー表示用の実測 */
var lastAudioFxVals = null;               /* SND EFF 即時反映用の直近値 */
var delayWet = null, reverbSend = null, reverbWet = null;
var chorusSend = null, chorusWet = null, phaserSend = null, phaserWet = null;
var crushSend = null, crushWet = null;
var duckDepth = 0.52;                 /* サイドチェインの沈み込み量 */
var audioDryRun = false, audioCounts = {};
function dry(name) {
  if (!audioDryRun) return false;
  audioCounts[name] = (audioCounts[name] || 0) + 1;
  return true;
}
var audioStartCtx = 0, schedTimer = null, nextStep = 0, nextStepTime = 0;
var STEP = BEAT / 4;
/* コード進行（8小節）: Am – F – C – G – Am – F – Dm – E
   root: ベースのMIDI / tones: ルートからの半音（和音構成音） */
var CHORDS = [
  { root: 45, tones: [0, 3, 7, 12, 15, 19, 24] },
  { root: 41, tones: [0, 4, 7, 12, 16, 19, 24] },
  { root: 48, tones: [0, 4, 7, 12, 16, 19, 24] },
  { root: 43, tones: [0, 4, 7, 12, 16, 19, 24] },
  { root: 45, tones: [0, 3, 7, 12, 15, 19, 24] },
  { root: 41, tones: [0, 4, 7, 12, 16, 19, 24] },
  { root: 38, tones: [0, 3, 7, 12, 15, 19, 24] },
  { root: 40, tones: [0, 4, 7, 12, 16, 19, 24] }
];
function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
/* メロディモチーフ（2小節=32ステップ、tones の添字） */
var MOTIF = {
  0: 3, 3: 4, 6: 5, 8: 4, 11: 3, 14: 2,
  16: 3, 19: 5, 22: 6, 24: 5, 27: 4, 30: 3
};
var ARP_SEQ = [0, 1, 2, 3, 2, 4, 5, 4, 0, 1, 2, 3, 5, 4, 2, 1];
var ARP_SEQ_B = [3, 2, 1, 0, 4, 3, 2, 1, 5, 4, 3, 2, 4, 5, 3, 2];
var ARP_SEQ_C = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 5, 4, 2, 1, 2];
var ARP_SEQ_D = [5, 3, 4, 2, 5, 4, 3, 1, 5, 3, 4, 2, 6, 5, 4, 3];
/* コード進行B（GROOVE／CHOP／FUTURE）: Cm – Ab – Eb – Bb – Fm – Ab – G – Cm */
var CHORDS_B = [
  { root: 48, tones: [0, 3, 7, 12, 15, 19, 24] },
  { root: 44, tones: [0, 4, 7, 12, 16, 19, 24] },
  { root: 39, tones: [0, 4, 7, 12, 16, 19, 24] },
  { root: 46, tones: [0, 4, 7, 12, 16, 19, 24] },
  { root: 41, tones: [0, 3, 7, 12, 15, 19, 24] },
  { root: 44, tones: [0, 4, 7, 12, 16, 19, 24] },
  { root: 43, tones: [0, 4, 7, 12, 16, 19, 24] },
  { root: 48, tones: [0, 3, 7, 12, 15, 19, 24] }
];
/* レスポンス側モチーフ（コール＆レスポンス） */
var MOTIF_B = {
  2: 5, 5: 4, 8: 6, 11: 5, 14: 4,
  18: 5, 21: 6, 24: 4, 27: 3, 30: 2
};
/* ボーカルチョップのステップ→和音構成音の添字 */
var CHOP_STEPS = { 0: 3, 3: 4, 6: 5, 8: 4, 11: 6, 14: 5 };

function makeImpulse(dur, decay) {
  var rate = AC.sampleRate, len = Math.floor(rate * dur);
  var buf = AC.createBuffer(2, len, rate);
  for (var ch = 0; ch < 2; ch++) {
    var d = buf.getChannelData(ch);
    for (var i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}
function satCurve(amount, steps) {
  /* 正規化（/tanh(amount)）は中域を持ち上げて実質ブーストになり、
     コンプレッサーに届く前に歪む＝音割れの主因だった。
     正規化なしの素直な tanh で、ピークだけを丸める。 */
  var n = 256, curve = new Float32Array(n);
  for (var i = 0; i < n; i++) {
    var x = i / (n - 1) * 2 - 1;
    var y = Math.tanh(x * amount);
    if (steps) y = Math.round(y * steps) / steps; /* ビットクラッシュ風の階段 */
    curve[i] = y;
  }
  return curve;
}
function initAudio(ctxOverride) {
  var Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor && !ctxOverride) return false;
  if (ctxOverride) AC = ctxOverride;
  else {
    /* balanced: interactiveよりバッファが大きく、描画が重い場面でも
       音が途切れにくい（タップ音はBGMと同じ出力遅延を受けるので
       グリッドとの相対位置は崩れない） */
    try { AC = new Ctor({ latencyHint: "balanced" }); }
    catch (e) { AC = new Ctor(); }
  }
  /* マスター上限管理（スマホスピーカー前提のゲインステージング）:
     EQ → プレゼンス → 軽いサチュレーション（ピーク丸めのみ）→
     グルーコンプ（音圧感）→ メイクアップ → リミッター相当
     （速いアタック＋高レシオ）→ 天井ゲイン（-0.9dB）。
     歪みはコンプの後段で作らず、最終ピークは天井以下に収める。 */
  var limiter = AC.createDynamicsCompressor();
  limiter.threshold.value = -3.5; limiter.ratio.value = 12;
  /* 速すぎるアタック／リリースは波形を変調して割れ感になるため緩める */
  limiter.attack.value = 0.003; limiter.release.value = 0.16;
  limiter.knee.value = 0;
  var ceiling = AC.createGain(); ceiling.gain.value = 0.78;
  limiter.connect(ceiling);
  /* 最終安全弁のソフトクリップ: 0.65以下は素通し、それ以上だけ
     なだらかに丸めて最大0.85で頭打ち（通常時はほぼ働かない） */
  var safety = AC.createWaveShaper();
  var sc = new Float32Array(512);
  for (var si = 0; si < 512; si++) {
    var sx = si / 511 * 2 - 1, ax = Math.abs(sx);
    sc[si] = ax <= 0.65 ? sx
      : (sx < 0 ? -1 : 1) * (0.65 + 0.20 * Math.tanh((ax - 0.65) / 0.20));
  }
  safety.curve = sc; safety.oversample = "2x";
  ceiling.connect(safety);
  /* アナライザーは最終段に挿入（EQ／フィルター適用後の実測を
     イコライザー表示に使う。音には影響しない） */
  eqAnalyser = AC.createAnalyser();
  eqAnalyser.fftSize = 512;
  eqAnalyser.smoothingTimeConstant = 0.55;
  eqAnalyser.minDecibels = -82;
  eqAnalyser.maxDecibels = -18;
  eqFreqData = new Uint8Array(eqAnalyser.frequencyBinCount);
  safety.connect(eqAnalyser);
  eqAnalyser.connect(AC.destination);
  var makeup = AC.createGain(); makeup.gain.value = 1.08;
  makeup.connect(limiter);
  var comp = AC.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 2.5;
  comp.attack.value = 0.012; comp.release.value = 0.24; comp.knee.value = 18;
  comp.connect(makeup);
  var sat = AC.createWaveShaper();
  sat.curve = satCurve(1.02, 0); sat.oversample = "2x";
  sat.connect(comp);
  /* プレゼンス（2.6kHz付近）: 小さなスピーカーでもキックの
     クリック・クラップ・リードの輪郭が分かる芯を固定で足す */
  var presence = AC.createBiquadFilter();
  presence.type = "peaking"; presence.frequency.value = 2600;
  presence.Q.value = 0.8; presence.gain.value = 1.0;
  presence.connect(sat);
  masterShelf = AC.createBiquadFilter();
  masterShelf.type = "highshelf"; masterShelf.frequency.value = 5200;
  masterShelf.gain.value = 0;
  masterShelf.connect(presence);
  /* EQ帯域: 低域シェルフ＋中域ピーキング（高域シェルフと合わせて
     セクションごとに開閉し、SND EFF で効きを変える） */
  masterMid = AC.createBiquadFilter();
  masterMid.type = "peaking"; masterMid.frequency.value = 950;
  masterMid.Q.value = 0.85; masterMid.gain.value = 0;
  masterMid.connect(masterShelf);
  masterLow = AC.createBiquadFilter();
  masterLow.type = "lowshelf"; masterLow.frequency.value = 180;
  masterLow.gain.value = 0;
  masterLow.connect(masterMid);
  masterLP = AC.createBiquadFilter();
  masterLP.type = "lowpass"; masterLP.frequency.value = 14000; masterLP.Q.value = 0.5;
  masterLP.connect(masterLow);
  masterHP = AC.createBiquadFilter();
  masterHP.type = "highpass"; masterHP.frequency.value = 58; masterHP.Q.value = 0.5;
  masterHP.connect(masterLP);
  masterGate = AC.createGain(); masterGate.gain.value = 1;
  masterGate.connect(masterHP);
  master = AC.createGain();
  master.gain.value = masterGainValue();
  master.connect(masterGate);
  /* サイドチェイン風うねり用バス（キックで沈む） */
  duckBus = AC.createGain();
  duckBus.gain.value = 1;
  duckBus.connect(master);
  /* ピンポンディレイ（付点8分・左右交互） */
  delaySend = AC.createGain(); delaySend.gain.value = 0.36;
  delayWet = AC.createGain(); delayWet.gain.value = 0.24;
  delayWet.connect(master);
  var delayL = AC.createDelay(1); delayL.delayTime.value = BEAT * 0.75;
  var delayR = AC.createDelay(1); delayR.delayTime.value = BEAT * 0.75;
  var panL = AC.createStereoPanner ? AC.createStereoPanner() : AC.createGain();
  var panR = AC.createStereoPanner ? AC.createStereoPanner() : AC.createGain();
  /* パンは控えめに（モノラルでも崩れない）。フィードバックには
     ローパスを入れて反復ごとに高域を落とし、積み上がりと
     耳障りな反復を防ぐ（ダンピング）。 */
  if (panL.pan) { panL.pan.value = -0.38; panR.pan.value = 0.38; }
  var fbL = AC.createGain(); fbL.gain.value = 0.25;
  var fbR = AC.createGain(); fbR.gain.value = 0.22;
  var dampL = AC.createBiquadFilter();
  dampL.type = "lowpass"; dampL.frequency.value = 3400;
  var dampR = AC.createBiquadFilter();
  dampR.type = "lowpass"; dampR.frequency.value = 3400;
  delaySend.connect(delayL);
  delayL.connect(panL); panL.connect(delayWet);
  delayL.connect(dampL); dampL.connect(fbL); fbL.connect(delayR);
  delayR.connect(panR); panR.connect(delayWet);
  delayR.connect(dampR); dampR.connect(fbR); fbR.connect(delayL);
  /* リバーブ（生成インパルス応答） */
  /* リバーブは短め＋帯域制限（180Hz以下と5kHz以上を切る）で、
     小さなスピーカーでも濁らず芯が残るようにする */
  reverbSend = AC.createGain(); reverbSend.gain.value = 0.40;
  var verb = AC.createConvolver();
  verb.buffer = makeImpulse(1.25, 2.9);
  var verbHP = AC.createBiquadFilter();
  verbHP.type = "highpass"; verbHP.frequency.value = 180;
  var verbLP = AC.createBiquadFilter();
  verbLP.type = "lowpass"; verbLP.frequency.value = 5000;
  reverbWet = AC.createGain(); reverbWet.gain.value = 0.18;
  reverbSend.connect(verbHP); verbHP.connect(verb);
  verb.connect(verbLP); verbLP.connect(reverbWet); reverbWet.connect(master);
  /* コーラス（LFOで揺れる短いディレイ） */
  chorusSend = AC.createGain(); chorusSend.gain.value = 0.38;
  var chorusDelay = AC.createDelay(0.08); chorusDelay.delayTime.value = 0.019;
  chorusWet = AC.createGain(); chorusWet.gain.value = 0.10;
  chorusSend.connect(chorusDelay); chorusDelay.connect(chorusWet);
  chorusWet.connect(master);
  var chorusLfo = AC.createOscillator(); chorusLfo.frequency.value = 0.35;
  var chorusDepth = AC.createGain(); chorusDepth.gain.value = 0.0038;
  chorusLfo.connect(chorusDepth); chorusDepth.connect(chorusDelay.delayTime);
  chorusLfo.start();
  /* フェイザー（オールパス4段＋LFO） */
  phaserSend = AC.createGain(); phaserSend.gain.value = 0.38;
  phaserWet = AC.createGain(); phaserWet.gain.value = 0;
  var phaserLfo = AC.createOscillator(); phaserLfo.frequency.value = 0.17;
  var phaserDepth = AC.createGain(); phaserDepth.gain.value = 290;
  phaserLfo.connect(phaserDepth);
  var phNode = phaserSend;
  [720, 1150, 1750, 2450].forEach(function (freq) {
    var ap = AC.createBiquadFilter();
    ap.type = "allpass"; ap.frequency.value = freq; ap.Q.value = 0.55;
    phaserDepth.connect(ap.frequency);
    phNode.connect(ap); phNode = ap;
  });
  phNode.connect(phaserWet); phaserWet.connect(master);
  phaserLfo.start();
  /* 歪み／ビットクラッシュ風センド */
  crushSend = AC.createGain(); crushSend.gain.value = 0.28;
  var crushShaper = AC.createWaveShaper();
  crushShaper.curve = satCurve(1.7, 40); crushShaper.oversample = "2x";
  var crushLP = AC.createBiquadFilter();
  crushLP.type = "lowpass"; crushLP.frequency.value = 2400;
  crushWet = AC.createGain(); crushWet.gain.value = 0;
  crushSend.connect(crushShaper); crushShaper.connect(crushLP);
  crushLP.connect(crushWet); crushWet.connect(master);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate);
  var d = noiseBuf.getChannelData(0);
  for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return true;
}
/* ノイズ／矩形波／鋸波は開始瞬間に波形が段差になるため、
   数msのアタックランプでクリック（音割れ感）を消す */
function percEnv(g, t, peak, dur, atk) {
  atk = atk || 0.0025;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + atk);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
}
function kick(t, weight) {
  if (dry("kick")) return;
  weight = weight == null ? 1 : weight;
  var o = AC.createOscillator(), g = AC.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(155 + weight * 25, t);
  /* 終端は40Hz→54Hz。超低音はスマホで聞こえずヘッドルームだけ
     食うので、聞こえる下限付近に寄せて「ドン」の芯を残す */
  o.frequency.exponentialRampToValueAtTime(54, t + 0.11);
  g.gain.setValueAtTime(0.42 + weight * 0.14, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.20 + weight * 0.07);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + 0.32);
  /* ノック（200Hz付近の胴鳴り）: 小さなスピーカーでも
     キックの輪郭が分かるように倍音帯を短く足す */
  var ko = AC.createOscillator(), kg = AC.createGain();
  ko.type = "triangle";
  ko.frequency.setValueAtTime(210, t);
  ko.frequency.exponentialRampToValueAtTime(105, t + 0.05);
  kg.gain.setValueAtTime(0.10 * weight, t);
  kg.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
  ko.connect(kg); kg.connect(master);
  ko.start(t); ko.stop(t + 0.09);
  /* クリック感（3kHz付近のバンドパスで芯だけ） */
  var src = AC.createBufferSource(); src.buffer = noiseBuf;
  var f = AC.createBiquadFilter(); f.type = "bandpass";
  f.frequency.value = 3000; f.Q.value = 0.9;
  var ng = AC.createGain();
  percEnv(ng, t, 0.055 * weight, 0.028);
  src.connect(f); f.connect(ng); ng.connect(master);
  src.start(t, Math.random() * 0.2); src.stop(t + 0.05);
  /* サイドチェイン: 他の楽器が一瞬沈んで戻るうねり。
     瞬時の段差はクリック（音割れ感）になるので短いランプにする */
  if (duckBus && weight > 0.55) {
    duckBus.gain.cancelScheduledValues(t);
    duckBus.gain.setTargetAtTime(duckDepth, t, 0.010);
    duckBus.gain.setTargetAtTime(1, t + 0.035, BEAT * 0.30);
  }
}
function hat(t, open, vol) {
  if (dry("hat")) return;
  var src = AC.createBufferSource(); src.buffer = noiseBuf;
  var f = AC.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 7200;
  var lp = AC.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 11000;
  var g = AC.createGain();
  var dur = open ? 0.16 : 0.045;
  percEnv(g, t, vol * 0.62, dur, 0.002);
  src.connect(f); f.connect(lp); lp.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.2); src.stop(t + dur + 0.02);
}
function clap(t) {
  if (dry("clap")) return;
  for (var i = 0; i < 3; i++) {
    var src = AC.createBufferSource(); src.buffer = noiseBuf;
    var f = AC.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1500; f.Q.value = 1.0;
    var g = AC.createGain();
    var tt = t + i * 0.012;
    percEnv(g, tt, i === 2 ? 0.26 : 0.15, i === 2 ? 0.18 : 0.04);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(tt, Math.random() * 0.2); src.stop(tt + 0.22);
  }
}
function bassNote(t, freq) {
  if (dry("bassNote")) return;
  /* 基音（36〜65Hz）はスマホでほぼ聞こえないので、2倍音・3倍音を
     明示的に足して「欠けた基音」として音程が聞こえるようにする。
     基音自体は下げてヘッドルームを空ける。 */
  var g = AC.createGain(), f = AC.createBiquadFilter();
  f.type = "lowpass"; f.frequency.setValueAtTime(1250, t);
  f.frequency.exponentialRampToValueAtTime(380, t + 0.16);
  percEnv(g, t, 0.27, 0.20, 0.003);
  var parts = [
    { type: "triangle", mult: 1, vol: 0.85 },
    { type: "square", mult: 2, vol: 0.42 },
    { type: "sine", mult: 3, vol: 0.20 }
  ];
  for (var i = 0; i < parts.length; i++) {
    var o = AC.createOscillator(), og = AC.createGain();
    o.type = parts[i].type; o.frequency.value = freq * parts[i].mult;
    og.gain.value = parts[i].vol;
    o.connect(og); og.connect(f);
    o.start(t); o.stop(t + 0.22);
  }
  f.connect(g); g.connect(duckBus);
}
function arpNote(t, freq, vol) {
  if (dry("arpNote")) return;
  var o = AC.createOscillator(), g = AC.createGain();
  o.type = "square"; o.frequency.value = freq;
  percEnv(g, t, vol, 0.14, 0.002);
  var f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 3200;
  o.connect(f); f.connect(g); g.connect(duckBus); g.connect(delaySend);
  g.connect(chorusSend); g.connect(reverbSend); g.connect(phaserSend);
  o.start(t); o.stop(t + 0.16);
}
/* ================================================================
   シーン効果音：シーン側の出来事で鳴るのはドミノランの
   最初の接触とゴールの2つだけ（他シーンは無音）。
   どちらもタップ音と同じ考え方で、音だけ最寄りの16分
   グリッドへ寄せ（遅延は最大で16分の半分≒54ms）、音色は
   BGMのクラップと同じハンドクラップ中心にする。音程音は
   ゴール時のみ、そのステップのコード構成音を1音だけ小さく。
   頻繁に鳴る連鎖クリックはグリッドとずれて邪魔になるため
   鳴らさない。音量はBGMのクラップ（ピーク0.26）より十分
   小さく抑え、ヘッドルームを食わない。
   ================================================================ */
function quantizeScene(elapsed) {
  var step = Math.round(elapsed / STEP);
  return { step: step, delay: Math.max(0, step * STEP - elapsed) };
}
function sceneAccent(vol, withTone) {
  if (!AC || !soundOn || !playing || !audioMode) return;
  if (dry("sceneAccent")) return;
  var now = AC.currentTime;
  var q = quantizeScene(Math.max(0, now - audioStartCtx));
  var at = chordAtStep(q.step);
  if (at.section === "SILENCE") return;
  var playAt = now + q.delay;
  tapClap(playAt, vol);
  if (withTone) {
    arpNote(playAt, mtof(at.chord.root + 12 + at.chord.tones[5]), 0.05);
  }
}
/* きらめき：現在のコードの構成音だけを刻む（音程が外れない） */
function sparkle(t, chord) {
  if (dry("sparkle")) return;
  var idx = [3, 4, 5, 6];
  for (var i = 0; i < idx.length; i++) {
    arpNote(t + i * STEP / 2, mtof(chord.root + 24 + chord.tones[idx[i]]), 0.055);
  }
  var o = AC.createOscillator(), g = AC.createGain();
  o.type = "sine";
  o.frequency.value = mtof(chord.root + 36);
  g.gain.setValueAtTime(0.07, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  o.connect(g); g.connect(master); g.connect(delaySend);
  o.start(t); o.stop(t + 0.18);
}
/* ================================================================
   タップ効果音：ハンドクラップ中心＋現在のコード構成音1音。
   視覚反応は即時、音だけ16分グリッドへ寄せる（最寄りグリッドへ
   クオンタイズし、遅延は最大で16分の半分≒54msに抑える）。
   連打時は同時発音数と音量を管理して濁り・音量跳ねを防ぐ。
   ================================================================ */
var TAP_TONE_PATTERN = [3, 5, 4, 6, 5, 4];  /* chord.tones の添字 */
var tapToneIdx = 0, tapVoices = [], lastTapStep = -999, lastTapAt = -9;
function quantizeTap(elapsed) {
  /* elapsed: 曲開始からの秒数。最寄りの16分ステップと遅延を返す */
  var stepFloat = elapsed / STEP;
  var step = Math.round(stepFloat);
  var delay = Math.max(0, step * STEP - elapsed);
  return { step: step, delay: delay, stepFloat: stepFloat };
}
function tapClap(t, vol) {
  if (dry("tapClap")) return;
  for (var i = 0; i < 3; i++) {
    var src = AC.createBufferSource(); src.buffer = noiseBuf;
    var f = AC.createBiquadFilter(); f.type = "bandpass";
    f.frequency.value = 1500; f.Q.value = 1.0;
    var g = AC.createGain();
    var tt = t + i * 0.011;
    percEnv(g, tt, vol * (i === 2 ? 0.85 : 0.5), i === 2 ? 0.16 : 0.035);
    src.connect(f); f.connect(g); g.connect(master);
    if (i === 2) g.connect(reverbSend);
    src.start(tt, Math.random() * 0.2); src.stop(tt + 0.20);
  }
}
function tapSound() {
  if (!AC || !soundOn || !playing) return;
  var now = AC.currentTime;
  if (!audioMode) { tapClap(now, 0.12); return; }
  if (now - lastTapAt < 0.045) return;      /* 超連打は1音にまとめる */
  lastTapAt = now;
  var elapsed = Math.max(0, now - audioStartCtx);
  var q = quantizeTap(elapsed);
  var playAt = now + q.delay;
  /* 音が乗るステップのコード（即時発音時は現在鳴っているステップ） */
  var chordStep = q.delay > 0.004 ? q.step : Math.floor(q.stepFloat);
  var at = chordAtStep(chordStep);
  /* 同時発音の管理：直近のタップ音数で音量を下げ、多すぎれば音程音を省く */
  tapVoices = tapVoices.filter(function (vt) { return playAt - vt < 0.35; });
  var active = tapVoices.length;
  if (active >= 6) return;
  var sameStep = q.step === lastTapStep;
  lastTapStep = q.step;
  var vol = 0.21 / Math.sqrt(active + 1);
  if (sameStep) vol *= 0.35;                /* 同じ16分への重なりを抑える */
  if (at.section === "SILENCE") vol *= 0.4; /* 無音区間は静かに */
  tapVoices.push(playAt);
  tapClap(playAt, vol);
  if (!sameStep && active < 4 && at.section !== "SILENCE") {
    var toneIdx = TAP_TONE_PATTERN[tapToneIdx % TAP_TONE_PATTERN.length];
    tapToneIdx++;
    arpNote(playAt, mtof(at.chord.root + 12 + at.chord.tones[toneIdx]),
      0.065 / Math.sqrt(active + 1));
  }
}
function currentChord() {
  if (!AC || !audioMode) return CHORDS[0];
  var step = Math.floor(Math.max(0, AC.currentTime - audioStartCtx) / STEP);
  return chordAtStep(step).chord;
}
function whoosh(t) {
  if (dry("whoosh")) return;
  var src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  var f = AC.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 0.9;
  f.frequency.setValueAtTime(420, t);
  f.frequency.exponentialRampToValueAtTime(3400, t + 0.22);
  f.frequency.exponentialRampToValueAtTime(700, t + 0.42);
  var g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + 0.16);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.2); src.stop(t + 0.48);
}
/* ---- 追加楽器 ---- */
function snare(t, vol) {
  if (dry("snare")) return;
  var src = AC.createBufferSource(); src.buffer = noiseBuf;
  var f = AC.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1900; f.Q.value = 0.8;
  var g = AC.createGain();
  percEnv(g, t, vol * 0.62, 0.11);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.2); src.stop(t + 0.13);
  var o = AC.createOscillator(), og = AC.createGain();
  o.type = "triangle"; o.frequency.value = 196;
  og.gain.setValueAtTime(vol * 0.32, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
  o.connect(og); og.connect(master);
  o.start(t); o.stop(t + 0.09);
}
function padChord(t, chord, dur, vol) {
  if (dry("padChord")) return;
  for (var i = 0; i < 3; i++) {
    for (var d = -1; d <= 1; d += 2) {
      var o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
      o.type = "sawtooth";
      o.frequency.value = mtof(chord.root + 12 + chord.tones[i]);
      o.detune.value = d * 5;
      f.type = "lowpass"; f.frequency.value = 1150;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * 0.8, t + Math.min(0.5, dur * 0.3));
      g.gain.setValueAtTime(vol * 0.8, t + Math.max(0.1, dur - 0.25));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(f); f.connect(g); g.connect(duckBus);
      g.connect(reverbSend); g.connect(chorusSend);
      o.start(t); o.stop(t + dur + 0.05);
    }
  }
}
function pluck(t, freq, vol) {
  if (dry("pluck")) return;
  var o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
  o.type = "triangle"; o.frequency.value = freq;
  f.type = "lowpass";
  f.frequency.setValueAtTime(3600, t);
  f.frequency.exponentialRampToValueAtTime(700, t + 0.22);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
  o.connect(f); f.connect(g); g.connect(duckBus); g.connect(delaySend);
  g.connect(chorusSend); g.connect(reverbSend); g.connect(phaserSend);
  o.start(t); o.stop(t + 0.38);
}
function leadNote(t, freq, vol, bend) {
  if (dry("leadNote")) return;
  for (var d = -1; d <= 1; d++) {
    var o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
    o.type = "sawtooth"; o.frequency.setValueAtTime(freq, t);
    if (bend) o.frequency.exponentialRampToValueAtTime(freq * bend, t + STEP * 2.2);
    o.detune.value = d * 9;
    f.type = "lowpass"; f.frequency.value = 2900;
    percEnv(g, t, vol / 3, STEP * 2.6, 0.003);
    o.connect(f); f.connect(g); g.connect(duckBus); g.connect(delaySend);
    g.connect(chorusSend); g.connect(reverbSend); g.connect(phaserSend);
    g.connect(crushSend);
    o.start(t); o.stop(t + STEP * 2.8);
  }
}
function subNote(t, freq, dur, vol) {
  if (dry("subNote")) return;
  /* 基音は下げ、オクターブ上の倍音でスマホでも音程が分かるように */
  var g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol * 0.62, t + 0.04);
  g.gain.setValueAtTime(vol * 0.62, t + Math.max(0.05, dur - 0.12));
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  var o = AC.createOscillator();
  o.type = "sine"; o.frequency.value = freq;
  o.connect(g);
  var o2 = AC.createOscillator(), g2 = AC.createGain();
  o2.type = "triangle"; o2.frequency.value = freq * 2;
  g2.gain.value = 0.38;
  o2.connect(g2); g2.connect(g);
  g.connect(duckBus);
  o.start(t); o.stop(t + dur + 0.05);
  o2.start(t); o2.stop(t + dur + 0.05);
}
function crash(t, vol) {
  if (dry("crash")) return;
  var src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  var f = AC.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 6000;
  var lp = AC.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 12000;
  var g = AC.createGain();
  percEnv(g, t, vol * 0.6, 1.5, 0.004);
  src.connect(f); f.connect(lp); lp.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.2); src.stop(t + 1.6);
}
function impact(t) {
  if (dry("impact")) return;
  var o = AC.createOscillator(), g = AC.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(125, t);
  o.frequency.exponentialRampToValueAtTime(52, t + 0.55);
  g.gain.setValueAtTime(0.42, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + 0.85);
  crash(t, 0.10);
}
function riserNoise(t, dur) {
  if (dry("riserNoise")) return;
  var src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  var f = AC.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.1;
  f.frequency.setValueAtTime(320, t);
  f.frequency.exponentialRampToValueAtTime(5200, t + dur);
  var g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.11, t + dur * 0.92);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.2); src.stop(t + dur + 0.05);
  var o = AC.createOscillator(), og = AC.createGain();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(220, t);
  o.frequency.exponentialRampToValueAtTime(1760, t + dur);
  var of = AC.createBiquadFilter(); of.type = "lowpass"; of.frequency.value = 2400;
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.034, t + dur * 0.9);
  og.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(of); of.connect(og); og.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}
function downlifter(t, dur) {
  if (dry("downlifter")) return;
  var src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  var f = AC.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.0;
  f.frequency.setValueAtTime(5200, t);
  f.frequency.exponentialRampToValueAtTime(300, t + dur);
  var g = AC.createGain();
  percEnv(g, t, 0.09, dur, 0.02);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.2); src.stop(t + dur + 0.05);
}
function tomFill(t, count) {
  if (dry("tomFill")) return;
  for (var i = 0; i < count; i++) {
    var tt = t + i * STEP;
    var o = AC.createOscillator(), g = AC.createGain();
    o.type = "sine";
    var f0 = 210 - i * 22;
    o.frequency.setValueAtTime(f0, tt);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.55, tt + 0.12);
    g.gain.setValueAtTime(0.20, tt);
    g.gain.exponentialRampToValueAtTime(0.001, tt + 0.16);
    o.connect(g); g.connect(master);
    o.start(tt); o.stop(tt + 0.18);
  }
}


/* ---- 追加楽器（ジャンル変化・チョップ・ワブル・808） ---- */
function vocalChop(t, freq, vol, shift) {
  if (dry("vocalChop")) return;
  /* フォルマント風: のこぎり波を2つのバンドパスで「声」っぽく */
  var o = AC.createOscillator(), g = AC.createGain();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(freq * 0.94, t);
  o.frequency.exponentialRampToValueAtTime(freq, t + 0.035);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol * 0.72, t + 0.018);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
  var f1 = AC.createBiquadFilter(); f1.type = "bandpass";
  f1.frequency.value = 730 * (shift || 1); f1.Q.value = 2.2;
  var f2 = AC.createBiquadFilter(); f2.type = "bandpass";
  f2.frequency.value = 1090 * (shift || 1); f2.Q.value = 2.6;
  var g2 = AC.createGain(); g2.gain.value = 0.6;
  o.connect(f1); f1.connect(g);
  o.connect(f2); f2.connect(g2); g2.connect(g);
  g.connect(duckBus); g.connect(delaySend); g.connect(reverbSend);
  g.connect(crushSend);
  o.start(t); o.stop(t + 0.20);
}function wobbleNote(t, freq, dur, rate) {
  if (dry("wobbleNote")) return;
  var o1 = AC.createOscillator(), o2 = AC.createOscillator();
  var g = AC.createGain(), f = AC.createBiquadFilter();
  o1.type = "sawtooth"; o1.frequency.value = freq;
  o2.type = "square"; o2.frequency.value = freq / 2;
  /* レゾナンスQ7はピークが跳ねて音割れしやすい。Qを下げ、
     揺れ幅も抑えて、芯（中低域の倍音）で聞かせる */
  f.type = "lowpass"; f.Q.value = 1.8;
  f.frequency.value = 980;
  var lfo = AC.createOscillator(); lfo.frequency.value = rate;
  var lfoGain = AC.createGain(); lfoGain.gain.value = 420;
  lfo.connect(lfoGain); lfoGain.connect(f.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.21, t + 0.02);
  g.gain.setValueAtTime(0.21, t + Math.max(0.03, dur - 0.06));
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  var g2 = AC.createGain(); g2.gain.value = 0.34;
  o1.connect(f); o2.connect(g2); g2.connect(f);
  f.connect(g); g.connect(duckBus); g.connect(crushSend);
  o1.start(t); o2.start(t); lfo.start(t);
  o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
}
function futureStab(t, chord, vol) {
  if (dry("futureStab")) return;
  /* フューチャーベースのスーパーソウ・コードスタブ（サイドチェインでうねる） */
  for (var i = 0; i < 3; i++) {
    for (var d = -1; d <= 1; d++) {
      var o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
      o.type = "sawtooth";
      o.frequency.value = mtof(chord.root + 12 + chord.tones[i]);
      o.detune.value = d * 9;
      f.type = "lowpass";
      f.frequency.setValueAtTime(4600, t);
      f.frequency.exponentialRampToValueAtTime(1500, t + 0.30);
      percEnv(g, t, vol / 20, 0.34, 0.004);
      o.connect(f); f.connect(g); g.connect(duckBus);
      g.connect(reverbSend); g.connect(chorusSend);
      o.start(t); o.stop(t + 0.38);
    }
  }
}
function subSlide(t, f1, f2, dur, vol) {
  if (dry("subSlide")) return;
  /* トラップの808: ピッチが滑り落ちるサブ。終端を44Hz以上に
     止め、オクターブ倍音を追従させてスマホでも滑りが聞こえる */
  var g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol * 0.55, t + 0.015);
  g.gain.setValueAtTime(vol * 0.55, t + Math.max(0.04, dur - 0.14));
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  var endF = Math.max(44, f2);
  var o = AC.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(f1, t);
  o.frequency.exponentialRampToValueAtTime(endF, t + dur * 0.55);
  o.connect(g);
  var o2 = AC.createOscillator(), g2 = AC.createGain();
  o2.type = "triangle";
  o2.frequency.setValueAtTime(f1 * 2, t);
  o2.frequency.exponentialRampToValueAtTime(endF * 2, t + dur * 0.55);
  g2.gain.value = 0.36;
  o2.connect(g2); g2.connect(g);
  g.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
  o2.start(t); o2.stop(t + dur + 0.05);
}
function tapeStopSound(t, dur) {
  if (dry("tapeStop")) return;
  var amt = sndAmount();
  if (amt < 0.03) return; /* SND EFF 0 はドライ: テープストップも無効 */
  /* テープストップ風: フィルターを閉じながら音程が落ちる */
  if (masterLP) {
    masterLP.frequency.cancelScheduledValues(t);
    masterLP.frequency.setValueAtTime(
      Math.exp(lerp(Math.log(12000), Math.log(5200), Math.min(amt, 1))), t);
    masterLP.frequency.exponentialRampToValueAtTime(
      clamp(Math.exp(lerp(Math.log(6000), Math.log(260), amt)), 240, 8000), t + dur);
  }
  var o = AC.createOscillator(), g = AC.createGain();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(660, t);
  o.frequency.exponentialRampToValueAtTime(55, t + dur);
  var f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1800;
  g.gain.setValueAtTime(0.05 * clamp(amt, 0, 1.15), t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(f); f.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
  downlifter(t, dur);
}

/* ---- エフェクター自動化（セクション／拍に応じて動く） ----
   セクションごとの基準値（SND EFF 70 で1倍）を求め、
   pushAudioFx が SND EFF の効き量でスケールして反映する。
   0 = ドライ（フィルター全開・EQフラット・ウェット0）、
   100 = 1.22倍＋ウェット上限＋マスター補正で割れない。 */
function effectiveAudioFx(v) {
  var amt = sndAmount();
  /* スマホ向け整形: 低域ブースト（聞こえない帯域でヘッドルームを
     食う）と中域のすくい（芯が消える）と高域ブースト（刺さる）は
     効きを弱め、逆向き（低域カット・中域ブースト・高域カット）は
     そのまま通す。HPの下限も58Hzに上げて超低音を常時整理する。 */
  var shelf = v.shelf > 0 ? v.shelf * 0.55 : v.shelf;
  var eqLow = v.eqLow > 0 ? v.eqLow * 0.45 : v.eqLow;
  var eqMid = v.eqMid < 0 ? v.eqMid * 0.40 : v.eqMid;
  return {
    amt: amt,
    lp: clamp(Math.exp(lerp(Math.log(15500), Math.log(v.lp), amt)), 240, 17500),
    hp: clamp(Math.exp(lerp(Math.log(58), Math.log(Math.max(58, v.hp)), amt)), 50, 950),
    shelf: clamp(shelf * amt, -10, 1.5),
    eqLow: clamp(eqLow * amt, -6, 1.0),
    eqMid: clamp(eqMid * amt, -2.5, 2),
    dWet: clamp(v.dWet * amt, 0, 0.32),
    rWet: clamp(v.rWet * amt, 0, 0.30),
    cWet: clamp(v.cWet * amt, 0, 0.22),
    pWet: clamp(v.pWet * amt, 0, 0.20),
    xWet: clamp(v.xWet * amt, 0, 0.16)
  };
}
function pushAudioFx(v, t) {
  if (!masterLP) return;
  var e = effectiveAudioFx(v);
  var tc = 0.10;
  masterLP.frequency.setTargetAtTime(e.lp, t, tc);
  masterHP.frequency.setTargetAtTime(e.hp, t, tc);
  masterShelf.gain.setTargetAtTime(e.shelf, t, tc);
  if (masterLow) masterLow.gain.setTargetAtTime(e.eqLow, t, tc);
  if (masterMid) masterMid.gain.setTargetAtTime(e.eqMid, t, tc);
  delayWet.gain.setTargetAtTime(e.dWet, t, 0.14);
  reverbWet.gain.setTargetAtTime(e.rWet, t, 0.14);
  chorusWet.gain.setTargetAtTime(e.cWet, t, 0.14);
  phaserWet.gain.setTargetAtTime(e.pWet, t, 0.14);
  crushWet.gain.setTargetAtTime(e.xWet, t, 0.14);
}
function applyAudioFx(section, secT, secBeat, t, s16) {
  if (dry("audioFx")) return;
  if (!masterLP || s16 % 4 !== 0) return; /* 拍頭だけ更新して暴走させない */
  var v = { lp: 14000, hp: 35, shelf: 0, eqLow: 0, eqMid: 0,
            dWet: 0.32, rWet: 0.24, cWet: 0.12, pWet: 0.06, xWet: 0.03 };
  switch (section) {
    case "INTRO":
      v.lp = 900 + secT * 4200; v.hp = 45; v.shelf = -4;
      v.eqLow = -1.5; v.eqMid = -0.5;
      v.dWet = 0.26; v.rWet = 0.30; v.cWet = 0.14; v.pWet = 0; v.xWet = 0; break;
    case "BUILD":
      v.lp = 2800 + secT * 9800; v.hp = 60; v.shelf = secT * 2;
      v.eqLow = 0.5 + secT; v.eqMid = -0.5 + secT;
      v.dWet = 0.34; v.rWet = 0.22; v.cWet = 0.12;
      v.pWet = 0.06 + secT * 0.16; v.xWet = 0.01; break;
    case "RISER":
      v.lp = 1900 + secT * 13500; v.hp = 80 + secT * 650; v.shelf = 3;
      v.eqLow = -2.5; v.eqMid = 1.5;
      v.dWet = 0.32; v.rWet = 0.15; v.cWet = 0.08; v.pWet = 0.20; v.xWet = 0.05; break;
    case "SILENCE":
      v.lp = 520; v.hp = 300; v.shelf = -8;
      v.eqLow = -4; v.eqMid = -3;
      v.dWet = 0.08; v.rWet = 0.10; v.cWet = 0; v.pWet = 0; v.xWet = 0; break;
    case "BREAKDOWN":
      v.lp = 3800; v.hp = 40; v.shelf = -3;
      v.eqLow = -0.5; v.eqMid = 0.8;
      v.dWet = 0.32; v.rWet = 0.34; v.cWet = 0.20; v.pWet = 0.08; v.xWet = 0; break;
    case "GROOVE":
      v.lp = 6800 + Math.sin(secT * Math.PI * 4) * 3400; v.hp = 45; v.shelf = 1;
      v.eqLow = 1.6; v.eqMid = -1.2;
      v.dWet = 0.26; v.rWet = 0.18; v.cWet = 0.26; v.pWet = 0.14; v.xWet = 0; break;
    case "CHOP":
      v.lp = 12500; v.hp = 90; v.shelf = 2;
      v.eqLow = 0.8; v.eqMid = 1.6;
      v.dWet = 0.36; v.rWet = 0.12; v.cWet = 0.06; v.pWet = 0.15; v.xWet = 0.16; break;
    case "TRAP":
      v.lp = 4300 + secT * 3800; v.hp = 55; v.shelf = -1;
      v.eqLow = 2.2; v.eqMid = -1.6;
      v.dWet = 0.31; v.rWet = 0.27; v.cWet = 0.08; v.pWet = 0.05; v.xWet = 0.06; break;
    case "DROP 3":
      v.lp = 15500; v.hp = 35; v.shelf = 2;
      v.eqLow = 1.8; v.eqMid = -1.0;
      v.dWet = 0.34; v.rWet = 0.22; v.cWet = 0.10; v.pWet = 0.12; v.xWet = 0.20; break;
    case "FUTURE":
      v.lp = 16000; v.hp = 35; v.shelf = 2;
      v.eqLow = 1.4; v.eqMid = -0.6;
      v.dWet = 0.34; v.rWet = 0.24; v.cWet = 0.18; v.pWet = 0.10; v.xWet = 0.05; break;
    case "DROP 2":
      v.lp = 15500; v.hp = 35; v.shelf = 2;
      v.eqLow = 1.6; v.eqMid = -1.0;
      v.dWet = 0.34; v.rWet = 0.22; v.cWet = 0.10; v.pWet = 0.22; v.xWet = 0.08; break;
    case "FAKE DROP":
      if (secBeat >= 2) {
        v.lp = 950; v.hp = 160; v.shelf = -5;
        v.eqLow = -2; v.eqMid = -1;
        v.dWet = 0.16; v.rWet = 0.20; v.cWet = 0.08; v.pWet = 0.04; v.xWet = 0;
      } else {
        v.lp = 15000; v.shelf = 2; v.eqLow = 1.4; v.eqMid = -0.8;
        v.dWet = 0.32; v.rWet = 0.22; v.pWet = 0.10; v.xWet = 0.06;
      }
      break;
    case "OUTRO":
      v.lp = 6200 - secT * 3900; v.hp = 42; v.shelf = -3;
      v.eqLow = -1; v.eqMid = 0.4;
      v.dWet = 0.30; v.rWet = 0.33; v.cWet = 0.17; v.pWet = 0.04; v.xWet = 0; break;
    default: /* DROP */
      v.lp = 15500; v.hp = 35; v.shelf = 2;
      v.eqLow = 1.6; v.eqMid = -1.0;
      v.dWet = 0.32; v.rWet = 0.24; v.cWet = 0.10; v.pWet = 0.08; v.xWet = 0.04; break;
  }
  lastAudioFxVals = v;
  pushAudioFx(v, t);
}
function gateStep(section, s16, t) {
  if (dry("gate")) return;
  if (!masterGate) return;
  if (section === "CHOP" && sndAmount() >= 0.02) {
    /* スタッター／ゲート: 16分で開閉（映像フリーズと同期）。
       深さは SND EFF 連動（70で従来どおり、0で無効） */
    var amt = sndAmount();
    var closed = clamp(1 - 0.62 * amt, 0.18, 1);
    var openEnd = clamp(1 - 0.24 * amt, 0.62, 1);
    var open = s16 % 2 === 0;
    /* 瞬時の段差はクリックになるので数msのランプで開閉する */
    masterGate.gain.cancelScheduledValues(t);
    masterGate.gain.setTargetAtTime(open ? 1 : closed, t, 0.009);
    masterGate.gain.linearRampToValueAtTime(open ? openEnd : closed, t + STEP * 0.85);
  } else {
    /* 処理落ちでステップを飛ばしても閉じたままにならないよう毎回戻す */
    masterGate.gain.setTargetAtTime(1, t, 0.02);
  }
}

/* ステップ位置のコード（進行A/B・転調込み）。スケジューラと
   タップ効果音で共有し、タップ音が必ず現在のコードに合うようにする */
function chordAtStep(step) {
  var loopStep = ((step % (TOTAL_BEATS * 4)) + TOTAL_BEATS * 4) % (TOTAL_BEATS * 4);
  var loopBeat = loopStep / 4;
  var entry = TIMELINE[entryAtBeat(loopBeat)];
  var section = entry.section;
  var bar = Math.floor(loopBeat / 4);
  var useProgB = section === "GROOVE" || section === "CHOP" || section === "FUTURE";
  var transpose = (section === "DROP 3" || section === "FUTURE") ? 2 : 0;
  var baseChord = (useProgB ? CHORDS_B : CHORDS)[bar % 8];
  return {
    section: section, bar: bar, s16: loopStep % 16, entry: entry,
    chord: transpose
      ? { root: baseChord.root + transpose, tones: baseChord.tones }
      : baseChord
  };
}

/* ---- セクション編成のスケジューラ（映像タイムラインと同期） ---- */
function scheduleStep(step, t) {
  var loopStep = step % (TOTAL_BEATS * 4);
  var loopBeat = loopStep / 4;
  var at = chordAtStep(step);
  var entry = at.entry;
  var section = at.section;
  var bar = at.bar, s16 = at.s16;
  var chord = at.chord;
  var secBeat = loopBeat - entry.secStart;
  var secLen = entry.secEnd - entry.secStart;
  var secT = secLen > 0 ? secBeat / secLen : 0;
  var beatInBar = Math.floor(s16 / 4);
  var motifIdx = MOTIF[loopStep % 32];
  var motifFreq = motifIdx == null ? 0 : mtof(chord.root + 24 + chord.tones[motifIdx]);
  var motifBIdx = MOTIF_B[loopStep % 32];
  var motifBFreq = motifBIdx == null ? 0 : mtof(chord.root + 24 + chord.tones[motifBIdx]);

  /* エフェクター自動化＋ゲート＋サイドチェイン量（映像と同期） */
  applyAudioFx(section, secT, secBeat, t, s16);
  gateStep(section, s16, t);
  var duckBase = section === "FUTURE" ? 0.48
    : section === "DROP 3" ? 0.55
    : section === "GROOVE" ? 0.64 : 0.60;
  /* サイドチェインの沈みも SND EFF 連動（0で沈まない＝ドライ）。
     深すぎる沈みは音量の跳ねとポンピング感になるので緩めた */
  duckDepth = clamp(1 - (1 - duckBase) * Math.min(sndAmount(), 1.22), 0.44, 1);

  if (section === "SILENCE") return; /* ドロップ前の無音 */

  if (section === "INTRO" || section === "OUTRO") {
    if (s16 === 0) {
      padChord(t, chord, BEAT * 4, 0.028);
      subNote(t, mtof(chord.root - 12), BEAT * 3.6, 0.20);
    }
    if (motifFreq && (loopStep % 32) % 2 === 0) pluck(t, motifFreq, 0.11);
    if (section === "INTRO" && secBeat >= 8) {
      if (s16 % 4 === 0) kick(t, 0.45);
      if (s16 % 4 === 2) hat(t, false, 0.10);
    }
    if (section === "OUTRO" && secBeat < 4 && s16 % 4 === 0) kick(t, 0.4);
    if (s16 === 0 && bar % 2 === 0) sparkle(t, chord);
    return;
  }

  if (section === "BREAKDOWN") {
    if (s16 === 0) {
      padChord(t, chord, BEAT * 4, 0.032);
      subNote(t, mtof(chord.root - 12), BEAT * 3.6, 0.22);
    }
    if (motifFreq) pluck(t, motifFreq, 0.13);
    if (s16 === 8) clap(t);               /* ハーフタイム */
    if (s16 === 12 && bar % 2 === 1) {
      vocalChop(t, mtof(chord.root + 24 + chord.tones[4]), 0.16, 1.15);
    }
    if (s16 === 0) kick(t, 0.5);
    if (s16 % 4 === 2) hat(t, true, 0.07);
    else if (s16 % 2 === 1) hat(t, false, 0.035);
    return;
  }

  if (section === "BUILD") {
    if (s16 % 4 === 0) kick(t, 0.75);
    if (s16 === 4 || s16 === 12) clap(t);
    if (secT < 0.5) { if (s16 % 2 === 0) hat(t, false, 0.11); }
    else hat(t, s16 % 4 === 2, s16 % 2 === 0 ? 0.13 : 0.06);
    if (s16 % 2 === 0) bassNote(t, mtof(chord.root - 12 + (s16 === 14 ? 12 : 0)));
    var arpSeq = entry.secStart > 180 ? ARP_SEQ_D
      : entry.secStart > 80 ? ARP_SEQ_B : ARP_SEQ;
    var oct = secT > 0.66 ? 12 : 0;
    arpNote(t, mtof(chord.root + 24 + oct + chord.tones[arpSeq[s16] % 7]), 0.040 + secT * 0.022);
    if (s16 === 0 && secBeat >= 8) padChord(t, chord, BEAT * 2, 0.020);
    /* 終盤のスネアロール＋フィル */
    if (secBeat >= secLen - 4) {
      snare(t, 0.10 + (secBeat - (secLen - 4)) / 4 * 0.22);
      if (secBeat >= secLen - 1) snare(t + STEP / 2, 0.30);
    }
    if (s16 === 0) whoosh(t);
    return;
  }

  if (section === "RISER") {
    if (secBeat === 0 && s16 === 0) riserNoise(t, secLen * BEAT);
    if (secT < 0.45 && s16 % 4 === 0) kick(t, 0.8);
    /* 加速するスネアロール */
    var rollEvery = secT < 0.4 ? 4 : secT < 0.7 ? 2 : 1;
    if (loopStep % rollEvery === 0) snare(t, 0.12 + secT * 0.26);
    if (secT >= 0.85) snare(t + STEP / 2, 0.34);
    if (s16 % 2 === 0) bassNote(t, mtof(chord.root - 12));
    var rise = Math.floor(secT * 12);
    arpNote(t, mtof(chord.root + 24 + rise + chord.tones[ARP_SEQ[s16] % 7]), 0.042);
    return;
  }

  if (section === "GROOVE") {
    /* ハウス: 4つ打ち＋裏拍オープンHH／ベース、コール＆レスポンス */
    if (s16 % 4 === 0) kick(t, 0.9);
    if (s16 === 4 || s16 === 12) clap(t);
    if (s16 % 4 === 2) hat(t, true, 0.16);
    else if (s16 % 2 === 1) hat(t, false, 0.045);
    if (s16 % 4 === 2) bassNote(t, mtof(chord.root - 12));
    if (s16 === 14) bassNote(t, mtof(chord.root));
    arpNote(t, mtof(chord.root + 24 + chord.tones[ARP_SEQ_C[s16] % 7]), 0.034);
    if (bar % 2 === 0) { if (motifFreq) pluck(t, motifFreq, 0.12); }
    else if (motifBFreq) leadNote(t, motifBFreq, 0.062);
    if (s16 === 0) padChord(t, chord, BEAT * 3.6, 0.020);
    if (secBeat >= secLen - 4) {
      if (s16 % 2 === 0) snare(t, 0.10 + secT * 0.16);
      if (secBeat >= secLen - 1 && s16 === 12) tomFill(t, 4);
    }
    return;
  }

  if (section === "CHOP") {
    /* ボーカルチョップ＋ワブル短音＋スタッターゲート */
    if (secBeat === secLen - 1 && loopStep % 4 === 0) tapeStopSound(t, BEAT);
    if (s16 === 0 || s16 === 8 || s16 === 10) kick(t, 0.92);
    if (s16 === 4 || s16 === 12) clap(t);
    hat(t, s16 % 4 === 2, s16 % 2 === 0 ? 0.11 : 0.05);
    var chopIdx = CHOP_STEPS[s16];
    if (chopIdx != null) {
      var answer = bar % 2 === 1;
      vocalChop(t, mtof(chord.root + (answer ? 36 : 24) + chord.tones[chopIdx]),
        answer ? 0.20 : 0.24, answer ? 1.28 : 1.0);
    }
    if (s16 === 0 || s16 === 6 || s16 === 8 || s16 === 14) {
      wobbleNote(t, mtof(chord.root - 12 + (s16 === 14 ? 7 : 0)),
        STEP * 1.9, 1 / (STEP * 2));
    }
    if (s16 % 4 === 2) subNote(t, mtof(chord.root - 12), BEAT * 0.42, 0.20);
    if (s16 % 2 === 0) {
      arpNote(t, mtof(chord.root + 24 + chord.tones[ARP_SEQ_D[s16] % 7]), 0.030);
    }
    if (secBeat >= secLen - 2 && s16 % 2 === 0) snare(t, 0.16);
    return;
  }

  if (section === "TRAP") {
    /* トラップ: ハーフタイム、808スライド、ハットロール */
    if (secBeat === secLen - 1 && loopStep % 4 === 0) tapeStopSound(t, BEAT);
    if (s16 === 0 || s16 === 7 || s16 === 10) kick(t, 0.95);
    if (s16 === 8) { snare(t, 0.42); clap(t); }
    if (s16 % 2 === 0) hat(t, false, 0.10);
    if (s16 === 14) { /* 32分ロール */
      for (var hr = 0; hr < 4; hr++) hat(t + STEP * hr / 4, hr === 3, 0.06 + hr * 0.035);
    }
    if (s16 === 6 && bar % 2 === 1) { /* 3連ロール風 */
      hat(t + STEP / 3, false, 0.08);
      hat(t + STEP * 2 / 3, false, 0.11);
    }
    if (s16 === 0) {
      subSlide(t, mtof(chord.root), mtof(chord.root - 12), BEAT * 1.7, 0.42);
    }
    if (s16 === 10) {
      subSlide(t, mtof(chord.root - 5), mtof(chord.root - 12), BEAT * 1.1, 0.36);
    }
    if (s16 === 0) padChord(t, chord, BEAT * 3.8, 0.026);
    if (motifFreq && (loopStep % 32) % 2 === 0) pluck(t, motifFreq, 0.10);
    if (s16 === 12 && bar % 2 === 0) {
      vocalChop(t, mtof(chord.root + 24 + chord.tones[5]), 0.15, 0.88);
    }
    if (secBeat >= secLen - 2 && s16 >= 12) snare(t, 0.14 + (s16 - 12) * 0.05);
    return;
  }

  if (section === "FAKE DROP" && secBeat >= 2) {
    if (secBeat === 2 && loopStep % 4 === 0) downlifter(t, BEAT * 1.8);
    if (motifFreq) pluck(t, motifFreq, 0.10);
    if (s16 === 0) subNote(t, mtof(chord.root - 12), BEAT * 1.8, 0.18);
    return;
  }

  /* DROP / DROP 2 / DROP 3 / FUTURE / FAKE DROP 前半 */
  var isDrop2 = section === "DROP 2";
  var isDrop3 = section === "DROP 3";
  var isFuture = section === "FUTURE";
  if (secBeat === 0 && s16 === 0) { impact(t); sparkle(t, chord); }
  if (s16 % 4 === 0) kick(t, 1);
  if (s16 === 4 || s16 === 12) clap(t);
  if (s16 % 4 === 2) hat(t, true, 0.17);            /* 裏拍オープン */
  else if (s16 % 2 === 1) hat(t, false, 0.05);
  if (isDrop3) {
    /* ワブルベース: 小節ごとに揺れの速さが変わる */
    if (s16 % 4 === 0) {
      var wobRate = bar % 2 === 0 ? 1 / (STEP * 2) : 1 / (STEP * 3);
      wobbleNote(t, mtof(chord.root - 12 + (beatInBar === 3 ? 7 : 0)),
        BEAT * 0.94, wobRate);
    }
    if (s16 % 4 === 2) subNote(t, mtof(chord.root - 12), BEAT * 0.4, 0.18);
  } else if (isFuture) {
    /* フューチャーベース: コードスタブ＋裏拍ベース */
    if (s16 === 0 || s16 === 8 || (s16 === 10 && bar % 2 === 1)) {
      futureStab(t, chord, 0.62);
    }
    if (s16 % 4 === 2) bassNote(t, mtof(chord.root - 12));
    if (s16 % 2 === 0) {
      arpNote(t, mtof(chord.root + 36 + chord.tones[ARP_SEQ_C[s16] % 7]), 0.028);
    }
  } else {
    /* 裏拍ベース（EDMのうねり）＋変奏 */
    if (s16 % 4 === 2) {
      var bassSemi = 0;
      if (isDrop2 && beatInBar === 3) bassSemi = 7;
      if (isDrop2 && beatInBar === 1 && bar % 2 === 1) bassSemi = 12;
      bassNote(t, mtof(chord.root - 12 + bassSemi));
      bassNote(t + STEP, mtof(chord.root - 12 + bassSemi));
    }
  }
  if (isFuture) {
    if (motifBFreq) leadNote(t, motifBFreq, 0.080, s16 === 14 ? 1.122 : 0);
    if (motifFreq) pluck(t, motifFreq * 2, 0.045);
  } else if (motifFreq) {
    leadNote(t, motifFreq, isDrop2 || isDrop3 ? 0.085 : 0.075,
      isDrop3 && s16 === 14 ? 1.122 : 0);
  }
  if (isDrop2 && motifFreq && (loopStep % 32) >= 16) pluck(t, motifFreq * 2, 0.05);
  if ((s16 === 2 || s16 === 10) && !isFuture) padChord(t, chord, BEAT * 0.45, 0.018);
  if (s16 === 0 && bar % 4 === 0 && secBeat > 0) sparkle(t, chord);
  /* フィル: 4小節ごとの終わり */
  if (bar % 4 === 3 && s16 === 12) tomFill(t, 4);
  if (bar % 8 === 7 && s16 >= 12) snare(t, 0.16);
}
var schedDroppedSteps = 0;
function scheduler() {
  if (!AC) return;
  /* 描画側が重くてタイマーが遅れても拍が崩れないよう、
     先読みを0.32秒に広げて予約を前倒しする */
  var now = AC.currentTime;
  if (nextStepTime < now + 0.03) {
    /* 間に合わなかったステップは過去時刻で一斉発音させず飛ばす
       （一斉発音は音量の跳ねと音割れの直接原因になる）。
       曲位置は絶対時刻基準のままなのでリズムは維持される */
    var skip = Math.ceil((now + 0.03 - nextStepTime) / STEP);
    nextStep += skip;
    nextStepTime += skip * STEP;
    schedDroppedSteps += skip;
  }
  while (nextStepTime < now + 0.32) {
    scheduleStep(nextStep, nextStepTime);
    nextStep++;
    nextStepTime += STEP;
  }
}
function startAudio() {
  if (!AC && !initAudio()) return false;
  if (AC.state === "suspended") AC.resume();
  audioStartCtx = AC.currentTime + 0.08;
  nextStep = 0;
  nextStepTime = audioStartCtx;
  if (schedTimer) clearInterval(schedTimer);
  schedTimer = setInterval(scheduler, 25);
  scheduler();
  return true;
}

/* ================================================================
   メインループ
   ================================================================ */
var sceneNameEl = document.getElementById("sceneName");
var sectionNameEl = document.getElementById("sectionName");
var progressEl = document.querySelector("#entryProgress i");
var flashEl = document.getElementById("sectionFlash");
var flashSymEl = flashEl.querySelector(".flashSym");
var flashWordEl = flashEl.querySelector(".flashWord");
var beatDotEls = document.querySelectorAll("#beatDots i");
var lastBeatInt = -1, lastSceneIdx = -1, lastEntryIdx = -1, lastBeatInBar = -1;
var shake = 0, needsRender = true;
var visualT = silentElapsed;      /* スロー／フリーズ／逆再生風の映像時計 */
var transT = 9, transType = "cut"; /* 遷移エフェクトの経過 */
var bgTarget = new THREE.Color(PALETTES[0].bg);
var bgTopTarget = new THREE.Color(PALETTES[0].bgTop);
var glowTarget = new THREE.Color(PALETTES[0].glow);
backdrop.material.color.copy(glowTarget);
for (var fr0 = 0; fr0 < farRings.length; fr0++) {
  farRings[fr0].mesh.material.color.copy(glowTarget);
}

function currentElapsed() {
  if (AC && started && audioMode) return Math.max(0, AC.currentTime - audioStartCtx);
  return silentElapsed;
}
function renderFrame() {
  /* スタート前は直接描画（軽い）、スタート後にブルーム等のポスト処理。
     深刻な処理落ち時はポスト処理ごと切って音とリズムを優先する */
  if (composer && started && QUALITY[qualityLevel].post) composer.render();
  else renderer.render(scene3, camera);
}
function showSectionFlash(section) {
  var f = SECTION_FLASH[section];
  if (!f || !started) return;
  flashSymEl.textContent = f.sym;
  flashWordEl.textContent = f.word;
  flashEl.classList.remove("show");
  void flashEl.offsetWidth; /* アニメーション再始動 */
  flashEl.classList.add("show");
}

var lastRenderAt = 0;
function frame(now) {
  requestAnimationFrame(frame);
  var dtMs = now - lastNow;
  lastNow = now;
  var dt = clamp(dtMs / 1000, 0, 0.05);
  /* スタート前（オーバーレイ表示中）は30fpsに抑えて起動を軽くする */
  if (!started && now - lastRenderAt < 33) {
    if (!audioMode && playing) silentElapsed += dt;
    return;
  }
  lastRenderAt = now;

  /* フレーム時間に応じた自動品質調整（解像度→ブルームの順に落とす） */
  if (playing && dtMs > 0) {
    /* 処理落ちフレームも含めて測り、悪化時は速く落として音を守り、
       回復はゆっくり（品質の往復でカクつかせない） */
    frameEMA = frameEMA * 0.92 + Math.min(dtMs, 100) * 0.08;
    qualityTimer += dt;
    if (frameEMA > 24 && qualityLevel < QUALITY.length - 1 && qualityTimer > 0.75) {
      qualityTimer = 0; qualityUpTimer = 0;
      qualityLevel++; resize();
    } else if (frameEMA < 17.2 && qualityLevel > 0) {
      qualityUpTimer += dt;
      if (qualityUpTimer > 4) {
        qualityUpTimer = 0; qualityTimer = 0;
        qualityLevel--; resize();
      }
    } else qualityUpTimer = 0;
  }
  if (!playing) {
    /* 一時停止中はミニイコライザーだけ静かに落とす */
    for (var pdi = 0; pdi < EQ_N; pdi++) {
      eqLevels[pdi] += (0.05 - eqLevels[pdi]) * (1 - Math.exp(-dt * 5));
      eqPeaks[pdi] = Math.max(eqLevels[pdi], eqPeaks[pdi] - dt * 0.55);
    }
    updateMiniEq(dt);
    if (needsRender) { renderFrame(); needsRender = false; }
    return;
  }
  if (!audioMode) silentElapsed += dt;

  var t = currentElapsed();
  var beatTotal = t / BEAT;
  var beatInt = Math.floor(beatTotal);
  var beatPhase = beatTotal - beatInt;
  var loopBeat = ((beatTotal % TOTAL_BEATS) + TOTAL_BEATS) % TOTAL_BEATS;

  /* タイムライン上の現在エントリ（?scene=N 固定時は8拍DROP扱い） */
  var entry, entryIdx, sceneIdx, sceneT, sceneBeats;
  if (sceneOverride >= 0) {
    sceneIdx = sceneOverride % SCENES.length;
    sceneBeats = 8;
    sceneT = (beatTotal % sceneBeats) / sceneBeats;
    entryIdx = -2;
    entry = { scene: sceneIdx, beats: sceneBeats, section: "DROP",
              trans: "cut", start: 0, end: sceneBeats,
              secStart: 0, secEnd: sceneBeats, secFirst: false };
    loopBeat = beatTotal % sceneBeats;
  } else {
    entryIdx = entryAtBeat(loopBeat);
    entry = TIMELINE[entryIdx];
    sceneIdx = entry.scene;
    sceneBeats = entry.beats;
    sceneT = (loopBeat - entry.start) / entry.beats;
  }
  var nextEntry = TIMELINE[(entryIdx + 1 + TIMELINE.length) % TIMELINE.length];
  var beatsIntoEntry = loopBeat - entry.start;
  var beatsToNext = entry.end - loopBeat;
  var par = sectionParams(entry, loopBeat);
  /* フリーズフレームFX: 拍の後半で映像を止め、前半で取り戻す */
  if (!reduced && curFx.freeze > 0 && entry.section !== "SILENCE") {
    if (beatPhase > 0.52 && beatPhase < 0.52 + curFx.freeze * 0.30) {
      par.timeScale = 0;
      par.stutter = 1;
    } else {
      par.timeScale *= 1.32;
    }
  }
  var beatInBar = ((beatInt % 4) + 4) % 4;
  var beatInScene = Math.floor(beatsIntoEntry) % 4;
  var pulse = Math.exp(-beatPhase * 4.2) * (0.25 + par.energy * 0.75);
  if (entry.section === "SILENCE") pulse = 0;
  var scene = ensureScene(sceneIdx);
  if (sceneOverride < 0 && beatsToNext < 2.5) ensureScene(nextEntry.scene);

  /* 映像時計: セクションで速度が変わる（溜めは止まり、ドロップで追いつく） */
  visualT += dt * par.timeScale;
  if (visualT < t - 3.2) visualT = t - 3.2;
  if (visualT > t + 0.6) visualT = t + 0.6;

  var viz = vizAmount();
  var amp = (0.18 + viz * 0.86) * (reduced ? 0.45 : 1) * (0.55 + par.energy * 0.62);
  var pop = (0.20 + viz * 1.05) * (0.45 + par.energy * 0.80);

  /* エントリ切替: 遷移タイプ・セクションフラッシュ・ドロップ解放 */
  if (entryIdx !== lastEntryIdx) {
    var firstEntry = lastEntryIdx === -1;
    lastEntryIdx = entryIdx;
    transT = 0;
    transType = entry.trans || "cut";
    if (!firstEntry && started && entry.secFirst) showSectionFlash(entry.section);
    if (!firstEntry && started && entry.secFirst &&
        (entry.section === "DROP" || entry.section === "DROP 2" ||
         entry.section === "DROP 3" || entry.section === "FUTURE" ||
         entry.section === "FAKE DROP")) {
      /* 一斉解放: 大バースト＋衝撃波＋シェイク */
      spawnBurst3D(new THREE.Vector3(0, 0.5, 1.4), 70, 6.2, scene.palette);
      spawnBurst3D(new THREE.Vector3(-3.4, 1.6, 0.6), 30, 4.6, scene.palette);
      spawnBurst3D(new THREE.Vector3(3.4, 1.6, 0.6), 30, 4.6, scene.palette);
      spawnShock(new THREE.Vector3(0, 0.4, 0.8), palColor(scene.palette, 1), 7.5);
      shake = reduced ? 0.01 : 0.02 + viz * 0.07;
    }
  }
  transT += dt;

  /* 拍イベント：紙吹雪・衝撃波・シェイク（エネルギー連動） */
  if (beatInt !== lastBeatInt) {
    var first = lastBeatInt < 0;
    lastBeatInt = beatInt;
    if (!first && started && entry.section !== "SILENCE") {
      var barHead = beatInBar === 0;
      shake = Math.max(shake,
        (reduced ? 0.006 : (0.004 + viz * 0.05) * par.energy) * (barHead ? 1.6 : 1));
      if (barHead && par.energy > 0.55) {
        spawnBurst3D(new THREE.Vector3(0, 0.4, 1.2), 22 * par.energy, 4.6, scene.palette);
        spawnShock(new THREE.Vector3(0, 0.3, 0.6), palColor(scene.palette, 1), 5.2);
      } else if (par.energy > 0.4) {
        var bx = (Math.random() - 0.5) * 6, by = (Math.random() - 0.5) * 3.6;
        spawnBurst3D(new THREE.Vector3(bx, by, 1.0), 8 * par.energy, 3.2, scene.palette);
      }
    }
  }
  if (sceneIdx !== lastSceneIdx) {
    if (lastSceneIdx >= 0 && SCENES[lastSceneIdx].group) SCENES[lastSceneIdx].group.visible = false;
    scene.group.visible = true;
    lastSceneIdx = sceneIdx;
    /* 再登場時は前回と違うカメラ設定・ミラー・色味・FXの組み合わせに */
    chooseVariation(sceneIdx, entry.section);
    scene.group.scale.x = curMirror;
    /* 背景は彩度を落として主役を食わないようにする */
    bgTarget.set(PALETTES[scene.palette].bg).offsetHSL(curHueShift, -0.16, -0.015);
    bgTopTarget.set(PALETTES[scene.palette].bgTop).offsetHSL(curHueShift, -0.10, -0.01);
    glowTarget.set(PALETTES[scene.palette].glow).offsetHSL(curHueShift, -0.05, 0);
    rimLight.color.copy(palColor(scene.palette, 0)).offsetHSL(curHueShift, -0.08, 0);
    fillLight.color.copy(palColor(scene.palette, 3)).offsetHSL(curHueShift, -0.08, 0);
    keyLight.intensity = curKeyI;
    hemi.intensity = curHemiI;
  }
  curSceneIdxState = sceneIdx;
  if (curSectionState !== entry.section) {
    curSectionState = entry.section;
    updateCamFxHud();
  }
  sceneNameEl.textContent = scene.name;
  sectionNameEl.textContent = entry.section;
  progressEl.style.transform = "scaleX(" + clamp(sceneT, 0, 1).toFixed(3) + ")";
  if (beatInBar !== lastBeatInBar) {
    lastBeatInBar = beatInBar;
    for (var d = 0; d < 4; d++) beatDotEls[d].className = d === beatInBar ? "on" : "";
  }

  /* 背景グラデーションは滑らかに遷移 */
  var blend = 1 - Math.exp(-dt * 7);
  scene3.background.lerp(bgTarget, blend);
  scene3.fog.color.copy(scene3.background);
  skyDome.material.uniforms.uHorizon.value.lerp(bgTarget, blend);
  skyDome.material.uniforms.uTop.value.lerp(bgTopTarget, blend);
  skyDome.material.uniforms.uGlow.value.lerp(glowTarget, blend);
  skyDome.material.uniforms.uGlowAmt.value = 0.16 + par.energy * 0.22;
  backdrop.material.color.lerp(glowTarget, blend);
  backdrop.material.opacity += ((0.07 + par.energy * 0.07) - backdrop.material.opacity) * blend;
  for (var fri = 0; fri < farRings.length; fri++) {
    var fr = farRings[fri];
    fr.mesh.material.color.lerp(glowTarget, blend);
    fr.mesh.rotation.z = visualT * fr.sp + fr.phase;
    fr.mesh.rotation.x = Math.sin(visualT * 0.11 + fr.phase) * 0.35;
  }

  scene.update({
    t: visualT, sceneT: sceneT, sceneBeats: sceneBeats,
    beatPhase: beatPhase, beatTotal: beatTotal,
    beatInScene: beatInScene, pulse: pulse, amp: amp, pop: pop,
    energy: par.energy, tension: par.tension
  });

  /* カメラ設定バリエーションを基準カメラへ上乗せ
     （タップ切替時はホイップパンで遷移する） */
  setupTransT += dt;
  accentT += dt;
  applyCameraSetup({ t: visualT, pulse: pulse, amp: amp, pop: pop });

  /* ---- カメラ後処理: 溜めの引き／解放の突入／遷移 ---- */
  var camDir = camera.position.clone().sub(camTarget);
  var camDist = camDir.length();
  var dolly = 1 + par.gather * 0.16;                    /* 溜めで引く */
  var intoSecBeats = loopBeat - entry.secStart;
  if ((entry.section === "DROP" || entry.section === "DROP 2") && intoSecBeats < 1) {
    dolly *= 1 - Math.exp(-intoSecBeats * BEAT * 4.5) * 0.20; /* 突入 */
  }
  var rollAdd = 0, fovAdd = -par.gather * 7;
  var transK = Math.exp(-transT * 5.2);
  if (!reduced) {
    if (transType === "zoom") { dolly *= 1 - transK * 0.16; fovAdd += transK * 13; }
    else if (transType === "spin") { rollAdd += transK * 0.55; fovAdd += transK * 5; }
    else if (transType === "match") { fovAdd += transK * 6; }
    else if (transType === "cut") { fovAdd += transK * 7; }
  }
  if (Math.abs(dolly - 1) > 0.001 && camDist > 0.01) {
    camera.position.copy(camTarget).addScaledVector(camDir.normalize(), camDist * dolly);
  }
  if (rollAdd) camera.rotateZ(rollAdd);
  if (Math.abs(fovAdd) > 0.01) {
    camera.fov = clamp(camera.fov + fovAdd, 34, 88);
    camera.updateProjectionMatrix();
  }

  /* ---- マッチカットの主役シェイプ ---- */
  var heroShown = false;
  if (started && !reduced && sceneOverride < 0) {
    if (beatsToNext < 0.42 && nextEntry.hero) {
      var hk = 1 - beatsToNext / 0.42;
      showHero(nextEntry.hero[0], lerp(0.45, 1.55, easeIn(hk)),
        clamp(hk * 2.2, 0, 1), palColor(scene.palette, 1), hk * 2.4);
      heroShown = true;
    } else if (beatsIntoEntry < 0.42 && entry.hero) {
      var hk2 = beatsIntoEntry / 0.42;
      showHero(entry.hero[1], lerp(1.55, 0.35, easeOut(hk2)),
        1 - hk2 * 0.85, palColor(scene.palette, 1), 2.4 + hk2 * 2.2);
      heroShown = true;
    }
  }
  if (!heroShown) showHero(null, 0, 0, glowTarget, 0);

  /* 拍シェイクは味付け程度に */
  shake *= Math.pow(0.0018, dt);
  if (shake < 0.0005) shake = 0;
  if (shake > 0) {
    camera.position.x += (Math.random() - 0.5) * shake;
    camera.position.y += (Math.random() - 0.5) * shake;
  }

  dust.rotation.y = visualT * 0.016;
  dust.position.y = Math.sin(visualT * 0.4) * 0.3;
  updateConfetti(dt * clamp(par.timeScale, 0.15, 1.25));
  updateShockwaves(dt);

  /* ポスト処理: 溜めで色を絞り、解放で開く。
     全体エフェクトの組み合わせは滑らかに遷移し、拍・緊張・
     タップ直後の跳ね・VIZ EFF で強さを変調する（75で従来値）。
     フィルター開閉の見え方は SND EFF とも連動する（0でクリーン）。
     白飛びを戻さないよう加算系（スピードライン等）は控えめに。 */
  var entryAge = beatsIntoEntry * BEAT;
  var fxBlend = 1 - Math.exp(-dt * 5.5);
  for (var fxi = 0; fxi < FX_LERP.length; fxi++) {
    var fk = FX_LERP[fxi];
    fxCur[fk] += (curFx[fk] - fxCur[fk]) * fxBlend;
  }
  fxCurTint.lerp(fxTintTmp.setRGB(curFx.tint[0], curFx.tint[1], curFx.tint[2]), fxBlend);
  huePhase += dt * fxCur.hueSpin * (reduced ? 0.3 : 1);
  var fxScale = reduced ? 0.32 : 0.04 + viz * 1.16;
  var sndAmt = sndAmount();
  /* 音のフィルターが閉じるほど画面も絞る。SND EFF 0 では絞らず
     クリーンに、100では少し深く絞る（70で従来どおり） */
  var filterVis = clamp(1 + (par.filterOpen - 1) * Math.min(sndAmt, 1.2), 0.02, 1);
  var echoVis = 0.25 + 0.75 * Math.min(sndAmt, 1.25);
  var tapeVis = par.tape * clamp(sndAmt, 0, 1.2);
  var spike = Math.exp(-accentT * 6.5);            /* タップ直後の跳ね */
  var isSilence = entry.section === "SILENCE";
  if (bloomPass) {
    bloomPass.strength = QUALITY[qualityLevel].bloom <= 0 ? 0
      : (QUALITY[qualityLevel].bloom
        + pulse * 0.045 * pop
        + Math.exp(-entryAge * 5) * 0.04 * pop * par.energy) * fxCur.bloom
        + spike * 0.045 * fxScale;
  }
  if (finalPass) {
    var u = finalPass.uniforms;
    u.uTime.value = t;
    u.uAberr.value = (0.0005 + viz * 0.0013 + pulse * 0.0020 * pop
      + Math.exp(-entryAge * 6) * 0.0030 * pop * par.energy) * fxCur.aberr
      + spike * 0.0034 * fxScale + par.tension * par.tension * 0.0011 * fxScale;
    /* フィルターが開くほど画面も明るく鮮明に（白飛びしない範囲で） */
    u.uSat.value = clamp((1.04 + viz * 0.287) * par.satMul * fxCur.sat
      * (0.84 + filterVis * 0.30), 0.55, 1.42);
    u.uContrast.value = Math.min(1.16,
      1.06 + par.tension * 0.10 + filterVis * 0.03);
    u.uDim.value = par.dim * (0.90 + filterVis * 0.13);
    u.uHue.value = fract(fxCur.hue + huePhase + 1) - 0; /* 色相回転 */
    u.uTint.value.copy(fxCurTint);
    u.uTintAmt.value = fxCur.tintAmt * (0.08 + viz * 1.02);
    u.uGrain.value = fxCur.grain * (0.05 + viz * 1.25);
    u.uVig.value = fxCur.vig;
    /* ピクセル化は VIZ EFF が弱いと細かく（＝弱く）なる */
    u.uPixel.value = curFx.pixel > 0 && viz > 0.08
      ? Math.min(280, curFx.pixel * (1 + pulse * 0.30) / Math.max(fxScale, 0.38))
      : 0;
    u.uGlitch.value = isSilence ? 0 : clamp(
      fxCur.glitch * (0.45 + pulse * 0.95) * fxScale * (0.35 + par.energy * 0.75)
      + (entry.section === "RISER" ? par.tension * par.tension * 0.50 : 0) * fxScale
      + par.stutter * 0.55 * fxScale * clamp(sndAmt, 0, 1.2)
      + spike * 0.62 * fxScale, 0, 1.15);
    u.uMirror.value = (!reduced && viz > 0.10) ? curFx.mirror : 0;
    u.uRadial.value = clamp(
      fxCur.radial * fxScale * (0.65 + pulse * 0.65)
      + par.echo * echoVis * 0.14 * fxScale + tapeVis * 0.30 * fxScale
      + spike * 0.55 * fxScale, 0, 1.2);
    /* 新規全体エフェクト＋ディレイ連動エコー＋テープストップのワープ */
    u.uPoster.value = viz > 0.10 ? curFx.poster : 0;
    u.uDuo.value = clamp(fxCur.duo * (0.08 + viz * 1.11), 0, 1);
    u.uThermal.value = clamp(fxCur.thermal * (0.08 + viz * 1.11), 0, 1);
    u.uHalftone.value = clamp(fxCur.halftone * (0.05 + viz * 1.133), 0, 1);
    u.uEcho.value = isSilence ? fxCur.echo * 0.25 : clamp(
      fxCur.echo * fxScale + par.echo * echoVis * 0.36 * (0.05 + viz * 1.05)
      + spike * 0.30 * fxScale, 0, 1.1);
    u.uWarp.value = reduced ? 0 : clamp(
      fxCur.warp * fxScale * (0.7 + pulse * 0.5) + tapeVis * 0.38 * fxScale,
      -1.1, 1.1);
    u.uLens.value = fxCur.lens * fxScale * (0.8 + pulse * 0.35);
    u.uLetter.value = isSilence
      ? Math.max(fxCur.letter, 0.135 * smoothstep(sceneT))
      : fxCur.letter * (0.10 + viz * 1.05);
    u.uSpeed.value = isSilence ? 0 : clamp(
      fxCur.speed * fxScale * (0.55 + pulse * 0.75) * (0.3 + par.energy * 0.8)
      + par.tension * 0.32 * fxScale
      + spike * 0.45 * fxScale, 0, 1.2);
  }
  updateEqualizer(dt, par, beatPhase, beatTotal, pulse, entry.section);
  renderFrame();
  if (!envReady) setTimeout(initEnvironment, 60);
}
resize();
/* 初回描画はDOM構築後。読み込みを描画でブロックしない */
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", function () { requestAnimationFrame(frame); });
} else {
  requestAnimationFrame(frame);
}

/* ================================================================
   操作
   ================================================================ */
var overlay = document.getElementById("overlay");
var playBtn = document.getElementById("playBtn");
var soundBtn = document.getElementById("soundBtn");
var controls = document.getElementById("controls");
var ICON = {
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.4" height="14" rx="1.6"/><rect x="13.6" y="5" width="4.4" height="14" rx="1.6"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.4v13.2c0 .9 1 1.5 1.8 1L20 13a1.15 1.15 0 0 0 0-2L9.8 4.4C9 3.9 8 4.5 8 5.4z"/></svg>',
  soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" stroke="none"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.8a7.4 7.4 0 0 1 0 10.4"/></svg>',
  soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" stroke="none"/><path d="M15.5 9.8l5 4.4M20.5 9.8l-5 4.4"/></svg>'
};
playBtn.innerHTML = ICON.pause;
soundBtn.innerHTML = ICON.soundOn;

function resetTimeline() {
  lastBeatInt = -1; lastSceneIdx = -1; lastEntryIdx = -1; lastBeatInBar = -1;
  visualT = 0;
  for (var i = 0; i < confettiParts.length; i++) confettiParts[i].life = 9;
}
function dismissOverlay() {
  started = true;
  wakeControls();
  frameEMA = 16; qualityTimer = 0;
  overlay.classList.add("hide");
  setTimeout(function () { overlay.style.display = "none"; }, 500);
}
document.getElementById("startBtn").addEventListener("click", function () {
  soundOn = true;
  soundBtn.innerHTML = ICON.soundOn;
  if (startAudio()) { audioMode = true; resetTimeline(); applySndEffLive(); }
  dismissOverlay();
});
document.getElementById("silentBtn").addEventListener("click", function () {
  soundOn = false;
  soundBtn.innerHTML = ICON.soundOff;
  silentElapsed = 0;
  resetTimeline();
  dismissOverlay();
});

playBtn.addEventListener("click", function () {
  playing = !playing;
  playBtn.innerHTML = playing ? ICON.pause : ICON.play;
  playBtn.setAttribute("aria-label", playing ? "一時停止" : "再生");
  if (AC) { if (playing) AC.resume(); else AC.suspend(); }
  lastNow = performance.now();
  needsRender = true;
});

soundBtn.addEventListener("click", function () {
  if (!AC) {
    soundOn = true;
    if (startAudio()) { audioMode = true; resetTimeline(); applySndEffLive(); }
    soundBtn.innerHTML = ICON.soundOn;
    return;
  }
  soundOn = !soundOn;
  soundBtn.innerHTML = soundOn ? ICON.soundOn : ICON.soundOff;
  if (master) master.gain.setTargetAtTime(masterGainValue(), AC.currentTime, 0.05);
});

document.getElementById("fsBtn").addEventListener("click", function () {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(function () {});
  }
});

/* 画面タップでその場（3D空間）に紙吹雪バースト＋カメラ／FX切替。
   リスナーは canvas のみなので、操作ボタンや VIZ / SND EFF
   スライダーを触ってもカメラ切替は暴発しない。 */
canvas.addEventListener("pointerdown", function (e) {
  var v = new THREE.Vector3(
    (e.clientX / Math.max(1, W)) * 2 - 1,
    -(e.clientY / Math.max(1, H)) * 2 + 1, 0.5);
  v.unproject(camera);
  var dir = v.sub(camera.position).normalize();
  var point = camera.position.clone().addScaledVector(dir, 9.5);
  var paletteIdx = lastSceneIdx >= 0 ? SCENES[lastSceneIdx].palette : 0;
  spawnBurst3D(point, 38, 4.2, paletteIdx);
  spawnShock(point, palColor(paletteIdx, (Math.random() * 6) | 0), 3.4);
  switchCameraTap();
  tapSound(); /* 音だけ16分グリッドへ寄せる（視覚は即時） */
});
/* キーボードでもカメラ切替（Enter / Space） */
canvas.addEventListener("keydown", function (e) {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  var paletteIdx = lastSceneIdx >= 0 ? SCENES[lastSceneIdx].palette : 0;
  spawnBurst3D(new THREE.Vector3(0, 0.3, 1.2), 38, 4.2, paletteIdx);
  spawnShock(new THREE.Vector3(0, 0.3, 0.8), palColor(paletteIdx, 1), 3.4);
  switchCameraTap();
  tapSound(); /* 音だけ16分グリッドへ寄せる（視覚は即時） */
});

/* 操作パネルは無操作で完全透明になる。再表示は画面タップ／
   マウス移動／キー入力。下部の再表示ゾーンへのタップはカメラ
   切替にせずパネルだけ出す。スライダー操作中・フォーカス中は
   消えない（操作は canvas のリスナーに届かないのでカメラも
   暴発しない）。ミニイコライザーとHUDは常駐のまま。 */
var dimTimer = null, uiHold = false;
function setControlsDim(dim) {
  controls.classList.toggle("dim", dim);
  document.body.classList.toggle("ui-dim", dim && started);
}
function wakeControls() {
  setControlsDim(false);
  if (dimTimer) clearTimeout(dimTimer);
  dimTimer = setTimeout(function () {
    if (started && !uiHold && !controls.matches(":focus-within")) {
      setControlsDim(true);
    }
  }, 3500);
}
["pointerdown", "pointermove", "touchstart", "wheel", "keydown"].forEach(function (ev) {
  window.addEventListener(ev, wakeControls, { passive: true });});
controls.addEventListener("pointerdown", function () { uiHold = true; wakeControls(); });
["pointerup", "pointercancel"].forEach(function (ev) {
  window.addEventListener(ev, function () {
    if (uiHold) { uiHold = false; wakeControls(); }
  }, { passive: true });
});
controls.addEventListener("focusin", wakeControls);
controls.addEventListener("focusout", function () {
  setTimeout(wakeControls, 0);
});
wakeControls();
window.addEventListener("resize", function () { needsRender = true; });

document.addEventListener("visibilitychange", function () {
  if (!AC || !playing) return;
  if (document.hidden) AC.suspend();
  else AC.resume();
});

/* 検証用フック */
window.__dopa = {
  scenes: SCENES.map(function (s) { return s.name; }),
  setScene: function (i) { sceneOverride = i; },
  quality: function () { return qualityLevel; },
  totalBeats: TOTAL_BEATS,
  timeline: TIMELINE.map(function (e) {
    return { scene: SCENES[e.scene].name, beats: e.beats, section: e.section, start: e.start };
  }),
  sectionAt: function (beat) {
    var lb = ((beat % TOTAL_BEATS) + TOTAL_BEATS) % TOTAL_BEATS;
    var e = TIMELINE[entryAtBeat(lb)];
    return { section: e.section, scene: SCENES[e.scene].name, start: e.start, end: e.end };
  },
  gotoBeat: function (beat) {
    if (!audioMode) { silentElapsed = beat * BEAT; visualT = silentElapsed; }
  },
  /* カメラ設定／全体エフェクトの検証用 */
  setupsPerScene: CAM_SETUPS.map(function (a) { return a.length; }),
  setupNames: CAM_SETUPS.map(function (a) { return a.map(function (s) { return s.n; }); }),
  fxNames: FX_COMBOS.map(function (f) { return f.n; }),
  variation: function () {
    return {
      scene: SCENES[curSceneIdxState].name, section: curSectionState,
      camIdx: curSetupIdx, cam: curSetup.n,
      fxIdx: curFxIdx, fx: curFx.n, mirror: curMirror,
      lastSetupByScene: lastSetupByScene.slice()
    };
  },
  tapCamera: function () { switchCameraTap(); },
  setCamSetup: function (i) {
    var setups = CAM_SETUPS[curSceneIdxState];
    fromSetup = curSetup;
    curSetupIdx = ((i % setups.length) + setups.length) % setups.length;
    curSetup = setups[curSetupIdx];
    lastSetupByScene[curSceneIdxState] = curSetupIdx;
    setupTransT = 0; accentT = 0;
    updateCamFxHud();
  },
  setFx: function (i) {
    curFxIdx = ((i % FX_COMBOS.length) + FX_COMBOS.length) % FX_COMBOS.length;
    curFx = FX_COMBOS[curFxIdx]; lastFxIdx = curFxIdx;
    updateCamFxHud();
  },
  /* 曲スケジューラを全ループ分ドライランして発音計画を数える */
  testAudio: function () {
    if (!AC && !initAudio()) return { error: "no AudioContext" };
    audioCounts = {};
    audioDryRun = true;
    var sections = {}, steps = TOTAL_BEATS * 4, i;
    for (i = 0; i < steps; i++) {
      var e = TIMELINE[entryAtBeat((i / 4) % TOTAL_BEATS)];
      sections[e.section] = (sections[e.section] || 0) + 1;
      scheduleStep(i, AC.currentTime + i * STEP);
    }
    audioDryRun = false;
    return {
      steps: steps, totalBeats: TOTAL_BEATS,
      seconds: Math.round(TOTAL_BEATS * BEAT * 10) / 10,
      sections: sections, counts: audioCounts,
      scenes: SCENES.length, fxCombos: FX_COMBOS.length,
      setupsPerScene: CAM_SETUPS.map(function (a) { return a.length; })
    };
  },
  audioFxLabel: function () { return AUDIO_FX_LABEL[curSectionState]; },
  /* VIZ EFF / SND EFF / イコライザーの検証用 */
  vizSnd: function () {
    return {
      viz: Math.round(stim * 100), snd: Math.round(sndEff * 100),
      vizAmt: vizAmount(), sndAmt: sndAmount(),
      masterGain: masterGainValue(),
      eqFx: fxCur.eq, eqVisible: eqGroup.visible, eqYaw: eqYaw,
      eqLevels: eqLevels.map(function (v) { return Math.round(v * 100) / 100; }),
      miniLevels: miniLevels.map(function (v) { return Math.round(v * 100) / 100; }),
      controlsDim: controls.classList.contains("dim"),
      audioFx: lastAudioFxVals ? effectiveAudioFx(lastAudioFxVals) : null
    };
  },
  setVizSnd: function (v, s) {
    if (v != null) stim = clamp(v, 0, 100) / 100;
    if (s != null) sndEff = clamp(s, 0, 100) / 100;
    syncSliders();
    applySndEffLive();
  },
  effectiveAudioFx: function (v) { return effectiveAudioFx(v); },
  /* タップ音の検証用：クオンタイズとコード判定 */
  quantizeTap: function (elapsed) { return quantizeTap(elapsed); },
  quantizeScene: function (elapsed) { return quantizeScene(elapsed); },
  chordAtStep: function (step) {
    var at = chordAtStep(step);
    return { section: at.section, bar: at.bar, s16: at.s16,
             root: at.chord.root, tones: at.chord.tones.slice() };
  },
  tapTonePattern: TAP_TONE_PATTERN.slice(),
  schedDropped: function () { return schedDroppedSteps; },
  /* 全ループをオフライン描画してピーク／クリック状不連続を測る検証用 */
  renderOffline: function (snd, tapSpam, startStep, stepCount) {
    var Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Offline) return Promise.resolve({ error: "no OfflineAudioContext" });
    var saved = { AC: AC, master: master, duckBus: duckBus, delaySend: delaySend,
      noiseBuf: noiseBuf, masterGate: masterGate, masterHP: masterHP,
      masterLP: masterLP, masterShelf: masterShelf, masterLow: masterLow,
      masterMid: masterMid, eqAnalyser: eqAnalyser, eqFreqData: eqFreqData,
      lastAudioFxVals: lastAudioFxVals, delayWet: delayWet,
      reverbSend: reverbSend, reverbWet: reverbWet, chorusSend: chorusSend,
      chorusWet: chorusWet, phaserSend: phaserSend, phaserWet: phaserWet,
      crushSend: crushSend, crushWet: crushWet, duckDepth: duckDepth,
      sndEff: sndEff, soundOn: soundOn };
    var from = startStep || 0;
    var count = stepCount || TOTAL_BEATS * 4;
    var dur = count * STEP + 1.5, rate = 32000;
    var off = new Offline(2, Math.ceil(dur * rate), rate);
    sndEff = clamp(snd == null ? 70 : snd, 0, 100) / 100;
    soundOn = true;
    initAudio(off);
    for (var i = 0; i < count; i++) scheduleStep(from + i, 0.05 + i * STEP);
    if (tapSpam) {
      for (var k = 0; k < count; k += 2) {
        tapClap(0.05 + k * STEP, 0.21);
        var at = chordAtStep(from + k);
        arpNote(0.05 + k * STEP, mtof(at.chord.root + 12 + at.chord.tones[3]), 0.065);
      }
    }
    return off.startRendering().then(function (buf) {
      var peak = 0, sumSq = 0, maxDelta = 0, clicks = 0, n = buf.length;
      var secPeak = {};
      for (var ch = 0; ch < 2; ch++) {
        var d = buf.getChannelData(ch), prev = 0;
        for (var j = 0; j < n; j++) {
          var v = d[j], av = Math.abs(v);
          if (av > peak) peak = av;
          sumSq += v * v;
          var delta = Math.abs(v - prev); prev = v;
          if (delta > maxDelta) maxDelta = delta;
          if (delta > 0.25) clicks++;
          if (av > 0.3) {
            var beat = from / 4 + (j / rate - 0.05) / BEAT;
            if (beat >= 0 && beat < TOTAL_BEATS) {
              var sec = TIMELINE[entryAtBeat(beat)].section;
              if (!secPeak[sec] || av > secPeak[sec]) secPeak[sec] = av;
            }
          }
        }
      }
      AC = saved.AC; master = saved.master; duckBus = saved.duckBus;
      delaySend = saved.delaySend; noiseBuf = saved.noiseBuf;
      masterGate = saved.masterGate; masterHP = saved.masterHP;
      masterLP = saved.masterLP; masterShelf = saved.masterShelf;
      masterLow = saved.masterLow; masterMid = saved.masterMid;
      eqAnalyser = saved.eqAnalyser; eqFreqData = saved.eqFreqData;
      lastAudioFxVals = saved.lastAudioFxVals; delayWet = saved.delayWet;
      reverbSend = saved.reverbSend; reverbWet = saved.reverbWet;
      chorusSend = saved.chorusSend; chorusWet = saved.chorusWet;
      phaserSend = saved.phaserSend; phaserWet = saved.phaserWet;
      crushSend = saved.crushSend; crushWet = saved.crushWet;
      duckDepth = saved.duckDepth; sndEff = saved.sndEff;
      soundOn = saved.soundOn;
      var sp = {};
      Object.keys(secPeak).forEach(function (key) {
        sp[key] = Math.round(secPeak[key] * 1000) / 1000;
      });
      return { snd: Math.round(saved.sndEff * 0 + (snd == null ? 70 : snd)),
        peak: Math.round(peak * 1000) / 1000,
        rms: Math.round(Math.sqrt(sumSq / (n * 2)) * 1000) / 1000,
        maxDelta: Math.round(maxDelta * 1000) / 1000,
        clicksOver025: clicks, sectionPeakOver03: sp };
    });
  }
};