// 記事の主カテゴリ（1つだけ）。問いの出どころで分ける。
// 「攻撃者の視点」のような視点・テーマの切り口はカテゴリではなくタグで重ねる。
export const CATEGORIES = [
  '作ったもの',
  '測ってみた',
  'ネタ検証',
  '大企業の実験をやってみた',
  '攻撃カタログ',
  'コラム',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_DESCRIPTIONS: Record<Category, string> = {
  作ったもの: '開発・研究成果の発表',
  測ってみた: '自社の仕組みの検証',
  ネタ検証: '好奇心からやってみた',
  大企業の実験をやってみた: '他社の発表の再現',
  攻撃カタログ: '情報提供・資料',
  コラム: '音声番組の台本をもとにした読み物',
};
