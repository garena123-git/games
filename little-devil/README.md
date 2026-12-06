# LITTLE DEVIL

小悪魔ヒロイン「リリア」との短編インタラクションゲーム企画。

## 現在の状態

**M1 / 3D Interaction Playground（プロトタイプ）**

- Three.jsによるブラウザ内3D描画
- 仮キャラクター（プリミティブ形状によるブロックアウト）
- タップによるリアクション
- 背景ドラッグによるカメラ操作
- 表情リアクションのテストボタン
- Android Chrome向けレスポンシブUI
- FPS表示

> 現在のキャラクターは操作・描画検証用の仮モデルです。本番用リリアのデザインや3Dモデルではありません。

## 起動

GitHub Pages公開後：

`https://garena123-git.github.io/games/little-devil/`

ローカルではHTTPサーバー経由で `little-devil/index.html` を開いてください。ES Modulesを使用するため、file:// 直開きは推奨しません。

## 技術

- HTML / CSS / JavaScript Modules
- Three.js 0.180.0（CDN）
- WebGL 2
- 外部モデル・画像・音声アセットなし

## 本番モデル制作の進捗

- アニメ調5〜6頭身（約5.5頭身）を採用
- クリーンな正面・側面・背面の基準ターンアラウンドを作成
- 3D生成用の個別ビュー画像を準備
- デザイン固定事項と画像→3D生成手順を docs に記録
- 現在は画像→3D候補生成前。既存の仮モデルは維持する

関連資料：
- [LILIA_MODEL_SPEC.md](docs/LILIA_MODEL_SPEC.md)
- [LILIA_VISUAL_REFERENCE.md](docs/LILIA_VISUAL_REFERENCE.md)
- [IMAGE_TO_3D_WORKFLOW.md](docs/IMAGE_TO_3D_WORKFLOW.md)

## 次の予定

1. 画像→3Dで候補モデルを生成
2. 顔・髪・衣装・背面形状・トポロジーを比較
3. Humanoidリグと表情モーフを検証
4. GLBをThree.jsへ組み込み、Android Chromeで確認
5. 短編シナリオとイベント演出を実装

## 操作

- キャラクターをタップ：リアクション
- 背景を左右ドラッグ：視点変更
- 下部ボタン：表情リアクション
- 「視点リセット」：カメラを初期位置へ
