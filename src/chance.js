// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
export const pickIndex = (size) => Math.floor(Math.random() * size);

export const rollDie = () => 1 + pickIndex(6);

export function shuffle(source) {
  const deck = source.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = pickIndex(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
