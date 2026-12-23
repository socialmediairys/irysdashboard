export type OriginalMedia = {
  bucket: string;
  storage_path: string;
  nome_original?: string | null;
  ordem: number;
};

export type OriginalDownload = (path: string) => Promise<{ data: Blob | null; error: unknown }>;

export function originalFilename(media: OriginalMedia): string {
  const name = media.nome_original?.trim() || media.storage_path.split("/").pop() || "arquivo";
  // Only a filename, never a ZIP directory or an OS path.
  return name.replace(/[\x00-\x1f\x7f/\\:*?"<>|]/g, "_").replace(/^\.+/, "_") || "arquivo";
}

export function canDownloadPortalMedia(version: { status_arte: string; retirada_em: string | null }): boolean {
  return version.status_arte === "aprovado" && !version.retirada_em;
}

export async function readOriginal(media: OriginalMedia, download: OriginalDownload): Promise<Blob> {
  if (media.bucket !== "midias-conteudo" || !media.storage_path || media.storage_path.startsWith("/") || media.storage_path.split("/").includes("..")) {
    throw new Error("Esta mídia não possui um original disponível para download.");
  }
  try {
    const { data, error } = await download(media.storage_path);
    if (error || !data) throw new Error("Download indisponível");
    return data;
  } catch {
    throw new Error("Não foi possível baixar o original. O arquivo pode estar indisponível ou seu acesso ter expirado. Atualize a página e tente novamente.");
  }
}

export async function createOriginalZip(media: OriginalMedia[], download: OriginalDownload): Promise<Blob> {
  if (!media.length) throw new Error("Não há mídias para baixar.");
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  let bytes = 0;
  // Sequential reads limit peak memory; a failed file cancels the whole archive.
  for (const [index, item] of [...media].sort((a, b) => a.ordem - b.ordem).entries()) {
    const blob = await readOriginal(item, download);
    bytes += blob.size;
    if (bytes > 300 * 1024 * 1024) throw new Error("Este carrossel é grande demais para gerar ZIP no navegador (limite de 300 MB). Baixe os originais individualmente.");
    zip.file(`${String(index + 1).padStart(3, "0")}-${originalFilename(item)}`, await blob.arrayBuffer());
  }
  return zip.generateAsync({ type: "blob", compression: "STORE" });
}

export function downloadOriginalBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function saveOriginalBlob(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (error) { if (error instanceof DOMException && error.name === "AbortError") return; }
  }
  downloadOriginalBlob(blob, filename);
}