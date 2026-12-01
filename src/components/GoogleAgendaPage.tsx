import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowUpRight, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight,
  Clock3, ExternalLink, Link2, List, Loader2, LogOut, MapPin, RefreshCw,
} from "lucide-react";
import {
  startGoogleCalendarAuth,
  getGoogleCalendarStatus,
  disconnectGoogleCalendar,
  listGoogleCalendarEvents,
} from "@/lib/google-calendar.functions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type Event = {
  id: string;
  title: string;
  start?: string;
  end?: string;
  allDay: boolean;
  htmlLink?: string;
  location?: string | null;
  description?: string | null;
};
type Mode = "agenda" | "dias";
type GoogleStatus = { connected: boolean; email: string | null };
const DAYS = 14;
const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const localDay = (value?: string) => {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T12:00:00`);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};
const eventKey = (event: Event) => {
  const date = localDay(event.start);
  return date ? dayKey(date) : "";
};
const dateLabel = (d: Date) => d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const shortDate = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
const timeLabel = (event: Event) => {
  if (event.allDay) return "Dia inteiro";
  const start = localDay(event.start);
  if (!start) return "Horário não definido";
  const startText = start.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const end = localDay(event.end);
  return end && dayKey(start) === dayKey(end)
    ? `${startText} – ${end.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
    : startText;
};
const eventOrder = (a: Event, b: Event) => {
  if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
  return (localDay(a.start)?.getTime() ?? 0) - (localDay(b.start)?.getTime() ?? 0);
};

function EventCard({ event }: { event: Event }) {
  return (
    <article className="flex min-w-0 items-start gap-3 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-foreground/20 sm:p-4">
      <div className="mt-1 h-9 w-1 shrink-0 rounded-full bg-primary/65" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1">
        <h4 className="break-words text-sm font-semibold leading-snug text-foreground sm:text-[15px]">{event.title || "Compromisso sem título"}</h4>
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"><Clock3 size={13} aria-hidden="true" />{timeLabel(event)}</p>
        {event.location && <p className="flex items-start gap-1.5 break-words text-xs text-muted-foreground"><MapPin size={13} className="mt-0.5 shrink-0" aria-hidden="true" />{event.location}</p>}
      </div>
      {event.htmlLink && <a href={event.htmlLink} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${event.title} no Google Calendar`} title="Abrir no Google Calendar" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-secondary hover:text-foreground"><ExternalLink size={16} /></a>}
    </article>
  );
}

export function GoogleAgendaPage() {
  const startAuth = useServerFn(startGoogleCalendarAuth);
  const getStatus = useServerFn(getGoogleCalendarStatus);
  const disconnect = useServerFn(disconnectGoogleCalendar);
  const listEvents = useServerFn(listGoogleCalendarEvents);
  const [status, setStatus] = useState<GoogleStatus | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("agenda");
  const [selectedDay, setSelectedDay] = useState<string>(dayKey(new Date()));
  const [now, setNow] = useState(() => new Date());

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const connected = await getStatus();
      setStatus(connected);
      if (!connected.connected) { setEvents([]); return; }
      // Busca dos próximos 14 dias completos, sem descartar compromissos do dia atual.
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(end.getDate() + DAYS);
      const result = await listEvents({ data: { timeMin: start.toISOString(), timeMax: end.toISOString() } });
      setEvents((result.events ?? []) as Event[]);
      if (!result.connected) setError("Não foi possível consultar o Google Calendar. Atualize ou reconecte a conta.");
      setNow(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao carregar agenda.");
    } finally {
      setLoading(false);
    }
  }, [getStatus, listEvents]);

  useEffect(() => { void refresh(); }, [refresh]);

  const days = useMemo(() => Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    return { key: dayKey(d), date: d };
  }), [now]);
  const groups = useMemo(() => {
    const grouped = new Map<string, Event[]>();
    for (const event of events) {
      const key = eventKey(event);
      if (!key) continue;
      grouped.set(key, [...(grouped.get(key) ?? []), event]);
    }
    for (const [key, list] of grouped) grouped.set(key, list.sort(eventOrder));
    return grouped;
  }, [events]);
  const todayKey = days[0]?.key;
  const todayCount = groups.get(todayKey)?.length ?? 0;
  const total = days.reduce((sum, day) => sum + (groups.get(day.key)?.length ?? 0), 0);
  const displayedDays = mode === "agenda" ? days.filter((day) => groups.has(day.key)) : days.filter((day) => day.key === selectedDay);

  const connect = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await startAuth({ data: { origin: window.location.origin } });
      if (!result.ok) { setError(result.error); setBusy(false); return; }
      window.location.assign(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível iniciar a conexão.");
      setBusy(false);
    }
  };
  const doDisconnect = async () => {
    if (!window.confirm("Desconectar o Google Calendar?")) return;
    setBusy(true);
    try {
      const result = await disconnect();
      if (!result.ok) { setError(result.error); return; }
      setStatus({ connected: false, email: null });
      setEvents([]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível desconectar.");
    } finally { setBusy(false); }
  };
  const moveDay = (direction: -1 | 1) => {
    const index = days.findIndex((d) => d.key === selectedDay);
    setSelectedDay(days[Math.min(days.length - 1, Math.max(0, (index < 0 ? 0 : index) + direction))]?.key ?? todayKey);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-12">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Google Agenda</p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Sua agenda</h1>
          <p className="text-sm text-muted-foreground">Compromissos organizados por dia, sem perder de vista o que vem pela frente.</p>
          {status?.connected && <p className="flex flex-wrap items-center gap-2 pt-1 text-xs text-muted-foreground"><CheckCircle2 size={14} className="text-emerald-600" /> Conectada {status.email ? `· ${status.email}` : "ao Google Calendar"}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {status?.connected ? <>
            <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading || busy}><RefreshCw className={cn("mr-2 h-4 w-4", loading && "animate-spin")} /> Atualizar</Button>
            <Button variant="outline" size="sm" onClick={() => void doDisconnect()} disabled={busy}><LogOut className="mr-2 h-4 w-4" /> Desconectar</Button>
          </> : <Button size="sm" onClick={() => void connect()} disabled={busy || loading}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Link2 className="mr-2 h-4 w-4" />}Conectar Google Calendar</Button>}
        </div>
      </header>

      {error && <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{error}</div>}
      {loading && <div role="status" className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Carregando os compromissos…</div>}
      {!loading && !status?.connected && <div className="rounded-2xl border border-border bg-card p-6 sm:p-8"><CalendarDays className="mb-3 h-8 w-8 text-muted-foreground"/><h2 className="text-lg font-semibold">Conecte seu Google Calendar</h2><p className="mt-2 max-w-xl text-sm text-muted-foreground">Ao conectar, você poderá consultar aqui os próximos compromissos da sua agenda. A criação e a edição de eventos continuam no Google Calendar.</p><Button className="mt-4" onClick={() => void connect()} disabled={busy}>Conectar minha agenda <ArrowUpRight className="ml-2 h-4 w-4" /></Button></div>}

      {!loading && status?.connected && <>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Hoje</p><p className="mt-1 text-2xl font-semibold tabular-nums">{todayCount}</p><p className="text-xs text-muted-foreground">{todayCount === 1 ? "compromisso" : "compromissos"}</p></div>
          <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Próximos 14 dias</p><p className="mt-1 text-2xl font-semibold tabular-nums">{total}</p><p className="text-xs text-muted-foreground">eventos carregados</p></div>
          <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Período</p><p className="mt-1 text-sm font-semibold">{shortDate(days[0].date)} a {shortDate(days[days.length - 1].date)}</p><p className="text-xs text-muted-foreground">Atualize para buscar novas alterações</p></div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-lg font-semibold text-foreground">Compromissos</h2><p className="text-xs text-muted-foreground">Visualize em ordem cronológica ou selecione um dia.</p></div>
            <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1" aria-label="Modo de visualização">
              <button type="button" onClick={() => setMode("agenda")} aria-pressed={mode === "agenda"} className={cn("flex min-h-9 items-center gap-2 rounded-md px-3 text-xs font-medium", mode === "agenda" ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/60")}><List size={14}/> Lista</button>
              <button type="button" onClick={() => { setMode("dias"); if (!days.some((d) => d.key === selectedDay)) setSelectedDay(todayKey); }} aria-pressed={mode === "dias"} className={cn("flex min-h-9 items-center gap-2 rounded-md px-3 text-xs font-medium", mode === "dias" ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/60")}><CalendarDays size={14}/> Por dia</button>
            </div>
          </div>

          {mode === "dias" && <>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2" role="group" aria-label="Selecione um dia">
              {days.map(({ date, key }, i) => <button key={key} type="button" onClick={() => setSelectedDay(key)} aria-pressed={selectedDay === key} className={cn("flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-center transition-colors", selectedDay === key ? "border-primary bg-secondary text-foreground" : "border-border bg-card text-muted-foreground hover:bg-secondary/50")}><span className="text-[10px] uppercase">{i === 0 ? "Hoje" : date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}</span><span className="text-base font-semibold tabular-nums">{date.getDate()}</span><span className="text-[10px]">{groups.get(key)?.length ?? 0} evt.</span></button>)}
            </div>
            <div className="flex items-center justify-between gap-2"><Button variant="outline" size="sm" onClick={() => moveDay(-1)} disabled={selectedDay === todayKey}><ChevronLeft className="h-4 w-4"/> Anterior</Button><span className="text-xs text-muted-foreground">Selecione um dia para ver os eventos</span><Button variant="outline" size="sm" onClick={() => moveDay(1)} disabled={selectedDay === days[days.length-1].key}>Próximo <ChevronRight className="h-4 w-4"/></Button></div>
          </>}

          {displayedDays.length === 0 && <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center"><CalendarDays className="mx-auto mb-3 h-7 w-7 text-muted-foreground"/><p className="text-sm font-medium">Nenhum compromisso encontrado no período.</p><p className="mt-1 text-xs text-muted-foreground">Se necessário, atualize sua agenda para conferir novos eventos.</p></div>}
          {displayedDays.map(({ key, date }) => <section key={key} className="space-y-2.5"><div className="flex items-center justify-between gap-2 border-b border-border pb-2"><h3 className="text-sm font-semibold capitalize">{key === todayKey ? `Hoje · ${dateLabel(date)}` : dateLabel(date)}</h3><span className="text-xs text-muted-foreground">{groups.get(key)?.length ?? 0} evento(s)</span></div><div className="grid gap-2 md:grid-cols-2">{(groups.get(key) ?? []).map((event) => <EventCard key={event.id} event={event}/>)}</div></section>)}
          {mode === "dias" && (groups.get(selectedDay)?.length ?? 0) === 0 && <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">Nenhum evento neste dia.</div>}
        </div>
      </>}
    </div>
  );
}
