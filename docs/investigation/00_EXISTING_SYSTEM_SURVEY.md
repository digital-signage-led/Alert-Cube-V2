# ALERT CUBE V2.0 — 既存システム調査報告書

**調査日:** 2026-12-01  
**根拠仕様:** AlertCube_V2_Master_Specification_Rev0.11  
**調査方針:** 既存本番は参照専用。編集・Push・Pages変更なし。  
**ステータス区分:** 調査済み（実装完了・動作検証済みではない）

---

## 1. 調査結論（要約）

現行アラートキューブは **GitHub Pages上の静的表示プレイヤー群** として稼働している。管理・貸出・請求・同時編集・サーバー認可は未統合で、案件ごとに設定JSON／巨大HTMLが存在する。

| 系統 | リポジトリ | 役割 | 本番端末への影響 |
|---|---|---|---|
| 旧・案件複製型 | `digital-signage-led/wbgt-cube` | 案件フォルダ約60件の個別HTML | **現行Pages公開中。触らない** |
| 統合候補プレイヤー | `digital-signage-led/alert-cube-candidate` | 共通エンジン＋`sites/*.json` | Pages公開あり。**端末URL切替は未実施（README明記）** |
| 管理プロトタイプ | `smart-signage-platform` / `-cube` | Vite+React 台帳・シーン・Excel | localStorage中心。請求・貸出業務は未完成 |
| 標準コンテンツ単体 | `led-*-signage` 等 | アメダス／雨雲／天気／防災 | 独立Pages。V2のProvider素材源 |

**V2の出発点:** 本番（`wbgt-cube`）は保護。表示デザイン・コンテンツ・データ取得ノウハウは `alert-cube-candidate` と標準コンテンツリポジトリから **コピーして継承**。管理・請求は仕様書どおり新規設計し、PHASE 01は架空データ＋AdapterでGitHub Pages検証。

---

## 2. 既存資産マップ

### 2.1 公開Pages（調査時点）

| リポジトリ | Pages URL | 備考 |
|---|---|---|
| wbgt-cube | https://digital-signage-led.github.io/wbgt-cube/ | 旧本番候補群。案件別パス |
| alert-cube-candidate | https://digital-signage-led.github.io/alert-cube-candidate/ | 統合プレビュー。端末切替禁止 |
| smart-signage-platform | https://digital-signage-led.github.io/smart-signage-platform/ | 管理UI |
| led-amedas-signage | …/led-amedas-signage/ | 観測情報 |
| led-rain-radar-signage | …/led-rain-radar-signage/ | 雨雲レーダー |
| led-weather-signage | …/led-weather-signage/ | 天気予報 |
| led-disaster-signage | …/led-disaster-signage/ | 防災 |
| ssc-640x192 | …/ssc-640x192/ | 騒音・振動系 |
| 1920x176 | …/1920x176/ | 横長サイネージ |

### 2.2 ローカル参照コピー

`Alert-Cube-V2/_reference/` に shallow clone（**READ-ONLY**）。  
本番リポジトリへの Push・設定変更は禁止。

---

## 3. wbgt-cube（旧案件複製型）詳細

### 3.1 構造

- ルート直下に案件フォルダ（例: `asanuma_komaki_project`, `osaka_takenaka`, 日本語名フォルダ多数）
- 典型構成:
  - `index.html`（巨大・数十万バイト級の自己完結HTML）
  - ロゴ画像
  - 任意で `gas/Code.gs`（外部APIプロキシ）
- 共通ライブラリの中央管理は弱く、**案件ごとに複製・派生**している

### 3.2 示唆

- 正常稼働のデザイン・閾値・案件固有ルールがここに埋もれている
- V2では **案件専用コード乱立を禁止**（仕様 SYS-03）するため、内容は棚卸しして `contents` / `custom` / Provider に分離する
- **このリポジトリは編集対象外**

---

## 4. alert-cube-candidate（統合候補）詳細

### 4.1 アーキテクチャ（実装済み構造）

```
index.html          表示本体（巨大バンドル含む）
core/foundation.js  起動・案件・ON/OFF・隔離・Retry
contents/           共通コンテンツモジュール
services/           データ取得（Provider側）
sites/*.json        案件設定の正本
sites/index.json    production / test / demo 分類
custom/             案件専用
safety/             Version / Fallback / Retry / Rollback
scripts/ / styles/  エンジン・警報CSS・フォント
```

### 4.2 案件モデル（実装済み・端末切替は未検証扱い）

- ID体系: `AC-xxxx`（顧客）, `DM-xxxx`（デモ）, `AC-0000`（内部テスト）
- `sites/index.json` で `productionSites` / `testSites` / `demoSites` を分離
- 発行済みID再利用禁止（運用ルール実装済み）
- 解像度: 標準4面 512×128、5面は `?layout=640`（640×128）

