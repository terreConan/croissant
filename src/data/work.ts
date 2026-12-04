// Copy is verbatim from modern/index.html; see .plans/site-v2-spec.md §1.
import inpho from '../assets/work/inpho.jpg';
import harmonization from '../assets/work/harmonization.jpg';
import csi from '../assets/work/columbia-space-initiative-headset.webp'; // previous: columbia-space-initiative-hud.webp, columbia-space-initiative.jpg
import gptPoster from '../assets/work/project-gpt-plus-poster.jpg';
import pendulums from '../assets/work/double-pendulums-front.jpg';
import philodom from '../assets/work/philodom-banner.jpg';
import cutc from '../assets/work/cutc.jpg';
import echolens from '../assets/work/echolens-hardware.jpg'; // the EchoLens site's render of the device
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
  // the sky page (src/pages/sky.astro): "The <short> Galaxy", numbers up top, a longer technical write-up, skills
  short?: string;
  stats?: { n: string; label: string }[];
  detail?: string;
  skills?: string[];
};

// system-design diagrams (src/data/designs.ts, drawn by src/components/Design.astro)
export type Hue = 'violet' | 'blue' | 'gold' | 'green' | 'orange' | 'red' | 'teal';
export type DPart = { id: string; label: string; fields?: string[] };
export type DNode = {
  id: string; label: string; hue: Hue; x: number; y: number; w: number; h: number;
  parts?: DPart[]; dir?: 'row' | 'col'; note?: string; noteAt?: 'right' | 'left' | 'below'; round?: boolean;
};
export type Design = { w: number; h: number; nodes: DNode[]; edges: [string, string, string?, number?][] };

// degree in the user's words (2026-11-30; was "B.S. Computer Science, Minor in EE" from LinkedIn); class of 2029: the user (2026-12-03; was 2030)
export const education: Item[] = [
  { id: 'columbia', name: 'Columbia University', role: 'B.A. Computer Science, Minor in Physics', line: 'class of 2029', icon: 'icon-columbia-crown', short: 'Columbia' },
];

export const wins: Item[] = [
  { id: 'logic-olympiad', name: 'International Logic Olympiad', line: '2nd and 4th worldwide out of 6,100+; hosted by Stanford, sponsored by Jane Street', icon: 'icon-ilo', short: 'Logic Olympiad', // ILO's logo in clay (previous: icon-logic-trophy, icon-stanford-tree); 6,100+ and ACSL's 6,200+: the user, 2026-12-03
    stats: [{ n: '2nd & 4th', label: 'worldwide, out of 6,100+' }], detail: 'Hosted by Stanford, sponsored by Jane Street' },
  { id: 'acsl', name: 'American Computer Science League', line: 'Gold Medalist using C++, out of 6,200+', icon: 'icon-acsl', short: 'ACSL', skills: ['C++'],
    stats: [{ n: 'Gold', label: 'medalist using C++, out of 6,200+' }], detail: '' }, // previous: icon-medal
  { id: 'conrad', name: 'Conrad Innovator', line: 'YOLOv8 glasses for hazards', icon: 'icon-yolo-glasses', short: 'EchoLens',
    // write-up from the EchoLens site (echoolens.wixstudio.com/echolens), 2026-12-03
    // no big stats: the site's numbers describe the problem, not the user's results (the user, 2026-12-04)
    detail: 'Glasses that watch the street for the 300M+ people worldwide with moderate to severe visual impairment, 1 in 12 of whom are hit by a car or a cyclist. YOLOv8 finds what is ahead, and EchoScore, our danger model, weighs each object (stop signs, traffic lights, cars, the road) by how often and how badly it shows up in pedestrian accidents, using NHTSA’s Fatality Analysis Reporting System and NYSDOT’s Traffic Control Device Inventory. A pathfinder then picks the route that stays near safe objects and away from dangerous ones. Tap to ask “can I cross?” or “what’s ahead?” and the cloud answers; alerts come through bone conduction, so the street stays audible.',
    skills: ['YOLOv8', 'object detection', 'pathfinding', 'NHTSA FARS', 'NYSDOT TCDI', 'bone conduction', 'cloud Q&A'],

    image: echolens, alt: 'The EchoLens device: a small dark module with a camera lens on one end',
    link: { href: 'https://echoolens.wixstudio.com/echolens', label: 'echoolens.wixstudio.com' },
  },
];

