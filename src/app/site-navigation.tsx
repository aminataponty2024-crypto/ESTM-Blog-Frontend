import Link from "next/link";
import { getSession } from "@/lib/session";
import LogoutForm from "./logout-form";

export default async function SiteNavigation() {
  const session = await getSession();
  const memberName = session?.user.display_name ?? null;

  return (
    <nav aria-label="Navigation principale" className="bg-slate-950 text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4">
        <Link href="/" className="font-semibold hover:text-slate-300">
          Accueil
        </Link>
        {memberName ? (
          <>
            <Link href="/compte" className="hover:text-slate-300">
              Mon compte
            </Link>
            <Link href="/sujets/nouveau" className="hover:text-slate-300">
              Créer un sujet
            </Link>
            <LogoutForm />
            <span className="ml-auto text-sm text-slate-300">{memberName}</span>
          </>
        ) : (
          <>
            <Link href="/connexion" className="hover:text-slate-300">
              Connexion
            </Link>
            <Link href="/inscription" className="hover:text-slate-300">
              Inscription
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
