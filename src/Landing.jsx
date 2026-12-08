// First page a visitor sees: why students end up with too much stuff.

const TEXT = {
  en: {
    kicker: 'For CIUP residents',
    title: ['Small room.', 'So much stuff.'],
    intro: 'Pass it on to a neighbour on campus before you have to pack it, or bin it.',
    browse: 'Browse the market',
    sell: 'Sell something',
    story: [
      { photo: 'warehouse', alt: 'A shopping trolley with plants next to a stack of flat-pack boxes', note: 'day one ✨', title: 'You move in', text: 'An empty room, one big trip to IKEA, maybe a vintage find or two. Suddenly it feels like home.' },
      { photo: 'room', alt: 'A small student room with a desk, bags, boots and star garlands', note: 'just one more thing…', title: 'Then a year happens', text: 'Another poster, another pair of boots, a plant or two. The room does not get any bigger.' },
      { photo: 'friends-boxes', position: 'center 55%', alt: 'Two friends laughing behind a pile of moving boxes', note: 'wait, already?', title: 'Suddenly it is time to go', text: 'You bought it a few months ago, it still works, and there is no way it fits in your suitcase.' },
      { photo: 'moving-truck', alt: 'An open moving truck full of furniture and plants', note: 'moving day', title: 'And the clock is ticking', text: 'Add the date it has to be gone by, so neighbours see what is urgent first.' },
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
    story: [
      { photo: 'warehouse', alt: 'Un chariot avec des plantes à côté d’une pile de meubles en kit', note: 'jour un ✨', title: 'Vous emménagez', text: 'Une chambre vide, une grosse virée chez IKEA, une ou deux trouvailles vintage. On se sent vite chez soi.' },
      { photo: 'room', alt: 'Une petite chambre étudiante avec un bureau, des sacs, des bottes et des guirlandes d’étoiles', note: 'juste un dernier truc…', title: 'Puis une année passe', text: 'Une affiche de plus, une paire de bottes de plus, une plante ou deux. La chambre, elle, ne grandit pas.' },
      { photo: 'friends-boxes', position: 'center 55%', alt: 'Deux amies qui rient derrière une pile de cartons', note: 'déjà ?', title: 'Soudain, il faut partir', text: 'Acheté il y a quelques mois, ça marche encore, et ça ne rentrera jamais dans la valise.' },
      { photo: 'moving-truck', alt: 'Un camion de déménagement ouvert, rempli de meubles et de plantes', note: 'jour du départ', title: 'Et le temps presse', text: 'Indiquez la date limite : les voisins voient d’abord ce qui est urgent.' },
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

// Our own campus photos: [file, caption]
const HOUSES = [
  ['house-tunisie', 'Maison de la Tunisie'],
  ['house-internationale', 'Maison Internationale'],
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
          <img src="/landing/campus-friends.jpg" alt="" style={{ objectPosition: 'center 80%' }} />
          <figcaption>{text.endNote}</figcaption>
        </figure>
      </section>

      {text.story.map((step, i) => (
        <section className="landing-step" key={step.photo}>
          <figure className={'polaroid ' + (i % 2 ? 'tilt-right' : 'tilt-left')}>
            <img src={'/landing/' + step.photo + '.jpg'} alt={step.alt} loading="lazy" style={{ objectPosition: step.position }} />
            <figcaption>{step.note}</figcaption>
          </figure>
          <div>
            <span className="landing-number">{i + 1}</span>
            <h2>{step.title}</h2>
            <p>{step.text}</p>
          </div>
        </section>
      ))}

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
