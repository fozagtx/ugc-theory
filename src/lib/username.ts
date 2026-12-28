const FIRST = ["Viral", "Bold", "Quick", "Sunny", "Lucky", "Clever", "Golden", "Wild", "Fresh", "Bright", "Mighty", "Cosmic"];
const SECOND = ["Otter", "Fox", "Panda", "Falcon", "Koala", "Tiger", "Llama", "Dolphin", "Gecko", "Raven", "Lynx", "Moose"];

const pick = (words: string[]) => words[Math.floor(Math.random() * words.length)];

/** Something like "ViralOtter427". Convex checks that nobody has it. */
export const suggestUsername = () =>
  `${pick(FIRST)}${pick(SECOND)}${Math.floor(Math.random() * 900) + 100}`;
