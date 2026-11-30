/* Luma Prints original design templates.
   Preview sample photos in /img/samples/ are for gallery thumbnails only.
   Applying a template leaves photo slots empty. No third-party design assets. */
(function (global) {
  "use strict";

  var CARD = "5x7 (Pack of 25)";
  var PRINT_46 = "4x6";
  var PRINT_57 = "5x7";
  var PRINT_810 = "8x10";

  var SAMPLES = [
    "img/samples/tree.jpg",
    "img/samples/path.jpg",
    "img/samples/snow.jpg",
    "img/samples/cocoa.jpg",
    "img/samples/wreath.jpg",
    "img/samples/hearth.jpg",
    "img/samples/picnic.jpg",
    "img/samples/travel.jpg",
    "img/samples/pet.jpg",
    "img/samples/baby.jpg",
    "img/samples/cake.jpg",
    "img/samples/floral.jpg",
    "img/samples/grad.jpg"
  ];

  function t(id, role, text, x, y, w, fontId, fontSize, color, align, extra) {
    var o = {
      id: id,
      role: role,
      text: text,
      x: x,
      y: y,
      w: w,
      fontId: fontId,
      fontSize: fontSize,
      color: color,
      align: align || "center"
    };
    if (extra) {
      Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    }
    return o;
  }

  function stk(type, x, y, scale, rotation, tint) {
    var s = { type: type, x: x, y: y, scale: scale, rotation: rotation || 0 };
    if (tint) s.tint = tint;
    return s;
  }

  function noteBack(greeting, message, from, year, bg, ink, mute, font, stickers) {
    return {
      layoutId: "back-message",
      backgroundId: bg,
      borderId: "none",
      borderColor: "#ffffff",
      radius: 0,
      texts: [
        t("greeting", "greeting", greeting, 0.10, 0.16, 0.80, font || "serif", 0.055, ink || "#2A2622"),
        t("message", "message", message, 0.12, 0.36, 0.76, "body", 0.034, mute || "#3A3734"),
        t("from", "from", from || "Your Family Name", 0.10, 0.68, 0.80, "serif", 0.034, ink || "#2A2622"),
        t("year", "year", year || "2026", 0.10, 0.82, 0.80, "sans", 0.026, mute || "#5C534A")
      ],
      stickers: stickers || []
    };
  }

  var TEMPLATES = [
    {
      id: "classic-christmas",
      name: "Classic Christmas",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Traditional cream, cranberry, and forest green with holly and a Christmas tree.",
      samples: ["tree.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "ivory",
        borderId: "color",
        borderColor: "#7A2E2A",
        radius: 0,
        texts: [
          t("greeting", "greeting", "Merry Christmas", 0.08, 0.64, 0.84, "playfair", 0.068, "#7A2E2A"),
          t("from", "from", "Your Family Name", 0.08, 0.76, 0.84, "body", 0.03, "#2A2622"),
          t("year", "year", "2026", 0.08, 0.86, 0.84, "cinzel", 0.024, "#1F4E3D")
        ],
        stickers: [
          stk("holly", 0.14, 0.90, 0.13, -12),
          stk("tree", 0.86, 0.88, 0.14, 0),
          stk("ornament", 0.86, 0.14, 0.11, 8)
        ]
      },
      back: noteBack(
        "A note from our family",
        "May your days be merry, bright, and full of good company.",
        "With love, Your Family Name",
        "2026",
        "ivory",
        "#2A2622",
        "#5C534A",
        "playfair",
        [stk("holly", 0.5, 0.10, 0.14)]
      )
    },
    {
      id: "modern-minimal",
      name: "Modern Minimal",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Quiet ivory space, simple type, and a single gold star.",
      samples: ["path.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "white",
        borderId: "none",
        borderColor: "#ffffff",
        radius: 0,
        texts: [
          t("greeting", "greeting", "happy holidays", 0.08, 0.66, 0.84, "montserrat", 0.042, "#2A2622"),
          t("from", "from", "Your Family Name", 0.08, 0.76, 0.84, "body", 0.026, "#5C534A"),
          t("year", "year", "2026", 0.08, 0.86, 0.84, "sans", 0.022, "#5C534A")
        ],
        stickers: [stk("star", 0.5, 0.93, 0.08, 0, "#C4A36A")]
      },
      back: noteBack(
        "with love",
        "Wishing you a calm and joyful season.",
        "Your Family Name",
        "2026",
        "white",
        "#2A2622",
        "#5C534A",
        "montserrat",
        [stk("star", 0.5, 0.10, 0.08, 0, "#C4A36A")]
      )
    },
    {
      id: "gold-elegant",
      name: "Gold Elegant",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Ivory and gold with formal lettering and corner flourishes.",
      samples: ["floral.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "ivory",
        borderId: "color",
        borderColor: "#C4A36A",
        radius: 0,
        texts: [
          t("greeting", "greeting", "SEASON'S GREETINGS", 0.08, 0.64, 0.84, "cinzel", 0.038, "#2A2622"),
          t("from", "from", "Your Family Name", 0.08, 0.75, 0.84, "cormorant", 0.036, "#6B5A3A"),
          t("year", "year", "2026", 0.08, 0.86, 0.84, "cinzel", 0.022, "#9A7A48")
        ],
        stickers: [
          stk("flourish-corner", 0.14, 0.10, 0.16, 0, "#C4A36A"),
          stk("flourish-corner", 0.86, 0.10, 0.16, 90, "#C4A36A"),
          stk("star", 0.5, 0.93, 0.08, 0, "#C4A36A")
        ]
      },
      back: noteBack(
        "With gratitude",
        "May this season bring you peace, warmth, and every good thing.",
        "Your Family Name",
        "2026",
        "ivory",
        "#2A2622",
        "#6B5A3A",
        "cinzel",
        [stk("flourish-corner", 0.14, 0.10, 0.16, 0, "#C4A36A"), stk("flourish-corner", 0.86, 0.10, 0.16, 90, "#C4A36A")]
      )
    },
    {
      id: "kraft-rustic",
      name: "Kraft Rustic",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Warm kraft paper, pine branches, and handwritten-style type.",
      samples: ["hearth.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "kraft",
        borderId: "none",
        borderColor: "#ffffff",
        radius: 0,
        texts: [
          t("greeting", "greeting", "Happy Holidays", 0.08, 0.64, 0.84, "mountains", 0.07, "#3A2A1A"),
          t("from", "from", "Your Family Name", 0.08, 0.76, 0.84, "amatic", 0.04, "#3A2A1A"),
          t("year", "year", "2026", 0.08, 0.86, 0.84, "body", 0.024, "#4A3A28")
        ],
        stickers: [
          stk("pine-branch", 0.16, 0.90, 0.18, -20),
          stk("pinecone", 0.86, 0.88, 0.13),
          stk("pine-branch", 0.86, 0.12, 0.16, 150)
        ]
      },
      back: noteBack(
        "From our home to yours",
        "Hoping your season is simple, warm, and full of rest.",
        "Your Family Name",
        "2026",
        "kraft",
        "#3A2A1A",
        "#4A3A28",
        "mountains",
        [stk("pine-branch", 0.5, 0.10, 0.16)]
      )
    },
    {
      id: "navy-winter",
      name: "Navy Winter",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Deep navy, gold type, and a scattering of snowflakes.",
      samples: ["snow.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "navy",
        borderId: "none",
        borderColor: "#ffffff",
        radius: 0,
        texts: [
          t("greeting", "greeting", "Happy Holidays", 0.08, 0.64, 0.84, "cormorant", 0.07, "#F4EFE8"),
          t("from", "from", "Your Family Name", 0.08, 0.76, 0.84, "body", 0.028, "#D8C08A"),
          t("year", "year", "2026", 0.08, 0.86, 0.84, "cinzel", 0.022, "#C4A36A")
        ],
        stickers: [
          stk("snowflake", 0.12, 0.12, 0.10, 0, "#E8D9B8"),
          stk("snowflake-lace", 0.88, 0.14, 0.11, 15, "#E8D9B8"),
          stk("snowflake-crystal", 0.14, 0.88, 0.10, 0, "#E8D9B8"),
          stk("star", 0.88, 0.86, 0.09, 0, "#C4A36A")
        ]
      },
      back: noteBack(
        "Warmest wishes",
        "May winter be kind, and the new year even brighter.",
        "Your Family Name",
        "2026",
        "navy",
        "#F4EFE8",
        "#D8C08A",
        "cormorant",
        [stk("snowflake", 0.5, 0.10, 0.12, 0, "#E8D9B8")]
      )
    },
    {
      id: "feliz-navidad",
      name: "Feliz Navidad",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "A bilingual holiday card with Feliz Navidad and Merry Christmas.",
      samples: ["wreath.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "cranberry",
        borderId: "color",
        borderColor: "#C4A36A",
        radius: 0,
        texts: [
          t("greeting", "greeting", "Feliz Navidad", 0.08, 0.63, 0.84, "great-vibes", 0.078, "#FAF7F2"),
          t("from", "from", "Merry Christmas", 0.08, 0.75, 0.84, "playfair", 0.032, "#F4EFE8"),
          t("year", "year", "Your Family Name  ·  2026", 0.08, 0.86, 0.84, "body", 0.024, "#E8D9B8")
        ],
        stickers: [
          stk("ornament-gold", 0.14, 0.14, 0.12),
          stk("holly", 0.86, 0.88, 0.13),
          stk("star", 0.14, 0.88, 0.1, 0, "#C4A36A")
        ]
      },
      back: noteBack(
        "Con cariño",
        "Wishing you joy this season  ·  Les deseamos mucha alegría.",
        "Your Family Name",
        "2026",
        "ivory",
        "#7A2E2A",
        "#5C534A",
        "great-vibes",
        [stk("holly", 0.5, 0.10, 0.14)]
      )
    },
    {
      id: "family-collage",
      name: "Family Collage",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Six photos of your people, with a simple holiday greeting below.",
      samples: ["tree.jpg","path.jpg","snow.jpg","cocoa.jpg","wreath.jpg","hearth.jpg"],
      front: {
        layoutId: "grid-6",
        backgroundId: "ivory",
        borderId: "none",
        borderColor: "#ffffff",
        radius: 0,
        texts: [
          t("greeting", "greeting", "Happy Holidays", 0.06, 0.78, 0.88, "playfair", 0.05, "#1F4E3D"),
          t("from", "from", "Your Family Name", 0.06, 0.86, 0.88, "body", 0.026, "#2A2622"),
          t("year", "year", "2026", 0.06, 0.92, 0.88, "sans", 0.02, "#5C534A")
        ],
        stickers: [
          stk("holly", 0.1, 0.86, 0.1),
          stk("star", 0.9, 0.86, 0.09, 0, "#C4A36A")
        ]
      },
      back: {
        layoutId: "back-photo",
        backgroundId: "ivory",
        borderId: "none",
        borderColor: "#ffffff",
        radius: 0,
        texts: [
          t("message", "message", "So grateful for another year together.", 0.08, 0.64, 0.84, "serif", 0.038, "#2A2622"),
          t("from", "from", "Your Family Name", 0.08, 0.80, 0.84, "body", 0.028, "#5C534A")
        ],
        stickers: [stk("heart", 0.5, 0.92, 0.08, 0, "#B23A48")]
      }
    },
    {
      id: "new-year-2027",
      name: "New Year 2027",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Midnight navy and gold to welcome 2027.",
      samples: ["path.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "charcoal",
        borderId: "color",
        borderColor: "#C4A36A",
        radius: 0,
        texts: [
          t("greeting", "greeting", "Happy New Year", 0.08, 0.63, 0.84, "playfair", 0.055, "#F4EFE8"),
          t("year", "year", "2027", 0.08, 0.74, 0.84, "cinzel", 0.08, "#C4A36A"),
          t("from", "from", "Your Family Name", 0.08, 0.88, 0.84, "body", 0.026, "#D8C08A")
        ],
        stickers: [
          stk("sparkles", 0.14, 0.14, 0.14, 0, "#E8D9B8"),
          stk("sparkle", 0.88, 0.14, 0.1, 0, "#C4A36A"),
          stk("star-twinkle", 0.88, 0.88, 0.12, 0, "#E8D9B8")
        ]
      },
      back: noteBack(
        "Cheers to the year ahead",
        "May 2027 bring health, laughter, and new adventures.",
        "Your Family Name",
        "2027",
        "charcoal",
        "#F4EFE8",
        "#D8C08A",
        "playfair",
        [stk("sparkle", 0.5, 0.10, 0.12, 0, "#C4A36A")]
      )
    },
    {
      id: "seasons-greetings",
      name: "Season's Greetings",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "A classic script greeting with a wreath and soft cream paper.",
      samples: ["wreath.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "cream",
        borderId: "none",
        borderColor: "#ffffff",
        radius: 0,
        texts: [
          t("greeting", "greeting", "Season's Greetings", 0.08, 0.64, 0.84, "great-vibes", 0.072, "#1F4E3D"),
          t("from", "from", "Your Family Name", 0.08, 0.76, 0.84, "lora", 0.03, "#2A2622"),
          t("year", "year", "2026", 0.08, 0.86, 0.84, "cinzel", 0.022, "#5C534A")
        ],
        stickers: [
          stk("wreath", 0.5, 0.93, 0.12),
          stk("ornament-gold", 0.12, 0.12, 0.11)
        ]
      },
      back: noteBack(
        "Season's Greetings",
        "Thinking of you and wishing you every happiness this season.",
        "Your Family Name",
        "2026",
        "cream",
        "#1F4E3D",
        "#5C534A",
        "great-vibes",
        [stk("wreath", 0.5, 0.10, 0.14)]
      )
    },
    {
      id: "kids-playful",
      name: "Kids & Playful",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Bright, cheerful, and a little messy — candy canes, gingerbread, and fun type.",
      samples: ["cocoa.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "dots",
        borderId: "none",
        borderColor: "#ffffff",
        radius: 0.02,
        texts: [
          t("greeting", "greeting", "Happy Holidays!", 0.08, 0.64, 0.84, "amatic", 0.08, "#7A2E2A"),
          t("from", "from", "Your Family Name", 0.08, 0.76, 0.84, "pacifico", 0.036, "#1F4E3D"),
          t("year", "year", "2026", 0.08, 0.88, 0.84, "body", 0.024, "#5C534A")
        ],
        stickers: [
          stk("candy-cane", 0.12, 0.88, 0.14, -18),
          stk("gingerbread", 0.88, 0.86, 0.14),
          stk("santa-hat", 0.88, 0.14, 0.13, 12),
          stk("gift", 0.14, 0.14, 0.12)
        ]
      },
      back: noteBack(
        "From our little crew",
        "We hope your season is filled with cookies, cocoa, and cozy nights in.",
        "Your Family Name",
        "2026",
        "ivory",
        "#7A2E2A",
        "#5C534A",
        "amatic",
        [stk("gingerbread", 0.5, 0.10, 0.14), stk("candy-cane", 0.18, 0.10, 0.12, -15)]
      )
    },
    {
      id: "photo-overlay",
      name: "Photo Overlay",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Your photo fills the front, with a greeting over a soft dark band at the bottom.",
      samples: ["tree.jpg"],
      front: {
        layoutId: "text-on-photo",
        backgroundId: "charcoal",
        borderId: "none",
        borderColor: "#ffffff",
        radius: 0,
        bands: [{ x: 0, y: 0.70, w: 1, h: 0.30, fill: "rgba(26,23,20,0.55)" }],
        texts: [
          t("greeting", "greeting", "Merry Christmas", 0.08, 0.74, 0.84, "playfair", 0.068, "#FAF7F2"),
          t("from", "from", "Your Family Name  ·  2026", 0.08, 0.86, 0.84, "body", 0.028, "#E8D9B8")
        ],
        stickers: [stk("star", 0.5, 0.70, 0.08, 0, "#C4A36A")]
      },
      back: noteBack(
        "Merry Christmas",
        "A favorite photo, and a wish for a beautiful year ahead.",
        "Your Family Name",
        "2026",
        "ivory",
        "#2A2622",
        "#5C534A",
        "playfair",
        []
      )
    },
    {
      id: "peace-and-joy",
      name: "Peace & Joy",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "A calm, faith-neutral card with a simple wish for peace and joy.",
      samples: ["snow.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "sage",
        borderId: "none",
        borderColor: "#ffffff",
        radius: 0,
        texts: [
          t("greeting", "greeting", "Peace & Joy", 0.08, 0.64, 0.84, "cormorant", 0.078, "#FAF7F2"),
          t("from", "from", "Your Family Name", 0.08, 0.76, 0.84, "lora", 0.03, "#F4EFE8"),
          t("year", "year", "2026", 0.08, 0.86, 0.84, "cinzel", 0.022, "#E8D9B8")
        ],
        stickers: [
          stk("star", 0.5, 0.93, 0.09, 0, "#E8D9B8"),
          stk("holly", 0.14, 0.88, 0.12),
          stk("pine-branch", 0.88, 0.14, 0.14, 40)
        ]
      },
      back: noteBack(
        "Peace & Joy",
        "Wishing you a gentle season and a hopeful year to come.",
        "Your Family Name",
        "2026",
        "cream",
        "#3A4A38",
        "#5C534A",
        "cormorant",
        [stk("star", 0.5, 0.10, 0.1, 0, "#C4A36A")]
      )
    },

    {
      id: "polaroid-memory",
      name: "Polaroid Memory",
      category: "prints",
      product: "photo",
      sizeKey: PRINT_46,
      description: "A single photo in a polaroid frame, with a caption you can edit.",
      samples: ["picnic.jpg"],
      front: {
        layoutId: "polaroid",
        backgroundId: "cream",
        borderId: "polaroid",
        borderColor: "#ffffff",
        radius: 0,
        texts: [
          t("caption", "caption", "A moment to remember", 0.08, 0.84, 0.84, "dancing", 0.045, "#2A2622")
        ],
        stickers: [stk("sparkle", 0.9, 0.92, 0.1, 0, "#C4A36A")]
      }
    },
    {
      id: "collage-caption",
      name: "Collage with Caption",
      category: "prints",
      product: "photo",
      sizeKey: PRINT_57,
      description: "A four-photo grid with a line of text underneath.",
      samples: ["tree.jpg","path.jpg","picnic.jpg","cocoa.jpg"],
      front: {
        layoutId: "grid-4-caption",
        backgroundId: "white",
        borderId: "white-thin",
        borderColor: "#ffffff",
        radius: 0,
        texts: [
          t("caption", "caption", "Write a caption here", 0.06, 0.90, 0.88, "lora", 0.032, "#2A2622")
        ],
        stickers: []
      }
    },
    {
      id: "baby-milestone",
      name: "Baby Milestone",
      category: "prints",
      product: "photo",
      sizeKey: PRINT_46,
      description: "Soft blush and gentle type for a first-year or milestone print.",
      samples: ["baby.jpg"],
      front: {
        layoutId: "caption",
        backgroundId: "blush",
        borderId: "white-medium",
        borderColor: "#ffffff",
        radius: 0.02,
        texts: [
          t("caption", "caption", "Baby's First Year", 0.08, 0.84, 0.84, "great-vibes", 0.05, "#6A3A42"),
          t("from", "from", "Your Family Name", 0.08, 0.92, 0.84, "body", 0.024, "#5C534A")
        ],
        stickers: [
          stk("sparkles", 0.12, 0.86, 0.1, 0, "#C4A36A"),
          stk("heart-sparkle", 0.90, 0.88, 0.1, 0, "#B23A48")
        ]
      }
    },
    {
      id: "pet-portrait",
      name: "Pet Portrait",
      category: "prints",
      product: "photo",
      sizeKey: PRINT_46,
      description: "A playful portrait print with paw prints and a caption for your favorite face.",
      samples: ["pet.jpg"],
      front: {
        layoutId: "caption",
        backgroundId: "cream",
        borderId: "white-thick",
        borderColor: "#ffffff",
        radius: 0.015,
        texts: [
          t("caption", "caption", "Our Favorite Face", 0.08, 0.84, 0.84, "amatic", 0.05, "#2A2622"),
          t("from", "from", "Write a caption here", 0.08, 0.92, 0.84, "body", 0.022, "#5C534A")
        ],
        stickers: [
          stk("paw-print", 0.12, 0.90, 0.1),
          stk("paw-prints", 0.88, 0.90, 0.14)
        ]
      }
    },
    {
      id: "travel-story",
      name: "Travel Story",
      category: "prints",
      product: "photo",
      sizeKey: PRINT_57,
      description: "Two photos and a short line for a trip worth remembering.",
      samples: ["travel.jpg","picnic.jpg"],
      front: {
        layoutId: "travel-2",
        backgroundId: "mist",
        borderId: "none",
        borderColor: "#ffffff",
        radius: 0,
        texts: [
          t("caption", "caption", "Wish You Were Here", 0.08, 0.86, 0.84, "playfair", 0.042, "#1C2A4A"),
          t("from", "from", "Write a caption here", 0.08, 0.93, 0.84, "body", 0.022, "#5C534A")
        ],
        stickers: [stk("sparkle", 0.9, 0.90, 0.09, 0, "#C4A36A")]
      }
    },
    {
      id: "year-in-review",
      name: "Year in Review",
      category: "prints",
      product: "photo",
      sizeKey: PRINT_810,
      description: "Ten photos and a title — a family year at a glance.",
      samples: ["tree.jpg","path.jpg","snow.jpg","cocoa.jpg","wreath.jpg","hearth.jpg","picnic.jpg","travel.jpg","pet.jpg","baby.jpg"],
      front: {
        layoutId: "grid-10-caption",
        backgroundId: "ivory",
        borderId: "none",
        borderColor: "#ffffff",
        radius: 0,
        texts: [
          t("caption", "caption", "Our Year 2026", 0.06, 0.90, 0.88, "playfair", 0.03, "#2A2622"),
          t("from", "from", "Your Family Name", 0.06, 0.95, 0.88, "body", 0.016, "#5C534A")
        ],
        stickers: []
      }
    },

    {
      id: "birthday-bash",
      name: "Birthday",
      category: "celebration",
      product: "card",
      sizeKey: CARD,
      description: "Balloons, cake, and a cheerful birthday greeting.",
      samples: ["cake.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "blush",
        borderId: "none",
        borderColor: "#ffffff",
        radius: 0.015,
        texts: [
          t("greeting", "greeting", "Happy Birthday", 0.08, 0.64, 0.84, "pacifico", 0.06, "#7A2E2A"),
          t("from", "from", "Let's celebrate you", 0.08, 0.76, 0.84, "body", 0.03, "#2A2622"),
          t("year", "year", "Your Family Name", 0.08, 0.86, 0.84, "sans", 0.024, "#5C534A")
        ],
        stickers: [
          stk("balloons", 0.14, 0.14, 0.16),
          stk("cake", 0.86, 0.14, 0.14),
          stk("party-hat", 0.88, 0.86, 0.13),
          stk("confetti", 0.14, 0.88, 0.14)
        ]
      },
      back: noteBack(
        "Make a wish",
        "Hope your day is full of cake, laughter, and every good thing.",
        "Your Family Name",
        "",
        "ivory",
        "#7A2E2A",
        "#5C534A",
        "pacifico",
        [stk("balloon", 0.16, 0.10, 0.12), stk("heart", 0.84, 0.10, 0.1, 0, "#B23A48")]
      )
    },
    {
      id: "graduation-2027",
      name: "Graduation 2027",
      category: "celebration",
      product: "card",
      sizeKey: CARD,
      description: "Navy and gold for the Class of 2027.",
      samples: ["grad.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "navy",
        borderId: "color",
        borderColor: "#C4A36A",
        radius: 0,
        texts: [
          t("greeting", "greeting", "Congratulations", 0.08, 0.62, 0.84, "great-vibes", 0.07, "#F4EFE8"),
          t("from", "from", "Class of 2027", 0.08, 0.74, 0.84, "cinzel", 0.042, "#C4A36A"),
          t("year", "year", "Your Name", 0.08, 0.86, 0.84, "body", 0.028, "#E8D9B8")
        ],
        stickers: [
          stk("badge", 0.5, 0.93, 0.12, 0, "#C4A36A"),
          stk("sparkle", 0.14, 0.14, 0.1, 0, "#E8D9B8"),
          stk("star-twinkle", 0.88, 0.14, 0.1, 0, "#C4A36A")
        ]
      },
      back: noteBack(
        "So proud of you",
        "The cap is just the beginning. Here's to everything that comes next.",
        "With love, Your Family Name",
        "2027",
        "ivory",
        "#1C2A4A",
        "#5C534A",
        "cinzel",
        [stk("star", 0.5, 0.10, 0.1, 0, "#C4A36A")]
      )
    },
    {
      id: "thank-you",
      name: "Thank You",
      category: "celebration",
      product: "card",
      sizeKey: CARD,
      description: "A simple, elegant thank-you card with room for a short note.",
      samples: ["floral.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "cream",
        borderId: "color",
        borderColor: "#C4A36A",
        radius: 0,
        texts: [
          t("greeting", "greeting", "Thank You", 0.08, 0.64, 0.84, "great-vibes", 0.09, "#2A2622"),
          t("from", "from", "With gratitude", 0.08, 0.78, 0.84, "cormorant", 0.032, "#5C534A"),
          t("year", "year", "Your Family Name", 0.08, 0.88, 0.84, "body", 0.024, "#5C534A")
        ],
        stickers: [
          stk("flourish-corner", 0.14, 0.10, 0.16, 0, "#C4A36A"),
          stk("flourish-corner", 0.86, 0.10, 0.16, 90, "#C4A36A"),
          stk("heart", 0.5, 0.93, 0.08, 0, "#B23A48")
        ]
      },
      back: noteBack(
        "With thanks",
        "We appreciate your kindness more than these few words can say.",
        "Your Family Name",
        "",
        "ivory",
        "#2A2622",
        "#5C534A",
        "great-vibes",
        [stk("flourish-corner", 0.14, 0.10, 0.14, 0, "#C4A36A")]
      )
    },
    {
      id: "save-the-date",
      name: "Save the Date",
      category: "celebration",
      product: "card",
      sizeKey: CARD,
      description: "A clean announcement to hold the date, with names and a placeholder day.",
      samples: ["floral.jpg"],
      front: {
        layoutId: "classic",
        backgroundId: "ivory",
        borderId: "color",
        borderColor: "#C4A36A",
        radius: 0,
        texts: [
          t("greeting", "greeting", "Save the Date", 0.08, 0.62, 0.84, "cinzel", 0.042, "#2A2622"),
          t("from", "from", "Your Names", 0.08, 0.72, 0.84, "great-vibes", 0.07, "#2A2622"),
          t("year", "year", "June 12, 2027", 0.08, 0.86, 0.84, "cormorant", 0.032, "#5C534A")
        ],
        stickers: [
          stk("flourish-corner", 0.14, 0.10, 0.15, 0, "#C4A36A"),
          stk("flourish-corner", 0.86, 0.10, 0.15, 90, "#C4A36A"),
          stk("heart", 0.5, 0.93, 0.08, 0, "#B23A48")
        ]
      },
      back: noteBack(
        "Please save the date",
        "Formal invitation to follow. We can't wait to celebrate with you.",
        "Your Names",
        "June 12, 2027",
        "ivory",
        "#2A2622",
        "#5C534A",
        "cinzel",
        [stk("heart", 0.5, 0.10, 0.09, 0, "#B23A48")]
      )
    }
  ];

  var GROUPS = [
    { id: "all", label: "All" },
    { id: "holiday", label: "Holiday" },
    { id: "prints", label: "Prints" },
    { id: "celebration", label: "Celebration" }
  ];

  global.LUMA_DESIGN_TEMPLATES = TEMPLATES;
  global.LUMA_TEMPLATE_GROUPS = GROUPS;
  global.LUMA_TEMPLATE_SAMPLES = SAMPLES;
})(window);
