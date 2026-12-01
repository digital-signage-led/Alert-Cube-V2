# ALERT CUBE V2.0

独立開発リポジトリ（**既存本番とは分離**）。

正本仕様: [`docs/AlertCube_V2_Master_Specification_Rev0.11.md`](docs/AlertCube_V2_Master_Specification_Rev0.11.md)

## 本番保護（必須）

- `_reference/` は既存システムの **参照専用コピー**（編集・Push禁止）
- 既存 GitHub リポジトリ（`wbgt-cube` 等）へ Push しない
- 既存 GitHub Pages 設定を変更しない
- 検証データは架空のみ（`fixtures/fictional`）
- 本番移行・クラウド契約は管理者承認後

## ドキュメント

| 文書 | 内容 |
|---|---|
| `docs/investigation/00_EXISTING_SYSTEM_SURVEY.md` | 既存調査 |
| `docs/design/01_DETAILED_DESIGN.md` | 詳細設計 |
| `docs/plans/02_IMPLEMENTATION_PLAN.md` | 実装計画 PHASE01–03 |
| `docs/checklists/03_REQUIREMENTS_CHECKLIST.md` | 要件別チェックリスト |

## PHASE 01 起動

```bash
cd apps/web
npm install
npm run dev
```

- マスター: `/admin`
- 発送返却: `/admin/ship`
- 請求: `/admin/billing`
- 顧客: `/manage/PJ-9001`
- プレイヤー: `/player/AC-9001`

データは `VITE_DATA_MODE=mock`（既定）。ApiAdapter は PHASE02。

## ステータスの読み方

- **実装済み** … コードがある
- **検証済み** … 当該環境の受入を満たした（PHASE01模擬を本番成功扱いしない）
- **未確定** … OPEN-01。勝手に確定しない

## 新規 GitHub Pages

既存 Pages とは別リポジトリで公開する。公開前に秘密情報・実顧客データが無いことを確認する。
