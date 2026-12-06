import type { ProtagonistId } from './dual-protagonists';

/** The same quotes feed the opening prose and the phone history. */
export const openingPhoneText = {
  soyoAnon: '今天的素世世也超严肃的✨',
  soyoTaki: '有这工夫先把刚才漏的那两拍练熟。',
  sakikoBand: '下周合练先报空档，我把时间对一下。',
  sakikoMother: '你今晚回家吃饭吗？不方便的话也没关系。',
  emmaHiro: '这么热的天还戴着帽子，你迟早中暑。记得喝水。',
  renakoMai: '玲奈子，到家了吗？我有件事想跟你说。',
  renakoHaruna: '姐你死哪去了，排位差个人，顺便带布丁。',
} as const;

export const openingPhoneGroups: Readonly<Partial<Record<ProtagonistId, string>>> = {
  soyo: 'mygo-band', sakiko: 'ave-mujica', renako: 'watanare-quintet',
};

type OpeningLine = {
  key: string;
  owner: ProtagonistId;
  speakerId: string;
  /** Relative to the new game's initial game clock. */
  ago: number;
  text: string;
  group?: true;
  read?: true;
};

export const openingPhoneLines: readonly OpeningLine[] = [
  { key:'soyo-anon', owner:'soyo', speakerId:'bang-anon', ago:3, text:openingPhoneText.soyoAnon, group:true },
  { key:'soyo-anon-sticker', owner:'soyo', speakerId:'bang-anon', ago:2, text:'[千早爱音_得意]', group:true },
  { key:'soyo-taki', owner:'soyo', speakerId:'bang-taki', ago:0, text:openingPhoneText.soyoTaki, group:true },
  { key:'sakiko-band', owner:'sakiko', speakerId:'bang-umiri', ago:1, text:openingPhoneText.sakikoBand, group:true },
  { key:'sakiko-mother', owner:'sakiko', speakerId:'toyokawa-mizuho', ago:0, text:openingPhoneText.sakikoMother },
  { key:'emma-hiro', owner:'emma', speakerId:'majo-hiro', ago:30, text:openingPhoneText.emmaHiro, read:true },
  { key:'renako-kaho-one', owner:'renako', speakerId:'watanare-kaho', ago:8, text:'！！！', group:true },
  { key:'renako-kaho-two', owner:'renako', speakerId:'watanare-kaho', ago:7, text:'等一下等一下！', group:true },
  { key:'renako-kaho-three', owner:'renako', speakerId:'watanare-kaho', ago:6, text:'我们是不是忘记拍合照了！！！', group:true },
  { key:'renako-ajisai', owner:'renako', speakerId:'watanare-ajisai', ago:4, text:'那下次一起补拍吧，好不好？', group:true },
  { key:'renako-satsuki', owner:'renako', speakerId:'watanare-satsuki', ago:2, text:'下次先记得把相机拿出来。', group:true },
  { key:'renako-mai', owner:'renako', speakerId:'watanare-mai', ago:0, text:openingPhoneText.renakoMai },
  { key:'renako-haruna', owner:'renako', speakerId:'watanare-haruna', ago:10, text:openingPhoneText.renakoHaruna },
];
export const openingPhoneId = (key: string) => 'opening-sms:' + key;
