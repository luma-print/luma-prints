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


  function noteBack(greeting, message, from, year, bg, ink, mute, font) {
    return {
      layoutId: "back-message",
      backgroundId: bg,
      borderId: "none",
      borderColor: "#ffffff",
      radius: 0,
      texts: [
        t("greeting", "greeting", greeting, 0.10, 0.14, 0.80, font || "serif", 0.055, ink || "#2A2622"),
        t("message", "message", message, 0.12, 0.36, 0.76, "body", 0.034, mute || "#3A3734"),
        t("from", "from", from || "Your Family Name", 0.10, 0.68, 0.80, "serif", 0.034, ink || "#2A2622"),
        t("year", "year", year || "2026", 0.10, 0.82, 0.80, "sans", 0.026, mute || "#5C534A")
      ]
    };
  }

  var TEMPLATES = [
    {
      id: "classic-christmas",
      name: "Classic Christmas",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Traditional cream, cranberry, and forest green.",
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
        "playfair"
      )
    },
    {
      id: "modern-minimal",
      name: "Modern Minimal",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Quiet ivory space and simple type.",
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
          t("year", "year", "2026", 0.08, 0.88, 0.84, "sans", 0.022, "#5C534A")
        ]
      },
      back: noteBack(
        "with love",
        "Wishing you a calm and joyful season.",
        "Your Family Name",
        "2026",
        "white",
        "#2A2622",
        "#5C534A",
        "montserrat"
      )
    },
    {
      id: "gold-elegant",
      name: "Gold Elegant",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Ivory and gold with formal lettering.",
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
          t("year", "year", "2026", 0.08, 0.88, 0.84, "cinzel", 0.022, "#9A7A48")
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
        "cinzel"
      )
    },
    {
      id: "kraft-rustic",
      name: "Kraft Rustic",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Warm kraft paper and handwritten-style type.",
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
        "mountains"
      )
    },
    {
      id: "navy-winter",
      name: "Navy Winter",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Deep navy and gold type.",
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
        "cormorant"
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
        "great-vibes"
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
        ]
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
        "playfair"
      )
    },
    {
      id: "seasons-greetings",
      name: "Season's Greetings",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "A classic script greeting on soft cream paper.",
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
          t("year", "year", "2026", 0.08, 0.88, 0.84, "cinzel", 0.022, "#5C534A")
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
        "great-vibes"
      )
    },
    {
      id: "kids-playful",
      name: "Kids & Playful",
      category: "holiday",
      product: "card",
      sizeKey: CARD,
      description: "Bright, cheerful type and a playful dotted background.",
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
        "amatic"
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
        ]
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
          t("year", "year", "2026", 0.08, 0.88, 0.84, "cinzel", 0.022, "#E8D9B8")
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
        "cormorant"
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
        ]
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
        ]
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
        ]
      }
    },
    {
      id: "pet-portrait",
      name: "Pet Portrait",
      category: "prints",
      product: "photo",
      sizeKey: PRINT_46,
      description: "A playful portrait print with a caption for your favorite face.",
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
        ]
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
        ]
      }
    },

    {
      id: "birthday-bash",
      name: "Birthday",
      category: "celebration",
      product: "card",
      sizeKey: CARD,
      description: "A cheerful birthday greeting on a soft blush card.",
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
        "pacifico"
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
          t("year", "year", "Your Name", 0.08, 0.88, 0.84, "body", 0.028, "#E8D9B8")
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
        "cinzel"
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
          t("year", "year", "Your Family Name", 0.08, 0.89, 0.84, "body", 0.024, "#5C534A")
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
        "great-vibes"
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
          t("year", "year", "June 12, 2027", 0.08, 0.88, 0.84, "cormorant", 0.032, "#5C534A")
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
        "cinzel"
      )
    }
  ];

  /* Card templates designed by Luma Prints (5x7, front only). Their patterns
     and ornaments are original artwork drawn in studio-art.js; photo frames
     start empty and every line of text can be edited. */
  function artCard(id, name, category, description, art, layoutId, backgroundId, samples, texts) {
    return {
      id: id,
      name: name,
      category: category,
      product: "card",
      sizeKey: CARD,
      description: description,
      samples: samples,
      front: { layoutId: layoutId, art: art, backgroundId: backgroundId, borderId: "none", borderColor: "#ffffff", radius: 0, texts: texts }
    };
  }
  var tx = t;
  var FAMILY = "Your Family Name";
  var YEAR = "2026";
  var WISH = "Wishing you peace, joy, and a season filled with love.";

  var ART_TEMPLATES = [
    artCard("classic-sage-gingham", "Sage Gingham Mistletoe", "classic-holiday", "Green gingham, a scalloped frame, mistletoe and a red bow around a large photo.", "sage-gingham", "art-oval-mistletoe", "sage", ["wreath.jpg"], [
      tx("greeting", "greeting", "MERRY\nCHRISTMAS", 0.10, 0.776, 0.80, "montserrat", 0.036, "#A3141C", "center", { weight: 800, lh: 0.95 }),
      tx("from-word", "text", "from", 0.30, 0.852, 0.40, "dancing", 0.022, "#B0353A"),
      tx("from", "from", FAMILY, 0.10, 0.878, 0.80, "great-vibes", 0.036, "#B0353A"),
      tx("year", "year", YEAR, 0.30, 0.935, 0.40, "montserrat", 0.019, "#B0353A", "center", { weight: 600, ls: 0.1 })
    ]),
    artCard("classic-navy-tartan", "Navy Tartan Ticket", "classic-holiday", "Navy tartan behind a cream ticket with a large photo.", "navy-tartan", "art-wide-ticket", "navy", ["snow.jpg"], [
      tx("intro", "text", "we wish you", 0.20, 0.084, 0.60, "cormorant", 0.026, "#8E2B2B", "center", { italic: true }),
      tx("greeting", "greeting", "MERRY CHRISTMAS", 0.06, 0.112, 0.88, "playfair", 0.044, "#7E1F22", "center", { weight: 600 }),
      tx("from", "from", FAMILY, 0.08, 0.905, 0.84, "cormorant", 0.04, "#7E1F22", "center", { weight: 600 }),
      tx("year", "year", YEAR, 0.30, 0.948, 0.40, "cormorant", 0.024, "#7E1F22", "center", { weight: 600 })
    ]),
    artCard("classic-buffalo-check", "Buffalo Check Holly", "classic-holiday", "Red buffalo check, a scalloped cream frame and holly around a large photo.", "buffalo-check", "art-arch-holly", "cranberry", ["tree.jpg"], [
      tx("greeting", "greeting", "MERRY CHRISTMAS", 0.07, 0.866, 0.86, "playfair", 0.04, "#A3202A", "center", { weight: 700 }),
      tx("from", "from", FAMILY, 0.10, 0.912, 0.80, "playfair", 0.03, "#2C4A32"),
      tx("year", "year", YEAR, 0.38, 0.947, 0.24, "lora", 0.02, "#A3202A", "center", { weight: 600 })
    ]),
    artCard("classic-green-tartan", "Green Tartan Gold", "classic-holiday", "Green tartan, a cream arch, gold lettering and a gold-framed large photo.", "green-tartan", "art-arch-pine", "forest", ["hearth.jpg"], [
      tx("greeting", "greeting", "MERRY\nCHRISTMAS", 0.16, 0.098, 0.68, "cinzel", 0.042, "#B08D45", "center", { lh: 1.0 }),
      tx("from", "from", FAMILY, 0.14, 0.9, 0.72, "cormorant", 0.036, "#23412E", "center", { italic: true, weight: 600 }),
      tx("year", "year", YEAR, 0.38, 0.945, 0.24, "cormorant", 0.024, "#23412E", "center", { italic: true, weight: 600 })
    ]),
    artCard("classic-candy-cane", "Candy Cane Stripe", "classic-holiday", "Candy-cane stripes, a scalloped frame and a big red bow over a large photo.", "candy-cane", "art-wide-bow", "blush", ["cocoa.jpg"], [
      tx("greeting", "greeting", "MERRY CHRISTMAS", 0.10, 0.866, 0.80, "montserrat", 0.032, "#C8261B", "center", { weight: 800 }),
      tx("from", "from", FAMILY, 0.16, 0.9, 0.68, "great-vibes", 0.032, "#D2463F"),
      tx("year", "year", YEAR, 0.38, 0.942, 0.24, "montserrat", 0.02, "#C8261B", "center", { weight: 700 })
    ]),
    artCard("classic-two-photo-plaid", "Two-Photo Plaid", "classic-holiday", "Red plaid, a cream card, pine and holly, and two large photos side by side.", "royal-plaid", "art-two-plaid", "cranberry", ["tree.jpg", "snow.jpg"], [
      tx("greeting", "greeting", "MERRY\nCHRISTMAS", 0.10, 0.11, 0.80, "cinzel", 0.044, "#8E1B22", "center", { weight: 700, lh: 0.92 }),
      tx("from", "from", FAMILY, 0.16, 0.9, 0.68, "great-vibes", 0.038, "#9C1E24"),
      tx("year", "year", YEAR, 0.38, 0.943, 0.24, "playfair", 0.024, "#8E1B22", "center", { weight: 700 })
    ]),
    artCard("holiday-style-1", "Holiday Style 1 · Minimal", "modern-holiday", "Quiet cream, a wide photo and bold green type.", "modern-minimal", "art-top-wide", "ivory", ["path.jpg"], [
      tx("greeting", "greeting", "Merry\nChristmas", 0.07, 0.47, 0.86, "montserrat", 0.066, "#163626", "left", { weight: 700, lh: 1.0 }),
      tx("from", "from", "from " + FAMILY, 0.07, 0.663, 0.86, "montserrat", 0.022, "#163626", "left", { weight: 700 }),
      tx("message", "message", WISH, 0.07, 0.703, 0.86, "montserrat", 0.018, "#2B3A30", "left"),
      tx("year", "year", YEAR, 0.07, 0.765, 0.30, "montserrat", 0.018, "#2B3A30", "left")
    ]),
    artCard("holiday-style-2", "Holiday Style 2 · Color Block", "modern-holiday", "Cream photo band over deep green with big type.", "modern-block", "art-top-block", "forest", ["tree.jpg"], [
      tx("greeting", "greeting", "Merry\nChristmas", 0.07, 0.458, 0.86, "inter", 0.094, "#F7EFE2", "left", { weight: 700, lh: 0.95 }),
      tx("from", "from", "from " + FAMILY, 0.07, 0.698, 0.86, "inter", 0.03, "#F7EFE2", "left", { weight: 600 }),
      tx("message", "message", "Wishing you peace, joy, and a\nseason filled with love.", 0.07, 0.752, 0.80, "inter", 0.026, "#F7EFE2", "left", { lh: 1.3 }),
      tx("year", "year", YEAR, 0.07, 0.885, 0.40, "inter", 0.04, "#F7EFE2", "left", { weight: 700 })
    ]),
    artCard("holiday-style-3", "Holiday Style 3 · Full-Bleed Photo", "modern-holiday", "A full-width photo over a deep green band.", "modern-bleed", "art-top-bleed", "forest", ["hearth.jpg"], [
      tx("greeting", "greeting", "Merry Christmas", 0.06, 0.612, 0.90, "inter", 0.058, "#FFFFFF", "left", { weight: 700 }),
      tx("from", "from", "from " + FAMILY, 0.07, 0.785, 0.86, "inter", 0.026, "#F2EDE4", "left"),
      tx("message", "message", WISH, 0.07, 0.852, 0.84, "inter", 0.022, "#F2EDE4", "left", { lh: 1.25 }),
      tx("year", "year", YEAR, 0.07, 0.932, 0.30, "inter", 0.028, "#FFFFFF", "left", { weight: 700 })
    ]),
    artCard("holiday-style-4", "Holiday Style 4 · Dark Navy", "modern-holiday", "Deep navy, a framed photo and soft gold accents.", "modern-navy", "art-top-navy", "navy", ["snow.jpg"], [
      tx("greeting", "greeting", "Merry Christmas", 0.04, 0.57, 0.92, "montserrat", 0.056, "#EAE3D6", "center", { weight: 600 }),
      tx("from", "from", "from " + FAMILY, 0.08, 0.664, 0.84, "montserrat", 0.026, "#D9D2C5"),
      tx("message", "message", "Wishing you peace, joy,\nand a season filled with love.", 0.10, 0.775, 0.80, "montserrat", 0.022, "#D9D2C5", "center", { lh: 1.35 }),
      tx("year", "year", YEAR, 0.30, 0.872, 0.40, "montserrat", 0.024, "#D9D2C5", "center", { ls: 0.3 })
    ]),
    artCard("thank-you-modern", "Thank You · Modern", "thank-you", "A centred photo and a big, warm thank-you.", "thank-you", "art-square-center", "ivory", ["floral.jpg"], [
      tx("greeting", "greeting", "Thank\nYou", 0.10, 0.51, 0.80, "montserrat", 0.09, "#333537", "center", { weight: 800, lh: 0.95 }),
      tx("message", "message", "Your kindness meant\nso much to us.", 0.15, 0.752, 0.70, "montserrat", 0.025, "#333537", "center", { lh: 1.3 }),
      tx("from", "from", "With love,\n" + FAMILY, 0.10, 0.872, 0.80, "montserrat", 0.025, "#333537", "center", { weight: 700, lh: 1.3 })
    ]),
    artCard("birthday-style-1", "Birthday Style 1 · Minimal", "birthday", "Cream, a coral side bar and bold navy type.", "birthday-minimal", "art-top-right", "ivory", ["cake.jpg"], [
      tx("greeting", "greeting", "Happy\nBirthday\n[Name]", 0.155, 0.43, 0.82, "montserrat", 0.096, "#1C2A3A", "left", { weight: 700, lh: 1.0 }),
      tx("message", "message", "Hope your day is as\nwonderful as you are.", 0.165, 0.815, 0.75, "montserrat", 0.025, "#2B3440", "left", { lh: 1.3 }),
      tx("from", "from", "With love, " + FAMILY, 0.16, 0.922, 0.78, "montserrat", 0.025, "#2B3440")
    ]),
    artCard("birthday-style-2", "Birthday Style 2 · Playful Color", "birthday", "Coral, sunshine yellow and cream shapes.", "birthday-playful", "art-low-square", "blush", ["picnic.jpg"], [
      tx("intro", "text", "Happy", 0.07, 0.045, 0.80, "inter", 0.05, "#FFFFFF", "left", { weight: 800 }),
      tx("greeting", "greeting", "Birthday", 0.07, 0.108, 0.86, "inter", 0.085, "#F8D16C", "left", { weight: 800 }),
      tx("name", "name", "[Name]", 0.07, 0.198, 0.86, "inter", 0.085, "#FFFFFF", "left", { weight: 800 }),
      tx("message", "message", "Hope your day is as\nwonderful as you are.", 0.27, 0.433, 0.50, "inter", 0.024, "#FFFFFF", "left", { weight: 500, lh: 1.3 }),
      tx("from", "from", "With love,\n" + FAMILY, 0.27, 0.527, 0.50, "inter", 0.024, "#F8D16C", "left", { weight: 700, lh: 1.3 })
    ]),
    artCard("birthday-style-3", "Birthday Style 3 · Full-Bleed Photo", "birthday", "A tall photo over a deep navy band.", "birthday-bleed", "art-tall-frame", "mist", ["travel.jpg"], [
      tx("greeting", "greeting", "Happy Birthday\n[Name]", 0.04, 0.70, 0.92, "lato", 0.058, "#FFFFFF", "center", { weight: 900, lh: 1.05 }),
      tx("message", "message", "Hope your day is as wonderful as you are.", 0.06, 0.865, 0.88, "lato", 0.026, "#FFFFFF"),
      tx("from", "from", "With love, " + FAMILY, 0.06, 0.912, 0.88, "lato", 0.024, "#FFFFFF", "center", { weight: 700 })
    ]),
    artCard("birthday-style-4", "Birthday Style 4 · Minimal Monochrome", "birthday", "Black and white with big, friendly type.", "birthday-mono", "art-mid-frame", "white", ["pet.jpg"], [
      tx("greeting", "greeting", "Happy\nBirthday\n[Name]", 0.06, 0.07, 0.88, "inter", 0.084, "#1E1E24", "center", { weight: 700, lh: 1.06 }),
      tx("message", "message", "Hope your day is as\nwonderful as you are.", 0.12, 0.775, 0.76, "inter", 0.025, "#3A3A3E", "center", { lh: 1.3 }),
      tx("from", "from", "With love, " + FAMILY, 0.08, 0.905, 0.84, "inter", 0.024, "#1E1E24", "center", { weight: 700 })
    ]),
    artCard("baby-announcement-modern", "Baby Announcement · Modern", "baby", "A soft, simple welcome with all the birth details.", "baby-modern", "art-baby", "cream", ["baby.jpg"], [
      tx("intro", "text", "Welcome", 0.25, 0.07, 0.50, "inter", 0.024, "#3F3A36"),
      tx("greeting", "greeting", "[Baby's Name]", 0.06, 0.195, 0.88, "lora", 0.058, "#3A3633", "center", { weight: 600 }),
      tx("details", "message", "[Date]  ·  [Time]  ·  [Weight]  ·  [Length]", 0.04, 0.29, 0.92, "inter", 0.02, "#5A544E"),
      tx("from", "from", FAMILY, 0.10, 0.885, 0.80, "inter", 0.024, "#3F3A36")
    ])
  ];
  TEMPLATES = ART_TEMPLATES.concat(TEMPLATES);

  var GROUPS = [
    { id: "all", label: "All" },
    { id: "classic-holiday", label: "Classic Holiday" },
    { id: "modern-holiday", label: "Modern Holiday" },
    { id: "birthday", label: "Birthday" },
    { id: "thank-you", label: "Thank You" },
    { id: "baby", label: "Baby" },
    { id: "holiday", label: "More Holiday" },
    { id: "celebration", label: "Celebrations" },
    { id: "prints", label: "Prints" }
  ];


  global.LUMA_DESIGN_TEMPLATES = TEMPLATES;
  global.LUMA_TEMPLATE_GROUPS = GROUPS;
  global.LUMA_TEMPLATE_SAMPLES = SAMPLES;
})(window);
