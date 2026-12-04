# WU-167-F 作業結果（2026-12-04）

対象：ankhaurum/avatar、親 #167、依頼 #184。監督指定の 7f739d5 の作業コピー。ローカル作業者の結果であり、Human Acceptance・採用・配備を意味しない。

## (a) 確認結果

- .aic/context/step-1 の 00_RULES と AI_AUTOMATION_RULES 第16章を確認。指示された現行コード・README・既存試験を根拠とした。依存の追加、アート・リグ変更なし。
- 390×844 と 430×932 のホスト（safe-area 差引後の仮定）で、実際の renderer.layout と mountHibikiAvatar を DOM/Pixi スタブ越しに実行。DPR 3 を2に制限し、倍率はそれぞれ 0.894314 / 0.987560、中央配置、縦フレーム収容、静止時の顔・目・唇・前髪の頂点収容を確認。横幅が足りない部分は仕様上切れる。1280×800 と全身・顔も確認。
- リグは制作 canvas 1858×2788、59パラメータ、59デフォーマ、107部品、104種類のテクスチャ。実行時参照の PNG 104 種と WebP 104 種、マスク参照、メッシュ・階層・キー・物理の構造を検査。README のローカルファイル参照も確認。
- docs の 390×844 / 430×932 / 1280×800 比較画像（page、cyl-page-bust、cyl-page-full 各3枚）と reference-measurements.md、live2d-demo-analysis-20261030.md は存在する。過去の比較・制作時の計測資料であり現行実機の新規証拠ではない。
- 外部の元制作画像（Hibiki_V3_lip_upper/lower、Hands_Low_Center、Chest、Chin、Reach、midReach、hand_L、assembly の各画像）と face_base_full.png、旧 fix-neck.mjs は現コピーの実行時参照ではない。制作経緯として区別した。元画像の再加工は実施していない。

## (b) README・実装の照合

実装の位置は本作業コピー内の行番号。hibiki.rig.json は1行のためキー名を併記する。「整合」はコード上の確認であり、視覚品質を認定するものではない。

| 項目 | README の記載（是正前の要旨） | 実装箇所 | 判定 | 是正・留意点 |
|---|---|---|---|---|
| 素材・制作由来 | R3、原画A、手・唇・口内・ポーズを加工 | hibiki.rig.json:1 parts, textureFiles; renderer.js:34–52 | 実行時整合、元素材未同梱 | 制作履歴と現行部品を区別。原画Aと加工済みローカル参照確認、元画像の承認や数値を再認定しない |
| リグ・座標・親子変形 | 原画A単位、メッシュ、親子、補間、物理 | rig-eval.js:138–199; hibiki.rig.json:1 canvas, parameters, deformers, parts, physics | 整合 | 構造・参照・範囲の自動試験 |
| テクスチャ・縁 | PNG/WebP、バージョン、ミップマップ・三線形 | renderer.js:11–12, 20–23, 34–59, 65–83, 102–109 | 整合（GPU画素同一性は未確認） | 104種類両形式の存在。縁処理は素材生成の履歴、独立した edges 状態はない。マスク・不透明度・有限頂点を試験 |
| 4ポーズ・手形・動作 | 接近→切替→戻り、肩・肘・手首、途中の絵 | motion.js:20–179, 214–222, 373–379; hibiki.rig.json:1 poseApproach, poseStages | 構造整合 | 過去の y524 等の制作フレームを現行ビューの定義と混同しない。見た目・関節の一致は未認定 |
| iPhone バストアップ | 高さだけで倍率、手が収まる、390×844で0.63 | renderer.js:90–101; hibiki.rig.json:1 views | 差異是正 | 高さと解像度上限、現行フレーム・倍率・意図した左右クリップを明記。固定姿勢と公開ページの枠を区別 |
| viewport / safe-area | 現行固定姿勢の明記なし | dev.html:2–3; ../index.html:5,28 | 差異是正 | dev.html に viewport-fit=cover と四辺 env、overflow:hidden。通常のゼロ inset では従来の枠と同じ |
| canvas / DPR | 顔約2倍まで | renderer.js:29, 91–101; hibiki-avatar.js:33 | 説明補強 | 制作 canvas と CSS canvas、DPR 2上限、描画バッファ倍率を区別 |
| 配置、追従、境界 | 位置に応じた向き、マウス・タップ、3秒、自動目配り | app.js:9,48–49; hibiki-avatar.js:93–103,147–150; motion.js:203–205,238–278 | 整合・補強 | [-1,1] クランプ、タッチ移動無視、非有限値無視、頭の角度目標値を明記。体は感情・身振りでも傾く |
| 体・顔・視差・揺れ | 回転・XYワープ、目・髪・衣装の物理 | hibiki.rig.json:1 deformers, physics; rig-eval.js:111–135,170–199; motion.js:324–372 | 構造整合 | 制作時の形・比率・収束の視覚判定は別。頭・体・物理の範囲を試験 |
| 呼吸・瞬き・発話 | 42/58%、まばたき間隔、句・間・うなずき | motion.js:282–325,376 | 説明補強 | 初回の句は0.8〜2秒。固定乱数で口の開閉・瞬き・範囲を試験 |
| 口・目のマスク、白目、唇・口内 | 閉じた面積0、白目高さ0、素材と形の制作詳細 | rig-eval.js:170–193; hibiki.rig.json:1 parts; renderer.js:72–83 | 差異是正 | 閉値での三角形面積は右目8.37/開510.12、左目6.91/開500.75、口0.33/開840.51（リグ座標平方、絶対面積和）。完全ゼロではなく大幅収縮と記載。画像上の縁・漏れは実機未確認 |
| 休めの左手 | 描き直し取込済みと「欠けたまま」が併存 | hibiki.rig.json:1 parts hand_L (r3/hand_L_tone.png) | 差異是正 | 旧制約を制作履歴とし、現行取込済み・見え方未確認に変更 |
| パッケージの view / chat / 保存 / toggle | chat固定、角切替、localStorage、CSS変数 | hibiki-avatar.js:32–55,74–90,157–175,193–207 | 整合・補強 | 空き角なしのフォールバックがある。未知の view は拒否し現表示を維持 |
| motionSize / reduced motion / fade | 200〜520px、減速、スクロール半透明 | hibiki-avatar.js:106–112,150,177–186; motion.js:224–235,372; app.js:10–24 | 説明補強 | ビューフレーム高さ、デモ初期停止は公開ページ側。頭の目標値とリグ範囲を区別 |
| idle・attention・thinking・speaking・happy・notify・concern・error・sleep・wake | 10状態と感情、発話からcalm→happy→idle | emotion.js:8,18–40,51–105; motion.js:224–231,282–325 | 整合・補強 | attention の口0.2、happy の目0.9を記載。時刻固定で状態遷移を試験 |
| chatLifecycle / イベント / 入力 | 80ms後の感情、最低2秒・完了後0.8秒、未知値 | hibiki-avatar.js:118–142; emotion.js:51–78 | 差異是正 | clock=0 を未開始扱いして2秒余韻が延びる不具合を null sentinel に修正。未知phaseは何もしない、未知emotionはspeakingへ |
| autoplay / step(dt) | 手動時計で再現 | hibiki-avatar.js:177–201; motion.js:238–325 | 説明補強 | dtは秒、有限非負、ライブ間隔上限0.05秒、乱数固定が必要。無効dtを拒否 |
| Twinow/HUB 接続・感情値 | 既往の本体リビジョンとの照合、組込なし | emotion.js:8–40,51–72; hibiki-avatar.js:124–139; app.js:30–40 | ローカル入口整合 | 本体の履歴19f0db4/e84ae6b及び取り込み先gitは本作業環境で再照合していない。管理側で確認 |

