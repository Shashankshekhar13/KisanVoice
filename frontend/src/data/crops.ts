export interface SupportedCrop {
  id: string;
  en: string;
  hi: string;
  classes: number;
  problems: { en: string[]; hi: string[] };
}

export const SUPPORTED_CROPS: SupportedCrop[] = [
  {
    id: "tomato",
    en: "Tomato",
    hi: "टमाटर",
    classes: 10,
    problems: {
      en: [
        "Bacterial spot",
        "Early blight",
        "Late blight",
        "Leaf mold",
        "Septoria leaf spot",
        "Spider mites",
        "Target spot",
        "Yellow leaf curl virus",
        "Mosaic virus",
        "Healthy",
      ],
      hi: [
        "जीवाणु धब्बा",
        "अगेती झुलसा",
        "पछेती झुलसा",
        "पत्ती का फफूंद",
        "सेप्टोरिया धब्बा",
        "मकड़ी घुन",
        "टारगेट स्पॉट",
        "पीला पत्ता मरोड़ विषाणु",
        "मोज़ेक विषाणु",
        "स्वस्थ",
      ],
    },
  },
  {
    id: "potato",
    en: "Potato",
    hi: "आलू",
    classes: 3,
    problems: {
      en: ["Early blight", "Late blight", "Healthy"],
      hi: ["अगेती झुलसा", "पछेती झुलसा", "स्वस्थ"],
    },
  },
  {
    id: "maize",
    en: "Maize (Corn)",
    hi: "मक्का",
    classes: 4,
    problems: {
      en: ["Gray leaf spot", "Common rust", "Northern leaf blight", "Healthy"],
      hi: ["ग्रे लीफ स्पॉट", "कॉमन रस्ट", "नॉर्दर्न लीफ ब्लाइट", "स्वस्थ"],
    },
  },
  {
    id: "apple",
    en: "Apple",
    hi: "सेब",
    classes: 4,
    problems: {
      en: ["Apple scab", "Black rot", "Cedar apple rust", "Healthy"],
      hi: ["एप्पल स्कैब", "ब्लैक रॉट", "सीडर एप्पल रस्ट", "स्वस्थ"],
    },
  },
  {
    id: "grape",
    en: "Grape",
    hi: "अंगूर",
    classes: 4,
    problems: {
      en: ["Black rot", "Esca (Black measles)", "Leaf blight", "Healthy"],
      hi: ["ब्लैक रॉट", "एस्का", "लीफ ब्लाइट", "स्वस्थ"],
    },
  },
  {
    id: "pepper",
    en: "Bell Pepper",
    hi: "शिमला मिर्च",
    classes: 2,
    problems: {
      en: ["Bacterial spot", "Healthy"],
      hi: ["जीवाणु धब्बा", "स्वस्थ"],
    },
  },
  {
    id: "peach",
    en: "Peach",
    hi: "आड़ू",
    classes: 2,
    problems: {
      en: ["Bacterial spot", "Healthy"],
      hi: ["जीवाणु धब्बा", "स्वस्थ"],
    },
  },
  {
    id: "cherry",
    en: "Cherry",
    hi: "चेरी",
    classes: 2,
    problems: {
      en: ["Powdery mildew", "Healthy"],
      hi: ["पाउडरी मिल्ड्यू", "स्वस्थ"],
    },
  },
  {
    id: "strawberry",
    en: "Strawberry",
    hi: "स्ट्रॉबेरी",
    classes: 2,
    problems: {
      en: ["Leaf scorch", "Healthy"],
      hi: ["लीफ स्कॉर्च", "स्वस्थ"],
    },
  },
];

export const COMING_LATER_CROPS = {
  en: ["Blueberry", "Raspberry", "Soybean", "Orange", "Squash", "Rice", "Wheat", "Cotton"],
  hi: ["ब्लूबेरी", "रास्पबेरी", "सोयाबीन", "संतरा", "कद्दू", "धान", "गेहूं", "कपास"],
};

export const TOTAL_CLASSES = SUPPORTED_CROPS.reduce((sum, c) => sum + c.classes, 0);
