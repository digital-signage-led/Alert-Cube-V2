# ALERT CUBE V2.0 — 詳細設計書（開発着手版）

**版:** Draft aligned to Master Spec Rev.0.11  
**前提:** 未確定事項は確定扱いしない。物理名はPHASE02で確定可能。  
**区分:** 設計済み ≠ 実装済み ≠ 検証済み

---

## D0. 設計目標

1. 既存本番（wbgt-cube / 稼働端末URL）を破壊しない  
2. GitHub Pages → クラウド検証 → 本番で **ソースを作り直さない**  
3. マスター／顧客／プレイヤーの権限境界を、PHASE02以降はサーバーで保証  
4. 既存コンテンツ・デザイン・Providerをモジュールとして継承  
5. 操作は最短（スマホ発送／返却、顧客は公開まで迷わない）

---

## D1. リポジトリ構成（V2新規・独立）

```
Alert-Cube-V2/
  apps/web/                 # 単一Webアプリ（admin / manage / player）
    src/admin/
    src/manage/
    src/player/
    src/adapters/           # MockAdapter | ApiAdapter 切替
    src/shared/
  packages/domain/          # 型・日割り計算・状態遷移（UI非依存）
  packages/ui-tokens/       # 画面トークン（LEDデザイン値は別系統）
  fixtures/fictional/       # 架空の顧客・案件・請求
  docs/                     # 本設計・調査・チェックリスト
  _reference/               # 既存clone（READ-ONLY）
```

**環境切替:** `VITE_DATA_MODE=mock|api`  
PHASE01は `mock` 固定。公開Pagesに秘密鍵・実顧客・実請求を置かない。

---

## D2. 画面・URL（SYS-01）

| 役割 | パス（PHASE01仮） | 認可 |
|---|---|---|
| マスター | `/admin/*` | PHASE01: 開発用ゲート（本番認証はPHASE02） |
| 顧客 | `/manage/:projectId` | PHASE01: 架空トークン表示のみ。サーバー検証はPHASE02 |
| プレイヤー | `/player/:deviceId` | 公開版メタのみ。編集不可 |

※ 正式ドメイン・秘密リンク方式は OPEN-01。仮パスは移行時に差し替え可能。

### D2.1 マスター画面（ADM）

| 画面ID | 機能 | PHASE01範囲 |
|---|---|---|
| ADM-DASH | 在庫・貸出中・貸出不可、今月発送/返却、未請求 | UI＋架空データ |
| ADM-CO | 取引先・営業所 | CRUD風（local/mock） |
| ADM-PJ | 案件採番・複製・終了 | 同上 |
| ADM-DEV | 機器台帳・履歴 | 同上 |
| ADM-SHIP | 発送・返却（当日初期値） | 状態遷移UI |
| ADM-BILL | 月別集計・CSV、確定は条件未設定なら禁止 | 計算ロジック＋確定ガード |
| ADM-ASSET | 共通素材（静的プレースホルダ） | 一覧UIのみ |

貸出ステータス推奨3種: `in_stock` / `on_loan` / `unavailable`（承認待ち・OPEN）

### D2.2 顧客編集（EDIT）

| 領域 | PHASE01 | PHASE02+ |
|---|---|---|
| 機器選択→コンテンツ→順序・秒数→プレビュー→公開 | UIフロー＋mock下書き | 実API・版管理 |
| フォルダー階層・曜日・時間帯 | スケジュールUI | 永続化 |
| DnD / スマホ並替 | PC中心＋スマホ基本 | 完成度向上 |
| 同時編集 | 版番号表示の模擬 | 実競合解決 |
| 今すぐ表示・多言語・特別日・有効期限 | UI骨格 | 配信エンジン連動 |

### D2.3 プレイヤー（PLAY）

- LED実解像度プレビュー（512×128 / 640×128）
- 公開版playlistの再生シミュレーション（架空）
- 既存candidateのコンテンツ見た目は、段階的に `player/contents` へ移植（無断改変禁止）

---

## D3. 論理データモデル（DB-01準拠）

物理テーブル名は未確定。TypeScriptドメイン型を正とする。

```
Company 1──* Branch 1──* Project
Project 1──* Loan *──1 Device
Project 1──* AccessGrant
Project 1──* ContentFolder / Playlist / Schedule
Asset 1──* Rendition
Revision (draft) → Publication (published, pinned refs)
BillingRule → InvoiceLine (snapshot on confirm)
Audit / Job
```

### 整合性（必須）

