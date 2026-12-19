import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ClerkProvider, SignIn, SignUp, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { esES } from "@clerk/localizations";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Link, Route, Switch, useLocation, Router as WouterRouter } from "wouter";
import {
  getGetReceptionAccessQueryKey,
  useDemoLogin,
} from "@workspace/api-client-react";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Reception from "@/pages/reception";
import { asset } from "@/components/brand";

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(152 49% 24%)",
    colorForeground: "hsl(152 32% 14%)",
    colorMutedForeground: "hsl(150 10% 36%)",
    colorDanger: "hsl(8 62% 45%)",
    colorBackground: "hsl(60 30% 98%)",
    colorInput: "hsl(60 24% 96%)",
    colorInputForeground: "hsl(152 32% 14%)",
    colorNeutral: "hsl(152 32% 14%)",
    fontFamily: "'Outfit', sans-serif",
    borderRadius: "0.875rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[hsl(60_30%_98%)] rounded-[1.75rem] w-full max-w-[440px] overflow-hidden border border-[hsl(90_14%_84%)] shadow-[0_40px_80px_-40px_hsl(152_40%_15%/0.45)]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "font-['Fraunces'] text-2xl font-normal text-[hsl(152_49%_24%)]",
    headerSubtitle: "text-[hsl(150_10%_36%)]",
    socialButtonsBlockButtonText: "text-[hsl(152_32%_14%)]",
    formFieldLabel: "text-[hsl(152_32%_14%)]",
    footerActionLink: "text-[hsl(152_49%_24%)] font-medium",
    footerActionText: "text-[hsl(150_10%_36%)]",
    dividerText: "text-[hsl(150_10%_36%)]",
    identityPreviewEditButton: "text-[hsl(152_49%_24%)]",
    formFieldSuccessText: "text-[hsl(152_49%_24%)]",
    alertText: "text-[hsl(152_32%_14%)]",
    logoBox: "justify-center h-14",
    logoImage: "h-14 w-14",
    socialButtonsBlockButton: "border-[hsl(90_14%_80%)] bg-[hsl(60_24%_96%)]",
    formButtonPrimary: "bg-[hsl(152_49%_24%)] text-[hsl(60_30%_97%)] rounded-full",
    formFieldInput: "bg-[hsl(60_24%_96%)] border-[hsl(90_14%_80%)]",
    footerAction: "justify-center",
    dividerLine: "bg-[hsl(90_14%_84%)]",
    alert: "bg-[hsl(38_62%_92%)] border-0",
    otpCodeFieldInput: "border-[hsl(90_14%_80%)]",
    formFieldRow: "gap-3",
    main: "gap-5",
  },
};

function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-[100dvh] bg-background md:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-secondary md:block">
        <img src={asset("meditacion.png")} alt="" className="absolute inset-0 h-full w-full object-cover mix-blend-multiply" />
        <p className="absolute bottom-10 left-10 font-display text-4xl font-light italic text-primary">el arte de volver a ti</p>
      </div>
      <div className="flex flex-col items-center justify-center gap-6 px-4 py-10">
        {children}
        <p className="max-w-sm text-center text-xs text-muted-foreground">Acceso reservado al equipo de recepción. Registrarse no concede acceso automáticamente.</p>
        <Link href="/" className="text-sm text-primary underline-offset-4 hover:underline" data-testid="link-back-home">Volver a la web</Link>
      </div>
    </div>
  );
}

function DemoSignInBox() {
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const demoLogin = useDemoLogin();
  const [email, setEmail] = useState("recepcion.demo@example.com");
  const [password, setPassword] = useState("AltheaDemo2026!");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    demoLogin.mutate(
      { data: { email: email.trim(), password } },
      {
        onSuccess: async () => {
          await qc.invalidateQueries({ queryKey: getGetReceptionAccessQueryKey() });
          setLocation("/recepcion");
        },
        onError: () => {
          setError("Usuario o contraseña de demostración incorrectos.");
        },
      },
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-[440px] rounded-[1.5rem] border border-primary/15 bg-secondary/50 p-5 text-left"
      data-testid="card-demo-access"
    >
      <p className="text-sm font-medium text-primary">Acceso de demostración con datos ficticios</p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Utiliza este formulario para probar el panel sin datos personales ni correos reales:
      </p>
      <div className="mt-3 space-y-2.5">
        <div className="grid gap-2.5 sm:grid-cols-[1.4fr_1fr]">
          <div>
            <label htmlFor="demo-email" className="block text-xs text-foreground/80">Usuario demo</label>
            <input
              id="demo-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
              data-testid="input-demo-email"
            />
          </div>
          <div>
            <label htmlFor="demo-password" className="block text-xs text-foreground/80">Contraseña demo</label>
            <input
              id="demo-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
              data-testid="input-demo-password"
            />
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Credenciales: <span className="font-mono text-foreground">recepcion.demo@example.com</span> · <span className="font-mono text-foreground">AltheaDemo2026!</span>
        </p>
        {error && <p className="text-xs text-destructive" data-testid="text-demo-error">{error}</p>}
        <button
          type="submit"
          disabled={demoLogin.isPending}
          className="w-full rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          data-testid="button-demo-login"
        >
          {demoLogin.isPending ? "Accediendo..." : "Entrar con cuenta de demostración"}
        </button>
      </div>
    </form>
  );
}

function SignInPage() {
  return (
    <AuthLayout>
      <DemoSignInBox />
      <div className="flex w-full max-w-[440px] items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        <span>o acceso personal del equipo</span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} fallbackRedirectUrl={`${basePath}/recepcion`} />
    </AuthLayout>
  );
}

function SignUpPage() {
  return (
    <AuthLayout>
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} fallbackRedirectUrl={`${basePath}/recepcion`} />
    </AuthLayout>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        ...esES,
        signIn: { ...esES.signIn, start: { ...esES.signIn?.start, title: "Bienvenida de nuevo", subtitle: "Accede a la recepción de Althea" } },
        signUp: { ...esES.signUp, start: { ...esES.signUp?.start, title: "Crear cuenta", subtitle: "El acceso a recepción lo autoriza la consulta" } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <RoutedErrorBoundary>
            <Switch>
              <Route path="/" component={Home} />
              <Route path="/recepcion" component={Reception} />
              <Route path="/sign-in/*?" component={SignInPage} />
              <Route path="/sign-up/*?" component={SignUpPage} />
              <Route component={NotFound} />
            </Switch>
          </RoutedErrorBoundary>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
