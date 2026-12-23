import { useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createOriginalZip, originalFilename, readOriginal, saveOriginalBlob, type OriginalMedia } from "@/lib/original-media";
import { btnGhost } from "@/components/strategy/ui";

/** Receives only the media already exposed by its parent, never queries drafts. */
export function OriginalMediaDownload({ media, zipName }: { media: OriginalMedia[]; zipName?: string }) {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [ready, setReady] = useState<{ blob: Blob; filename: string; key: string } | null>(null);
  const archive = !!zipName;
  const key = JSON.stringify([zipName, media.map((m) => [m.bucket, m.storage_path, m.nome_original, m.ordem])]);
  const prepared = ready?.key === key ? ready : null;
  if (!media.length) return null;

  const start = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      if (prepared) { await saveOriginalBlob(prepared.blob, prepared.filename); return; }
      // Authenticated browser client: existing Storage RLS authorizes every read.
      const download = (path: string) => supabase.storage.from("midias-conteudo").download(path);
      const blob = archive ? await createOriginalZip(media, download) : await readOriginal(media[0], download);
      const filename = archive ? `${originalFilename({ bucket: "midias-conteudo", storage_path: zipName!, ordem: 0 })}.zip` : originalFilename(media[0]);
      setReady({ blob, filename, key });
      if (matchMedia("(pointer: coarse)").matches) {
        toast.info("Arquivo pronto. Toque em Salvar para baixar ou salvar em Arquivos.");
      } else {
        await saveOriginalBlob(blob, filename);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível baixar. Atualize a página e tente novamente.");
    } finally { lock.current = false; setBusy(false); }
  };

  return <button type="button" className={btnGhost} onClick={() => void start()} disabled={busy} aria-busy={busy}>
    {busy ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
    {busy ? "Preparando arquivo…" : prepared ? (archive ? "Salvar carrossel (.zip)" : "Salvar original") : (archive ? "Baixar carrossel (.zip)" : "Baixar original")}
  </button>;
}