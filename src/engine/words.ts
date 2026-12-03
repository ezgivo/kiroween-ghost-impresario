// Word lists the classifier reads. All lowercase.

export const STOP_WORDS = [
  'a', 'an', 'the', 'it', 'its', 'this', 'that', 'these', 'those', 'is', 'are', 'was', 'be',
  'to', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'but', 'with', 'when', 'if', 'so', 'as',
  'i', 'we', 'you', 'my', 'our', 'your', 'me', 'do', 'does', 'can', 'will', 'just', 'very',
];

// Words that name a thing but say nothing about it.
export const FILLER_WORDS = ['app', 'website', 'project', 'tool', 'thing', 'idea', 'platform', 'system'];

export const HEDGE_WORDS = [
  'maybe', 'probably', 'something', 'stuff', 'things', 'etc',
  'everyone', 'anyone', 'anything', 'kind of', 'sort of',
];

export const DODGE_PHRASES = [
  "i don't know", 'i dont know', 'idk', 'not sure', 'no idea',
  'whatever', 'you decide', "doesn't matter", 'doesnt matter',
];

// Short words that are real answers, not keyboard mash.
export const KNOWN_SHORT = ['idk', 'nvm', 'tbd', 'ok', 'y', 'n'];

export const YES_WORDS = ['yes', 'y', 'yep', 'yeah', 'correct', 'sure'];
export const NO_WORDS = ['no', 'nope', 'n'];
