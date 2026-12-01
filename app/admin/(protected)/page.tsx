import Link from "next/link";
import { AdminTitle, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth/session";
import { getEventSettings } from "@/lib/server/content";
import { posterStatus } from "@/lib/server/poster-status";
import { getDashboardStats } from "@/lib/server/stats";

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="surface p-5">
      <p className="text-sm text-pierre">{label}</p>
      <p className="mt-2 text-4xl font-light tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-pierre">{hint}</p>}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="surtitre mb-3">{title}</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>
    </section>
  );
}

export default async function DashboardPage() {
  await requireAdmin();
  const [stats, settings] = await Promise.all([getDashboardStats(), getEventSettings()]);
  const poster = await posterStatus(settings);
  const peak = Math.max(1, ...stats.timeline.map((t) => t.attending + t.declined));

  return (
    <>
      <AdminTitle title="Tableau de bord" />

      {poster !== "up_to_date" && (
        <p role="alert" className="mb-8 border border-erreur bg-porcelaine p-4 text-sm text-erreur">
          {poster === "missing"
            ? "Le PDF de l’invitation n’a pas encore été généré : les envois échoueront. Lancez `npm run poster:render`."
            : "Les informations ont changé depuis le dernier rendu : le PDF envoyé est obsolète. Lancez `npm run poster:render` puis redéployez."}
        </p>
      )}

      <Group title="Réponses (confirmations réelles)">
        <Stat label="Présents" value={stats.attending} hint="réponses « je serai là »" />
        <Stat label="Participants confirmés" value={stats.totalAttendees} hint="accompagnants inclus" />
        <Stat label="Absents" value={stats.declined} />
        <Stat label="Sans réponse" value={stats.noAnswer} />
      </Group>

      <Group title="Invitations">
        <Stat label="Adresses enregistrées" value={stats.guests} />
        <Stat label="Demandes d’invitation" value={stats.invitationRequests} hint="une même adresse peut demander plusieurs fois" />
        <Stat label="Invités ayant reçu l’invitation" value={stats.guestsWithInvitationSent} hint="acceptée par le serveur d’envoi" />
        <Stat label="Téléchargements" value={stats.downloads} hint="ne valent pas confirmation" />
      </Group>

      <Group title="Emails">
        <Stat label="Emails acceptés" value={stats.emailsSent} />
        <Stat label="Emails en échec" value={stats.emailsFailed} />
        <Stat label="Places attribuées" value={stats.seatsTaken} />
        <Stat label="Places au total" value={stats.seatsTotal} />
      </Group>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Évolution des réponses">
          {stats.timeline.length === 0 ? (
            <p className="text-sm text-pierre">Aucune réponse pour le moment.</p>
          ) : (
            <>
              <ul className="space-y-2">
                {stats.timeline.map((t) => (
                  <li key={t.day} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-sm">
                    <span className="tabular-nums text-pierre">{t.day.split("-").reverse().slice(0, 2).join("/")}</span>
                    <span className="flex h-3 gap-px" aria-hidden>
                      <span className="bg-ceremonie" style={{ width: `${(t.attending / peak) * 100}%` }} />
                      <span className="bg-champagne" style={{ width: `${(t.declined / peak) * 100}%` }} />
                    </span>
                    <span className="tabular-nums">
                      {t.attending} oui · {t.declined} non
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-pierre">Bleu : présents · Champagne : absents (par date de première réponse).</p>
            </>
          )}
        </Panel>
        <Panel title="Répartition par table">
          {stats.tables.length === 0 ? (
            <p className="text-sm text-pierre">
              Aucune table. <Link href="/admin/tables" className="link">Configurer la salle</Link>
            </p>
          ) : (
            <ul className="space-y-2">
              {stats.tables.map((t) => (
                <li key={t.label} className="grid grid-cols-[6rem_1fr_3.5rem] items-center gap-3 text-sm">
                  <span className="truncate">{t.label}</span>
                  <span className="h-2 bg-ligne" aria-hidden>
                    <span className="block h-full bg-ceremonie" style={{ width: `${(t.taken / t.capacity) * 100}%` }} />
                  </span>
                  <span className="text-right tabular-nums">
                    {t.taken}/{t.capacity}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Affiche officielle" className="mt-5">
        <div className="flex flex-wrap gap-3">
          <a className="btn btn-secondary" href="/api/admin/affiche?f=feed">Image WhatsApp (4:5)</a>
          <a className="btn btn-secondary" href="/api/admin/affiche?f=story">Image statut (9:16)</a>
          <a className="btn btn-secondary" href="/api/admin/affiche?f=pdf">PDF</a>
          <a className="btn btn-secondary" href="/api/admin/affiche?f=print">Haute définition</a>
          <Link className="btn btn-secondary" href="/affiche" target="_blank">Aperçu</Link>
        </div>
      </Panel>
    </>
  );
}
