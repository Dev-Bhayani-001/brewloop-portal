export const tones = ['roast', 'moss', 'brass', 'ocean', 'berry', 'plum']
export const cafeTone = (business, fallback = 'tone-roast') =>
  tones.includes(business?.tone) ? 'tone-' + business.tone : fallback
