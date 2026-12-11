import type { CropCategory, CropSeason } from "../models/Crop";

export interface CropSeedItem {
  cropId: string;
  name: { en: string; hi: string };
  aliases: string[];
  category: CropCategory;
  seasons: CropSeason[];
  aiSupported: boolean;
  modelIdentifier: string | null;
  verifiedSources: { title: string; url: string }[];
}

const MULTICROP_MODEL_ID = "efficientnet_b0_multicrop";

export const CROP_SEED_DATA: CropSeedItem[] = [
  {
    cropId: "tomato",
    name: { en: "Tomato", hi: "टमाटर" },
    aliases: ["tomato", "tomatoes", "tamatar", "टमाटर"],
    category: "vegetable",
    seasons: ["kharif", "rabi", "zaid"],
    aiSupported: true,
    modelIdentifier: MULTICROP_MODEL_ID,
    verifiedSources: [],
  },
  {
    cropId: "potato",
    name: { en: "Potato", hi: "आलू" },
    aliases: ["potato", "potatoes", "aloo", "alu", "आलू"],
    category: "vegetable",
    seasons: ["rabi"],
    aiSupported: true,
    modelIdentifier: MULTICROP_MODEL_ID,
    verifiedSources: [],
  },
  {
    cropId: "maize",
    name: { en: "Maize (Corn)", hi: "मक्का" },
    aliases: ["maize", "corn", "makka", "bhutta", "मक्का", "भुट्टा"],
    category: "cereal",
    seasons: ["kharif", "rabi"],
    aiSupported: true,
    modelIdentifier: MULTICROP_MODEL_ID,
    verifiedSources: [],
  },
  {
    cropId: "apple",
    name: { en: "Apple", hi: "सेब" },
    aliases: ["apple", "apples", "seb", "सेब"],
    category: "fruit",
    seasons: ["perennial"],
    aiSupported: true,
    modelIdentifier: MULTICROP_MODEL_ID,
    verifiedSources: [],
  },
  {
    cropId: "grape",
    name: { en: "Grape", hi: "अंगूर" },
    aliases: ["grape", "grapes", "angoor", "angur", "अंगूर"],
    category: "fruit",
    seasons: ["perennial"],
    aiSupported: true,
    modelIdentifier: MULTICROP_MODEL_ID,
    verifiedSources: [],
  },
  {
    cropId: "pepper",
    name: { en: "Bell Pepper", hi: "शिमला मिर्च" },
    aliases: ["pepper", "bell pepper", "capsicum", "shimla mirch", "शिमला मिर्च"],
    category: "vegetable",
    seasons: ["kharif", "rabi"],
    aiSupported: true,
    modelIdentifier: MULTICROP_MODEL_ID,
    verifiedSources: [],
  },
  {
    cropId: "peach",
    name: { en: "Peach", hi: "आड़ू" },
    aliases: ["peach", "peaches", "aadu", "aadoo", "आड़ू"],
    category: "fruit",
    seasons: ["perennial"],
    aiSupported: true,
    modelIdentifier: MULTICROP_MODEL_ID,
    verifiedSources: [],
  },
  {
    cropId: "cherry",
    name: { en: "Cherry", hi: "चेरी" },
    aliases: ["cherry", "cherries", "चेरी"],
    category: "fruit",
    seasons: ["perennial"],
    aiSupported: true,
    modelIdentifier: MULTICROP_MODEL_ID,
    verifiedSources: [],
  },
  {
    cropId: "strawberry",
    name: { en: "Strawberry", hi: "स्ट्रॉबेरी" },
    aliases: ["strawberry", "strawberries", "स्ट्रॉबेरी"],
    category: "fruit",
    seasons: ["rabi"],
    aiSupported: true,
    modelIdentifier: MULTICROP_MODEL_ID,
    verifiedSources: [],
  },
  {
    cropId: "wheat",
    name: { en: "Wheat", hi: "गेहूं" },
    aliases: ["wheat", "gehun", "gehu", "गेहूं", "गेहूँ"],
    category: "cereal",
    seasons: ["rabi"],
    aiSupported: false,
    modelIdentifier: null,
    verifiedSources: [],
  },
];
