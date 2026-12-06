# LITTLE DEVIL

小悪魔ヒロイン「リリア」との短編インタラクションゲーム企画。

## 現在の状態

**M2 / Production GLB integration（進行中）**

- Three.jsによるブラウザ内3D描画
- 本番候補GLBの非同期読み込みに対応（未配置時はブロックアウトへ自動フォールバック）
- GLTFLoaderによるGLB表示、モデル高を基準にした自動スケーリング・接地
- タップによるリアクション
- 背景ドラッグによるカメラ操作
- 表情リアクションのテストボタン
- Android Chrome向けレスポンシブUI
- FPS表示

> GLBファイル little-devil/assets/lilia/LILIA_Tripo_H25_v01.glb は別途配置が必要です。未配置時は従来のブロックアウトを表示します。Tripo H2.5候補は静的メッシュで、リグ・表情・アニメーションは未実装です。

## 起動

GitHub Pages公開後：

`https://garena123-git.github.io/games/little-devil/`

ローカルではHTTPサーバー経由で `little-devil/index.html` を開いてください。ES Modulesを使用するため、file:// 直開きは推奨しません。

## 技術

- HTML / CSS / JavaScript Modules
- Three.js 0.180.0（CDN）
- WebGL 2
- Three.js 0.180.0 + GLTFLoader（CDN）
- 本番候補モデル：Tripo H2.5 GLB（3.93 MB、約49,961 triangles、2K PBR）

## 本番モデル制作の進捗

- アニメ調5〜6頭身（約5.5頭身）を採用
- クリーンな正面・側面・背面の基準ターンアラウンドを作成
- 3D生成用の個別ビュー画像を準備
- デザイン固定事項と画像→3D生成手順を docs に記録
- Tripo H2.5候補を生成・GLBエクスポート済み
- GLBローダーを追加。所定のassetsパスに配置後、自動で本番候補を表示
- 候補モデルは静的メッシュ。Humanoidリグ・表情・アニメーションは未実装

関連資料：
- [LILIA_MODEL_SPEC.md](docs/LILIA_MODEL_SPEC.md)
- [LILIA_VISUAL_REFERENCE.md](docs/LILIA_VISUAL_REFERENCE.md)
- [IMAGE_TO_3D_WORKFLOW.md](docs/IMAGE_TO_3D_WORKFLOW.md)

## 次の予定

1. GLBを little-devil/assets/lilia/LILIA_Tripo_H25_v01.glb に配置
2. Android Chromeで実モデル読み込み・画角・FPSを確認
3. Humanoidリグと表情モーフを検証
4. 必要に応じてMeshy版と比較し、本番候補を決定
5. 短編シナリオとイベント演出を実装

## 操作

- キャラクターをタップ：リアクション
- 背景を左右ドラッグ：視点変更
- 下部ボタン：表情リアクション
- 「視点リセット」：カメラを初期位置へ
