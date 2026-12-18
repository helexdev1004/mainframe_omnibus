// The HTML version of the platform's emails, sent beside the plain text.
//
// Email clients ignore stylesheets and most modern CSS, so this is built the
// old, sturdy way: nested tables and inline styles, system fonts, no SVG.
// The look follows the site: a dark header with the Hello! Omnibus logo set
// in type (so it shows even when images are blocked), a strip of the hero's
// gold ribbons (public/email/ribbon.jpg, decoration only), the subject as a
// serif headline, and every link turned into a yellow button.
//
// The content is the plain text's own paragraphs, so the two versions always
// say the same thing:
// · a paragraph ending in a web address becomes its text and a button;
// · a paragraph of "Label: value" lines becomes a small table of facts.

const INK = "#141414";
const SUN = "#ffe500";
const STONE = "#5e5d57";
const CREAM = "#f5f3ec";
const SANS = "Helvetica, Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

export type EmailParts = {
  lang: string;
  subject: string;
  /** "Hello Anna," – absent in the team's emails */
  greeting?: string;
  paragraphs: string[];
  signature: string;
  /** the label of the button made from a paragraph's web address */
  button?: string;
  /** "If the button does not work, copy this link…" */
  copyLink: string;
  /** a line under the card, e.g. the site's tagline */
  tagline: string;
  /** the site's address, for the footer link and the ribbon image */
  siteUrl: string;
};

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const URL_AT_END = /^([\s\S]*?)[\s:]*(https?:\/\/\S+)\s*$/;
const URL = /(https?:\/\/[^\s<]+)/g;
const FACT = /^([^:\n]{1,40}):\s+(.+)$/;

/** Text with its web addresses as links. */
const linked = (text: string) =>
  escape(text).replace(URL, (url) => `<a href="${url}" style="color:${INK};text-decoration:underline;">${url}</a>`);

const paragraph = (html: string) =>
  `<p style="margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:1.6;color:#3a3a36;">${html}</p>`;

function button(label: string, url: string, copyLink: string) {
  const href = escape(url);
  return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 10px;">
  <tr><td bgcolor="${SUN}" style="border-radius:999px;background:${SUN};">
    <a href="${href}" style="display:inline-block;padding:15px 30px;font-family:${SANS};font-size:16px;font-weight:bold;line-height:1;color:${INK};text-decoration:none;border-radius:999px;">${escape(label)}&nbsp;&rarr;</a>
  </td></tr>
</table>
<p style="margin:0 0 22px;font-family:${SANS};font-size:12px;line-height:1.5;color:#8a8674;">${escape(copyLink)}<br><a href="${href}" style="color:#8a8674;word-break:break-all;">${href}</a></p>`;
}

/**
 * Lines such as "Questions: 3" as a small table of facts on a cream panel. A
 * first line that is not a fact is the table's heading (the weekly email's
 * "January 2027" above that month's waves).
 */
function facts(lines: string[]) {
  const rows = lines
    .map((line, index) => {
      const fact = FACT.exec(line);
      if (!fact && index === 0) {
        return `<tr><td colspan="2" style="padding:6px 0 4px;font-family:${SANS};font-size:12px;font-weight:bold;letter-spacing:1.2px;text-transform:uppercase;color:${STONE};">${linked(line)}</td></tr>`;
      }
      return fact
        ? `<tr>
            <td style="padding:7px 16px 7px 0;font-family:${SANS};font-size:14px;color:${STONE};white-space:nowrap;vertical-align:top;">${escape(fact[1])}</td>
            <td style="padding:7px 0;font-family:${SANS};font-size:14px;font-weight:bold;color:${INK};">${linked(fact[2])}</td>
          </tr>`
        : `<tr><td colspan="2" style="padding:7px 0;font-family:${SANS};font-size:14px;color:${INK};">${linked(line)}</td></tr>`;
    })
    .join("");
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;background:${CREAM};border-radius:14px;">
  <tr><td style="padding:12px 20px;border-left:4px solid ${SUN};border-radius:14px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0">${rows}</table>
  </td></tr>
</table>`;
}

