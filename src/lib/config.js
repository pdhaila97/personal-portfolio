const envUrl =
  process.env.REACT_APP_CONFIG_URL ||
  'https://personal-portfolio-eb586-default-rtdb.asia-southeast1.firebasedatabase.app';

/**
 * Content lives in Firebase RTDB. We fetch it straight from the browser with
 * `fetch` (no axios bundle) and we *always* resolve to a usable object so the
 * page never renders an empty void if the network hiccups.
 */
export const CONFIG_URL = `${envUrl.replace(/\/$/, '')}/config.json`;

const FALLBACK = {
  resumeUrl: '/PSD_CV.pdf',
  intro: { typewriter: ['Software Engineer', 'Full-Stack Developer', 'Problem Solver'] },
  aboutMe: {
    name: 'Prakhar Singh Dhaila',
    about:
      'I build fast, thoughtful software — from the database schema to the last pixel. I care about clean code, delightful interfaces and shipping things people love to use.',
    email: '',
    dob: '',
    address: '',
    linkedInUrl: 'https://www.linkedin.com/',
    githubUrl: 'https://github.com/pdhaila97',
    codechefUrl: '',
  },
  experience: [],
  education: [],
  projects: [],
  skills: [],
  achievements: [],
};

export const fetchConfig = async () => {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(CONFIG_URL, { signal: controller.signal, cache: 'no-cache' });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`Config request failed: ${res.status}`);
    const data = await res.json();
    if (!data || typeof data !== 'object') throw new Error('Empty config');
    return {
      ...FALLBACK,
      ...data,
      intro: { ...FALLBACK.intro, ...(data.intro || {}) },
      aboutMe: { ...FALLBACK.aboutMe, ...(data.aboutMe || {}) },
      experience: data.experience || [],
      education: data.education || [],
      projects: data.projects || [],
      skills: data.skills || [],
      achievements: data.achievements || [],
    };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[portfolio] Using fallback content.', err.message);
    return FALLBACK;
  }
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2021-04" | "Apr 2021" | "Present" → human label */
export const prettyDate = raw => {
  if (raw === undefined || raw === null) return '';
  return String(raw)
    .split(/\s*[-–]\s*/)
    .map(part => {
      const m = part.match(/^(\d{4})-(\d{1,2})$/);
      if (m) return `${MONTHS[Number(m[2]) - 1] || ''} ${m[1]}`.trim();
      return part.trim();
    })
    .join(' — ');
};

const STOP = new Set([
  'and', 'the', 'of', 'in', 'to', 'with', 'for', 'a', 'an', 'at', 'on', 'using', 'by',
  'from', 'via', 'into', 'as', 'or', 'my', 'our', 'is', 'it', 'be', 'we', 'i',
]);

/** Infer a project glyph from its title/description, so any content works. */
export const projectGlyph = ({ title = '', about = '' } = {}) => {
  const t = `${title} ${about}`.toLowerCase();
  if (/design|ui|ux|figma|frontend|front-end/.test(t)) return 'easel';
  if (/ai|ml|machine|model|data|nlp|neural/.test(t)) return 'gem';
  if (/api|server|backend|back-end|micro/.test(t)) return 'cpu';
  if (/game|play|unity|canvas/.test(t)) return 'controller';
  if (/chat|social|community|message/.test(t)) return 'chat';
  return 'code';
};

/** Ranked vote of "skill-ish" words across the description. */
export const keywordsFrom = ({ title = '', about = '' }, max = 4) => {
  const words = `${title} ${about}`
    .replace(/[^a-zA-Z+#. ]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 1)
    .map(w => w.toLowerCase());
  const counts = {};
  const display = {};
  words.forEach(w => {
    if (STOP.has(w)) return;
    counts[w] = (counts[w] || 0) + 1;
  });
  return Object.keys(counts)
    .filter(w => w.length > 2)
    .sort((a, b) => counts[b] - counts[a] || a.localeCompare(b))
    .slice(0, max)
    .map(w => display[w] || w);
};
