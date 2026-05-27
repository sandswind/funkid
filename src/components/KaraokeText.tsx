interface KaraokeTextProps {
  words: string[];
  activeIndex: number;
  onWordClick?: (word: string, index: number) => void;
}

export function KaraokeText({ words, activeIndex, onWordClick }: KaraokeTextProps) {
  return (
    <p style={{ lineHeight: 2.4, display: "flex", flexWrap: "wrap" }}>
      {words.map((word, i) => (
        <span
          key={i}
          className={`kara-word${i === activeIndex ? " active" : ""}`}
          onClick={() => onWordClick?.(word, i)}
          title={`查词: ${word}`}
        >
          {word}
        </span>
      ))}
    </p>
  );
}
