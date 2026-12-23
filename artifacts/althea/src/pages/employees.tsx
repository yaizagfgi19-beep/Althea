import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListEmployeesQueryKey,
  useAddEmployee,
  useListEmployees,
  useRemoveEmployee,
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export function EmployeesPanel() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const employees = useListEmployees({ query: { queryKey: getListEmployeesQueryKey(), refetchOnMount: "always" } });
  const add = useAddEmployee();
  const remove = useRemoveEmployee();
  const [email, setEmail] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: getListEmployeesQueryKey() });

  const invite = (e: FormEvent) => {
    e.preventDefault();
    add.mutate(
      { data: { email: email.trim() } },
      {
        onSuccess: (result) => {
          setEmail("");
          refresh();
          toast({
            title: result.invitationSent ? "Invitación enviada" : "Correo autorizado",
            description: result.invitationSent ? undefined : "No se pudo enviar la invitación. Pide a la persona que se registre con este correo.",
          });
        },
        onError: (error) => toast({
          title: error.status === 409 ? "Ese correo ya está autorizado" : "No se pudo autorizar ese correo",
          variant: "destructive",
        }),
      },
    );
  };

  const revoke = (id: number, address: string) => {
    if (!window.confirm(`¿Retirar el acceso a ${address}?`)) return;
    remove.mutate(
      { id },
      {
        onSuccess: () => { refresh(); toast({ title: "Acceso retirado" }); },
        onError: () => toast({ title: "No se pudo retirar el acceso", variant: "destructive" }),
      },
    );
  };

  return (
    <main className="mx-auto max-w-3xl px-5 py-10 md:px-8">
      <Link href="/recepcion" className="text-sm text-primary underline-offset-4 hover:underline" data-testid="link-requests">Volver a las solicitudes</Link>
      <h1 className="mt-4 font-display text-4xl font-light text-primary">Gestión de empleados</h1>
      <p className="mt-3 text-sm text-foreground/70">Cada persona entra con su propia cuenta y contraseña. Solo tú ves esta sección.</p>

      <form onSubmit={invite} className="mt-8 flex flex-col gap-3 sm:flex-row">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Correo del empleado" placeholder="Correo del empleado" className="h-11 min-w-0 flex-1 rounded-full border border-input bg-card px-4 text-sm outline-none focus:border-primary" data-testid="input-employee-email" />
        <button type="submit" disabled={add.isPending} className="h-11 rounded-full bg-primary px-6 text-sm text-primary-foreground disabled:opacity-60" data-testid="button-invite">{add.isPending ? "Enviando..." : "Autorizar e invitar"}</button>
      </form>

      <div className="mt-6 overflow-hidden rounded-3xl border border-border/70 bg-card">
        {employees.isLoading && <div className="p-6"><Skeleton className="h-10 w-full" /></div>}
        {employees.isError && <p className="p-8 text-center text-sm text-destructive">No se pudo cargar la lista.</p>}
        {employees.data?.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">Todavía no has autorizado a nadie.</p>}
        <ul className="divide-y divide-border/70">
          {employees.data?.map((person) => (
            <li key={person.id} className="flex flex-wrap items-center justify-between gap-3 p-5" data-testid={`row-employee-${person.id}`}>
              <div className="min-w-0">
                <p className="break-all font-medium">{person.email}</p>
                <p className="text-xs text-muted-foreground">{person.active ? "Ya ha entrado" : "Pendiente de su primer acceso"}</p>
              </div>
              <button onClick={() => revoke(person.id, person.email)} disabled={remove.isPending} className="rounded-full border border-border px-4 py-2 text-sm hover:border-destructive hover:text-destructive" data-testid={`button-revoke-${person.id}`}>Retirar acceso</button>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
