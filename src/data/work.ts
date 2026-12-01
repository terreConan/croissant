// Copy is verbatim from modern/index.html; see .plans/site-v2-spec.md §1.
import inpho from '../assets/work/inpho.jpg';
import harmonization from '../assets/work/harmonization.jpg';
import csi from '../assets/work/columbia-space-initiative-hud.webp'; // previous: columbia-space-initiative.jpg
import gptPoster from '../assets/work/project-gpt-plus-poster.jpg';
import pendulums from '../assets/work/double-pendulums-front.jpg';
import philodom from '../assets/work/philodom-banner.jpg';
import cutc from '../assets/work/cutc.jpg';
import type { ImageMetadata } from 'astro';

export type Item = {
  id: string;
  name: string;
  role?: string;
  line: string;
  icon: string; // clay icon slot name (assets/generated/<icon>)
  image?: ImageMetadata;
  alt?: string;
  video?: string;
  youtube?: { id: string; title: string };
  link?: { href: string; label: string };
};

// degree in the user's words (2026-11-30; was "B.S. Computer Science, Minor in EE" from LinkedIn); "class of 2030" from modern/index.html
export const education: Item[] = [
  { id: 'columbia', name: 'Columbia University', role: 'B.A. Computer Science, Minor in Physics', line: 'class of 2030', icon: 'icon-columbia-crown' },
];

export const wins: Item[] = [
  { id: 'logic-olympiad', name: 'International Logic Olympiad', line: '2nd and 4th worldwide; hosted by Stanford, sponsored by Jane Street', icon: 'icon-stanford-tree' },
  { id: 'acsl', name: 'American Computer Science League', line: 'Gold Medalist using C++', icon: 'icon-acsl' }, // previous: icon-medal
  { id: 'conrad', name: 'Conrad Innovator', line: 'YOLOv8 glasses for hazards', icon: 'icon-yolo-glasses' },
];

export const work: Item[] = [
  {
    // ML in the roles and the Space Initiative line: the user's words (2026-12-01)
    id: 'inpho', name: 'InPhO', role: 'ML Research Assistant', icon: 'icon-inpho-sep',
    line: 'Restored in the Stanford Encyclopedia of Philosophy for 300,000 weekly readers; incoming P&D Journal for a study on AI substitution for human judgment',
    image: inpho, alt: 'The InPhO Project home page',
    link: { href: 'https://www.inphoproject.org/', label: 'inphoproject.org' },
  },
  {
    id: 'brown', name: 'Brown University', role: 'Student ML Researcher', icon: 'icon-brown',
    line: '1st place in Computer Science and Systems Software at the 71st GSDSEF',
    image: harmonization, alt: 'Research poster: Harmonizing Human Attention and Deep Neural Networks',
    link: { href: '/work/harmonization.pdf', label: 'the poster (pdf)' },
  },
  {
    id: 'csi', name: 'Columbia Space Initiative', role: 'Navigation Lead', icon: 'icon-csi',
    line: 'AR navigation for astronauts on simulated lunar retrieval missions; ML routes planned around terrain and oxygen supply, built in Unity with headset hardware',
    image: csi, alt: 'Astronaut heads-up display over the lunar surface: suit readings, an EVA timer, a traverse map, and arrows leading to the next point of interest',
    link: { href: 'https://columbiaspace.org/', label: 'columbiaspace.org' },
  },
  {
    id: 'stanford', name: 'Logic @ Stanford', role: 'Fellow', icon: 'icon-stanford-tree',
    line: 'Practice PSET creator!',
    youtube: { id: '3RK-x66EQqc', title: 'What is the International Logic Olympiad?' },
    link: { href: 'https://www.logicolympiad.org/', label: 'logicolympiad.org' },
  },
  {
    id: 'gpt-plus', name: 'Project GPT Plus', role: 'AI Team Lead', icon: 'icon-camp-lapulapu',
    line: "Engineered storybook AIs for 2000 students at Camp Lapu-lapu Elementary School; w/ director of Northwestern's MS in Data Science",
    image: gptPoster, alt: 'Project GPT Plus demo video', video: '/work/project-gpt-plus.mp4',
  },
];

export const sideQuests: Item[] = [
  {
    id: 'double-pendulums', name: 'Double Pendulums', icon: 'icon-double-pendulum',
    line: "Visualizing the butterfly effect by mapping double pendulums in Next.js; designed after Dieter Rams' principles",
    image: pendulums, alt: 'The Double Pendulums front page',
    link: { href: 'https://doublependulums.vercel.app', label: 'doublependulums.vercel.app' },
  },
  {
    id: 'cutc', name: 'Columbia Undergraduate Trading Competition', icon: 'icon-cutc-lion', // CUTC's lion logo in clay; previous: icon-cutc-team, icon-candlestick-chart
    // the user's wording (2026-12-01); was 'Algo Trading; server-side & logistics under development'
    line: 'CUTC is Columbia’s largest and longest standing trading competition. It is hosted every spring between the most talented undergraduates across the country with career fairs and networking opportunities with our sponsors (jane street, SIG, HRT, etc)',
    image: cutc, alt: 'Competitors at the trading competition',
  },
  {
    id: 'philodom', name: 'Philodom', icon: 'icon-philosopher-bust',
    line: 'RAG for conversing with philosophers; accepted to the Philosophy Data Project',
    image: philodom, alt: 'The Philosophy Data Project banner',
    link: { href: 'https://philosophydata.com/', label: 'philosophydata.com' },
  },
];
