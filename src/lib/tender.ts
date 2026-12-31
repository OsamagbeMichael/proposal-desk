/** The client's document. Invented, like the town. */
export type Lang = 'en' | 'fr'
export const CLOSES = '2027-01-29'

export const tender = {
  client: 'Town of Marlow Falls',
  number: 'RFP 2027-04',
  title: { en: 'Geotechnical investigation, Canal Road pumping station', fr: 'Étude géotechnique, station de pompage du chemin Canal' },
  rules: {
    en: [
      'Proposals close on January 29, 2027 at 2:00 p.m.',
      'Answer all 20 questions. Short, factual answers are preferred.',
      'A proponent may use artificial intelligence tools to prepare its proposal, but must say so in the proposal and remains responsible for every statement.',
      'The Town may check any statement against the proponent\'s records.',
    ],
    fr: [
      'Les propositions sont acceptées jusqu\'au 29 janvier 2027 à 14 h.',
      'Répondez aux 20 questions. Des réponses courtes et factuelles sont préférées.',
      'Le proposant peut utiliser des outils d\'intelligence artificielle pour préparer sa proposition, mais il doit le déclarer dans la proposition et demeure responsable de chaque énoncé.',
      'La Ville peut vérifier tout énoncé dans les dossiers du proposant.',
    ],
  },
}

type Question = { short: string; en: string; fr: string }
export const questions: Question[] = [
  { short: 'The firm', en: 'When was your firm founded, where is it based, and how many people work there?', fr: 'En quelle année votre firme a-t-elle été fondée, où est-elle établie et combien de personnes y travaillent?' },
  { short: 'Licence', en: 'Show that your firm is authorized to practise engineering in Ontario.', fr: 'Démontrez que votre firme est autorisée à exercer le génie en Ontario.' },
  { short: 'Insurance', en: 'State the limits of your professional and general liability insurance.', fr: 'Indiquez les limites de vos assurances responsabilité professionnelle et responsabilité civile générale.' },
  { short: 'Clearance', en: 'Provide proof of good standing with the workplace safety and insurance board.', fr: 'Fournissez la preuve que votre compte est en règle auprès de la commission de la sécurité au travail.' },
  { short: 'Project manager', en: 'Who will manage this project, and what relevant experience do they have?', fr: 'Qui dirigera ce projet et quelle est son expérience pertinente?' },
  { short: 'Backup', en: 'Who takes over if the project manager is unavailable, and how quickly?', fr: 'Qui prend la relève si la personne chargée du projet est absente, et dans quel délai?' },
  { short: 'Similar work', en: 'Describe a pumping station project you completed in the last five years.', fr: 'Décrivez un projet de station de pompage que vous avez terminé au cours des cinq dernières années.' },
  { short: 'References', en: 'Give two municipal references, with a telephone number for each.', fr: 'Donnez deux références municipales, avec un numéro de téléphone pour chacune.' },
  { short: 'Sensitive clay', en: 'What experience do you have with sensitive marine clay?', fr: 'Quelle est votre expérience avec l\'argile marine sensible?' },
  { short: 'Rock coring', en: 'Describe your experience coring bedrock.', fr: 'Décrivez votre expérience du carottage dans le roc.' },
  { short: 'Laboratory', en: 'Which laboratory will test the samples, and is it certified?', fr: 'Quel laboratoire analysera les échantillons, et est-il certifié?' },
  { short: 'Buried services', en: 'How do you avoid hitting buried pipes and cables?', fr: 'Comment évitez-vous d\'endommager les conduites et les câbles enfouis?' },
  { short: 'Injury record', en: 'How many lost-time injuries has your firm had in the last three years?', fr: 'Combien d\'accidents avec perte de temps votre firme a-t-elle eus au cours des trois dernières années?' },
  { short: 'Crew training', en: 'Is your field crew trained in first aid?', fr: 'Votre équipe de terrain est-elle formée en premiers soins?' },
  { short: 'Contaminated soil', en: 'What do you do if you find contaminated soil?', fr: 'Que faites-vous si vous découvrez un sol contaminé?' },
  { short: 'Report checks', en: 'How do you check a report before the client receives it?', fr: 'Comment vérifiez-vous un rapport avant de le remettre au client?' },
  { short: 'Schedule', en: 'How soon can you start drilling, and when will we have the draft report?', fr: 'Quand pouvez-vous commencer les forages et quand aurons-nous le rapport préliminaire?' },
  { short: 'Languages', en: 'Can you hold meetings and write reports in both French and English?', fr: 'Pouvez-vous tenir des réunions et rédiger des rapports en français et en anglais?' },
  { short: 'ISO 9001', en: 'Is your firm certified to ISO 9001?', fr: 'Votre firme est-elle certifiée ISO 9001?' },
  { short: 'Carbon', en: 'What are the greenhouse gas emissions of your drilling work, and how do you reduce them?', fr: 'Quelles sont les émissions de gaz à effet de serre de vos forages et comment les réduisez-vous?' },
]
