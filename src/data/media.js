// Images extracted from the original Adhikar design file
const designAssets = {
  avatar: "9d7cdec8c7e1372a2f3e1fe4102df570475a59b5",
  architect: "21622ad4c4863fe76b0d215639fffc7c2fe6b9ed",
  owner: "9a649fb8a3afed535b98adad2cb084b3de938119",
  mason: "75e13b0270b5654f597e3873ca973d97d15fb854",
  evergreen: "97e819abf26225f8bb4ae5ef755d71f98946ab41",
  sunset: "404edd9acee224adc2daf7e365c128628c3e864b",
  riverside: "0bd1142166af397cd3c6539b95b1214d3a7f5d5d",
  greenfield: "f96a3b06c9c725b96b114bd75740cf09daeb93d5",
  maple: "b23a2c790d49bc05471aff7543b030f400281c9f",
  desert: "dac72133164dcee0b8494ee4497182eec556d070",
  thailand: "a30760ca65c86938eedd55f92a6893024ac95e0d",
  goa: "dfd4bf2e9dea4c7974831f55c74b97541f46a95d",
  beach: "fe778fe573d08b806bb8d64ff85a34d0f54044b7",
  fort: "4e3a07fa7317bda6ec179f401810cb53b0caad6a",
  sea: "d6357b9b6e6123654b1d771c58a4ce8d17d89dea",
  living: "28f432729edde097b5cdefb52a62b95b38477bb0",
  bedroom: "3c13f1d6d9b10367f6e3532c5224e329955b9acf",
  award: "16a8532d231ef849483934654c821934f8a9e031",
  dubai: "47fd1ac99ee30cb083d138336e765b10e5801795",
  skyline: "d8f1383c3aec87b74ca1a82b7f427d49d994f42c",
  camels: "01d9c2acc1acbed82e9a3a9a57ee7b5d5b08bf2f",
  burj: "5a28b5868dc92251647ac558d8b9c2b38697cbaa",
  paris: "c8489f611e2836706634a882eac28fc0e295e441",
  adhesive: "893030f7dd33b2b30c311d3417f96e431a0b9914",
  construction: "885f44134da891f1b9801c9a8a8926c3d66a579a",
  building: "32ec064e10b55a43a1538e54769e81e0434e4e61",
  k50: "75edcdabac111a65f0ac928d0d76a09c7a6f9141",
  k60: "f5a2a9dc7bd282d985d88fb3e4a1da8b866fe733",
  k80: "853fa2f9e5456c57d2a11b7a223a746500008aac",
  k90: "3d65aefe0298769496464f2f6f1dd582a244d6b5",
  grout: "830a5b9540437b42dc9de9bc681f6fb921250f33",
  bucket: "42d10b58ca89487aebade6c834c76ca4ee2d649c",
};

// Illustrative photography (Unsplash License), stored locally in public/assets/media
const mediaAssets = [
  "phone", "headphones", "watch", "tv", "laptop", "drill", "speaker", "mixer",
  "hotel", "resort", "food", "temple", "market", "bangkok", "island", "thaifood",
  "room", "dinner", "kerala", "bali",
];

// Product packs, trimmed and centred on one canvas so every pack renders at the same scale
const productAssets = ["k50", "k60", "k80", "k90", "grout", "bucket", "grout1kg"];

export function img(key) {
  if (!key) return "";
  if (key.startsWith("/") || key.startsWith("data:") || key.startsWith("blob:")) return key;
  if (productAssets.includes(key)) return `/assets/products/${key}.webp`;
  if (designAssets[key]) return `/assets/${designAssets[key]}.webp`;
  if (mediaAssets.includes(key)) return `/assets/media/${key}.jpg`;
  return "";
}

// 3D pack model for each product (file name in /assets/products3d). Products without one show a flat photo.
export const PRODUCT_MODELS = {
  k50: "k50",
  k60: "k60_white",
  k80: "k80_white",
  k90: "k90_white",
  infinity: "infinia",
};
