import { useEffect, useRef, useState } from "react";
import type { IconType } from "react-icons";
import {
  PiBankDuotone,
  PiBriefcaseDuotone,
  PiBuildingOfficeDuotone,
  PiBuildingsDuotone,
  PiCalculatorDuotone,
  PiCertificateDuotone,
  PiChalkboardTeacherDuotone,
  PiChartLineUpDuotone,
  PiCodeDuotone,
  PiExamDuotone,
  PiFirstAidKitDuotone,
  PiGearSixDuotone,
  PiGraduationCapDuotone,
  PiMapTrifoldDuotone,
  PiPoliceCarDuotone,
  PiScalesDuotone,
  PiShieldStarDuotone,
  PiStampDuotone,
  PiStudentDuotone,
  PiTrainDuotone,
  PiUmbrellaDuotone,
} from "react-icons/pi";
import { cn } from "@/lib/utils";

// Category names are free text from the admin panel, so visuals are matched
// by keyword. Anything unmatched still gets a stable icon + tone (hashed), so
// a new category never renders blank.

export type Tone = {
  /** Icon tile gradient. */
  tile: string;
  /** Soft tinted background for larger surfaces. */
  soft: string;
  /** Text accent. */
  text: string;
  /** Raw hex, for SVG/inline accents. */
  hex: string;
};

export const TONES: Record<string, Tone> = {
  blue: {
    tile: "from-[#2563eb] to-[#4f7cf6]",
    soft: "bg-[#eef3ff]",
    text: "text-[#2b55d9]",
    hex: "#2563eb",
  },
  violet: {
    tile: "from-[#7c3aed] to-[#a78bfa]",
    soft: "bg-[#f3efff]",
    text: "text-[#6a3fe6]",
    hex: "#7c3aed",
  },
  green: {
    tile: "from-[#16b978] to-[#3ad69a]",
    soft: "bg-[#e9faf2]",
    text: "text-[#0f8f5c]",
    hex: "#16b978",
  },
  amber: {
    tile: "from-[#f59e0b] to-[#fbbf24]",
    soft: "bg-[#fff6e6]",
    text: "text-[#b86e00]",
    hex: "#f59e0b",
  },
  coral: {
    tile: "from-[#f43f5e] to-[#fb7185]",
    soft: "bg-[#fff0f2]",
    text: "text-[#d02848]",
    hex: "#f43f5e",
  },
  teal: {
    tile: "from-[#0ea5b7] to-[#38c7d6]",
    soft: "bg-[#e8f8fa]",
    text: "text-[#0b7f8d]",
    hex: "#0ea5b7",
  },
  indigo: {
    tile: "from-[#4f46e5] to-[#7c74ff]",
    soft: "bg-[#efeeff]",
    text: "text-[#4038c8]",
    hex: "#4f46e5",
  },
  slate: {
    tile: "from-[#334155] to-[#64748b]",
    soft: "bg-[#f1f4f8]",
    text: "text-[#334155]",
    hex: "#475569",
  },
};

const RULES: { match: RegExp; icon: IconType; tone: keyof typeof TONES }[] = [
  { match: /\bssc\b|staff selection/i, icon: PiStampDuotone, tone: "blue" },
  { match: /bank/i, icon: PiBankDuotone, tone: "green" },
  { match: /civil|upsc|ias/i, icon: PiBuildingOfficeDuotone, tone: "violet" },
  { match: /defen[cs]e|army|navy|air ?force|nda|cds/i, icon: PiShieldStarDuotone, tone: "slate" },
  { match: /rail|rrb/i, icon: PiTrainDuotone, tone: "coral" },
  { match: /engineer/i, icon: PiGearSixDuotone, tone: "indigo" },
  { match: /insurance|\blic\b/i, icon: PiUmbrellaDuotone, tone: "teal" },
  { match: /police|constable/i, icon: PiPoliceCarDuotone, tone: "blue" },
  { match: /teach|tet|ctet/i, icon: PiChalkboardTeacherDuotone, tone: "amber" },
  { match: /state|\bup\b|wbpsc|psc|bihar|mp /i, icon: PiMapTrifoldDuotone, tone: "green" },
  { match: /judici|law|court/i, icon: PiScalesDuotone, tone: "violet" },
  { match: /nurs|medical|health/i, icon: PiFirstAidKitDuotone, tone: "coral" },
  { match: /mba|management|marketing/i, icon: PiBriefcaseDuotone, tone: "amber" },
  { match: /data|analytics/i, icon: PiChartLineUpDuotone, tone: "teal" },
  { match: /software|develop|coding/i, icon: PiCodeDuotone, tone: "indigo" },
  { match: /account|commerce/i, icon: PiCalculatorDuotone, tone: "green" },
  { match: /regulat|sebi|rbi/i, icon: PiBuildingsDuotone, tone: "slate" },
  { match: /cuet|ug|entrance|pg/i, icon: PiGraduationCapDuotone, tone: "violet" },
  { match: /campus|placement|skill/i, icon: PiStudentDuotone, tone: "blue" },
  { match: /cet|nra/i, icon: PiCertificateDuotone, tone: "amber" },
];