export const work: Item[] = [
  {
    // ML in the roles and the Space Initiative line: the user's words (2026-12-01)
    id: 'inpho', name: 'InPhO', role: 'ML Engineer', icon: 'icon-inpho-sep',
    line: 'Restored in the Stanford Encyclopedia of Philosophy for 300,000 weekly readers; incoming P&D Journal for a study on AI substitution for human judgment',
    image: inpho, alt: 'The InPhO Project home page',
    link: { href: 'https://www.inphoproject.org/', label: 'inphoproject.org' },
    short: 'InPhO', stats: [{ n: '300,000', label: 'weekly readers of the Stanford Encyclopedia of Philosophy' }],
    detail: 'Restored in the Stanford Encyclopedia of Philosophy; incoming P&D Journal for a study on AI substitution for human judgment',
  },
  {
    id: 'brown', name: 'Brown University', role: 'ML Researcher', icon: 'icon-brown',
    line: '1st place in Computer Science and Systems Software at the 71st GSDSEF',
    image: harmonization, alt: 'Research poster: Harmonizing Human Attention and Deep Neural Networks',
    link: { href: '/work/harmonization.pdf', label: 'the poster (pdf)' },
    short: 'Brown',
    // numbers, method and tools from the user's poster (public/work/harmonization.pdf)
    stats: [
      { n: '96.1%', label: 'ViT accuracy after harmonization, up from 93.8%' },
      { n: '~96%', label: 'peak alignment with human gaze (Spearman), vs ~42% for the baseline' },
    ],
    detail: 'Deep nets often look at the wrong part of an image. I trained ResNet50 and ViT with a harmonization loss that penalizes the gap between their saliency maps and human eye-gaze heatmaps, built on Gaussian pyramids and Spearman rank correlation, across the 10 object classes of the POET eye-tracking dataset. 1st place in Computer Science and Systems Software at the 71st GSDSEF.',
    skills: ['Python', 'PyTorch', 'TensorFlow', 'OpenCV', 'NumPy', 'Pandas', 'Matplotlib', 'Seaborn', 'Kaggle', 'ResNet50', 'ViT', 'Gaussian pyramids', 'Spearman rank correlation', 'IoU', 'saliency maps', 'NVIDIA T4 ×2 & P100 GPUs'],
  },
  {
    id: 'csi', name: 'Columbia Space Initiative', role: 'Navigation Lead', icon: 'icon-csi',
    line: 'AR navigation for astronauts on simulated lunar retrieval missions; ML routes planned around terrain and oxygen supply, built in Unity with headset hardware',
    image: csi, alt: 'A person wearing an augmented-reality headset in a dark room lit by red lights',
    link: { href: 'https://columbiaspace.org/', label: 'columbiaspace.org' },
    short: 'Space Initiative', skills: ['Unity'],
    // the user, 2026-12-04
    stats: [{ n: '1 of 10', label: 'finalists invited to NASA Space Center for 2027, as team Lunar Lion' }],
  },
  {
    id: 'stanford', name: 'Logic @ Stanford', role: 'Fellow', icon: 'icon-stanford-tree',
    line: 'Practice PSET creator!',
    youtube: { id: '3RK-x66EQqc', title: 'What is the International Logic Olympiad?' },
    link: { href: 'https://www.logicolympiad.org/', label: 'logicolympiad.org' },
    short: 'Stanford',
  },
  {
    id: 'gpt-plus', name: 'Project GPT Plus', role: 'AI Lead', icon: 'icon-camp-lapulapu',
    line: "Engineered storybook AIs for 2000 students at Camp Lapu-lapu Elementary School; w/ director of Northwestern's MS in Data Science",
    image: gptPoster, alt: 'Project GPT Plus demo video', video: '/work/project-gpt-plus.mp4',
    short: 'GPT Plus', stats: [{ n: '2,000', label: 'students at Camp Lapu-lapu Elementary School' }],
    detail: "Engineered storybook AIs; w/ director of Northwestern's MS in Data Science",
  },
];

export const sideQuests: Item[] = [
  {
    id: 'double-pendulums', name: 'Double Pendulums', icon: 'icon-double-pendulum',
    line: "Visualizing the butterfly effect by mapping double pendulums in Next.js; designed after Dieter Rams' principles",
    image: pendulums, alt: 'The Double Pendulums front page',
    link: { href: 'https://doublependulums.vercel.app', label: 'doublependulums.vercel.app' },
    short: 'Double Pendulums', skills: ['Next.js'],
  },
  {
    id: 'cutc', name: 'Columbia Undergraduate Trading Competition', role: 'Algo Dev Team', icon: 'icon-cutc-lion', // role: the user, 2026-12-04; CUTC's lion logo in clay (previous: icon-cutc-team, icon-candlestick-chart)
    // the user's wording (2026-12-01); was 'Algo Trading; server-side & logistics under development'
    line: 'CUTC is Columbia’s largest and longest standing trading competition. It is hosted every spring between the most talented undergraduates across the country with career fairs and networking opportunities with our sponsors (jane street, SIG, HRT, etc)',
    image: cutc, alt: 'Competitors at the trading competition',
    short: 'CUTC',
  },
  {
    id: 'philodom', name: 'Philodom', icon: 'icon-philosopher-bust',
    line: 'RAG for conversing with philosophers; accepted to the Philosophy Data Project',
    image: philodom, alt: 'The Philosophy Data Project banner',
    link: { href: 'https://philosophydata.com/', label: 'philosophydata.com' },
  },
];