function body(parts: EmailParts) {
  return parts.paragraphs
    .map((text) => {
      const withLink = URL_AT_END.exec(text);
      if (withLink) {
        const lead = withLink[1].trim();
        // A short lead ("Open the wave", "Choose a new password") says no more
        // than the button: it becomes the label, unless the email has its
        // own. A longer one ("…until 18 January") stays above the button.
        const short = lead.length > 0 && lead.length <= 32 && !lead.includes("\n");
        const label = parts.button ?? (short ? lead : "Open");
        // the sentence ended where the link began: give it back its full stop
        const sentence = /[\p{L}\p{N})]$/u.test(lead) ? `${lead}.` : lead;
        return (lead && !short ? paragraph(linked(sentence)) : "") + button(label, withLink[2], parts.copyLink);
      }
      const lines = text.split("\n");
      if (lines.length > 1 && lines.filter((line) => FACT.test(line)).length >= lines.length / 2) {
        return facts(lines);
      }
      return paragraph(lines.map(linked).join("<br>"));
    })
    .join("\n");
}

export function emailHtml(parts: EmailParts) {
  const site = parts.siteUrl.replace(/\/+$/, "");
  const host = site.replace(/^https?:\/\//, "");
  const preview = escape(parts.paragraphs[0]?.split("\n")[0] ?? "");

  return `<!doctype html>
<html lang="${escape(parts.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escape(parts.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${CREAM};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${CREAM};">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${CREAM};">
  <tr><td align="center" style="padding:32px 14px 40px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">

      <!-- header: the logo in type, then the ribbon strip -->
      <tr><td bgcolor="#0d0d0e" style="background:#0d0d0e;border-radius:22px 22px 0 0;padding:28px 34px 6px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td bgcolor="${SUN}" style="background:${SUN};border-radius:7px;padding:5px 9px 6px;font-family:${SANS};font-size:19px;font-weight:bold;font-style:italic;line-height:1;color:${INK};letter-spacing:-0.3px;">Hello!</td>
          <td style="padding-left:7px;font-family:${SANS};font-size:21px;font-weight:bold;line-height:1;color:#ffffff;letter-spacing:-0.4px;">Omnibus</td>
        </tr></table>
        <p style="margin:9px 0 0;font-family:${SANS};font-size:10.5px;font-weight:bold;letter-spacing:1.6px;text-transform:uppercase;color:rgba(255,255,255,0.5);">a product by Main Frame</p>
      </td></tr>
      <tr><td bgcolor="#0d0d0e" style="background:#0d0d0e;line-height:0;font-size:0;">
        <img src="${site}/email/ribbon.jpg" width="600" alt="" style="display:block;width:100%;max-width:600px;height:auto;border:0;">
      </td></tr>

      <!-- the card -->
      <tr><td bgcolor="#ffffff" style="background:#ffffff;border-radius:0 0 22px 22px;padding:38px 34px 30px;">
        <div style="width:34px;height:4px;line-height:4px;font-size:0;background:${SUN};border-radius:4px;margin:0 0 18px;">&nbsp;</div>
        <h1 style="margin:0 0 26px;font-family:${SERIF};font-size:29px;font-weight:normal;line-height:1.22;color:${INK};letter-spacing:-0.3px;">${escape(parts.subject)}</h1>
        ${parts.greeting ? `<p style="margin:0 0 16px;font-family:${SANS};font-size:16px;font-weight:bold;line-height:1.6;color:${INK};">${escape(parts.greeting)}</p>` : ""}
        ${body(parts)}
        <p style="margin:26px 0 2px;font-family:${SERIF};font-size:18px;font-style:italic;line-height:1.4;color:${INK};">${escape(parts.signature)}</p>
        <p style="margin:0;font-family:${SANS};font-size:12px;line-height:1.5;color:#8a8674;">Hello! Omnibus &middot; a product by Main Frame</p>
      </td></tr>

      <!-- under the card -->
      <tr><td align="center" style="padding:22px 20px 0;font-family:${SANS};font-size:12px;line-height:1.7;color:#8a8674;">
        ${escape(parts.tagline)}<br>
        <a href="${site}" style="color:${STONE};font-weight:bold;text-decoration:none;">${escape(host)}</a>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}
