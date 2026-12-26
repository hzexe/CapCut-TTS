export interface CapCutLegacySpeaker {
  id: string;
  title: string;
  description: string;
  language: string;
  type: number;
}

export const capCutLegacySpeakers: CapCutLegacySpeaker[] = [
  {
    id: 'BV525_streaming',
    title: '謎1 男子1',
    description: '男性ボイス',
    language: 'ja',
    type: 0,
  },
  {
    id: 'BV528_streaming',
    title: '謎2 坊や',
    description: '少年風ボイス',
    language: 'ja',
    type: 1,
  },
  {
    id: 'BV017_streaming',
    title: 'カワボ',
    description: 'かわいい女性ボイス',
    language: 'ja',
    type: 2,
  },
  {
    id: 'BV016_streaming',
    title: 'お姉さん',
    description: '女性ボイス',
    language: 'ja',
    type: 3,
  },
  {
    id: 'BV023_streaming',
    title: '少女',
    description: '少女風ボイス',
    language: 'ja',
    type: 4,
  },
  {
    id: 'BV024_streaming',
    title: '女子',
    description: '女性ボイス',
    language: 'ja',
    type: 5,
  },
  {
    id: 'BV018_streaming',
    title: '男子2',
    description: '男性ボイス',
    language: 'ja',
    type: 6,
  },
  {
    id: 'BV523_streaming',
    title: '坊ちゃん',
    description: '少年風ボイス',
    language: 'ja',
    type: 7,
  },
  {
    id: 'BV521_streaming',
    title: '女子"',
    description: '女性ボイス',
    language: 'ja',
    type: 8,
  },
  {
    id: 'BV522_streaming',
    title: '女子アナ',
    description: '女性アナウンサーボイス',
    language: 'ja',
    type: 9,
  },
  {
    id: 'BV524_streaming',
    title: '男性アナ',
    description: '男性アナウンサーボイス',
    language: 'ja',
    type: 10,
  },
  {
    id: 'BV520_streaming',
    title: '元気ロリ',
    description: '元気な少女風ボイス',
    language: 'ja',
    type: 11,
  },
  {
    id: 'VOV401_bytesing3_kangkangwuqu',
    title: '明るいハニー',
    description: '明るい女性ボイス',
    language: 'ja',
    type: 12,
  },
  {
    id: 'VOV402_bytesing3_oh',
    title: '優しいレディー',
    description: '優しい女性ボイス',
    language: 'ja',
    type: 13,
  },
  {
    id: 'VOV402_bytesing3_aidelizan',
    title: '風雅メゾソプラノ',
    description: 'メゾソプラノ風ボイス',
    language: 'ja',
    type: 14,
  },
  {
    id: 'jp_005',
    title: 'Sakura',
    description: 'Sakura ボイス',
    language: 'ja',
    type: 15,
  },
  // 中文（普通话）音色。Legacy WebSocket で中国語テキストの合成を実機確認済み
  {
    id: 'BV700_streaming',
    title: '灿灿',
    description: '中文女声（活泼解说）',
    language: 'zh',
    type: 16,
  },
  {
    id: 'BV001_streaming',
    title: '通用女声',
    description: '中文通用女声',
    language: 'zh',
    type: 17,
  },
  {
    id: 'BV002_streaming',
    title: '通用男声',
    description: '中文通用男声',
    language: 'zh',
    type: 18,
  },
  {
    id: 'BV004_streaming',
    title: '开朗青年',
    description: '中文青年男声',
    language: 'zh',
    type: 19,
  },
  {
    id: 'BV005_streaming',
    title: '活泼女声',
    description: '中文活泼女声',
    language: 'zh',
    type: 20,
  },
  {
    id: 'BV405_streaming',
    title: '甜美小源',
    description: '中文甜美女声',
    language: 'zh',
    type: 21,
  },
  {
    id: 'BV064_streaming',
    title: '小萝莉',
    description: '中文少女音',
    language: 'zh',
    type: 22,
  },
  {
    id: 'BV102_streaming',
    title: '儒雅青年',
    description: '中文儒雅男声',
    language: 'zh',
    type: 23,
  },
  {
    id: 'BV011_streaming',
    title: '新闻女声',
    description: '中文新闻播报女声',
    language: 'zh',
    type: 24,
  },
];

export const legacySpeakers = capCutLegacySpeakers.map((model) => model.id) as [
  string,
  ...string[],
];