### 4.3 コンテンツ登録簿（contents/registry.js）

実装済みとして登録されている主なID:

| ID | 内容 | 取得 |
|---|---|---|
| clock | 時刻 | なし |
| weather / temperature / rain / wind / humidity / pressure | 観測系 | jma-forecast / jma-amedas |
| wbgt / wbgt-i18n | 暑さ指数・多言語 | moe-wbgt |
| forecast | 4日予報 | jma-forecast |
| short-forecast | 短時間予報 | wxtech-kakuho（キーは公開禁止・スナップショット） |
| ssc | 騒音・振動 | 環境クラウド（edam） |
| warning / typhoon / disaster / hazard / eew / heat | 防災割込 | jma-* / moe-heat |
| rain-radar / rain-nowcast | 雨雲 | jma nowcast |
| schedule / news / boards / logo-scroll | 工程・告知・ロゴ | 案件設定 |
| pollen / pm25 | **将来枠・UI未作成** | — |

### 4.4 データ取得パターン（調査済み）

| 方式 | 用途 | 備考 |
|---|---|---|
| ブラウザ直接 fetch | 気象庁オープンデータ等 | CORS可能なもの |
| GitHub Actions 定期スナップショット | 秘密鍵付きAPI（WxTech等）、センサー中継 | 端末は静的JSONを読む |
| GAS プロキシ | 旧案件・一部センサー | 案件フォルダ内 `gas/` |
| Last Known Good / Retry | safety層 | 失敗時は偽値を出さない方針 |

**重要ルール（既存ノウハウ）:** WBGT取得失敗時にフォールバック数値を出さない。「取得不可」。気象業務法クレジット「データ提供：気象庁」。

### 4.5 デザイン継承方針

- `docs/MASTER-PRODUCTION.md`: **現在動いている表示を正とする**
- WBGT/気温の色は既存コア実装を維持
- 面境界で文字を切らない、1面128×128基準

### 4.6 実装済み vs 動作検証済み

| 項目 | 区分 |
|---|---|
| モジュール分割・sites JSON・コンテンツON/OFF | 実装済み（候補環境） |
| Pages上での表示 | 実装済み＋プレビュー確認可能 |
| 全案件の端末切替・通信断・容量不足 | **未検証（仕様どおり実機待ち）** |
| 顧客編集URL・マスター管理・請求 | **未実装（本候補の範囲外）** |

---

## 5. smart-signage-platform / -cube（管理プロトタイプ）

### 5.1 技術

- React 19 + Vite + TypeScript
- 永続化: **ブラウザ localStorage**
- `-cube` のみ `xlsx` 依存（文言Excel入出力）

### 5.2 画面（実装済みUI）

コンテンツ制作、プロジェクト台帳、URL一覧、機器、デプロイ、レポート、QuickSetup、**AlertCubePage**（コンテンツON/OFF・文言承認・気温テーマ）

### 5.3 V2仕様とのギャップ（大きい）

| V2必須 | 現状 |
|---|---|
| マスター強固認証 | なし |
| 顧客秘密リンク認可（サーバー） | なし（device_token概念のみ） |
| 発送・返却・貸出履歴 | 未実装 |
| 請求・日割り・確定スナップショット | 未実装 |
| 下書き／公開版／同時編集 | 文言の draft/pending/published のみ局所 |
| 関係DB・オブジェクトストレージ | なし |
| 監視 | UIモックのみ（V2では**不採用**） |

→ 管理UIの操作感・台帳項目・Excel入出力は参考にしつつ、**V2では仕様書のデータモデルで再設計**する。

---

## 6. 標準コンテンツ単体リポジトリ

| リポ | 解像度・用途 | V2への活用 |
|---|---|---|
| led-amedas-signage | アメダス観測 | Provider/表示デザイン参照 |
| led-rain-radar-signage | 雨雲、公開URL一覧あり | 同上 |
| led-weather-signage | 天気予報、icons | 同上 |
| led-disaster-signage | 警報・台風等 | 同上 |
| ssc-640x192 | 騒音振動 640系 | 案件固有SSC互換 |
| 1920x176 | 横長。projects/shared | 別解像度互換の参考 |

---

## 7. 現行との差分（V2が追加する領域）

1. **役割分離URL**: `/admin` `/manage/:pj` `/player/:ac`（新発行、旧URL転送なし）
2. **共通基盤**: Company/Branch/Project/Device/Loan/Billing/Asset/Revision
3. **顧客エディター**: フォルダー・スケジュール・プレビュー・公開
4. **配信版管理**: 下書き→検証→公開→差分取得→検証後切替
5. **環境切替可能な Adapter**: Mock（PHASE01）→ Cloud API（PHASE02/03）
6. **既存表示の保護**: デザイン無断変更禁止、段階切替

