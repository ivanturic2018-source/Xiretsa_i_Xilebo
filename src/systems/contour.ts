export type Point = [number, number];

/** Obrubi spojenih ćelija mreže kao zatvoreni poligoni (u ćelijama). */
export function traceContours(cols: number, rows: number, filled: (x: number, y: number) => boolean): Point[][] {
  const from = new Map<string, Point[]>();
  const add = (a: Point, b: Point) => {
    const list = from.get(a.join()) ?? [];
    list.push(b);
    from.set(a.join(), list);
  };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!filled(x, y)) continue;
      if (!filled(x, y - 1)) add([x, y], [x + 1, y]);
      if (!filled(x + 1, y)) add([x + 1, y], [x + 1, y + 1]);
      if (!filled(x, y + 1)) add([x + 1, y + 1], [x, y + 1]);
      if (!filled(x - 1, y)) add([x, y + 1], [x, y]);
    }
  }
  const loops: Point[][] = [];
  for (const [key, list] of from) {
    while (list.length) {
      const start = key.split(',').map(Number) as Point;
      const loop: Point[] = [start];
      let next = list.pop()!;
      while (next[0] !== start[0] || next[1] !== start[1]) {
        const a = loop[loop.length - 1];
        const options = from.get(next.join())!;
        loop.push(next);
        // Na mjestu gdje se dvije ćelije dodiruju kutom skreni udesno, da ostanu odvojene.
        const dx = next[0] - a[0], dy = next[1] - a[1];
        const right = options.findIndex((o) => o[0] - next[0] === -dy && o[1] - next[1] === dx);
        next = options.splice(right >= 0 ? right : 0, 1)[0];
      }
      loops.push(simplify(loop));
    }
  }
  return loops;
}

function simplify(loop: Point[]): Point[] {
  return loop.filter((p, i) => {
    const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length];
    return !((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1]));
  });
}
