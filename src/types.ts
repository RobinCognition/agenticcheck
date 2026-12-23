export interface ScanSummary {
  id: string;
  scannedAt: string;
  url: string;
  shopName: string;
  domain: string;
  platform: string;
  score: number;
  grade: string;
  topFinding?: string;
}
export interface Finding {
  category: string;
  title: string;
  status: 'critical' | 'warning' | 'passed';
  detail: string;
  recommendation: string;
  score: number;
  max: number;
}
export interface Scan extends ScanSummary {
  categories: { id: string; title: string; max: number; score: number }[];
  findings: Finding[];
  nextSteps: Finding[];
  metadata: {
    product: { url: string; verified: boolean; detail: string } | null;
    robots: { status: string; bots: { name: string; status: 'allowed' | 'blocked' | 'unknown' }[] };
  };
}
export interface StyleResult {
  analysis: { styles: string[]; occasion: string; season: string | null; fit: string | null; palette: string[]; budget: number | null; country: string; gender: string };
  items: { name: string; color: string; price: number; range: [number, number]; note: string }[];
  total: number;
  shops: { name: string; url: string; domain: string; tier: string; value: number; range: [number, number]; strength: string; caveat: string; delivery: string; why: string; match: number; shopUrl: string; isAffiliate: boolean; searchUrl: string; isSearchAffiliate: boolean; searchViaWeb: boolean; searchQuery: string }[];
  tightBrandBudget: boolean;
  disclaimer: string;
}
