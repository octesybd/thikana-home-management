interface QrCodeMatrixProps {
  value: string;
  size?: number;
  accentColor?: string;
}

export function QrCodeMatrix({ value, size = 148, accentColor = '#0D6E5E' }: QrCodeMatrixProps) {
  const gridSize = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinderCell = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= gridSize - 7;
    const inBottomLeft = r >= gridSize - 7 && c < 7;
    if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

    const lr = r >= gridSize - 7 ? r - (gridSize - 7) : r;
    const lc = c >= gridSize - 7 ? c - (gridSize - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: { r: number; c: number; filled: boolean; finder: boolean }[] = [];
  for (let r = 0; r < gridSize; r += 1) {
    for (let c = 0; c < gridSize; c += 1) {
      const finder = isFinderCell(r, c);
      if (finder !== null) {
        cells.push({ r, c, filled: finder, finder: true });
      } else {
        const seed = Math.abs((hash ^ (r * 31 + c * 97)) * 2654435761) % 10;
        cells.push({ r, c, filled: seed < 5, finder: false });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${gridSize} ${gridSize}`}
      className="rounded-xl bg-white p-2.5 border border-black/10"
      role="img"
      aria-label={`QR Code for ${value}`}
    >
      {cells.map((cell) =>
        cell.filled ? (
          <rect
            key={`${cell.r}-${cell.c}`}
            x={cell.c}
            y={cell.r}
            width={0.92}
            height={0.92}
            rx={0.22}
            fill={cell.finder ? accentColor : '#10201C'}
          />
        ) : null
      )}
    </svg>
  );
}
