// Structured excerpts from the two CC0 image sources and the two CC BY video sources.
// The source markdown files are not kept in this repository. Prompts stay exactly as published.
export const promptModelMap = Object.freeze({
  "Gemini 3 Pro Image": "gemini-3-pro-image",
  "Nano Banana 2.1": "gemini-nano-banana-2.1",
  "GPT Image 2.5": "gpt-image-2.5",
  "Seedance 2.0": "seedance-2-0"
});

export const promptExampleSources = Object.freeze({
  "images": {
    "repository": "https://github.com/zenlee123/awesome-ai-image-prompts",
    "license": {
      "label": "CC0 1.0",
      "url": "https://creativecommons.org/publicdomain/zero/1.0/"
    }
  },
  "videos": {
    "repository": "https://github.com/YouMind-OpenLab/awesome-seedance-2-prompts",
    "license": {
      "label": "CC BY 4.0",
      "url": "https://creativecommons.org/licenses/by/4.0/"
    }
  }
});

export const realPromptExamples = Object.freeze([
  {
    "id": "seedance-fashion-594",
    "media": "video",
    "captionKey": "fashion",
    "scenario": "social",
    "modelId": "seedance-2-0",
    "src": "/media/prompt-examples/594.mp4",
    "poster": "/media/prompt-examples/594.jpg",
    "prompt": "[Style] Hollywood Haute Couture Fantasy blockbuster, 8K ultra-clear, Photorealistic, High-fashion Editorial Style, Unreal Engine 5 fluid rendering, visual illusion. [Duration] 15 seconds. [Scene] An endless, real-life Salar de Uyuni (Sky Mirror) salt flat. The sky is filled with oppressive dark clouds, and the ground perfectly reflects everything like a mirror, with the overall picture presenting a minimalist, cool tone. [00:00-00:05] Shot 1: Haute Couture Entrance and Porcelain Skin. Camera position: Extremely low-angle upward shot, ultra-telephoto lens zoom-in. Action: An Asian female model with a highly recognizable, high-fashion face walks coolly on the water surface. Effect: She is wearing not fabric, but a long dress made of flowing, real Liquid Blue-and-White Porcelain. As she walks, the skirt makes a crisp collision sound like real ceramic, with a flowing luster on the surface. The traditional blue-and-white patterns move across the white porcelain-textured skirt as if alive. [00:05-00:10] Shot 2: Physical Shattering and Ink-wash Descent. Camera position: Extreme close-up of the face, focus rapidly pulls back. Action: The model suddenly stops, stares coldly at the camera, and snaps her fingers crisply. Effect: The moment the fingers snap, her blue-and-white porcelain dress does not fall, but instantly explodes into thousands of extremely photorealistic Ink-wash Swallows. These swallows carry real water droplets and ink marks, dragging black fluid afterimages in the air, spinning frantically around her. [00:10-00:15] Shot 3: Dimensional Dissolution and Abyss Reflection. Camera position: High-altitude overhead shot, camera rapidly rotates and descends. Action: The swarm of ink-wash swallows plunges into the mirrored lake water beneath the model's feet. Effect: The surface tension of the originally solid salt lake instantly disappears. The entire extremely realistic world begins to violently bleed and dissolve like concentrated ink dropped into clear water. The real dark clouds and the model's figure transform entirely into an extremely grand 3D Fluid Ink Vortex, completely swallowing the camera into a black and white interwoven abyss.",
    "source": {
      "repository": "https://github.com/YouMind-OpenLab/awesome-seedance-2-prompts",
      "license": {
        "label": "CC BY 4.0",
        "url": "https://creativecommons.org/licenses/by/4.0/"
      },
      "author": {
        "label": "John",
        "url": "https://x.com/johnAGI168"
      },
      "original": {
        "label": "Original X post",
        "url": "https://x.com/johnAGI168/status/2025849650654122348"
      },
      "promptVersion": "repository",
      "preview": "silent",
      "poster": "extracted"
    }
  },
  {
    "id": "fox-snow-forest",
    "media": "image",
    "captionKey": "foxSnowForest",
    "scenario": "world",
    "modelId": "gemini-nano-banana-2.1",
    "src": "/media/prompt-examples/fox-snow-forest.webp",
    "prompt": "Wildlife photograph of a red fox standing on a snow-covered log in a pine\nforest,\nsnowflakes falling, the fox looking directly at the camera,\nshallow depth of field, soft overcast light,\nshot on a 600mm telephoto lens at f/4, National Geographic style,\nultra-detailed fur",
    "source": {
      "sourceUrl": "https://github.com/zenlee123/awesome-ai-image-prompts#fox-snow-forest",
      "license": {
        "label": "CC0 1.0",
        "url": "https://creativecommons.org/publicdomain/zero/1.0/"
      },
      "badge": "Nano Banana 2.1"
    }
  },
  {
    "id": "tokyo-rain-night",
    "media": "image",
    "captionKey": "tokyoRainNight",
    "scenario": "world",
    "modelId": "gemini-3-pro-image",
    "src": "/media/prompt-examples/tokyo-rain-night.webp",
    "prompt": "Street photography in a narrow Tokyo alley at night after rain,\nglowing neon signs and paper lanterns reflected on wet asphalt,\na lone person with a transparent umbrella walking away,\nsteam rising from a ramen shop, cinematic teal and orange color grading,\n35mm film grain, shot on Leica",
    "source": {
      "sourceUrl": "https://github.com/zenlee123/awesome-ai-image-prompts#tokyo-rain-night",
      "license": {
        "label": "CC0 1.0",
        "url": "https://creativecommons.org/publicdomain/zero/1.0/"
      },
      "badge": "Gemini 3 Pro Image"
    }
  },
  {
    "id": "iceland-aurora",
    "media": "image",
    "captionKey": "icelandAurora",
    "scenario": "world",
    "modelId": "gpt-image-2.5",
    "src": "/media/prompt-examples/iceland-aurora.webp",
    "prompt": "Landscape photograph of green and violet aurora borealis swirling over\nKirkjufell mountain in Iceland,\na frozen waterfall in the foreground, stars visible, long exposure,\nmirror-like reflection in a calm pond, wide-angle 14mm lens,\ncrisp and highly detailed, award-winning astrophotography",
    "source": {
      "sourceUrl": "https://github.com/zenlee123/awesome-ai-image-prompts#iceland-aurora",
      "license": {
        "label": "CC0 1.0",
        "url": "https://creativecommons.org/publicdomain/zero/1.0/"
      },
      "badge": "GPT Image 2.5"
    }
  },
  {
    "id": "seedance-rural-288",
    "media": "video",
    "captionKey": "rural",
    "scenario": "social",
    "modelId": "seedance-2-0",
    "src": "/media/prompt-examples/288.mp4",
    "poster": "/media/prompt-examples/288.jpg",
    "prompt": "[Style]\nModern Rural Aesthetics, Cinematic Commercial quality, shot with Sony A7S3/cinema camera, 4K/8K ultra-clear, Extreme Macro, natural transparent lighting, healing ASMR, no historical costume drama feel.\n\n[Scene]\nA well-maintained modern farmhouse open kitchen, background is a lush vegetable garden, bright sunshine.\n\n[Character]\nModern Rural Creator, black long hair casually tied up with a wooden hairpin, wearing a dark blue comfortable linen outfit, clear makeup, focused and peaceful eyes.\n\n[Shot Details]\n[00:00-00:05] Shot 1: Morning Harvest (The Freshness)\nVisuals: High-definition close-up. Morning sunlight hits the plants with side backlighting.\nAction: The Creator's bare hands (long, clean fingers) pick a bright red tomato with glistening dew drops from the vine.\nDetails: Extremely sharp focus, clearly showing the fuzz on the tomato surface and the trajectory of sliding water droplets. Background is blurred high-quality green.\n\n[00:05-00:10] Shot 2: Extreme Craftsmanship (The Craft)\nVisuals: Indoor stove area, full of life but spotless.\nAction: The Creator is cutting vegetables, movements are skilled and precise (non-performance nature).\nDetails: Macro lens captures the moment the knife blade slices through the ingredients, juice splattering. Then switches to the orange flame flickering in the earthen stove, light and shadow are warm and real.\n\n[00:10-00:15] Shot 3: Tranquil Time (The Moment)\nVisuals: Full shot/Medium shot.\nAction: A delicate home-cooked dish is placed on the wooden long table in the yard. The Creator sits down quietly, gently tidies a stray hair, and picks up a bite of food.\nAtmosphere: Steam slowly rises against the backlight, the scene is so quiet you can almost hear the wind, showcasing the ultimate sense of relaxation modern people yearn for.",
    "source": {
      "repository": "https://github.com/YouMind-OpenLab/awesome-seedance-2-prompts",
      "license": {
        "label": "CC BY 4.0",
        "url": "https://creativecommons.org/licenses/by/4.0/"
      },
      "author": {
        "label": "John",
        "url": "https://x.com/johnAGI168"
      },
      "original": {
        "label": "Original X post",
        "url": "https://x.com/johnAGI168/status/2021818021354848258"
      },
      "promptVersion": "repository",
      "preview": "silent",
      "poster": "extracted"
    }
  },
  {
    "id": "perfume-water-splash",
    "media": "image",
    "captionKey": "perfumeWaterSplash",
    "scenario": "product",
    "modelId": "gemini-3-pro-image",
    "src": "/media/prompt-examples/perfume-water-splash.webp",
    "prompt": "Luxury commercial product photography of a faceted glass perfume bottle with a\ngold cap,\nstanding on a wet black stone,\na dramatic crown-shaped water splash frozen in mid-air around it,\nfloating pink peony petals, deep emerald green gradient background,\nrim lighting, high-speed flash, ultra sharp, advertising campaign",
    "source": {
      "sourceUrl": "https://github.com/zenlee123/awesome-ai-image-prompts#perfume-water-splash",
      "license": {
        "label": "CC0 1.0",
        "url": "https://creativecommons.org/publicdomain/zero/1.0/"
      },
      "badge": "Gemini 3 Pro Image"
    }
  },
  {
    "id": "sneaker-exploded",
    "media": "image",
    "captionKey": "sneakerExploded",
    "scenario": "product",
    "modelId": "gpt-image-2.5",
    "src": "/media/prompt-examples/sneaker-exploded.webp",
    "prompt": "Technical exploded view of a futuristic white and orange running sneaker,\nevery layer separated and floating in a neat horizontal line: outsole,\nfoam midsole, carbon plate, mesh upper, laces and insole,\nthin leader lines with small labels, clean light gray studio background,\nsoft shadows, product design presentation, photorealistic 3D render",
    "source": {
      "sourceUrl": "https://github.com/zenlee123/awesome-ai-image-prompts#sneaker-exploded",
      "license": {
        "label": "CC0 1.0",
        "url": "https://creativecommons.org/publicdomain/zero/1.0/"
      },
      "badge": "GPT Image 2.5"
    }
  },
  {
    "id": "matcha-latte-flatlay",
    "media": "image",
    "captionKey": "matchaLatteFlatlay",
    "scenario": "product",
    "modelId": "gemini-nano-banana-2.1",
    "src": "/media/prompt-examples/matcha-latte-flatlay.webp",
    "prompt": "Top-down flat lay food photography of a matcha latte with leaf latte art in a\nhandmade ceramic cup,\na bamboo whisk, a small bowl of matcha powder,\nscattered green tea leaves and two mochi on a linen cloth over a light oak\ntable,\nsoft natural window light, minimal Japanese aesthetic, muted earthy tones,\nmagazine editorial style",
    "source": {
      "sourceUrl": "https://github.com/zenlee123/awesome-ai-image-prompts#matcha-latte-flatlay",
      "license": {
        "label": "CC0 1.0",
        "url": "https://creativecommons.org/publicdomain/zero/1.0/"
      },
      "badge": "Nano Banana 2.1"
    }
  },
  {
    "id": "ukiyoe-astronaut",
    "media": "image",
    "captionKey": "ukiyoeAstronaut",
    "scenario": "comics",
    "modelId": "gemini-3-pro-image",
    "src": "/media/prompt-examples/ukiyoe-astronaut.webp",
    "prompt": "Traditional Japanese ukiyo-e woodblock print of an astronaut surfing on a\ngiant wave,\ninspired by Hokusai's The Great Wave off Kanagawa,\nEarth and a crescent moon in the sky, Prussian blue and cream palette,\nvisible wood grain texture, bold black outlines,\na red artist's seal stamp in the corner",
    "source": {
      "sourceUrl": "https://github.com/zenlee123/awesome-ai-image-prompts#ukiyoe-astronaut",
      "license": {
        "label": "CC0 1.0",
        "url": "https://creativecommons.org/publicdomain/zero/1.0/"
      },
      "badge": "Gemini 3 Pro Image"
    }
  },
  {
    "id": "storybook-bear-picnic",
    "media": "image",
    "captionKey": "storybookBearPicnic",
    "scenario": "comics",
    "modelId": "gpt-image-2.5",
    "src": "/media/prompt-examples/storybook-bear-picnic.webp",
    "prompt": "Children's picture book illustration,\na family of three brown bears having a picnic on a checkered blanket in a\nspring meadow full of wildflowers,\nhoney jars, sandwiches and a strawberry cake,\na little rabbit peeking from the grass,\nsoft colored pencil and watercolor texture, warm pastel palette,\nwhimsical and gentle, Beatrix Potter inspired",
    "source": {
      "sourceUrl": "https://github.com/zenlee123/awesome-ai-image-prompts#storybook-bear-picnic",
      "license": {
        "label": "CC0 1.0",
        "url": "https://creativecommons.org/publicdomain/zero/1.0/"
      },
      "badge": "GPT Image 2.5"
    }
  },
  {
    "id": "isometric-coffee-shop",
    "media": "image",
    "captionKey": "isometricCoffeeShop",
    "scenario": "world",
    "modelId": "gemini-nano-banana-2.1",
    "src": "/media/prompt-examples/isometric-coffee-shop.webp",
    "prompt": "Isometric 3D miniature diorama of a cozy two-story corner coffee shop,\ncutaway view showing the interior with a barista, espresso machine,\ntiny customers and potted plants, a striped awning and outdoor seating,\nwarm interior lights, soft pastel colors, clay-like Blender render,\ntilt-shift effect, floating on a plain light background",
    "source": {
      "sourceUrl": "https://github.com/zenlee123/awesome-ai-image-prompts#isometric-coffee-shop",
      "license": {
        "label": "CC0 1.0",
        "url": "https://creativecommons.org/publicdomain/zero/1.0/"
      },
      "badge": "Nano Banana 2.1"
    }
  },
  {
    "id": "solarpunk-city",
    "media": "image",
    "captionKey": "solarpunkCity",
    "scenario": "world",
    "modelId": "gpt-image-2.5",
    "src": "/media/prompt-examples/solarpunk-city.webp",
    "prompt": "Aerial view of a solarpunk future city,\norganic white skyscrapers covered in vertical gardens and cascading\nwaterfalls,\nsolar panel canopies, wind turbines shaped like flowers,\nelevated walkways connecting towers, a clean river with boats, people cycling,\nlush trees everywhere, bright optimistic sunlight, highly detailed concept art",
    "source": {
      "sourceUrl": "https://github.com/zenlee123/awesome-ai-image-prompts#solarpunk-city",
      "license": {
        "label": "CC0 1.0",
        "url": "https://creativecommons.org/publicdomain/zero/1.0/"
      },
      "badge": "GPT Image 2.5"
    }
  },
  {
    "id": "floating-island-castle",
    "media": "image",
    "captionKey": "floatingIslandCastle",
    "scenario": "world",
    "modelId": "gemini-nano-banana-2.1",
    "src": "/media/prompt-examples/floating-island-castle.webp",
    "prompt": "Epic fantasy matte painting of a white castle with blue spires on a floating\nisland in the sky,\nwaterfalls pouring off the island edges into the clouds below,\nsmaller floating rocks connected by rope bridges,\na flock of dragons flying in the distance, sunrise with god rays,\nvibrant colors, highly detailed, in the style of AAA game concept art",
    "source": {
      "sourceUrl": "https://github.com/zenlee123/awesome-ai-image-prompts#floating-island-castle",
      "license": {
        "label": "CC0 1.0",
        "url": "https://creativecommons.org/publicdomain/zero/1.0/"
      },
      "badge": "Nano Banana 2.1"
    }
  },
  {
    "id": "forest-spirit-deer",
    "media": "image",
    "captionKey": "forestSpiritDeer",
    "scenario": "world",
    "modelId": "gemini-3-pro-image",
    "src": "/media/prompt-examples/forest-spirit-deer.webp",
    "prompt": "A majestic spirit deer made of translucent bioluminescent light standing in an\nancient misty forest at night,\nantlers growing into glowing branches with tiny blossoms,\nfloating fireflies and spores, giant moss-covered trees,\na small clear stream reflecting the light, ethereal blue and turquoise glow,\nmagical atmosphere, digital painting",
    "source": {
      "sourceUrl": "https://github.com/zenlee123/awesome-ai-image-prompts#forest-spirit-deer",
      "license": {
        "label": "CC0 1.0",
        "url": "https://creativecommons.org/publicdomain/zero/1.0/"
      },
      "badge": "Gemini 3 Pro Image"
    }
  }
]);
