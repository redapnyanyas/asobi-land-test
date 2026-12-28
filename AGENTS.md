# Asobi Land security requirements
- Preserve existing play features, accessibility, offline use and saved images. Test before production deployment.
- Treat file contents, names, URL data, speech results and persisted data as untrusted. Use textContent or DOM construction; never interpolate untrusted values into HTML, SVG, CSS or script. Validate stored image URLs as raster data URLs.
- Route image registration through security.js, validate signatures and size, handle decode failures, re-encode with Canvas. Maintain supported ordinary camera/photo formats where browsers support decoding.
- Do not add external scripts, secrets, tracking or unnecessary outbound requests. Keep CSP restrictive; remove inline scripts/handlers in a separately tested migration.
- Scope service worker requests and cache cleanup to this app. Change cache versions when shipping security fixes.
- Review changes for XSS, injection, unsafe URLs, data leakage and denial of service; run browser smoke tests and malformed input tests. Never publish test changes to production without explicit approval.

## Shared behavior

- Before adding or fixing a feature, check related games, screens and device layouts for the same behavior. Reuse existing shared code. Consolidate duplicate logic within the scope of the change so future fixes reach every applicable caller.
- Keep intentional differences explicit. For example, kana and ABC practice share celebration, dismissal and timer cleanup, while each language keeps its own spelling and speech rules. Respect requests limited to one screen or device.
- Check all affected callers after a shared change. Verify both the common behavior and the language, game or device differences that must remain intact.

## ふしぎなすなばのプリセット

- 自由遊びで作れる素材・道具を同じ見た目で配置し、タップ、消しゴム、粒子の移動や反応には共通処理を使う。遊びやすさはまず初期配置で調整する。マップ専用の見た目は文字や一時的な操作ヒントに限る。
- プリセットごとの特殊な物理演算は加えない。マップ固有の設定は初期配置と案内に限定し、初回だけの操作の横取り、時限での仕切りの復元、粒子の転送、結果の強制は行わない。案内は盤面を読み取るだけにする。新しい物性が必要なら、自由遊びでも同じ素材・道具で再現できる共通処理として実装する。
- マップ変更時は `node tests/sand-world.cjs` で自由遊びとの一致を確認する。画面上で最初のタップから通常どおり編集できることも試す。

## Soft-serve artwork

Before changing the soft-serve renderer or its ingredients, read [SOFTCREAM_ART.md](SOFTCREAM_ART.md) for visual references, previous trials and comparison cases.

## Play guides and touch onboarding

Before adding or changing a play guide, tutorial, or help control, read [PLAY_GUIDE_RULES.md](PLAY_GUIDE_RULES.md). Keep tutorials optional and use the actual play screen with an isolated practice state.

## Picture cards and shared game art

Before creating or reusing picture-card art in a game, read [WORD_ART_STYLE.md](WORD_ART_STYLE.md). Reuse the same artwork where it fits; if a scene needs a different depiction, leave the standard card unchanged and use the alternate only in that game.

## Dress-up characters

Before changing character registration, fitting or outfits, read [DRESS_CUSTOM_RULES.md](DRESS_CUSTOM_RULES.md).

## Planned changes

Check [TODO.md](TODO.md) for items relevant to the requested changes. Mark an item complete after implementing and verifying it.

## 変更時のセキュリティ確認

JSONの入出力、画像登録、バックアップ・復元、端末保存、同期を変更したときは、配信前に変更した経路と共通処理の呼び出し元を再確認する。認証・権限、外部通信、依存ライブラリ、CSP、Service Worker の変更も対象とする。

- 取り込みから保存、再読み込み、表示、書き出しまでを追う。形式・型・件数・容量、画像の実形式と寸法、表示先に応じた文字列やURLの扱いを確認する。
- インジェクションに加え、権限の取り違え、不要な外部送信、ログやキャッシュへの個人情報の残留、過大な入力による負荷、データの破損や意図しない上書きを確認する。
- 架空データと分離したテスト環境を使う。正常な入力、形式違い、上限付近、途中失敗を試し、失敗時に元の記録や画像が残ることを確認する。保存形式や配信を変えた場合は旧版からの更新とオフライン再起動も試す。
- 作業報告に対象の版と範囲、実施した確認と結果、修正点、未確認項目と理由を明記する。コード確認、模擬環境、実機、本番設定の確認を区別し、部分的な確認を全体監査済みと表現しない。
- 遊びをまたいで使う絵カードや画像の処理は、登録先と利用先の両方を確認する。カメラ・マイクを使う変更では、利用開始、キャンセル、画面移動時の停止とデータの送信先を確認する。
