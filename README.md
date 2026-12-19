# Pianote 🎹🌱

マイクで拾ったピアノの音から、いま鳴っているコードをリアルタイムに判定するアプリです。

Web Audio APIで取得した音声をFFT（高速フーリエ変換）で周波数ごとに分け、
12音の強さに集約してから、メジャー・マイナー・セブンス・メジャーセブンスの48パターンと照合しています。
弾いている間だけ練習時間を自動で計測し、終了するとよく弾いたコードをメモ候補にして記録できます。

記録した練習は、今日の練習ノートや直近7日間のグラフ、レベルとして振り返れます。
現在は、音声信号処理とReact / TypeScriptによるリアルタイムなUIの組み合わせを学びながら開発しています。

## 🔗 Demo

https://pianote-peach.vercel.app/

## ✨ Features

現在実装している機能

ページは「マイピアノ」の1つだけです。

- **練習記録の追加**
  - 「記録する」ボタンから開くモーダルで入力
  - 曲名・一言コメント（任意・50文字まで）・練習時間
- **マイピアノ**
  - レベルと次のレベルまでの進捗（練習1分 = 1 EXP、100 EXPごとにレベルアップ）
  - 今日の練習記録の一覧・削除（確認ダイアログ付き）、今日の獲得経験値・合計練習時間
  - 直近7日間のグラフと最近の履歴5件
- **レスポンシブ対応**
  - スマホではカードを1列に並べる
- **エラー画面**
- **データの保存**
  - localStorageへの保存・復元
  - 読み込み時にZodでデータを検証し、不正なデータはバックアップして退避

## 🛠️ Tech Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- Zod
- Vitest
- lucide-react
- localStorage
- Git / GitHub
- Vercel

## 📁 Project Structure

```text
src/
├── components/
│   ├── Card.tsx                   # カードの共通レイアウト
│   ├── Header.tsx                 # ロゴ
│   ├── PianoArea.tsx              # コード解析・自動計測とレベル・進捗表示
│   ├── TodaySession.tsx           # 今日の練習ノート（獲得経験値・合計時間も）
│   ├── SessionItem.tsx            # 練習記録の1行
│   ├── GrowthLog.tsx              # 成長の記録（グラフと最近の履歴）
│   ├── PracticeChart.tsx          # 練習時間の棒グラフ
│   ├── HistoryList.tsx            # 練習履歴の一覧
│   ├── PracticeFormModal.tsx      # 練習記録の入力モーダル
│   └── ErrorBoundary.tsx          # 描画中のエラーを受けてエラー画面を出す
├── lib/
│   ├── date.ts                    # 日付の変換・表示形式
│   ├── exp.ts                     # 経験値・レベルの計算
│   ├── stats.ts                   # 日別の練習時間・並べ替え
│   ├── practice.ts                # 練習記録のZodスキーマと型
│   ├── usePracticeLogs.ts         # 練習記録の状態管理とlocalStorage保存
│   └── *.test.ts                  # テスト
├── App.tsx                        # 画面全体（練習記録の状態と入力モーダルの開閉もここ）
├── App.css                        # Tailwindの読み込みとテーマ（色・フォント）
└── main.tsx
```

## 🚀 Getting Started

```bash
npm install
npm run dev
```

| コマンド          | 内容                   |
| ----------------- | ---------------------- |
| `npm run dev`     | 開発サーバーを起動     |
| `npm run build`   | 型チェックとビルド     |
| `npm run lint`    | ESLintを実行           |
| `npm run test`    | Vitestでテストを実行   |
| `npm run preview` | ビルド結果をプレビュー |