---

## 8. 本番保護チェック（遵守状況）

| ルール | 状況 |
|---|---|
| 既存フォルダー参照専用 | `_reference` にclone。編集しない |
| 既存プログラム編集禁止 | 遵守 |
| 既存GitHubへPush禁止 | 遵守（新規リポのみ使用予定） |
| 既存Pages設定変更禁止 | 遵守 |
| 本番データ・API・認証変更禁止 | 遵守 |
| 検証は架空顧客・請求 | PHASE01で遵守 |
| 本番移行は承認後 | 未実施（正しい） |

---

## 9. 未確定（OPEN-01）と調査で判明した情報

| OPEN項目 | 調査結果 | 確定扱い |
|---|---|---|
| 現行ソース棚卸し | 上記リポ群を特定・構造把握 | 棚卸し継続（デザイン差分の画素比較は未） |
| STB実機能力 | コードからは未確定 | **未確定のまま** |
| 請求契約条件 | コードに正式条件なし | **未確定のまま**（計算機能は実装予定） |
| クラウド構成 | 候補のみ（Workers/Supabase/R2） | **未確定のまま** |
| 秘密リンク方式の細則 | device_token概念あり、正式方式未確定 | **未確定のまま** |

---

## 10. 次ドキュメント

- `docs/design/01_DETAILED_DESIGN.md` — 詳細設計
- `docs/plans/02_IMPLEMENTATION_PLAN.md` — 実装計画（PHASE 01–03）
- `docs/checklists/03_REQUIREMENTS_CHECKLIST.md` — 要件別チェックリスト

---

## 11. 深掘り追記（コード読取・参照専用）

詳細調査: [wbgt-cube本番](a49e49aa-8010-4347-8288-b149ed0ec478)、[alert-cube-candidate](746fc45c-4dc8-4a90-9061-0be9ebbd240f)、[管理プラットフォーム](15098ada-28b2-4ef0-82b1-dc64a962cae8)。既存ファイルは未変更。PHASE 01の実装方針は変更しない。

### 11.1 wbgt-cube（稼働中の表示契約）

- 約60案件フォルダ。共有パッケージはなく、約350–500KBのHTMLを案件ごとに複製。
- 実機URLは `?layout512=1` / `?native640=1`（または `embed=1`）。高さ128px、4面512×128、5面640×128。
- WBGTは気温・湿度からの計算禁止。環境省CSVを共有GASで中継。失敗時は偽値を出さず、成功後は `keepLastGood` でグレー固着を避ける。
- 段階色（維持対象）: ≥31 `#D61914` / ≥28 `#FF7E00` / ≥25 `#FFBE2D` / ≥21 `#FFD92D` / それ未満 `#308DD8`。注意・警戒は黒文字。
- 多言語は jp / en / id / fil / vn が多い。出典表記は「気象庁・環境省」。
- `main` へのPushが即本番。V2からは触らない。

### 11.2 alert-cube-candidate（統合候補の実体）

- 実エンジンは `index.html`（約17,000行）。`contents/`・`services/` の多くはスタブ。モジュール化完了とは言えない。
- 編集UIはない。案件変更は `sites/*.json` のGit更新。
- 実モジュール例: news、boards、logo-scroll、progress、rain-radar、short-forecast、ssc、hazard/eew。
- `safety` の rollback は情報スタブ。秘密鍵付き取得は Actions がJSONを置き、ブラウザにキーを置かない。
- V2はJSONスキーマ・ON/OFF・LED寸法・色契約を継承し、巨大HTMLは取り込まない。

### 11.3 smart-signage-platform / -cube

- ログイン・貸出台帳・請求計算は無い。保存は `localStorage`（`ssp_v1`）。
- 機器の実行時識別は `device_token`。現場コードは人間用で認証に使わない。
- cube側のみ: 文言Excel → 下書き → 承認 → 公開、気温テーマ、MOE用GAS。請求・貸出Excelではない。
- 顧客の直接公開フラグは既定OFF。
- LED再生HTMLは現場利用に近い。管理アプリはプロトタイプ。V2の貸出・請求は新規。

### 11.4 設計への固定

| 継承する | 取り込まない |
|---|---|
| 512/640×128、段階色、フッター `#fff9f0`、気象庁クレジット | wbgt-cubeの案件HTML複製 |
| コンテンツON/OFF、AC/DM採番、秘密はスナップショット | candidateの17k行HTML |
| device_tokenは認証、現場コードは表示 | localStorageを本番CMS扱い |