const FALLBACK_TONES = Object.keys(TONES);

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function categoryVisual(name: string): { icon: IconType; tone: Tone; toneKey: string } {
  const rule = RULES.find((r) => r.match.test(name ?? ""));
  if (rule) return { icon: rule.icon, tone: TONES[rule.tone], toneKey: rule.tone };
  const key = FALLBACK_TONES[hash(name ?? "") % FALLBACK_TONES.length];
  return { icon: PiExamDuotone, tone: TONES[key], toneKey: key };
}

// Official authority marks for the main exam categories — unaltered copies of
// logos admins uploaded for the exams themselves (public/images/exam-authorities,
// provenance in CREDITS.md there). Matched on the WHOLE category name, so an
// exam such as "SBI PO" never borrows the IBPS mark; everything else keeps
// the icon tile above.
const AUTHORITY_LOGOS: { match: RegExp; src: string; alt: string }[] = [
  { match: /^ssc( exams?)?$/i, src: "/images/exam-authorities/ssc.webp", alt: "Staff Selection Commission" },
  { match: /^bank(ing)?( exams?)?$/i, src: "/images/exam-authorities/ibps.png", alt: "IBPS" },
  { match: /^(upsc|civil services?)( exams?)?$/i, src: "/images/exam-authorities/upsc.png", alt: "UPSC" },
  { match: /^defen[cs]e( exams?)?$/i, src: "/images/exam-authorities/indian-army.png", alt: "Indian Army" },
  { match: /^engineering( recruitment)?( exams?)?$/i, src: "/images/exam-authorities/bhel.png", alt: "BHEL" },
  { match: /^insurance( exams?)?$/i, src: "/images/exam-authorities/lic.png", alt: "LIC" },
];

export function categoryLogo(name: string) {
  const n = (name ?? "").trim().replace(/\s+/g, " ");
  return AUTHORITY_LOGOS.find((l) => l.match.test(n));
}

/**
 * Tile for a category (or any named thing): the authority's logo for the main
 * categories, otherwise a gradient icon. A logo that fails to load falls back
 * to the icon too.
 */
export function CategoryGlyph({
  name,
  className,
  iconClassName,
}: {
  name: string;
  className?: string;
  iconClassName?: string;
}) {
  const logo = categoryLogo(name);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  useEffect(() => setFailed(false), [logo?.src]);
  // A server-rendered image can error before hydration, unseen by onError.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, [logo?.src]);

  if (logo && !failed) {
    return (
      <span
        className={cn(
          "grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white ring-1 ring-black/5",
          className,
        )}
        title={logo.alt}
      >
        <img
          ref={imgRef}
          src={logo.src}
          alt=""
          width={100}
          height={100}
          decoding="async"
          draggable={false}
          className="h-full w-full object-contain"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }

  const { icon: Icon, tone } = categoryVisual(name);
  return (
    <span
      className={cn(
        "relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-linear-to-br text-white shadow-sm",
        tone.tile,
        className,
      )}
    >
      <span className="absolute inset-0 rounded-[inherit] bg-linear-to-b from-white/25 to-transparent" />
      <Icon className={cn("relative h-[55%] w-[55%]", iconClassName)} />
    </span>
  );
}
