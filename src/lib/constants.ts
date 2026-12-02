export type PersonaId = 'p1' | 'p2';

export interface PartnerProfile {
  id: PersonaId;
  displayName: string;
  realName: string;
  accentHex: string;
  accentSoft: string;
  accentBorder: string;
  roleLabel: string;
}

export interface SectionDefinition {
  id: 'cinema' | 'bucket-list' | 'games' | 'scratch';
  href: string;
  title: string;
  subtitle: string;
  description: string;
  accent: 'gold' | 'rose';
}

export const APP_CONFIG = {
  appName: 'سَهرَة',
  appNameEn: 'Sahra',
  tagline: 'عالمنا الهادي بالليل.. بين كلامنا، ضحكتنا، وأحلامنا سوا',
  startDate: process.env.NEXT_PUBLIC_START_DATE || '2026-08-03',
  partners: {
    p1: {
      id: 'p1',
      displayName: 'بسبس',
      realName: 'عمرو',
      accentHex: 'var(--accent-gold)',
      accentSoft: 'rgba(247, 204, 142, 0.16)',
      accentBorder: 'rgba(247, 204, 142, 0.42)',
      roleLabel: 'بسبس',
    },
    p2: {
      id: 'p2',
      displayName: 'لولو',
      realName: 'لولو',
      accentHex: 'var(--accent-rose)',
      accentSoft: 'rgba(245, 148, 173, 0.16)',
      accentBorder: 'rgba(245, 148, 173, 0.44)',
      roleLabel: 'لولو',
    },
  } satisfies Record<PersonaId, PartnerProfile>,
  besbesNudgeReplies: [
    'يا عيون وروح بسبس إنتي.. وجودك لوحده بيخلّي أي ليلة أحلى بكتير',
    'كل مرة بتندهي فيها يا لولو بحس إن الدنيا كلها راقت فجأة',
    'أحلى سهرة هي اللي إنتي فيها.. قلبي ومكاني دايماً ليكي وبس',
    'مفيش حاجة في الدنيا أهم عندي من راحتك وضحكتك يا عيون بسبس',
  ],
} as const;

export const DASHBOARD_SECTIONS: SectionDefinition[] = [
  {
    id: 'cinema',
    href: '/dashboard/cinema',
    title: 'سهرتنا قدام الشاشة',
    subtitle: 'السينما والأنمي',
    description: 'نختار فيلم أو أنمي نسهر عليه، ونسجّل رأينا وتقييماتنا سوا ليلة ورا ليلة.',
    accent: 'rose',
  },
  {
    id: 'games',
    href: '/dashboard/games',
    title: 'ضحكنا وتحدياتنا لايف',
    subtitle: 'ركن الألعاب الثنائية',
    description: '8 ألعاب بنلعبهم مع بعض في نفس اللحظة: عجلة الحظ، رسم وتخمين، Soccer Pool وغيرها.',
    accent: 'gold',
  },
  {
    id: 'bucket-list',
    href: '/dashboard/bucket-list',
    title: 'أحلامنا اللي هنعيشها سوا',
    subtitle: 'قائمة الأحلام',
    description: 'كل خروجة، سفرة، أو ذكرى نفسنا نحققها مع بعض، ونحتفل بكل حلم يكمل.',
    accent: 'gold',
  },
  {
    id: 'scratch',
    href: '/dashboard/scratch',
    title: 'مفاجآت مستخبية ليكي',
    subtitle: 'كروت الخدش',
    description: 'امسحوا الطبقة الدهبي واكتشفوا رسايل وكوبونات دلع مخصوصة لـ لولو وبسبس.',
    accent: 'rose',
  },
];

export function isValidPersona(value: string | null | undefined): value is PersonaId {
  return value === 'p1' || value === 'p2';
}

export function getPartnerProfile(persona: PersonaId): PartnerProfile {
  return APP_CONFIG.partners[persona];
}

export function getOtherPartnerProfile(persona: PersonaId): PartnerProfile {
  return persona === 'p1' ? APP_CONFIG.partners.p2 : APP_CONFIG.partners.p1;
}
