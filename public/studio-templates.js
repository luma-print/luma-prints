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
    artCard("classic-blush-birthday", "Blush Gingham Scallop", "birthday", "Blush gingham, a scalloped frame, a rose bow and balloons around a large photo.", "blush-gingham", "art-occ-blush", "blush", ["cake.jpg"], [
      tx("greeting", "greeting", "HAPPY BIRTHDAY", 0.08, 0.852, 0.84, "montserrat", 0.034, "#8E2E35", "center", { weight: 800 }),
      tx("name", "name", "for [Name]", 0.20, 0.893, 0.60, "dancing", 0.03, "#9A4F50"),
      tx("date", "text", "[DATE]", 0.25, 0.936, 0.50, "montserrat", 0.018, "#8E2E35", "center", { weight: 700, ls: 0.1 })
    ]),
    artCard("classic-navy-gold-birthday", "Navy Gold Ticket", "birthday", "Navy tartan behind a cream ticket with gold stars and a large photo.", "navy-gold-ticket", "art-occ-ticket", "navy", ["picnic.jpg"], [
      tx("intro", "text", "let's celebrate", 0.25, 0.112, 0.50, "cormorant", 0.024, "#8A6F3A", "center", { italic: true }),
      tx("greeting", "greeting", "HAPPY BIRTHDAY", 0.06, 0.148, 0.88, "playfair", 0.044, "#18284E", "center", { weight: 600 }),
      tx("name", "name", "for [Name]", 0.15, 0.898, 0.70, "cormorant", 0.036, "#18284E", "center", { weight: 600 }),
      tx("date", "text", "[Date]", 0.25, 0.943, 0.50, "cormorant", 0.024, "#18284E", "center", { weight: 600 })
    ]),
    artCard("classic-sage-thank-you", "Sage Gingham Floral", "thank-you", "Green gingham, a scalloped frame and little flower sprays around a large photo.", "sage-floral", "art-occ-sage", "sage", ["floral.jpg"], [
      tx("greeting", "greeting", "THANK YOU", 0.10, 0.852, 0.80, "montserrat", 0.034, "#2F4F34", "center", { weight: 800 }),
      tx("from", "from", FAMILY, 0.16, 0.889, 0.68, "great-vibes", 0.032, "#2F4F34"),
      tx("note", "text", "WITH GRATITUDE", 0.25, 0.938, 0.50, "montserrat", 0.018, "#2F4F34", "center", { weight: 700, ls: 0.1 })
    ]),
    artCard("classic-caramel-thank-you", "Caramel Stripe Arch", "thank-you", "Caramel stripes, a cream arch and a gold-framed large photo.", "caramel-arch", "art-occ-arch", "cream", ["path.jpg"], [
      tx("greeting", "greeting", "THANK YOU", 0.14, 0.15, 0.72, "playfair", 0.044, "#5C3D2E", "center", { ls: 0.08 }),
      tx("message", "message", "Your kindness means\nthe world to us.", 0.16, 0.232, 0.68, "cormorant", 0.028, "#7A5A44", "center", { italic: true, lh: 1.2 }),
      tx("from", "from", FAMILY, 0.12, 0.9, 0.76, "playfair", 0.032, "#5C3D2E", "center", { italic: true }),
      tx("note", "text", "with gratitude", 0.25, 0.946, 0.50, "cormorant", 0.022, "#7A5A44", "center", { italic: true })
    ]),
    artCard("classic-powder-baby", "Powder Blue Gingham", "baby", "Powder blue gingham, a scalloped frame, a soft bow and gold stars around a large photo.", "powder-blue", "art-occ-powder", "mist", ["baby.jpg"], [
      tx("greeting", "greeting", "A NEW ARRIVAL", 0.08, 0.852, 0.84, "montserrat", 0.032, "#3D5A66", "center", { weight: 800 }),
      tx("name", "name", "Baby [Name]", 0.20, 0.888, 0.60, "great-vibes", 0.032, "#5E7A88"),
      tx("date", "text", "BORN [DATE]", 0.20, 0.936, 0.60, "montserrat", 0.018, "#3D5A66", "center", { weight: 700, ls: 0.08 })
    ]),
    artCard("classic-butter-baby", "Butter Sage Two-Photo", "baby", "Butter and sage plaid, a cream card, gold stars and two large photos side by side.", "butter-sage", "art-occ-two", "cream", ["baby.jpg", "floral.jpg"], [
      tx("greeting", "greeting", "WELCOME\nLITTLE ONE", 0.10, 0.1, 0.80, "cinzel", 0.044, "#3D4F3C", "center", { weight: 700, lh: 0.95 }),
      tx("name", "name", "Baby [Name]", 0.20, 0.877, 0.60, "great-vibes", 0.034, "#3D4F3C"),
      tx("date", "text", "BORN [DATE]", 0.20, 0.935, 0.60, "montserrat", 0.018, "#3D4F3C", "center", { weight: 700, ls: 0.08 })
    ])
  ];
  TEMPLATES = ART_TEMPLATES.concat(TEMPLATES);

  var GROUPS = [
    { id: "all", label: "All" },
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
