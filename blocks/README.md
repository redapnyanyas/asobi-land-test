# かずつみき

[Wyzowl SFX Kit 1.0.0](https://github.com/wyzowl/sfx-kit/tree/92780e7ab0cdfb557497a988089c47f46e8c7412/sounds) の [CC0 1.0](CC0.txt) 効果音を使用。ファイル名は原音と同じ。FFmpeg で 24 kHz、モノラル、16 bit PCM に変換。再生時に音量、速度、開始時刻を調整する。

| 場面 | sounds/ 以下の原音 |
| --- | --- |
| 爆発 | booms-and-bass/boom-hit-medium.wav の冒頭 0.98 秒（末尾 0.22 秒でフェードアウト）と celebration/celebration-fireworks.wav（0.94秒から1.45秒間、低域を抑えて中域を強調し末尾をフェード） |
| 出す | pops/pop-medium-in.wav |
| 分ける・片付ける | pops/pop-large-out.wav |
| 床に落ちる | impacts/impact-medium-soft.wav |
| 積み木に当たる | impacts/impact-light-firm.wav |
| 合体 | interface/click-clip-firm.wav と shimmers/shimmer-short-soft.wav |
| 7 の合体 | 合体の後半を shimmers/shimmer-short-sparkle.wav に変更 |

数字の声は端末の読み上げ機能を使う。対応言語やオフライン時の利用可否は端末による。

物理演算は [Matter.js 0.20.0](https://github.com/liabru/matter-js/tree/0.20.0) を同梱。[MIT ライセンス](../vendor/matter.LICENSE)。