- 1 Device の有効 Loan は同時に1件
- AC/PJ/CL/BR 独立採番・再利用禁止
- 返却で履歴上書き禁止
- 公開版・確定請求は固定参照
- 案件境界を全アクセスに適用

---

## D4. Adapter境界（移行で作り直さないための核）

```
UI / UseCases
    ↓
Domain Services（貸出状態遷移、日割り、公開検証）
    ↓
DataPort（interface）
    ├── MockDataAdapter   … fixtures/fictional + localStorage
    └── ApiDataAdapter    … PHASE02 Cloudflare/Supabase等（未選定）
```

**規則:**

- 画面は fetch URL を直接書かない
- Provider（気象等）も `WeatherPort` / `SensorPort` で隔離
- 機能フラグで案件単位に新機能を開閉

---

## D5. 配信・優先順位（PLAY-01）

優先度1→6（緊急防災 → 今すぐ表示 → 特別日 → 曜日 → 毎日時間帯 → 通常）。  
区間は推奨: 開始含む・終了含まない。日付またぎ対応。  
同一優先・同一領域の競合は警告し公開禁止（方針）。

公開フロー:

1. 下書き検証  
2. 公開版生成（素材ピン留め）  
3. 端末が差分取得→一時保存  
4. ハッシュ検証後一括切替  
5. 失敗時は直前正常版継続  

PHASE01: 1–2をUI模擬。3–5はスタブ表示（合格扱いにしない）。

---

## D6. 請求（BILL）

- 計算エンジンは `packages/domain` に実装（十進数／整数）
- 例（30,000円、11/10–25両端含む、暦日30日→16,000）は **テスト用サンプル**。正式条件ではない
- 締日の確定値は仕様 BILL-01a（20日締め2社、末日締め4社）。計算エンジンと架空データには未接続。実在の取引先名は Pages 向け fixtures に置かない
- `BillingRule` 未設定 or 日付異常 → **確定ボタン無効**
- 確定後スナップショット。自動上書き禁止
- 入金管理・適格請求書は範囲外（仕様どおり）

---

## D7. セキュリティ（SEC）／障害（REL）

| 項目 | PHASE01 | PHASE02+ |
|---|---|---|
| 案件境界 | mockで拒否デモ | 全API検証 |
| 秘密リンク | 架空トークン表示 | ハッシュ保存・失効・レート制限 |
| マスター認証 | 開発ゲート | 強固認証（MFA候補） |
| 素材非公開 | Pagesに実素材秘密を置かない | R2等＋期限付きURL |
| 通信断再生 | 設計注記のみ | 実機検証後に保証判断 |
| 監視機能 | **作らない** | 不採用維持 |

---

## D8. LEDデザイン継承

| 項目 | 値／方針 |
|---|---|
| 4面 | 512×128（制作基準2048×512） |
| 5面 | 640×128（制作基準2560×512・提案） |
| 1面 | 128×128 |
| 色・配置・秒数 | 既存稼働表示を正。無断変更禁止 |
| 境界ガイド | 編集時のみ |
| クレジット | 気象庁表記を強制 |

コンテンツ移植時は `_reference/alert-cube-candidate` から必要なモジュールのみコピーし、V2側で版管理する。

---

## D9. 状態遷移（貸出）

```
[in_stock] --発送登録--> [on_loan]
[on_loan]  --返却登録--> [unavailable]  # 消去・点検確認まで
[unavailable] --点検完了--> [in_stock]
```

- 案件終了 ≠ 全機器返却（残機器があれば顧客URL維持）
- 案件終了時に AccessGrant 失効、新案件は別リンク
- 機器交換: 設定引継ぎ。面数差は再確認

※ 3ステータスは仕様上「推奨」。正式承認はOPEN。

---

## D10. PHASE間の成果物再利用

| 層 | PHASE01 | PHASE02 | PHASE03 |
|---|---|---|---|
| UI | Pages静的 | 同一ビルド | 同一ビルド |
| Domain | 同梱 | 同梱 | 同梱 |
| Adapter | Mock | Api | Api(prod credentials) |
| Provider | 架空／公開サンプル | 検証キー | 本番キー |
| DB | fixtures | 検証DB | 本番DB |

---

## D11. 明示的非範囲（いま作らない）

- オンライン監視・ハートビート・切断通知
- 旧URL維持・転送
- 顧客による標準コンテンツのデザイン／閾値編集
- 入金管理・会計連携（未承認）
- クラウド製品の契約・課金設定（承認前）
