// First page a visitor sees: why students end up with too much stuff.

const TEXT = {
  en: {
    kicker: 'For CIUP residents',
    title: ['Small room.', 'So much stuff.'],
    intro: 'Pass it on to a neighbour on campus before you have to pack it, or bin it.',
    browse: 'Browse the market',
    sell: 'Sell something',
    roomAlt: 'A small student room with a desk, bags, boots and star garlands',
    roomNote: 'one year of stuff',
    story: [
      { note: 'day one ✨', title: 'You move in', text: 'An empty room, one big trip to IKEA, maybe a vintage find or two. Suddenly it feels like home.' },
      { note: 'just one more thing…', title: 'Then a year happens', text: 'Another poster, another pair of boots, a plant or two. The room does not get any bigger.' },
      { note: 'wait, already?', title: 'Suddenly it is time to go', text: 'You bought it a few months ago, it still works, and there is no way it fits in your suitcase.' },
      { note: 'moving day', title: 'And the clock is ticking', text: 'Add the date it has to be gone by, so neighbours see what is urgent first.' },
    ],
    whyTitle: 'Everyone has a reason',
    reasons: [
      ['📦', 'Moving out', 'It cannot all come with you.'],
      ['🛋️', 'No space left', 'A small flat fills up fast.'],
      ['💶', 'Extra money', 'That unused blender is worth something.'],
      ['👕', 'New style', 'Your jacket could be someone’s favourite.'],
    ],
    campusTitle: 'From every house on campus',
    campusText: 'Your next desk lamp might be just across the lawn.',
    meetTitle: 'Meet where everyone knows',
    meetText: 'Hand things over in a public spot, for example in front of the Maison Internationale. No need to share your room number.',
    endNote: 'your stuff, their new home',
    endTitle: 'Someone on campus is looking for exactly that.',
  },
  fr: {
    kicker: 'Pour les résidents de la CIUP',
    title: ['Petite chambre.', 'Grand bazar.'],
    intro: 'Transmettez à un voisin du campus avant de devoir tout emballer, ou jeter.',
    browse: 'Voir les annonces',
    sell: 'Vendre un objet',
    roomAlt: 'Une petite chambre étudiante avec un bureau, des sacs, des bottes et des guirlandes d’étoiles',
    roomNote: 'un an d’affaires',
    story: [
      { note: 'jour un ✨', title: 'Vous emménagez', text: 'Une chambre vide, une grosse virée chez IKEA, une ou deux trouvailles vintage. On se sent vite chez soi.' },
      { note: 'juste un dernier truc…', title: 'Puis une année passe', text: 'Une affiche de plus, une paire de bottes de plus, une plante ou deux. La chambre, elle, ne grandit pas.' },
      { note: 'déjà ?', title: 'Soudain, il faut partir', text: 'Acheté il y a quelques mois, ça marche encore, et ça ne rentrera jamais dans la valise.' },
      { note: 'jour du départ', title: 'Et le temps presse', text: 'Indiquez la date limite : les voisins voient d’abord ce qui est urgent.' },
    ],
    whyTitle: 'Chacun a sa raison',
    reasons: [
      ['📦', 'Déménagement', 'Tout ne partira pas avec vous.'],
      ['🛋️', 'Plus de place', 'Un petit logement se remplit vite.'],
      ['💶', 'Un peu d’argent', 'Ce mixeur inutilisé vaut quelque chose.'],
      ['👕', 'Nouveau style', 'Votre veste peut devenir la préférée de quelqu’un.'],
    ],
    campusTitle: 'De toutes les maisons du campus',
    campusText: 'Votre prochaine lampe de bureau est peut-être juste de l’autre côté de la pelouse.',
    meetTitle: 'Rendez-vous là où tout le monde connaît',
    meetText: 'Remettez les objets dans un lieu public, par exemple devant la Maison internationale. Inutile de donner votre numéro de chambre.',
    endNote: 'vos affaires, leur nouveau chez-eux',
    endTitle: 'Quelqu’un sur le campus cherche exactement ça.',
  },
}

// All photos are our own, taken on campus. [file, caption]
const HOUSES = [
  ['house-tunisie', 'Maison de la Tunisie'],
  ['house-heine', 'Maison Heinrich Heine'],
]

export default function Landing({ lang, onBrowse, onSell }) {
  const text = TEXT[lang]
  const actions = (
    <div className="landing-actions">
      <button className="landing-primary" onClick={onBrowse}>{text.browse} →</button>
      <button className="landing-secondary" onClick={onSell}>{text.sell}</button>
    </div>
  )

  return (
    <div className="landing">
      <section className="landing-hero">
        <div>
          <img src="/logo.svg" alt="Csifacile" width="188" height="96" className="landing-logo" />
          <p className="landing-kicker">{text.kicker}</p>
          <h1>{text.title[0]}<br /><em>{text.title[1]}</em></h1>
          <p className="landing-intro">{text.intro}</p>
          {actions}
        </div>
        <figure className="polaroid tilt-right">
          <img src="/landing/house-internationale.jpg" alt="Maison Internationale" style={{ objectPosition: 'center 70%' }} />
          <figcaption>{text.endNote}</figcaption>
        </figure>
      </section>

      <section className="landing-step">
        <figure className="polaroid tilt-left">
          <img src="/landing/room.jpg" alt={text.roomAlt} loading="lazy" />
          <figcaption>{text.roomNote}</figcaption>
        </figure>
        <ol className="landing-story">
          {text.story.map((step, i) => (
            <li key={step.title}>
              <span className="landing-number">{i + 1}</span>
              <div>
                <span className="landing-note">{step.note}</span>
                <h2>{step.title}</h2>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-campus">
        <h2>{text.campusTitle}</h2>
        <p>{text.campusText}</p>
        <div className="landing-houses">
          {HOUSES.map(([file, name], i) => (
            <figure className={'polaroid ' + (i === 1 ? 'tilt-right' : 'tilt-left')} key={file}>
              <img src={'/landing/' + file + '.jpg'} alt={name} loading="lazy" />
              <figcaption>{name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="landing-why">
        <h2>{text.whyTitle}</h2>
        <div className="landing-reasons">
          {text.reasons.map(([icon, title, line]) => (
            <div key={title}>
              <span aria-hidden="true">{icon}</span>
              <h3>{title}</h3>
              <p>{line}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-meet">
        <img src="/landing/maison-internationale.jpg" alt="Maison Internationale" loading="lazy" />
        <div>
          <h2>{text.meetTitle}</h2>
          <p>{text.meetText}</p>
        </div>
      </section>

      <section className="landing-end">
        <h2>{text.endTitle}</h2>
        {actions}
      </section>
    </div>
  )
}
