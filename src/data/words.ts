export type WordEntry = {
  word: string;
  zh: string;
  partOfSpeech: string;
  letters: string[];
  spelled: boolean;
  repaired: boolean;
  collected: boolean;
};

export const createWords = (): WordEntry[] => [
  {
    word: "gate",
    zh: "大门",
    partOfSpeech: "noun",
    letters: ["g", "a", "t", "e"],
    spelled: false,
    repaired: false,
    collected: false
  },
  {
    word: "port",
    zh: "港口",
    partOfSpeech: "noun",
    letters: ["p", "o", "r", "t"],
    spelled: false,
    repaired: false,
    collected: false
  },
  {
    word: "ship",
    zh: "船",
    partOfSpeech: "noun",
    letters: ["s", "h", "i", "p"],
    spelled: false,
    repaired: false,
    collected: false
  },
  {
    word: "dock",
    zh: "码头",
    partOfSpeech: "noun",
    letters: ["d", "o", "c", "k"],
    spelled: false,
    repaired: false,
    collected: false
  },
  {
    word: "safe",
    zh: "保险箱 / 安全的",
    partOfSpeech: "noun / adj",
    letters: ["s", "a", "f", "e"],
    spelled: false,
    repaired: false,
    collected: false
  }
];
