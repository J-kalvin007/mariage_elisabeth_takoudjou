import "server-only";
import { COLORS } from "@/lib/content/brand";
import { coupleNames, formatLongDate, formatTime } from "@/lib/format";
import type { EventSettings } from "@/lib/validation/event";

export type RenderedEmail = { subject: string; html: string; text: string };

const FONT = "'Poppins', Arial, Helvetica, sans-serif";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type Layout = { preheader: string; siteUrl: string; settings: EventSettings; body: string };

/** Table-based layout: renders consistently in Gmail, Outlook, Apple Mail. */
function layout({ preheader, siteUrl, settings, body }: Layout): string {
  const names = escapeHtml(coupleNames(settings));
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${names}</title>
<style>
@font-face{font-family:'Poppins';font-weight:300;src:url('${siteUrl}/fonts/Poppins-Light.woff2') format('woff2');}
@font-face{font-family:'Poppins';font-weight:400;src:url('${siteUrl}/fonts/Poppins-Regular.woff2') format('woff2');}
@font-face{font-family:'Poppins';font-weight:500;src:url('${siteUrl}/fonts/Poppins-Medium.woff2') format('woff2');}
@font-face{font-family:'Poppins';font-weight:600;src:url('${siteUrl}/fonts/Poppins-SemiBold.woff2') format('woff2');}
@media (max-width:620px){.card{padding:32px 22px !important}.names{font-size:30px !important}}
a{color:${COLORS.ceremonie}}
</style>
</head>
<body style="margin:0;padding:0;background:${COLORS.ivoire};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.ivoire};">
<tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;">
<tr><td align="center" style="padding:0 0 24px;">
<img src="${siteUrl}/brand/logo-email.png" width="72" height="72" alt="" style="display:block;border:0;">
</td></tr>
<tr><td class="card" style="background:${COLORS.porcelaine};padding:44px 48px;border:1px solid #E6DDCB;font-family:${FONT};color:${COLORS.nuit};">
${body}
</td></tr>
<tr><td align="center" style="padding:24px 16px 0;font-family:${FONT};font-size:12px;line-height:18px;color:${COLORS.pierre};">
${names} · ${escapeHtml(formatLongDate(settings.date))}<br>
<a href="${siteUrl}" style="color:${COLORS.pierre};">${escapeHtml(siteUrl.replace(/^https?:\/\//, ""))}</a> ·
<a href="${siteUrl}/confidentialite" style="color:${COLORS.pierre};">Confidentialité</a><br>
Vous recevez ce message car votre adresse a été saisie sur le site du mariage.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function overline(text: string): string {
  return `<p style="margin:0 0 14px;font-size:11px;letter-spacing:3px;text-transform:uppercase;font-weight:500;color:${COLORS.laiton};text-align:center;">${escapeHtml(text)}</p>`;
}

function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:8px auto 0;"><tr>
<td style="background:${COLORS.nuit};">
<a href="${href}" style="display:inline-block;padding:15px 30px;font-family:${FONT};font-size:14px;font-weight:500;letter-spacing:1px;color:${COLORS.ivoire};text-decoration:none;">${escapeHtml(label)}</a>
</td></tr></table>`;
}

function eventBlock(s: EventSettings): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0;background:${COLORS.nuit};">
<tr><td style="padding:24px 20px;text-align:center;font-family:${FONT};color:${COLORS.ivoire};">
<p style="margin:0;font-size:18px;font-weight:300;letter-spacing:.5px;">${escapeHtml(capitalize(formatLongDate(s.date)))}</p>
<p style="margin:4px 0 14px;font-size:15px;font-weight:500;color:${COLORS.champagne};">${escapeHtml(formatTime(s.time))}</p>
<p style="margin:0;font-size:14px;font-weight:500;">${escapeHtml(s.venueName)}</p>
<p style="margin:4px 0 0;font-size:13px;font-weight:300;line-height:20px;">${escapeHtml(s.venueDirections)}<br>${escapeHtml(s.venueCity)}</p>
</td></tr></table>`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function greeting(name: string | null | undefined): string {
  return name ? `Bonjour ${escapeHtml(name)},` : "Bonjour,";
}

export function invitationEmail(args: {
  settings: EventSettings;
  siteUrl: string;
  rsvpUrl: string;
  name?: string | null;
}): RenderedEmail {
  const { settings: s, siteUrl, rsvpUrl, name } = args;
  const names = coupleNames(s);
  const body = `
${overline(s.ceremonyTitle)}
<p class="names" style="margin:0;text-align:center;font-size:36px;line-height:44px;font-weight:300;color:${COLORS.nuit};">${escapeHtml(names)}</p>
<p style="margin:26px 0 0;font-size:15px;line-height:25px;">${greeting(name)}</p>
<p style="margin:12px 0 0;font-size:15px;line-height:25px;">Les familles ${escapeHtml(s.groomLastName.toUpperCase())} et ${escapeHtml(s.brideLastName.toUpperCase())} ${escapeHtml(s.invitationLine)}. Vous trouverez l'invitation officielle en pièce jointe (PDF).</p>
${eventBlock(s)}
<p style="margin:0 0 6px;font-size:15px;line-height:25px;text-align:center;">Pour nous indiquer si vous serez présent·e, utilisez votre lien personnel&nbsp;:</p>
${button(rsvpUrl, "Répondre à l'invitation")}
<p style="margin:18px 0 0;font-size:12px;line-height:19px;color:${COLORS.pierre};text-align:center;">Ce lien vous est réservé : il permet de confirmer ou de modifier votre réponse. Merci de ne pas le transférer.</p>
<p style="margin:28px 0 0;font-size:15px;line-height:25px;text-align:center;font-style:italic;font-weight:300;">${escapeHtml(s.welcomeMessage)}<br>${escapeHtml(s.blessing)}</p>
<p style="margin:24px 0 0;font-size:13px;text-align:center;"><a href="${siteUrl}" style="color:${COLORS.ceremonie};">Découvrir le site du mariage</a></p>`;
  const text = [
    s.ceremonyTitle.toUpperCase(),
    names,
    "",
    name ? `Bonjour ${name},` : "Bonjour,",
    "",
    `Les familles ${s.groomLastName.toUpperCase()} et ${s.brideLastName.toUpperCase()} ${s.invitationLine}.`,
    "L'invitation officielle est jointe à ce message (PDF).",
    "",
    `${capitalize(formatLongDate(s.date))} à ${formatTime(s.time)}`,
    s.venueName,
    s.venueDirections,
    s.venueCity,
    "",
    "Répondre à l'invitation (lien personnel, ne pas transférer) :",
    rsvpUrl,
    "",
    s.welcomeMessage,
    s.blessing,
    "",
    `Site du mariage : ${siteUrl}`,
  ].join("\n");
  return {
    subject: `Invitation — ${s.ceremonyTitle} de ${names}`,
    html: layout({ preheader: `${capitalize(formatLongDate(s.date))} · ${s.venueName}`, siteUrl, settings: s, body }),
    text,
  };
}

export function rsvpConfirmationEmail(args: {
  settings: EventSettings;
  siteUrl: string;
  rsvpUrl: string;
  status: "attending" | "declined";
  companions: number;
  name?: string | null;
}): RenderedEmail {
  const { settings: s, siteUrl, rsvpUrl, status, companions, name } = args;
  const names = coupleNames(s);
  const attending = status === "attending";
  const total = 1 + companions;
  const summary = attending
    ? `Votre présence est confirmée${companions > 0 ? ` pour ${total} personnes (vous et ${companions} accompagnant${companions > 1 ? "s" : ""})` : ""}.`
    : "Nous avons bien noté que vous ne pourrez pas être présent·e. Merci d'avoir pris le temps de nous répondre.";
  const body = `
${overline(attending ? "Présence confirmée" : "Réponse enregistrée")}
<p class="names" style="margin:0;text-align:center;font-size:30px;line-height:40px;font-weight:300;">${escapeHtml(names)}</p>
<p style="margin:26px 0 0;font-size:15px;line-height:25px;">${greeting(name)}</p>
<p style="margin:12px 0 0;font-size:15px;line-height:25px;">${escapeHtml(summary)}</p>
${attending ? eventBlock(s) : ""}
<p style="margin:${attending ? "0" : "24px"} 0 6px;font-size:14px;line-height:23px;text-align:center;">Vous pouvez modifier votre réponse à tout moment&nbsp;:</p>
${button(rsvpUrl, "Modifier ma réponse")}
<p style="margin:28px 0 0;font-size:15px;line-height:25px;text-align:center;font-style:italic;font-weight:300;">${escapeHtml(s.blessing)}</p>`;
  const text = [
    attending ? "PRÉSENCE CONFIRMÉE" : "RÉPONSE ENREGISTRÉE",
    names,
    "",
    name ? `Bonjour ${name},` : "Bonjour,",
    "",
    summary,
    ...(attending ? ["", `${capitalize(formatLongDate(s.date))} à ${formatTime(s.time)}`, s.venueName, s.venueDirections, s.venueCity] : []),
    "",
    "Modifier ma réponse :",
    rsvpUrl,
    "",
    s.blessing,
    "",
    siteUrl,
  ].join("\n");
  return {
    subject: attending ? `Présence confirmée — ${names}` : `Réponse enregistrée — ${names}`,
    html: layout({ preheader: summary, siteUrl, settings: s, body }),
    text,
  };
}

export function adminNoticeEmail(args: {
  settings: EventSettings;
  siteUrl: string;
  guestEmail: string;
  status: "attending" | "declined";
  companions: number;
}): RenderedEmail {
  const { settings: s, siteUrl, guestEmail, status, companions } = args;
  const line =
    status === "attending"
      ? `${guestEmail} a confirmé sa présence (${1 + companions} personne${companions > 0 ? "s" : ""}).`
      : `${guestEmail} a indiqué ne pas pouvoir être présent·e.`;
  const body = `${overline("Notification administrateur")}
<p style="margin:0;font-size:15px;line-height:25px;">${escapeHtml(line)}</p>
<p style="margin:20px 0 0;font-size:14px;"><a href="${siteUrl}/admin/invites">Ouvrir la liste des invités</a></p>`;
  return {
    subject: `[Mariage] ${status === "attending" ? "Nouvelle présence" : "Nouvelle absence"}`,
    html: layout({ preheader: line, siteUrl, settings: s, body }),
    text: `${line}\n\n${siteUrl}/admin/invites`,
  };
}
