"""Aplica melhoria pontual na prévia de vídeo dos cards de Produção.
Uso na raiz do repositório: python scripts/aplicar_preview_video.py
Não altera o banco ou lógica de aprovações.
"""
from pathlib import Path

file = Path('src/components/content/ContentModule.tsx')
if not file.is_file():
    raise SystemExit(f'Arquivo não encontrado: {file}. Execute a partir da raiz do repositório.')
src = file.read_text(encoding='utf-8')
old = '''        {first.tipo === "imagem" && url ? <img src={url} alt={`Arte de ${c.titulo || "conteúdo"}`} loading="lazy" className="h-full w-full object-contain" />
          : <span className="flex flex-col items-center gap-1.5 text-xs text-muted-foreground">{first.tipo === "video" ? <Film size={24} /> : <Images size={24} />}{first.tipo === "video" ? "Visualizar vídeo" : "Carregando arte…"}</span>}'''
new = '''        {url && first.tipo === "imagem" ? (
          <img src={url} alt={`Arte de ${c.titulo || "conteúdo"}`} loading="lazy" className="h-full w-full object-contain" />
        ) : url && first.tipo === "video" ? (
          <>
            <video src={`${url}#t=0.1`} preload="metadata" muted playsInline aria-hidden="true"
              className="pointer-events-none h-full w-full object-contain" />
            <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-background/90 px-2 py-1 text-[11px] font-medium text-foreground shadow-sm">
              <Film size={13} aria-hidden /> Vídeo
            </span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-1.5 text-xs text-muted-foreground">
            {first.tipo === "video" ? <Film size={24} /> : <Images size={24} />}
            {url ? "Prévia indisponível" : "Carregando mídia…"}
          </span>
        )}'''
if new in src:
    print('Prévia de vídeo já aplicada. Nenhuma alteração feita.')
elif old in src:
    file.write_text(src.replace(old,new,1),encoding='utf-8')
    print('Prévia de vídeo aplicada em',file)
else:
    raise SystemExit('A versão do ContentModule diverge da versão analisada. Nada foi alterado; revise manualmente.')