小規模コード是正は dev.html の安全領域、hibiki-avatar.js の無効view/dt・開始時刻0、motion.js の非有限視線入力に限定。正常なアート、ポーズ、描画パラメータ・倍率式・素材は変更していない。

## (c) 試験

Node v24.22.3、外部依存なし。既存の node:test 形式を利用し、DOM・Pixi の境界だけをスタブ化した（WebGL実描画は行っていない）。

```powershell
node --test hv3/tests/*.test.mjs v3/runtime/*.test.mjs v3/tools/*.test.mjs
```

結果：追加9件＋既存41件＝ **50/50合格**、失敗0、スキップ0、キャンセル0。終了コード0。全出力は [tests/WU-167-F-test-output.txt](tests/WU-167-F-test-output.txt)。

追加試験：iPhone相当2サイズとPCサイズの実レイアウト関数、DPR上限、ビュー変更、ホストと顔の収容、CSS指定、全参照テクスチャ・rig構造・README参照、固定stepでの10状態・発話・瞬き・マスク収縮・不透明度・パラメータと頂点の範囲、範囲外・未知・無効入力、clock=0からの会話遷移。

## (d) 実機での未確認事項（管理側引継ぎ）

| 項目 | 確認状態 |
|---|---|
| iPhone実機での表示（390×844、430×932相当、左右配置含む） | 人手で確認、未確認 |
| safe-area の実際の余白（ノッチ・ホームインジケータ等） | 人手で確認、未確認 |
| タッチ操作・スクロールとの両立 | 人手で確認、未確認 |
| 性能（フレームレート、負荷、メモリ） | 人手で確認、未確認 |
| Safari での描画（WebGL、WebP/PNG、マスク・縁・口・目） | 人手で確認、未確認 |

理由：Windows の依頼専用フォルダ内の Node 実行環境で、対象 iPhone と Safari 実機へのアクセスがない。実画面の新規撮影も行っていない。上記ローカル試験は実機確認の代わりにはならない。取り込み先gitとの照合も管理側で行う（このコピーの git status は元ファイルも未追跡と表示し、元SHAの履歴比較はできない）。

## (e) 167-X7 との境界

V3 #1〜#4 の採用・延期の判断に踏み込んでいない。制作上の変更やアートの差替えを行っていない。採用・延期と実機受入は167-X7の判断を待つ。依頼範囲の成果はこのフォルダに保存した。外部書込、push、PR作成、本番操作、依存追加・課金なし。
