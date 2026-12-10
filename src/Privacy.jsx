// The privacy notice. Keep it in step with what the app and database really do.
import { useEffect } from 'react'
import { TEAL } from './filters.jsx'

const CONTACT = 'freya.kreuser@gmail.com'

const TEXT = {
  en: {
    title: 'Privacy notice',
    updated: 'Last updated: 10 December 2026',
    close: 'Close',
    sections: [
      ['Who is responsible', ['Csifacile is a student project run by Freya. It is not run by the Cité internationale universitaire de Paris. Questions and requests about your data: ' + CONTACT + '.']],
      ['What is stored', [
        'Your account: email address, password (stored only in scrambled form), name, CIUP house, last day of residency and verification status.',
        'What you do: listings and photos, hearts, chat messages and price offers, reports and blocks, and when these happened.',
        'No room number, phone number or payment details are asked for.',
      ]],
      ['Why', [
        'To run your account, show listings and let buyers and sellers talk. This is needed to provide the service you sign up for.',
        'To keep the market to residents and safe: verification, reports, blocks and bans. This is in our legitimate interest and that of other users.',
        'Nothing is used for advertising, and nothing is sold.',
      ]],
      ['Who sees it', [
        'Verified residents see your name, house and listings. A seller sees the names of people who hearted their listing.',
        'A chat is shown only to its buyer and seller. If you report something, the admin sees a copy of what you reported and your name.',
        'The admin sees account details to verify residents. As the person running the site, the admin has technical access to the database but does not read chats.',
        'Your email address is not shown to other users.',
      ]],
      ['Service providers', [
        'Supabase stores the database, photos and log-ins. Render delivers the website. Account emails (confirmation, password reset) are sent through Google’s Gmail. All three are companies based in the United States, so data may be processed outside the European Union.',
      ]],
      ['How long', [
        '30 days after your verification expires, your email and log-in are deleted and your name, house and residency date are removed. Your listings are no longer shown. Photos and messages you sent are kept without your name until you ask for them to be deleted.',
        'Accounts that were never verified, banned accounts and reports are kept until they are no longer needed or you ask for deletion. A ban may be kept to protect others.',
      ]],
      ['Your rights', [
        'You can ask to see, correct, delete or receive a copy of your data, or object to its use, by writing to ' + CONTACT + '. You get an answer within one month.',
        'You can also complain to the French data protection authority, the CNIL (cnil.fr).',
      ]],
      ['Cookies and browser storage', ['The site only keeps your log-in and language choice in your browser. There is no tracking and no advertising.']],
    ],
  },
  fr: {
    title: 'Politique de confidentialité',
    updated: 'Dernière mise à jour : 10 décembre 2026',
    close: 'Fermer',
    sections: [
      ['Qui est responsable', ['Csifacile est un projet étudiant géré par Freya. Il n’est pas géré par la Cité internationale universitaire de Paris. Questions et demandes concernant vos données : ' + CONTACT + '.']],
      ['Les données enregistrées', [
        'Votre compte : adresse e-mail, mot de passe (enregistré uniquement sous forme chiffrée), nom, maison de la CIUP, dernier jour de résidence et statut de vérification.',
        'Votre activité : annonces et photos, cœurs, messages et offres de prix, signalements et blocages, avec leur date.',
        'Ni numéro de chambre, ni téléphone, ni moyen de paiement ne sont demandés.',
      ]],
      ['Pourquoi', [
        'Pour gérer votre compte, afficher les annonces et permettre aux acheteurs et vendeurs d’échanger. C’est nécessaire au service auquel vous vous inscrivez.',
        'Pour réserver le marché aux résidents et le garder sûr : vérification, signalements, blocages et exclusions. Il s’agit de notre intérêt légitime et de celui des autres personnes inscrites.',
        'Rien ne sert à la publicité et rien n’est vendu.',
      ]],
      ['Qui les voit', [
        'Les résidents vérifiés voient votre nom, votre maison et vos annonces. La personne qui vend voit le nom de celles qui ont ajouté un cœur à son annonce.',
        'Une discussion n’est affichée qu’à l’acheteur et au vendeur. Si vous faites un signalement, l’administrateur voit une copie de ce que vous signalez et votre nom.',
        'L’administrateur voit les informations du compte pour vérifier les résidents. En tant que responsable du site, il a un accès technique à la base de données mais ne lit pas les discussions.',
        'Votre adresse e-mail n’est pas montrée aux autres.',
      ]],
      ['Les prestataires', [
        'Supabase héberge la base de données, les photos et les connexions. Render diffuse le site. Les e-mails liés au compte (confirmation, mot de passe) sont envoyés par Gmail, de Google. Ces trois entreprises sont établies aux États-Unis : des données peuvent donc être traitées hors de l’Union européenne.',
      ]],
      ['Combien de temps', [
        '30 jours après la fin de votre vérification, votre e-mail et votre connexion sont supprimés, ainsi que votre nom, votre maison et votre date de résidence. Vos annonces ne sont plus affichées. Les photos et les messages envoyés sont conservés sans votre nom jusqu’à ce que vous demandiez leur suppression.',
        'Les comptes jamais vérifiés, les comptes exclus et les signalements sont conservés tant que nécessaire ou jusqu’à votre demande de suppression. Une exclusion peut être conservée pour protéger les autres.',
      ]],
      ['Vos droits', [
        'Vous pouvez demander à consulter, corriger, supprimer ou recevoir une copie de vos données, ou vous opposer à leur utilisation, en écrivant à ' + CONTACT + '. Vous recevez une réponse sous un mois.',
        'Vous pouvez aussi saisir la CNIL (cnil.fr).',
      ]],
      ['Cookies et stockage du navigateur', ['Le site garde seulement votre connexion et votre choix de langue dans votre navigateur. Aucun suivi ni publicité.']],
    ],
  },
}

export default function Privacy({ lang, onClose }) {
  const text = TEXT[lang]

  useEffect(() => {
    const close = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [onClose])

  const button = { alignSelf: 'flex-start', minHeight: 44, padding: 0, border: 'none', background: 'none', color: TEAL, fontWeight: 700, fontSize: 15 }
  // Lies on top of the page, so a half-filled sign-up form is not lost.
  return (
    <div role="dialog" aria-modal="true" aria-label={text.title} style={{ position: 'fixed', inset: 0, zIndex: 30, background: '#F6F4EE', overflowY: 'auto', padding: 20 }}>
      <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <button autoFocus onClick={onClose} style={button}>‹ {text.close}</button>
        <h1 style={{ margin: 0, fontSize: 26 }}>{text.title}</h1>
        <div style={{ fontSize: 13, color: '#4A4A48' }}>{text.updated}</div>
        {text.sections.map(([heading, paragraphs]) => (
          <section key={heading}>
            <h2 style={{ margin: '16px 0 6px', fontSize: 18 }}>{heading}</h2>
            {paragraphs.map(p => <p key={p} style={{ margin: '0 0 8px', fontSize: 15, lineHeight: 1.55, color: '#33332F' }}>{p}</p>)}
          </section>
        ))}
        <button onClick={onClose} style={button}>‹ {text.close}</button>
      </div>
    </div>
  )
}
