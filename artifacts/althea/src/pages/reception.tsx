import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth, useClerk, useUser } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { Inbox, Lock, LogOut, RotateCcw, Search } from "lucide-react";
import {
  getGetReceptionAccessQueryKey,
  getGetReceptionSummaryQueryKey,
  getListAppointmentTypesQueryKey,
  getListRequestsQueryKey,
  useDemoLogout,
  useGetReceptionAccess,
  useGetReceptionSummary,
  useListAppointmentTypes,
  useListRequests,
  useUpdateRequestStatus,
  type AppointmentRequestStatus,
} from "@workspace/api-client-react";
import { LogoMark, Wordmark } from "@/components/brand";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { EmployeesPanel } from "@/pages/employees";
import { cn } from "@/lib/utils";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
const STATUSES: AppointmentRequestStatus[] = ["Pendiente", "Contactado", "Confirmado"];
const tone: Record<AppointmentRequestStatus, string> = {
  Pendiente: "bg-[hsl(38_62%_84%)] text-[hsl(28_45%_22%)]",
  Contactado: "bg-secondary text-secondary-foreground",
  Confirmado: "bg-primary text-primary-foreground",
};
const fmt = (d: string) =>
  new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

function Shell({ isDemo, children }: { isDemo?: boolean; children: React.ReactNode }) {
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const demoLogout = useDemoLogout();

  const handleExit = async () => {
    if (isDemo) {
      await demoLogout.mutateAsync();
      qc.clear();
      if (!isSignedIn) {
        setLocation("/");
        return;
      }
    }
    if (isSignedIn) {
      await signOut({ redirectUrl: basePath || "/" });
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="border-b border-border/70 bg-card/60 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 md:px-8">
          <Link href="/" className="flex items-center gap-3" data-testid="link-home"><LogoMark className="h-10 w-10" /><Wordmark /></Link>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-muted-foreground sm:inline">Recepción</span>
            {(isSignedIn || isDemo) && (
              <>
                <span className="hidden max-w-[12rem] truncate text-foreground/70 md:inline">
                  {isDemo ? "Sesión demo" : (user?.firstName ?? "Sesión iniciada")}
                </span>
                <button onClick={handleExit} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 hover:border-primary hover:text-primary" data-testid="button-signout">
                  <LogOut className="h-4 w-4" /> Salir
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

function Notice({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto mt-20 max-w-md px-5 text-center animate-in fade-in slide-in-from-bottom-2 duration-500">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-secondary text-primary"><Lock className="h-6 w-6" /></span>
      <h1 className="mt-6 font-display text-3xl text-primary">{title}</h1>
      <p className="mt-3 text-foreground/70">{text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}

export default function Reception({ section = "requests" }: { section?: "requests" | "employees" }) {
  const { isLoaded, isSignedIn } = useAuth();
  const access = useGetReceptionAccess({
    query: {
      queryKey: getGetReceptionAccessQueryKey(),
      enabled: isLoaded,
      refetchOnMount: "always",
    },
  });
  const previousAuth = useRef({ isLoaded: false, isSignedIn: false });

  useEffect(() => {
    const previous = previousAuth.current;
    previousAuth.current = { isLoaded, isSignedIn: Boolean(isSignedIn) };
    if (isLoaded && previous.isLoaded && previous.isSignedIn !== Boolean(isSignedIn)) {
      void access.refetch();
    }
  }, [access.refetch, isLoaded, isSignedIn]);

  const isDemo = Boolean(access.data?.allowed && access.data?.isDemo);

  let body: React.ReactNode;
  if (!isLoaded || access.isLoading || (isSignedIn && access.isFetching)) {
    body = <div className="mx-auto max-w-6xl space-y-4 px-5 py-12 md:px-8"><Skeleton className="h-10 w-64" /><Skeleton className="h-28 w-full" /><Skeleton className="h-64 w-full" /></div>;
  } else if (access.isError) {
    body = (
      <Notice title="No hemos podido comprobar tu acceso" text="Puede ser un problema momentáneo de conexión.">
        <button onClick={() => access.refetch()} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm text-primary-foreground" data-testid="button-retry-access"><RotateCcw className="h-4 w-4" />Reintentar</button>
      </Notice>
    );
  } else if (access.data?.allowed && section === "employees") {
    body = access.data.isAdmin ? <EmployeesPanel /> : (
      <Notice title="Solo para la administradora" text="Tu cuenta no puede gestionar empleados.">
        <Link href="/recepcion" className="rounded-full border border-border px-6 py-3 text-sm">Volver a las solicitudes</Link>
      </Notice>
    );
  } else if (access.data?.allowed) {
    body = <Dashboard isAdmin={Boolean(access.data.isAdmin)} />;
  } else if (!isSignedIn) {
    body = (
      <Notice title="Área privada" text="La recepción es solo para el equipo autorizado. Inicia sesión para continuar.">
        <Link href="/sign-in" className="rounded-full bg-primary px-6 py-3 text-sm text-primary-foreground" data-testid="link-signin">Iniciar sesión</Link>
        <Link href="/" className="rounded-full border border-border px-6 py-3 text-sm" data-testid="link-back-home">Volver a la web</Link>
      </Notice>
    );
  } else {
    body = (
      <Notice title="Acceso pendiente de autorización" text="Tu cuenta está activa, pero todavía no tiene permiso para ver la recepción. Crear una cuenta no concede acceso: lo autoriza la consulta.">
        <Link href="/" className="rounded-full border border-border px-6 py-3 text-sm" data-testid="link-back-home">Volver a la web</Link>
      </Notice>
    );
  }
  return <Shell isDemo={isDemo}>{body}</Shell>;
}

function Dashboard({ isAdmin }: { isAdmin: boolean }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const poll = { refetchInterval: 30_000, refetchOnMount: "always" as const };
  const requests = useListRequests({ query: { enabled: true, queryKey: getListRequestsQueryKey(), ...poll } });
  const summary = useGetReceptionSummary({ query: { enabled: true, queryKey: getGetReceptionSummaryQueryKey(), ...poll } });
  const types = useListAppointmentTypes({ query: { queryKey: getListAppointmentTypesQueryKey() } });
  const update = useUpdateRequestStatus();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<AppointmentRequestStatus | "Todas">("Todas");
  const [busyId, setBusyId] = useState<number | null>(null);

  const typeName = useMemo(() => Object.fromEntries((types.data ?? []).map((t) => [t.id, t.name])), [types.data]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (requests.data ?? [])
      .filter((r) => filter === "Todas" || r.status === filter)
      .filter((r) => !s || r.name.toLowerCase().includes(s) || r.contact.toLowerCase().includes(s) || String(r.id).includes(s))
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [requests.data, q, filter]);

  const setStatus = (id: number, status: AppointmentRequestStatus) => {
    setBusyId(id);
    update.mutate(
      { id, data: { status } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListRequestsQueryKey() });
          qc.invalidateQueries({ queryKey: getGetReceptionSummaryQueryKey() });
          toast({ title: `Solicitud #${id}: ${status}` });
        },
        onError: () => toast({ title: "No se pudo actualizar el estado", variant: "destructive" }),
        onSettled: () => setBusyId(null),
      },
    );
  };

  const stats = [
    ["Total", summary.data?.total, "bg-card"],
    ["Pendientes", summary.data?.pending, "bg-[hsl(38_62%_90%)]"],
    ["Contactadas", summary.data?.contacted, "bg-secondary"],
    ["Confirmadas", summary.data?.confirmed, "bg-primary text-primary-foreground"],
  ] as const;

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 md:px-8">
      <p className="text-xs tracking-[0.3em] text-muted-foreground">RECEPCIÓN</p>
      <h1 className="mt-2 font-display text-4xl font-light text-primary">Solicitudes de primera cita</h1>
      {isAdmin && (
        <Link href="/recepcion/empleados" className="mt-4 inline-block rounded-full border border-border px-5 py-2 text-sm text-primary hover:border-primary" data-testid="link-employees">Gestión de empleados</Link>
      )}

      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([label, value, cls]) => (
          <div key={label} className={cn("rounded-2xl border border-border/60 p-5", cls)} data-testid={`stat-${label.toLowerCase()}`}>
            <p className="text-xs opacity-70">{label}</p>
            {summary.isLoading ? <Skeleton className="mt-2 h-9 w-12" /> : <p className="mt-1 font-display text-4xl">{value ?? "–"}</p>}
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <label className="relative w-full md:max-w-xs">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nombre, contacto o ref." className="h-11 w-full rounded-full border border-input bg-card pl-11 pr-4 text-sm outline-none focus:border-primary" data-testid="input-search" />
        </label>
        <div className="flex flex-wrap gap-1 rounded-full bg-muted p-1">
          {(["Todas", ...STATUSES] as const).map((s) => (
            <button key={s} onClick={() => setFilter(s)} className={cn("rounded-full px-4 py-2 text-sm transition-colors", filter === s ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground")} data-testid={`filter-${s}`}>{s}</button>
          ))}
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-3xl border border-border/70 bg-card">
        {requests.isLoading && <div className="space-y-3 p-6">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>}
        {requests.isError && (
          <div className="p-12 text-center">
            <p className="text-foreground/70">No se pudieron cargar las solicitudes.</p>
            <button onClick={() => requests.refetch()} className="mt-4 inline-flex items-center gap-2 rounded-full border px-5 py-2 text-sm text-primary" data-testid="button-retry-requests"><RotateCcw className="h-4 w-4" />Reintentar</button>
          </div>
        )}
        {requests.data && rows.length === 0 && (
          <div className="p-14 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-secondary text-primary"><Inbox className="h-5 w-5" /></span>
            <p className="mt-4 font-display text-xl text-primary">{requests.data.length === 0 ? "Todavía no hay solicitudes" : "Nada coincide con este filtro"}</p>
            <p className="mt-1 text-sm text-muted-foreground">La lista se actualiza sola cada 30 segundos.</p>
          </div>
        )}
        <ul className="divide-y divide-border/70">
          {rows.map((r) => (
            <li key={r.id} className="grid gap-3 p-5 transition-colors hover:bg-muted/40 md:grid-cols-[4rem_1.3fr_1fr_auto] md:items-center" data-testid={`row-request-${r.id}`}>
              <span className="font-display text-lg text-muted-foreground">#{r.id}</span>
              <div className="min-w-0">
                <p className="truncate font-medium">{r.name}</p>
                <p className="truncate text-sm text-muted-foreground">{r.contact}</p>
              </div>
              <div className="text-sm">
                <p>{typeName[r.appointmentTypeId] ?? r.appointmentTypeId}</p>
                <p className="text-xs text-muted-foreground">Recibida {fmt(r.createdAt)}</p>
              </div>
              <div className={cn("flex gap-1 rounded-full bg-muted p-1", busyId === r.id && "opacity-60")}>
                {STATUSES.map((s) => (
                  <button key={s} disabled={busyId === r.id || r.status === s} onClick={() => setStatus(r.id, s)}
                    className={cn("rounded-full px-3 py-1.5 text-xs transition-all", r.status === s ? tone[s] : "text-muted-foreground hover:text-foreground")}
                    data-testid={`button-status-${s}-${r.id}`}>{s}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-6 text-xs text-muted-foreground">Consulta ficticia de demostración. Cambiar el estado no envía mensajes a la persona solicitante.</p>
    </main>
  );
}
