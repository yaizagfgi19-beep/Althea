import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "wouter";
import { ArrowRight, ArrowUpRight, Check, Clock, Leaf, MapPin, RotateCcw, Sprout } from "lucide-react";
import {
  useCreateRequest,
  useListAppointmentTypes,
  type AppointmentType,
} from "@workspace/api-client-react";
import { SiteHeader, LogoMark, asset } from "@/components/brand";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const euro = (n: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(n);

function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn("transition-all duration-[900ms] ease-out", seen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6", className)}
    >
      {children}
    </div>
  );
}

const schema = z.object({
  name: z.string().trim().min(2, "Escribe al menos 2 caracteres").max(100, "Máximo 100 caracteres"),
  contact: z
    .string()
    .trim()
    .min(6, "Indica un email o teléfono válido")
    .max(150, "Máximo 150 caracteres")
    .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || /^[+\d][\d\s().-]{5,}$/.test(v), "Indica un email o teléfono válido"),
  appointmentTypeId: z.string().min(1, "Elige un tipo de sesión"),
  consent: z.boolean().refine((v) => v, "Necesitamos tu consentimiento para poder responderte"),
});
type FormValues = z.infer<typeof schema>;

export default function Home() {
  const types = useListAppointmentTypes();
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const formRef = useRef<{ select: (id: string) => void }>(null);

  const choose = (id: string) => {
    formRef.current?.select(id);
    document.getElementById("solicitud")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-[100dvh] bg-background">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute -left-40 top-20 h-[520px] w-[520px] rounded-full bg-secondary/70 blur-3xl" />
        <div className="absolute right-0 top-0 h-[400px] w-[400px] rounded-full bg-accent/40 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-12 md:grid-cols-[1.1fr_0.9fr] md:px-10 md:pb-28 md:pt-20">
          <div>
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/70 px-4 py-1.5 text-xs tracking-[0.18em] text-primary animate-in fade-in duration-700">
              <Sprout className="h-3.5 w-3.5" /> PRIMER PASO, SIN PRISA
            </p>
            <h1 className="font-display text-[3.2rem] font-light leading-[0.95] tracking-tight text-primary sm:text-7xl lg:text-[6.4rem] animate-in fade-in slide-in-from-bottom-4 duration-1000">
              el arte de<br />
              <em className="font-normal text-[hsl(130_18%_48%)]">volver</em> a ti
            </h1>
            <p className="mt-8 max-w-md text-lg leading-relaxed text-foreground/75 animate-in fade-in duration-1000 delay-300 fill-mode-both">
              Pedir ayuda no es rendirse: es empezar a escucharte. En Althea preparamos un espacio tranquilo para que des ese primer paso a tu ritmo.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4 animate-in fade-in duration-1000 delay-500 fill-mode-both">
              <a href="#solicitud" className="group inline-flex items-center gap-3 rounded-full bg-primary px-7 py-4 text-primary-foreground shadow-[0_18px_40px_-18px_hsl(152_49%_24%/0.7)] transition-transform hover:-translate-y-0.5" data-testid="button-hero-cta">
                Solicitar primera cita <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
              <a href="#sesiones" className="rounded-full px-5 py-4 text-primary underline-offset-4 hover:underline" data-testid="button-hero-sesiones">
                Ver sesiones y precios
              </a>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md md:max-w-none">
            <div className="absolute inset-6 rounded-[48%_52%_44%_56%/56%_44%_56%_44%] bg-secondary" />
            <img src={asset("meditacion.jpg")} alt="Ilustración en acuarela de una mujer meditando entre plantas" className="relative w-full mix-blend-multiply animate-in fade-in zoom-in-95 duration-1000" data-testid="img-hero" />
            <Leaf className="sway absolute -left-2 bottom-16 h-10 w-10 text-[hsl(130_18%_55%)]" />
          </div>
        </div>
      </section>

      {/* ENFOQUE */}
      <section id="enfoque" className="scroll-mt-20 bg-primary text-primary-foreground">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-28">
          <Reveal>
            <p className="text-xs tracking-[0.3em] text-primary-foreground/60">NUESTRO ENFOQUE</p>
            <h2 className="mt-5 max-w-4xl font-display text-4xl font-light leading-tight md:text-6xl">
              No vienes a que te arreglen. Vienes a <em className="text-[hsl(38_62%_78%)]">entenderte</em>.
            </h2>
          </Reveal>
          <div className="mt-16 grid gap-px overflow-hidden rounded-3xl bg-primary-foreground/15 md:grid-cols-4">
            {[
              ["01", "Escucha", "Antes de cualquier técnica, una conversación sin juicio."],
              ["02", "Comprensión", "Poner nombre a lo que pasa para que pese un poco menos."],
              ["03", "Compasión", "Tratarte con la amabilidad que ofrecerías a quien quieres."],
              ["04", "Cambio", "Pasos pequeños y reales, pensados para tu vida."],
            ].map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 120} className="bg-primary p-8">
                <span className="font-display text-sm text-primary-foreground/50">{n}</span>
                <h3 className="mt-6 font-display text-2xl">{t}</h3>
                <p className="mt-3 text-sm leading-relaxed text-primary-foreground/70">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ESPACIO */}
      <section id="espacio" className="scroll-mt-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:px-10 md:py-32">
          <Reveal className="relative">
            <img src={asset("consulta.jpg")} alt="Consulta cálida con sofá, plantas y luz de tarde" className="aspect-[4/5] w-full rounded-[2rem] object-cover shadow-[0_40px_80px_-40px_hsl(152_40%_15%/0.6)]" data-testid="img-consulta" />
            <div className="absolute -bottom-6 -right-2 rounded-2xl bg-card px-6 py-4 shadow-lg md:-right-8">
              <p className="font-display text-lg italic text-primary">“Las personas no son problemas,</p>
              <p className="font-display text-lg italic text-primary">son historias.”</p>
            </div>
          </Reveal>
          <Reveal delay={150}>
            <p className="text-xs tracking-[0.3em] text-muted-foreground">EL ESPACIO</p>
            <h2 className="mt-4 font-display text-4xl font-light leading-tight text-primary md:text-5xl">
              Luz suave, una taza caliente y tiempo para ti.
            </h2>
            <p className="mt-6 leading-relaxed text-foreground/75">
              Imaginamos la consulta como una sala de estar: un sillón donde dejar el abrigo y las prisas, plantas que respiran contigo y nada que te haga sentir en una sala de espera.
            </p>
            <ul className="mt-8 space-y-4">
              {["Sesiones presenciales o en línea, según el tipo que elijas", "Primer contacto sin compromiso por tu parte", "Tus datos se usan solo para responderte"].map((t) => (
                <li key={t} className="flex gap-3 text-foreground/80">
                  <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-secondary text-primary"><Check className="h-3 w-3" /></span>
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* SESIONES */}
      <section id="sesiones" className="scroll-mt-20 bg-[hsl(80_20%_92%)]">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-28">
          <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs tracking-[0.3em] text-muted-foreground">SESIONES</p>
              <h2 className="mt-4 font-display text-4xl font-light text-primary md:text-5xl">Elige por dónde empezar</h2>
            </div>
            <p className="max-w-sm text-sm text-muted-foreground">Precios ilustrativos de una consulta ficticia. Al elegir una sesión pasarás al formulario con ella ya seleccionada.</p>
          </Reveal>

          <div className="mt-12 divide-y divide-primary/15 border-y border-primary/15">
            {types.isLoading &&
              [0, 1, 2].map((i) => (
                <div key={i} className="grid gap-4 py-8 md:grid-cols-[1fr_2fr_auto]">
                  <Skeleton className="h-8 w-48 bg-primary/10" />
                  <Skeleton className="h-12 w-full bg-primary/10" />
                  <Skeleton className="h-10 w-32 bg-primary/10" />
                </div>
              ))}
            {types.isError && (
              <div className="py-12 text-center">
                <p className="text-foreground/75">No hemos podido cargar las sesiones.</p>
                <button onClick={() => types.refetch()} className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/30 px-5 py-2 text-sm text-primary" data-testid="button-retry-types">
                  <RotateCcw className="h-4 w-4" /> Reintentar
                </button>
              </div>
            )}
            {types.data?.length === 0 && <p className="py-12 text-center text-muted-foreground">Aún no hay sesiones publicadas.</p>}
            {types.data?.map((t, i) => (
              <Reveal key={t.id} delay={i * 80}>
                <div className="group grid items-center gap-5 py-9 transition-colors md:grid-cols-[1.1fr_1.6fr_auto] md:gap-10" data-testid={`card-type-${t.id}`}>
                  <div>
                    <h3 className="font-display text-3xl text-primary">{t.name}</h3>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 rounded-full bg-background px-3 py-1"><Clock className="h-3 w-3" />{t.duration} min</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-background px-3 py-1"><MapPin className="h-3 w-3" />{t.modality}</span>
                    </div>
                  </div>
                  <p className="leading-relaxed text-foreground/75">{t.description}</p>
                  <div className="flex items-center gap-6 md:flex-col md:items-end md:gap-3">
                    <span className="font-display text-3xl text-foreground" data-testid={`text-price-${t.id}`}>{euro(t.price)}</span>
                    <button onClick={() => choose(t.id)} className="inline-flex items-center gap-2 rounded-full border border-primary px-5 py-2.5 text-sm text-primary transition-colors hover:bg-primary hover:text-primary-foreground" data-testid={`button-choose-${t.id}`}>
                      Solicitar esta <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PROCESO */}
      <section id="proceso" className="scroll-mt-20">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 md:grid-cols-[0.8fr_1.2fr] md:px-10 md:py-28">
          <Reveal>
            <p className="text-xs tracking-[0.3em] text-muted-foreground">CÓMO EMPEZAR</p>
            <h2 className="mt-4 font-display text-4xl font-light leading-tight text-primary md:text-5xl">Sin formularios eternos. Sin preguntas difíciles todavía.</h2>
          </Reveal>
          <ol className="relative space-y-12 border-l border-primary/20 pl-10">
            {[
              ["Envías una solicitud", "Solo tu nombre, una forma de contacto y el tipo de sesión. Nada sobre lo que te ocurre: eso lo hablaremos con calma."],
              ["Recepción la revisa", "Una persona del equipo lee tu solicitud. No enviamos mensajes automáticos."],
              ["Te contactamos para concretar", "Acordamos día y hora contigo. Hasta entonces, tu solicitud no es una cita confirmada."],
            ].map(([t, d], i) => (
              <Reveal key={t} delay={i * 140}>
                <li className="relative">
                  <span className="absolute -left-[3.2rem] grid h-6 w-6 place-items-center rounded-full bg-primary font-display text-xs text-primary-foreground">{i + 1}</span>
                  <h3 className="font-display text-2xl text-primary">{t}</h3>
                  <p className="mt-2 max-w-lg text-foreground/75">{d}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* SOLICITUD */}
      <section id="solicitud" className="scroll-mt-16 px-3 pb-20 md:px-10">
        <div className="mx-auto grid max-w-7xl overflow-hidden rounded-[2.5rem] bg-primary text-primary-foreground md:grid-cols-[0.85fr_1.15fr]">
          <div className="relative hidden md:block">
            <img src={asset("consulta.jpg")} alt="" className="h-full w-full object-cover opacity-70" />
            <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/30 to-transparent" />
            <p className="absolute bottom-10 left-10 right-10 font-display text-3xl font-light italic leading-snug">Dar el primer paso ya es empezar a volver.</p>
          </div>
          <div className="p-7 sm:p-10 md:p-14">
            <RequestForm ref={formRef} types={types.data ?? []} loading={types.isLoading} onPrivacy={() => setPrivacyOpen(true)} />
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border/70 bg-[hsl(80_20%_92%)]">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[auto_1fr_auto] md:items-center md:px-10">
          <img src={asset("logo-althea.png")} alt="Althea Psicología, el arte de volver a ti" className="h-32 w-auto rounded-2xl mix-blend-multiply" data-testid="img-logo-footer" />
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>Althea Psicología es una consulta ficticia creada como demostración. Los precios son ilustrativos.</p>
            <p>Esta web no ofrece atención de urgencia. Si estás en peligro, llama al 112. Línea de atención a la conducta suicida: 024.</p>
          </div>
          <div className="flex flex-col gap-2 text-sm md:items-end">
            <button onClick={() => setPrivacyOpen(true)} className="text-primary underline-offset-4 hover:underline" data-testid="button-privacy-footer">Privacidad</button>
            <Link href="/recepcion" className="text-muted-foreground hover:text-primary" data-testid="link-recepcion-footer">Recepción (equipo)</Link>
          </div>
        </div>
      </footer>

      <Dialog open={privacyOpen} onOpenChange={setPrivacyOpen}>
        <DialogContent className="max-w-lg rounded-3xl bg-card">
          <DialogHeader>
            <div className="flex items-center gap-3"><LogoMark className="h-10 w-10" /><DialogTitle className="font-display text-2xl font-normal text-primary">Tu privacidad</DialogTitle></div>
            <DialogDescription className="text-foreground/70">Información básica sobre los datos de la solicitud.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm leading-relaxed text-foreground/80">
            <p><strong className="text-primary">Qué recogemos:</strong> tu nombre, un email o teléfono y el tipo de sesión elegido. No pedimos ni guardamos información clínica en este formulario.</p>
            <p><strong className="text-primary">Para qué:</strong> únicamente para que recepción pueda contactarte y concretar una primera cita.</p>
            <p><strong className="text-primary">Quién lo ve:</strong> solo personal autorizado de recepción.</p>
            <p><strong className="text-primary">Lo que no hacemos:</strong> no enviamos mensajes automáticos, no cobramos nada online y no compartimos tus datos con terceros.</p>
            <p className="text-xs text-muted-foreground">Consulta ficticia de demostración.</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const RequestForm = forwardRef<
  { select: (id: string) => void },
  { types: AppointmentType[]; loading: boolean; onPrivacy: () => void }
>(function RequestForm({ types, loading, onPrivacy }, ref) {
  const create = useCreateRequest();
  const [receipt, setReceipt] = useState<{ id: number; typeName: string } | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", contact: "", appointmentTypeId: "", consent: false },
  });

  useImperativeHandle(ref, () => ({
    select: (id: string) => {
      setReceipt(null);
      form.setValue("appointmentTypeId", id, { shouldValidate: true });
    },
  }));

  const onSubmit = (v: FormValues) => {
    create.mutate(
      { data: { name: v.name.trim(), contact: v.contact.trim(), appointmentTypeId: v.appointmentTypeId, consent: v.consent } },
      {
        onSuccess: (r) => {
          setReceipt({ id: r.id, typeName: types.find((t) => t.id === v.appointmentTypeId)?.name ?? "" });
          form.reset();
        },
      },
    );
  };

  if (receipt) {
    return (
      <div className="animate-in fade-in zoom-in-95 duration-500" data-testid="status-request-success">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-primary-foreground/15"><Check className="h-6 w-6" /></span>
        <h2 className="mt-6 font-display text-4xl font-light">Hemos recibido tu solicitud</h2>
        <p className="mt-4 text-primary-foreground/80">
          Esto es una <strong>solicitud</strong>, no una cita confirmada. Recepción la revisará y una persona te contactará para concretar día y hora.
        </p>
        <div className="mt-8 rounded-2xl border border-primary-foreground/20 p-5">
          <p className="text-xs tracking-[0.25em] text-primary-foreground/60">REFERENCIA</p>
          <p className="mt-1 font-display text-4xl" data-testid="text-reference">#{receipt.id}</p>
          {receipt.typeName && <p className="mt-2 text-sm text-primary-foreground/70">{receipt.typeName} · estado: Pendiente</p>}
        </div>
        <p className="mt-6 text-sm text-primary-foreground/70">No recibirás ningún email ni mensaje automático. Guarda esta referencia por si la necesitas.</p>
        <button onClick={() => setReceipt(null)} className="mt-8 text-sm underline underline-offset-4" data-testid="button-new-request">Enviar otra solicitud</button>
      </div>
    );
  }

  const field = "h-12 rounded-xl border-primary-foreground/25 bg-primary-foreground/10 text-primary-foreground placeholder:text-primary-foreground/45 focus-visible:ring-primary-foreground/40";

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <div>
          <p className="text-xs tracking-[0.3em] text-primary-foreground/60">SOLICITUD DE PRIMERA CITA</p>
          <h2 className="mt-3 font-display text-4xl font-light">Cuéntanos solo lo justo</h2>
          <p className="mt-2 text-sm text-primary-foreground/70">No necesitas explicar qué te pasa. Eso, en consulta.</p>
        </div>
        <FormField control={form.control} name="name" render={({ field: f }) => (
          <FormItem>
            <FormLabel className="text-primary-foreground/85">Nombre</FormLabel>
            <FormControl><Input {...f} autoComplete="name" placeholder="Cómo quieres que te llamemos" className={field} data-testid="input-name" /></FormControl>
            <FormMessage className="text-[hsl(38_80%_78%)]" />
          </FormItem>
        )} />
        <FormField control={form.control} name="contact" render={({ field: f }) => (
          <FormItem>
            <FormLabel className="text-primary-foreground/85">Email o teléfono</FormLabel>
            <FormControl><Input {...f} placeholder="tu@correo.es o 600 000 000" className={field} data-testid="input-contact" /></FormControl>
            <FormMessage className="text-[hsl(38_80%_78%)]" />
          </FormItem>
        )} />
        <FormField control={form.control} name="appointmentTypeId" render={({ field: f }) => (
          <FormItem>
            <FormLabel className="text-primary-foreground/85">Tipo de sesión</FormLabel>
            <div className="grid gap-2 sm:grid-cols-2">
              {loading && [0, 1].map((i) => <Skeleton key={i} className="h-16 rounded-xl bg-primary-foreground/10" />)}
              {types.map((t) => {
                const on = f.value === t.id;
                return (
                  <button type="button" key={t.id} onClick={() => f.onChange(t.id)} aria-pressed={on}
                    className={cn("rounded-xl border px-4 py-3 text-left transition-all", on ? "border-primary-foreground bg-primary-foreground text-primary" : "border-primary-foreground/25 hover:border-primary-foreground/60")}
                    data-testid={`option-type-${t.id}`}>
                    <span className="block text-sm font-medium">{t.name}</span>
                    <span className={cn("text-xs", on ? "text-primary/70" : "text-primary-foreground/60")}>{t.duration} min · {euro(t.price)}</span>
                  </button>
                );
              })}
            </div>
            <FormMessage className="text-[hsl(38_80%_78%)]" />
          </FormItem>
        )} />
        <FormField control={form.control} name="consent" render={({ field: f }) => (
          <FormItem>
            <div className="flex items-start gap-3">
              <FormControl>
                <Checkbox checked={f.value} onCheckedChange={(c) => f.onChange(c === true)} className="mt-0.5 border-primary-foreground/60 data-[state=checked]:bg-primary-foreground data-[state=checked]:text-primary" data-testid="checkbox-consent" />
              </FormControl>
              <FormLabel className="text-sm font-normal leading-relaxed text-primary-foreground/80">
                Acepto que Althea use estos datos solo para contactarme sobre esta solicitud.{" "}
                <button type="button" onClick={onPrivacy} className="underline underline-offset-2" data-testid="button-privacy-form">Leer privacidad</button>
              </FormLabel>
            </div>
            <FormMessage className="text-[hsl(38_80%_78%)]" />
          </FormItem>
        )} />
        {create.isError && (
          <p className="rounded-xl bg-[hsl(8_62%_45%/0.25)] px-4 py-3 text-sm" data-testid="status-request-error">No hemos podido enviar la solicitud. Revisa los datos e inténtalo de nuevo.</p>
        )}
        <button type="submit" disabled={create.isPending} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[hsl(38_62%_84%)] px-7 py-4 font-medium text-[hsl(28_45%_18%)] transition-transform hover:-translate-y-0.5 disabled:opacity-60 sm:w-auto" data-testid="button-submit-request">
          {create.isPending ? "Enviando..." : "Enviar solicitud"} <ArrowRight className="h-4 w-4" />
        </button>
        <p className="text-xs text-primary-foreground/55">Enviar no confirma la cita ni implica ningún pago.</p>
      </form>
    </Form>
  );
});
