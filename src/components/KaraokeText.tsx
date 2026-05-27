/** Renders sentence with per-word karaoke highlighting.
 *  The active word index is driven by tts_word_tick events (Rust authority).
 */
interface KaraokeTextProps {
  words: string[];
  activeIndex: number;
  onWordClick?: (word: string, index: number) => void;
}

export function KaraokeText({ words, activeIndex, onWordClick }: KaraokeTextProps) {
  return (
    <p style={{ lineHeight: 2.2, flexWrap: "wrap", display: "flex" }}>
      {words.map((word, i) => (
        <span
          key={i}
          className={`kara-word${i === activeIndex ? " active" : ""}`}
          onClick={() => onWordClick?.(word, i)}
          title={`Click to look up: ${word}`}
        >
          {word}
        </span>
      ))}
    </p>
  );
}
