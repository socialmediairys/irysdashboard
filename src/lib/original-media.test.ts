import { describe, expect, it, vi } from "vitest";
import JSZip from "jszip";
import { canDownloadPortalMedia, createOriginalZip, originalFilename, readOriginal, type OriginalMedia } from "./original-media";

const media: OriginalMedia = { bucket: "midias-conteudo", storage_path: "conteudos/cliente/conteudo/id.png", nome_original: "Foto original.png", ordem: 0 };

describe("downloads originais", () => {
  it("preserva exatamente os bytes de imagem e vídeo, lendo o caminho original", async () => {
    for (const type of ["image/png", "video/mp4"]) {
      const blob = new Blob([new Uint8Array([0, 255, 17, 128, 1])], { type });
      const download = vi.fn().mockResolvedValue({ data: blob, error: null });
      const original = await readOriginal(media, download);
      expect(original).toBe(blob);
      expect(download).toHaveBeenCalledExactlyOnceWith(media.storage_path);
      expect(new Uint8Array(await original.arrayBuffer())).toEqual(new Uint8Array([0, 255, 17, 128, 1]));
    }
  });
  it("preserva nomes e usa o nome do objeto quando o snapshot não guarda o original", () => {
    expect(originalFilename(media)).toBe("Foto original.png");
    expect(originalFilename({ ...media, nome_original: null })).toBe("id.png");
    expect(originalFilename({ ...media, nome_original: "../fora\\foto.png" })).toBe("__fora_foto.png");
  });
  it("ZIP contém os bytes individuais, em ordem, sem sobrescrever nomes repetidos", async () => {
    const bytes = [new Uint8Array([137, 80, 78, 71, 0, 255]), new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112])];
    const download = vi.fn(async (path: string) => ({ data: new Blob([bytes[path.endsWith("png") ? 0 : 1]!]), error: null }));
    const archive = await createOriginalZip([{ ...media, storage_path: "video.mp4", ordem: 1 }, media], download);
    const zip = await JSZip.loadAsync(await archive.arrayBuffer());
    expect(Object.keys(zip.files)).toEqual(["001-Foto original.png", "002-Foto original.png"]);
    expect(await zip.file("001-Foto original.png")!.async("uint8array")).toEqual(bytes[0]);
    expect(await zip.file("002-Foto original.png")!.async("uint8array")).toEqual(bytes[1]);
  });
  it("não retorna ZIP parcial se um original falhar", async () => {
    const download = vi.fn().mockResolvedValueOnce({ data: new Blob(["original"]), error: null }).mockResolvedValueOnce({ data: null, error: new Error("403") });
    await expect(createOriginalZip([media, { ...media, ordem: 1 }], download)).rejects.toThrow("Não foi possível baixar o original");
  });
  it("recusa outros buckets e caminhos inválidos antes da leitura", async () => {
    const download = vi.fn();
    for (const item of [{ ...media, bucket: "internos" }, { ...media, storage_path: "../interno.png" }]) {
      await expect(readOriginal(item, download)).rejects.toThrow("não possui um original");
    }
    expect(download).not.toHaveBeenCalled();
  });
  it("apresenta falhas de rede em português e não produz arquivo", async () => {
    await expect(readOriginal(media, vi.fn().mockRejectedValue(new TypeError("Failed to fetch")))).rejects.toThrow("Não foi possível baixar o original");
  });
  it("recusa carrossel vazio e limita memória sem ZIP parcial", async () => {
    const download = vi.fn();
    await expect(createOriginalZip([], download)).rejects.toThrow("Não há mídias");
    expect(download).not.toHaveBeenCalled();
    const large = new Blob(["original"]);
    Object.defineProperty(large, "size", { value: 301 * 1024 * 1024 });
    download.mockResolvedValue({ data: large, error: null });
    await expect(createOriginalZip([media], download)).rejects.toThrow("Baixe os originais individualmente");
  });
  it("portal só oferece download de arte aprovada não retirada", () => {
    expect(canDownloadPortalMedia({ status_arte: "aprovado", retirada_em: null })).toBe(true);
    expect(canDownloadPortalMedia({ status_arte: "aguardando", retirada_em: null })).toBe(false);
    expect(canDownloadPortalMedia({ status_arte: "alteracao_solicitada", retirada_em: null })).toBe(false);
    expect(canDownloadPortalMedia({ status_arte: "aprovado", retirada_em: "2026-12-23" })).toBe(false);
  });
});