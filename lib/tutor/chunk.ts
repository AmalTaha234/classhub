// Splits a lesson into short parts ("chunks") for the AI tutor.
// Each part keeps whole paragraphs, up to about MAX_CHARS characters, so a part
// is about one idea and still makes sense on its own.
export const MAX_CHARS = 900;

export function chunkLesson(title: string, body: string, maxChars = MAX_CHARS): string[] {
  const paragraphs = body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    // A very long paragraph is cut at sentence ends.
    const pieces = paragraph.length > maxChars ? splitSentences(paragraph, maxChars) : [paragraph];
    for (const piece of pieces) {
      if (current && current.length + piece.length + 2 > maxChars) {
        chunks.push(current);
        current = "";
      }
      current = current ? `${current}\n\n${piece}` : piece;
    }
  }
  if (current) chunks.push(current);

  // Each part starts with the lesson title, so it is clear where it comes from.
  return chunks.map((c) => `${title}\n\n${c}`);
}

function splitSentences(text: string, maxChars: number): string[] {
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [text];
  const out: string[] = [];
  let current = "";
  for (const s of sentences.map((x) => x.trim())) {
    if (current && current.length + s.length + 1 > maxChars) {
      out.push(current);
      current = "";
    }
    current = current ? `${current} ${s}` : s;
  }
  if (current) out.push(current);
  return out;
}
