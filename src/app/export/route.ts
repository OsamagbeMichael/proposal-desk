import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx'
import { currentDesk, loadDesk } from '@/lib/desk'
import { questions, tender } from '@/lib/tender'

/** The Word document. Only answers a person approved are in it, and code adds the line about AI. */
export async function GET() {
  const row = await currentDesk()
  if (!row) return new Response('Start the demo first.', { status: 404 })
  const { lang, answers } = await loadDesk(row)
  const client = answers.filter((a) => a.no <= questions.length)
  const ready = client.filter((a) => a.state === 'approved')
  const whole = ready.length === client.length
  const t = lang === 'fr'
    ? { title: 'Proposition', draft: `ÉBAUCHE : ${ready.length} réponses approuvées sur ${client.length}.`, gap: '[Réponse non approuvée]', ai: 'Des outils d\'intelligence artificielle ont servi à préparer cette proposition. Une personne a vérifié et approuvé chaque réponse donnée ici.', proof: 'Sources, pour notre vérification (à retirer avant l\'envoi)', none: 'aucune page, écrit par une personne' }
    : { title: 'Proposal', draft: `DRAFT: ${ready.length} of ${client.length} answers approved.`, gap: '[Answer not approved yet]', ai: 'Artificial intelligence tools helped prepare this proposal. A person checked and approved every answer given here.', proof: 'Sources, for our own check (remove before sending)', none: 'no page, written by a person' }
  const usedAi = ready.some((a) => a.claims.some((c) => c.proof.length))
  const say = (text: string, extra = {}) => new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text, ...extra })] })
  const doc = new Document({
    creator: 'Quiet Ground Geotechnical (invented demo firm)',
    title: `${t.title}, ${tender.number}`,
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    sections: [{ children: [
      new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(`${t.title}: ${tender.title[lang]}`)] }),
      say(`Quiet Ground Geotechnical. ${tender.client}, ${tender.number}.`),
      ...(whole ? [] : [say(t.draft, { bold: true })]),
      ...(usedAi ? [say(t.ai, { italics: true })] : []),
      ...client.flatMap((a) => [
        new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, spacing: { before: 280, after: 100 }, children: [new TextRun(`${a.no}. ${a.question}`)] }),
        ...(a.state === 'approved' ? [say(a.claims.map((c) => c.text).join(' '))] : [say(t.gap, { italics: true })]),
      ]),
      ...(ready.length ? [
        new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun(t.proof)] }),
        ...ready.flatMap((a) => a.claims.map((c) => say(`${a.no}. "${c.text}" ${c.proof.length ? [...new Set(c.proof.map((p) => `${p.short}, p. ${p.page}`))].join('; ') : t.none}`, { size: 18 }))),
      ] : []),
    ] }],
  })
  return new Response(new Uint8Array(await Packer.toBuffer(doc)), { headers: {
    'content-type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'content-disposition': `attachment; filename="${whole ? 'proposal' : `proposal-draft-${ready.length}-of-${client.length}`}.docx"`,
    'cache-control': 'no-store',
  } })
}
