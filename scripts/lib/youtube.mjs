/** Identificador de un vídeo de YouTube que el propio medio incrusta en su RSS (solo el id: se reproduce con el reproductor oficial). */
export function extractYouTubeVideoId(block) {
  const text = String(block || "");
  const m =
    text.match(/<yt:videoId>\s*([\w-]{11})\s*</i) ||
    text.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=|v\/)|youtu\.be\/)([\w-]{11})(?![\w-])/i);
  return m ? m[1] : "";
}
