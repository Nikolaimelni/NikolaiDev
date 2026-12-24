import { profile } from './profile';

// Written for people who do not know the trade: what the thing is for, then what I did.
type Place = {
  // Matches a place in src/walk/stops.js.
  id: string;
  text: string;
  // The sign above the place, the one thing to try there, and what the sign says after that.
  sign: string;
  task: string;
  done: string;
};

function job(company: string, tools: string, place: Place) {
  const role = profile.experience.find((entry) => entry.company === company);
  if (!role) throw new Error(`No ${company} in profile.experience`);
  const current = role.to.toLowerCase() === 'present';
  return {
    ...place,
    title: company,
    kicker: current ? 'My job now' : `My job, ${role.from.slice(-4)} to ${role.to.slice(-4)}`,
    when: `${role.title}, ${role.from} to ${current ? 'present' : role.to}`,
    tools,
  };
}

export const jobs = [
  job('BrainRocket', 'React, TypeScript, Node.js', {
    id: 'brainrocket',
    sign: 'Websites built from blocks',
    text: 'Websites here are put together from ready blocks, like this rocket. I build the blocks, and a new version goes live one to three times a week.',
    task: 'Launch a new version',
    done: 'It is live. The next one is coming',
  }),
  job('REnumber Lab', 'React, Next.js, NestJS', {
    id: 'renumber',
    sign: 'Market and text messages',
    text: 'I redesigned an online marketplace, and helped build a service that companies use to send text messages.',
    task: 'Send a text message',
    done: 'Sent from the tower, look up',
  }),
  job('NumFin Global', 'Next.js, Go, Stripe', {
    id: 'numfin',
    sign: 'Stock market in 27 languages',
    text: 'A site where people look up companies and their shares. I made it speak 27 languages and take payments for subscriptions.',
    task: 'Switch the language',
    done: 'Same word, another language',
  }),
];

// Key is the file name in src/content/projects.
export const projectStops: Record<string, Place> = {
  sendquest: {
    id: 'sendquest',
    sign: 'A treasure hunt in your city',
    text: 'Pin a few small tasks on a map of your city and send them to a friend as one link. They walk from spot to spot and collect rewards.',
    task: 'Drop a pin',
    done: 'Each pin is a small task',
  },
  'long-walks-atlas': {
    id: 'longwalks',
    sign: 'World map of long walks',
    text: 'Walks that take weeks or months, all on one map, from the Camino de Santiago in Spain to Te Araroa in New Zealand.',
    task: 'Spin the globe',
    done: 'The pink lines are real walks',
  },
  reflow: {
    id: 'reflow',
    sign: 'How a page fits your screen',
    text: 'The same page has to fit a computer and a phone. This tool shows step by step how each part of it finds its place.',
    task: 'Resize the page',
    done: 'It all moved and still fits',
  },
};

export const contact: Omit<Place, 'text'> = {
  id: 'contact',
  sign: 'Write to me',
  task: 'Flash the lamp',
  done: 'That was "HI" in Morse code',
};
