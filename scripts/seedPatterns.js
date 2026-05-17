const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const ASSETS_DIR = path.join(ROOT, "miniprogram", "assets");
const PATTERN_DIR = path.join(ASSETS_DIR, "images", "people_patterns");
const QRCODE_DIR = path.join(ASSETS_DIR, "images", "qrcodes");
const INTRO_PATH = path.join(ASSETS_DIR, "people_intro.json");
const OUTPUT_DIR = path.join(__dirname, "out");

function listDirectories(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

function listImages(dir) {
  return fs
    .readdirSync(dir)
    .filter((file) => /\.(jpg|jpeg|png)$/i.test(file))
    .sort((a, b) => a.localeCompare(b));
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function pickQrCode(ethnic) {
  const candidates = [
    `${ethnic}.png`,
    `${ethnic}.jpg`,
    `${ethnic}.jpeg`,
  ];

  for (const file of candidates) {
    const fullPath = path.join(QRCODE_DIR, file);
    if (fs.existsSync(fullPath)) {
      return `/assets/images/qrcodes/${file}`;
    }
  }

  return "";
}

function buildIntro(ethnic, introMap) {
  const raw = introMap[ethnic];
  if (!raw) {
    return `${ethnic}传统纹样，取自民族图案资料。`;
  }
  const firstSentence = raw.split("，")[0];
  return `${firstSentence}。`;
}

function main() {
  ensureDir(OUTPUT_DIR);

  const introMap = JSON.parse(fs.readFileSync(INTRO_PATH, "utf8"));
  const ethnicGroups = listDirectories(PATTERN_DIR).sort((a, b) =>
    a.localeCompare(b)
  );

  const categories = ethnicGroups.map((name, index) => ({
    _id: `cat_${String(index + 1).padStart(3, "0")}`,
    name,
    sort: index + 1,
    coverImage: "",
  }));

  const patterns = [];

  ethnicGroups.forEach((ethnic, ethnicIndex) => {
    const dir = path.join(PATTERN_DIR, ethnic);
    const images = listImages(dir);
    const qrCode = pickQrCode(ethnic);

    images.forEach((image, index) => {
      patterns.push({
        _id: `pattern_${String(ethnicIndex + 1).padStart(2, "0")}_${String(
          index + 1
        ).padStart(3, "0")}`,
        name: `${ethnic}纹样${index + 1}`,
        ethnic,
        imageUrl: `/assets/images/people_patterns/${ethnic}/${image}`,
        intro: buildIntro(ethnic, introMap),
        likes: 0,
        favorites: 0,
        isRecommend: index === 0,
        arQrCode: qrCode,
        createdAt: "2026-05-17",
      });
    });
  });

  fs.writeFileSync(
    path.join(OUTPUT_DIR, "categories.json"),
    JSON.stringify(categories, null, 2),
    "utf8"
  );
  fs.writeFileSync(
    path.join(OUTPUT_DIR, "patterns.json"),
    JSON.stringify(patterns, null, 2),
    "utf8"
  );

  console.log(`Generated ${categories.length} categories`);
  console.log(`Generated ${patterns.length} patterns`);
  console.log(`Output: ${OUTPUT_DIR}`);
}

main();
