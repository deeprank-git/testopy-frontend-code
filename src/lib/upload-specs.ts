// What to upload for each image field, shown behind the ⓘ next to it
// (components/site/UploadInfo). Sizes follow how each image is displayed;
// the server stores files as uploaded (no resizing) and accepts up to 20 MB
// (middleware/upload.js), so smaller files load faster for students.

export type UploadSpec = {
  title: string;
  shape: string;
  size: string;
  format: string;
  fileSize: string;
  tips: string[];
};

const LOGO: Omit<UploadSpec, "title" | "tips"> = {
  shape: "Square (1:1). Slightly wide is fine, up to 1.4 : 1 (e.g. 700 × 500 px).",
  size: "512 × 512 px (at least 256 × 256 px)",
  format: "PNG or WebP with a transparent or white background",
  fileSize: "Under 200 KB is ideal (20 MB max)",
};

export const UPLOAD_SPECS = {
  categoryLogo: {
    title: "Category logo",
    ...LOGO,
    tips: [
      "Shown on a white tile, fitted in full (never cropped).",
      "Also shown for every test series in this category that has no logo of its own.",
      "A wider image (more than 1.45 : 1, like a banner) is replaced by the exam's initials.",
    ],
  },
  seriesLogo: {
    title: "Test series logo",
    ...LOGO,
    tips: [
      "Shown on a white tile, fitted in full (never cropped).",
      "Optional: without one, the category's logo is shown.",
      "A wider image (more than 1.45 : 1, like a banner) is replaced by the exam's initials.",
    ],
  },
  currentAffairsImage: {
    title: "Current affairs image",
    shape: "Landscape, 16:10",
    size: "1200 × 750 px (at least 800 × 500 px)",
    format: "JPG or WebP for photos; PNG for graphics with text",
    fileSize: "Under 300 KB is ideal (20 MB max)",
    tips: [
      "Cards crop it to fill their box, so keep the subject in the centre.",
      "The article page shows the whole image, up to 440 px tall.",
    ],
  },
  pdfThumbnail: {
    title: "PDF thumbnail",
    shape: "Landscape, 16:9",
    size: "1280 × 720 px (at least 640 × 360 px)",
    format: "JPG, PNG or WebP",
    fileSize: "Under 200 KB is ideal (20 MB max)",
    tips: [
      "Cropped to fill the card, so keep text and the subject in the centre.",
      "Optional: without one, a PDF icon is shown.",
    ],
  },
  typingThumbnail: {
    title: "Typing test thumbnail",
    shape: "Landscape, 16:9",
    size: "1280 × 720 px (at least 640 × 360 px)",
    format: "JPG, PNG or WebP",
    fileSize: "Under 200 KB is ideal (20 MB max)",
    tips: [
      "Shown in full on the typing test list. Smaller cards elsewhere crop it, so keep the subject in the centre.",
      "Optional: without one, a tile with the test's language is shown.",
    ],
  },
  questionImage: {
    title: "Question image",
    shape: "Any. Landscape or square reads best on phones.",
    size: "800–1200 px wide",
    format: "PNG for diagrams, tables and text; JPG or WebP for photos",
    fileSize: "Under 200 KB is ideal (20 MB max)",
    tips: [
      "Shown whole (never cropped) under the question text. Students can tap it to enlarge.",
      "Use it for figures, graphs, tables or passages. Question text is still required.",
      "Crop empty space around the figure, and don't mark the answer on it.",
    ],
  },
  optionImage: {
    title: "Option image",
    shape: "Any. Give all options of a question the same shape.",
    size: "300–600 px wide",
    format: "PNG for diagrams and symbols; JPG or WebP for photos",
    fileSize: "Under 100 KB is ideal (20 MB max)",
    tips: [
      "An option can have text, an image, or both.",
      "Shown whole (never cropped), smaller than the question image. Students can enlarge it.",
      "Don't include the letter A–E in the picture; it's shown beside it.",
    ],
  },
  explanationImage: {
    title: "Explanation image",
    shape: "Any. Landscape or square reads best on phones.",
    size: "800–1200 px wide",
    format: "PNG for diagrams and worked steps; JPG or WebP for photos",
    fileSize: "Under 200 KB is ideal (20 MB max)",
    tips: [
      "Shown whole (never cropped) with the explanation, only after the student submits.",
      "Works with or without explanation text.",
    ],
  },
  siteLogo: {
    title: "Site logo",
    shape: "Horizontal, about 3:1 to 4:1 (the built-in logo is 926 × 279 px)",
    size: "About 900 × 270 px (at least 160 px tall)",
    format: "Transparent PNG or WebP",
    fileSize: "Under 100 KB is ideal (20 MB max)",
    tips: [
      "Shown 28–40 px tall in the header, sidebar and footer; the width follows.",
      "Trim empty space around the logo so it doesn't look small.",
    ],
  },
  shareImage: {
    title: "Share image",
    shape: "Wide, 1.91 : 1",
    size: "1200 × 630 px (at least 600 × 315 px)",
    format: "PNG or JPG (WebP and SVG don't show in WhatsApp and some other apps)",
    fileSize: "Under 300 KB, or WhatsApp may not show it (20 MB max)",
    tips: [
      "Shown when a link to the site is shared on WhatsApp, Telegram, Facebook, X and others.",
      "Some apps crop it to a square, so keep the logo and text in the centre.",
      "Apps cache previews: a new image may take a while to show for links already shared.",
    ],
  },
  profilePhoto: {
    title: "Profile photo",
    shape: "Square (1:1)",
    size: "400 × 400 px or larger",
    format: "JPG, PNG or WebP",
    fileSize: "Under 1 MB is ideal (20 MB max)",
    tips: ["Cropped to a circle, so keep your face in the centre."],
  },
  media: {
    title: "Media library",
    shape: "Any",
    size: "Use the size where the file will appear",
    format: "Images, videos or PDFs",
    fileSize: "20 MB max per file",
    tips: ["For images, smaller files (under 500 KB) load faster for students."],
  },
} satisfies Record<string, UploadSpec>;

export type UploadSpecKey = keyof typeof UPLOAD_SPECS;
