export const projectsData = [
  {
    id: 10,
    slug: "batik-watchface",
    image: "/batik-cover.png",
    gallery: [
      "/batik-cover.png",
      "/batik-plate-1.png",
      "/batik-plate-2.png",
      "/batik-plate-3.png",
    ],
    tags: {
      en: ["Garmin Connect IQ", "Monkey C", "Watch Face", "Motion Design", "Local Heritage"],
      id: ["Garmin Connect IQ", "Monkey C", "Watch Face", "Motion Design", "Local Heritage"],
    },
    content: {
      en: {
        title: "Batik Watchface",
        subtitle: "Nusantara Batik Watch Face Collection",
        category: "Personal Project",
        status: "Simulator Verified",
        period: "2026",
        role: "Watch Face Developer / UI Designer",
        overview:
          "A Garmin Connect IQ watch face collection that brings three Indonesian batik motifs — Kawung, Megamendung, and Parang — to the wrist through a living-pattern animation that awakens as the day's goal progresses.",
        context:
          "Batik patterns are usually static ornaments. This project translates them into a functional watch face: the motif grows through four stages as the step goal advances, while time, date, and activity metrics stay readable on round AMOLED and MIP displays.",
        contribution:
          "Worked on the concept, the pattern rendering system, the living-pattern animation logic, multi-device layouts, custom colour variants, and unit tests for the pattern state machine.",
        keyFeatures: [
          "Three batik variants: Kawung, Megamendung, and Parang",
          "Living pattern that evolves through four stages with daily goal progress",
          "Layouts for FR165, Venu 3, Fenix 7 (MIP), Instinct 3, and Venu X1",
          "Custom palettes: indigo Kawung, red digital Parang, and sogan Megamendung",
          "Always-on and low-power display modes",
          "Unit tests covering the living-pattern state logic",
        ],
        process: [
          "Researched batik motif geometry and defined a four-stage pattern progression.",
          "Built the pattern renderer and animation logic in Monkey C.",
          "Adapted layouts across round AMOLED, MIP, monochrome, and rectangular displays.",
          "Added custom colour variants and always-on behaviour.",
          "Verified builds and pattern states in the Garmin simulator.",
        ],
        tools: ["Garmin Connect IQ SDK", "Monkey C", "Garmin Simulator", "Pridi Font", "Batik Pattern Reference"],
        outcome:
          "A three-variant watch face suite running on multiple Garmin devices, with the motif reacting to daily activity while keeping the dial legible.",
        learning:
          "This project taught me to keep animation budgets small, design for MIP and AMOLED constraints, and translate a cultural visual language into a usable interface.",
      },
      id: {
        title: "Batik Watchface",
        subtitle: "Koleksi Watch Face Batik Nusantara",
        category: "Personal Project",
        status: "Terverifikasi di Simulator",
        period: "2026",
        role: "Watch Face Developer / UI Designer",
        overview:
          "Koleksi watch face Garmin Connect IQ yang membawa tiga motif batik Indonesia — Kawung, Megamendung, dan Parang — ke pergelangan tangan melalui animasi living pattern yang hidup seiring progres target harian.",
        context:
          "Motif batik umumnya hanya ornamen statis. Proyek ini menerjemahkannya menjadi watch face fungsional: motif tumbuh melalui empat tahap seiring bertambahnya langkah, sementara waktu, tanggal, dan metrik aktivitas tetap terbaca di layar AMOLED dan MIP.",
        contribution:
          "Mengerjakan konsep, sistem rendering motif, logika animasi living pattern, tata letak multi-device, varian warna kustom, dan unit test untuk state machine motif.",
        keyFeatures: [
          "Tiga varian batik: Kawung, Megamendung, dan Parang",
          "Living pattern yang berevolusi melalui empat tahap mengikuti progres target harian",
          "Tata letak untuk FR165, Venu 3, Fenix 7 (MIP), Instinct 3, dan Venu X1",
          "Palet kustom: Kawung indigo, Parang digital merah, dan Megamendung sogan",
          "Mode always-on dan low-power",
          "Unit test untuk logika state living pattern",
        ],
        process: [
          "Meneliti geometri motif batik dan menyusun progresi motif empat tahap.",
          "Membangun renderer motif dan logika animasi dengan Monkey C.",
          "Mengadaptasi tata letak untuk layar AMOLED bulat, MIP, monokrom, dan persegi.",
          "Menambahkan varian warna kustom dan perilaku always-on.",
          "Memverifikasi build dan state motif di simulator Garmin.",
        ],
        tools: ["Garmin Connect IQ SDK", "Monkey C", "Garmin Simulator", "Pridi Font", "Batik Pattern Reference"],
        outcome:
          "Rangkaian watch face tiga varian yang berjalan di beberapa perangkat Garmin, dengan motif yang bereaksi terhadap aktivitas harian tanpa mengorbankan keterbacaan.",
        learning:
          "Proyek ini mengajarkan saya menjaga budget animasi tetap kecil, mendesain untuk batasan MIP dan AMOLED, serta menerjemahkan bahasa visual budaya menjadi antarmuka yang fungsional.",
      },
    },
  },
  {
    id: 11,
    slug: "fish-tank-app",
    image: "/fishtank-cover.jpg",
    gallery: [
      "/fishtank-cover.jpg",
      "/fishtank-1.jpg",
      "/fishtank-2.jpg",
      "/fishtank-3.jpg",
      "/fishtank-4.jpg",
      "/fishtank-5.jpg",
    ],
    tags: {
      en: ["Garmin Connect IQ", "Monkey C", "Game Design", "Pixel Art", "Activity Sync"],
      id: ["Garmin Connect IQ", "Monkey C", "Game Design", "Pixel Art", "Activity Sync"],
    },
    content: {
      en: {
        title: "Fish Tank App",
        subtitle: "Pocket Aquarium for Garmin",
        category: "Personal Project",
        status: "Active Development",
        period: "2026",
        role: "Connect IQ Developer / Game Designer",
        overview:
          "A pixel-art pocket aquarium for Garmin smartwatches: collect and care for fish, decorate the tank, and earn coins from real runs and steps.",
        context:
          "Most watch apps are tools, not worlds. Fish Tank turns daily activity into a game loop — runs and steps fund the aquarium, which then grows through care, collection, and weekly events.",
        contribution:
          "Worked on the game systems, the run-to-earn economy, the 36-species collection and breeding system, the pixel-art UI, multi-device scaling, and the event system.",
        keyFeatures: [
          "36 fish species across 5 habitats, with evolution, breeding, and shiny variants",
          "Run-to-earn economy linked to Garmin activity history (100 m = 1 coin, max 300/day)",
          "Care loop: feeding, cleaning, habitat synergy, 16 decorations, and five tank levels",
          "Expeditions plus Bubble Pop, Treasure Dive, and Fish Racing mini-games",
          "Daily and weekly quests, 33 trophies, and a private Aquarium League",
          "15 yearly events with auto-computed dates and weekly rotating themes",
          "Adaptive 15/12/10/7.5 fps rendering across 59 supported devices",
        ],
        process: [
          "Designed the collection, economy, and care loop around Garmin activity data.",
          "Built the pixel-art tank renderer and the adaptive frame-rate system.",
          "Implemented fish species, habitats, quests, and mini-games.",
          "Added events, trophies, and the glance view.",
          "Scaled layouts and bitmap fonts across 218–454 px round displays.",
        ],
        tools: ["Garmin Connect IQ SDK", "Monkey C", "Pixel Art", "Pixelify Sans", "Garmin Activity API"],
        outcome:
          "A large-scale watch game with 36 species, five habitats, mini-games, and yearly events, running across 59 Garmin devices.",
        learning:
          "This project deepened my understanding of game economy design, performance budgeting on watch hardware, and building content that stays fresh without app updates.",
      },
      id: {
        title: "Fish Tank App",
        subtitle: "Akuarium Saku untuk Garmin",
        category: "Personal Project",
        status: "Dalam Pengembangan",
        period: "2026",
        role: "Connect IQ Developer / Game Designer",
        overview:
          "Akuarium saku bergaya pixel-art untuk smartwatch Garmin: koleksi dan rawat ikan, dekorasi tank, serta kumpulkan koin dari lari dan langkah nyata.",
        context:
          "Sebagian besar aplikasi jam adalah alat, bukan dunia. Fish Tank mengubah aktivitas harian menjadi game loop — lari dan langkah membiayai akuarium, yang kemudian tumbuh melalui perawatan, koleksi, dan event mingguan.",
        contribution:
          "Mengerjakan sistem game, ekonomi run-to-earn, sistem koleksi dan breeding 36 spesies, UI pixel-art, scaling multi-device, dan sistem event.",
        keyFeatures: [
          "36 spesies ikan di 5 habitat, dengan evolusi, breeding, dan varian shiny",
          "Ekonomi run-to-earn dari riwayat aktivitas Garmin (100 m = 1 koin, maks 300/hari)",
          "Siklus perawatan: makan, bersih, habitat synergy, 16 dekorasi, dan lima level tank",
          "Ekspedisi serta mini-game Bubble Pop, Treasure Dive, dan Fish Racing",
          "Quest harian dan mingguan, 33 trophy, dan Aquarium League pribadi",
          "15 event tahunan dengan tanggal otomatis dan tema bergilir tiap minggu",
          "Rendering adaptif 15/12/10/7,5 fps di 59 perangkat yang didukung",
        ],
        process: [
          "Merancang koleksi, ekonomi, dan siklus perawatan di atas data aktivitas Garmin.",
          "Membangun renderer tank pixel-art dan sistem frame-rate adaptif.",
          "Mengimplementasikan spesies ikan, habitat, quest, dan mini-game.",
          "Menambahkan event, trophy, dan tampilan glance.",
          "Menyesuaikan layout dan bitmap font untuk layar bulat 218–454 px.",
        ],
        tools: ["Garmin Connect IQ SDK", "Monkey C", "Pixel Art", "Pixelify Sans", "Garmin Activity API"],
        outcome:
          "Game jam berskala besar dengan 36 spesies, lima habitat, mini-game, dan event tahunan, berjalan di 59 perangkat Garmin.",
        learning:
          "Proyek ini memperdalam pemahaman saya tentang desain ekonomi game, pengelolaan performa di hardware jam, dan membangun konten yang tetap segar tanpa update aplikasi.",
      },
    },
  },
  {
    id: 12,
    slug: "goals-watchface",
    image: "/goals-cover.png",
    gallery: [
      "/goals-cover.png",
      "/goals-plate-1.png",
      "/goals-plate-2.png",
    ],
    tags: {
      en: ["Garmin Connect IQ", "Monkey C", "Watch Face", "Data Visualization", "Always-On"],
      id: ["Garmin Connect IQ", "Monkey C", "Watch Face", "Data Visualization", "Always-On"],
    },
    content: {
      en: {
        title: "Goals Watchface",
        subtitle: "PULSEFORM Activity Goal Watch Face",
        category: "Personal Project",
        status: "Simulator Verified",
        period: "2026",
        role: "Watch Face Developer / Product Designer",
        overview:
          "An activity goal watch face built around a single idea: every move counts. It visualises daily step goals with a precise track, needle, and overshoot lap, plus six face presets and four visual looks.",
        context:
          "Goal watch faces often show a generic progress ring. This project treats the goal as an instrument — a 300° track with a 10% scale, a needle at the exact position, and a separate inner lap for overshoot beyond 100%.",
        contribution:
          "Worked on the split-instrument layout, six face presets, the goal-track renderer, the metric provider, always-on behaviour, the settings system, and 15 unit tests.",
        keyFeatures: [
          "300° goal track with 10% scale, needle, and completion marker",
          "Overshoot lap: 150% draws half a lap past the target",
          "Five visual states driven by percentage: START, BUILDING, NEAR, COMPLETED, OVER",
          "Six presets: Balanced, Minimal, Data Dense, Dial, Horizon, and Stack",
          "Four looks (Carbon, Reflective, Field, Signal) with eight accent colours",
          "Always-on display with burn-in shift, under 5% lit pixels",
          "25 validated settings and 15 passing unit tests",
        ],
        process: [
          "Defined the split-instrument layout and the goal-track visual language.",
          "Built the goal maths and rendering engine with exact overshoot behaviour.",
          "Implemented six presets and four visual looks with accessible contrast.",
          "Added always-on, settings validation, and the metric provider.",
          "Ran the layout audit and unit tests in the simulator.",
        ],
        tools: ["Garmin Connect IQ SDK", "Monkey C", "Garmin Simulator", "Barlow Fonts", "Unit Testing"],
        outcome:
          "A simulator-verified watch face with six presets, exact goal mathematics, and an audited layout with zero element collisions.",
        learning:
          "This project sharpened my approach to data visualisation at small sizes, accessible contrast, and testing rendering logic with automated checks.",
      },
      id: {
        title: "Goals Watchface",
        subtitle: "Watch Face Target Aktivitas PULSEFORM",
        category: "Personal Project",
        status: "Terverifikasi di Simulator",
        period: "2026",
        role: "Watch Face Developer / Product Designer",
        overview:
          "Watch face target aktivitas yang dibangun di atas satu ide: setiap gerakan berarti. Target langkah harian divisualisasikan dengan track presisi, jarum, dan lap overshoot, plus enam preset tampilan dan empat gaya visual.",
        context:
          "Watch face bertema target sering hanya menampilkan progress ring generik. Proyek ini memperlakukan target sebagai instrumen — track 300° dengan skala 10%, jarum di posisi tepat, dan lap dalam terpisah untuk overshoot di atas 100%.",
        contribution:
          "Mengerjakan layout split-instrument, enam preset tampilan, renderer goal track, metric provider, perilaku always-on, sistem settings, dan 15 unit test.",
        keyFeatures: [
          "Track target 300° dengan skala 10%, jarum, dan penanda selesai",
          "Lap overshoot: 150% menggambar setengah lap melewati target",
          "Lima state visual berdasarkan persentase: START, BUILDING, NEAR, COMPLETED, OVER",
          "Enam preset: Balanced, Minimal, Data Dense, Dial, Horizon, dan Stack",
          "Empat gaya (Carbon, Reflective, Field, Signal) dengan delapan warna aksen",
          "Always-on display dengan pergeseran anti burn-in, di bawah 5% piksel menyala",
          "25 setting tervalidasi dan 15 unit test lulus",
        ],
        process: [
          "Menentukan layout split-instrument dan bahasa visual goal track.",
          "Membangun perhitungan target dan engine rendering dengan perilaku overshoot presisi.",
          "Mengimplementasikan enam preset dan empat gaya visual dengan kontras aksesibel.",
          "Menambahkan always-on, validasi setting, dan metric provider.",
          "Menjalankan layout audit dan unit test di simulator.",
        ],
        tools: ["Garmin Connect IQ SDK", "Monkey C", "Garmin Simulator", "Barlow Fonts", "Unit Testing"],
        outcome:
          "Watch face terverifikasi simulator dengan enam preset, matematika target presisi, dan layout teraudit tanpa tabrakan elemen.",
        learning:
          "Proyek ini mempertajam pendekatan saya pada visualisasi data di ukuran kecil, kontras aksesibel, dan pengujian logika rendering dengan pengecekan otomatis.",
      },
    },
  },
  {
    id: 13,
    slug: "pawtrail",
    image: "/pawtrail-cover.jpg",
    gallery: [
      "/pawtrail-cover.jpg",
      "/pawtrail-1.jpg",
      "/pawtrail-2.jpg",
      "/pawtrail-3.jpg",
      "/pawtrail-4.jpg",
      "/pawtrail-5.jpg",
    ],
    tags: {
      en: ["Garmin Connect IQ", "Monkey C", "Game Design", "Pixel Art", "Localization"],
      id: ["Garmin Connect IQ", "Monkey C", "Game Design", "Pixel Art", "Localization"],
    },
    content: {
      en: {
        title: "PawTrail",
        subtitle: "Cozy Cat Sanctuary for Your Wrist",
        category: "Personal Project",
        status: "Active Development",
        period: "2026",
        role: "Connect IQ Developer / Pixel Artist",
        overview:
          "A cozy cat sanctuary on your wrist: adopt cats, care for them, decorate five room habitats, and let real runs and steps bring new cats home.",
        context:
          "PawTrail is a ground-up Monkey C app designed for round AMOLED watches. The goal was a calm, expressive game that fits a 454 px screen and still runs smoothly at 15 fps.",
        contribution:
          "Worked on the seven-frame quadruped animation, the platform jump graph, daily interactions, menus, mini-games, events, and English/Indonesian localization.",
        keyFeatures: [
          "36 cat species across 5 room habitats, each with its own 7-colour palette",
          "True seven-frame quadruped animation: idle, walk, sleep, and leap",
          "Six-platform jump graph: floor, rug, shelf, window sill, and cat tree",
          "Daily care: feed, groom, play with yarn or laser, and pet",
          "12 menus, 3 mini-games, build mode with 16 furniture items and 6 themes",
          "Daily/weekly quests, 33 trophies, and a personal weekly Paw League",
          "15 auto-computed yearly events, EN + ID localization, and a glance view",
        ],
        process: [
          "Designed the room, cat, and animation systems for small AMOLED screens.",
          "Built the pixel renderer and the seven-frame animation pipeline.",
          "Implemented interactions, menus, mini-games, and the build mode.",
          "Added quests, events, and localization for English and Indonesian.",
          "Prepared store artwork and iterated on the v2.8 events patch.",
        ],
        tools: ["Garmin Connect IQ SDK", "Monkey C", "Pixel Art", "Garmin Simulator", "Localization"],
        outcome:
          "A complete cozy game with 36 cats, five habitats, mini-games, and a yearly event system, prepared for the Connect IQ Store.",
        learning:
          "This project strengthened my pixel-art production workflow, animation timing on low-power hardware, and my ability to ship content through versioned patches.",
      },
      id: {
        title: "PawTrail",
        subtitle: "Suaka Kucing Cozy di Pergelangan Tangan",
        category: "Personal Project",
        status: "Dalam Pengembangan",
        period: "2026",
        role: "Connect IQ Developer / Pixel Artist",
        overview:
          "Suaka kucing cozy di pergelangan tangan: adopsi kucing, rawat mereka, dekorasi lima habitat ruangan, dan biarkan lari serta langkah nyata membawa kucing baru pulang.",
        context:
          "PawTrail adalah aplikasi Monkey C yang dibangun dari nol untuk jam AMOLED bulat. Tujuannya adalah game yang tenang dan ekspresif, muat di layar 454 px, dan tetap berjalan mulus di 15 fps.",
        contribution:
          "Mengerjakan animasi quadruped tujuh frame, jump graph antar platform, interaksi harian, menu, mini-game, event, dan lokalisasi Inggris/Indonesia.",
        keyFeatures: [
          "36 spesies kucing di 5 habitat ruangan, masing-masing dengan palet 7 warna",
          "Animasi quadruped tujuh frame: idle, jalan, tidur, dan lompat",
          "Jump graph enam platform: lantai, karpet, rak, ambang jendela, dan cat tree",
          "Perawatan harian: makan, groom, main yarn atau laser, dan pet",
          "12 menu, 3 mini-game, build mode dengan 16 furnitur dan 6 tema",
          "Quest harian/mingguan, 33 trophy, dan Paw League mingguan pribadi",
          "15 event tahunan otomatis, lokalisasi EN + ID, dan tampilan glance",
        ],
        process: [
          "Merancang sistem ruangan, kucing, dan animasi untuk layar AMOLED kecil.",
          "Membangun renderer pixel dan pipeline animasi tujuh frame.",
          "Mengimplementasikan interaksi, menu, mini-game, dan build mode.",
          "Menambahkan quest, event, dan lokalisasi Inggris serta Indonesia.",
          "Menyiapkan artwork store dan mengiterasi patch event v2.8.",
        ],
        tools: ["Garmin Connect IQ SDK", "Monkey C", "Pixel Art", "Garmin Simulator", "Localization"],
        outcome:
          "Game cozy lengkap dengan 36 kucing, lima habitat, mini-game, dan sistem event tahunan, siap untuk Connect IQ Store.",
        learning:
          "Proyek ini memperkuat alur produksi pixel-art saya, timing animasi di hardware hemat daya, dan kemampuan merilis konten melalui patch berversi.",
      },
    },
  },
  {
    id: 14,
    slug: "racepilot",
    image: "/racepilot-cover.jpg",
    gallery: [
      "/racepilot-cover.jpg",
      "/racepilot-plate-1.png",
      "/racepilot-plate-2.png",
    ],
    tags: {
      en: ["Garmin Connect IQ", "Monkey C", "Data Field", "GPS", "Sports Technology"],
      id: ["Garmin Connect IQ", "Monkey C", "Data Field", "GPS", "Sports Technology"],
    },
    content: {
      en: {
        title: "RacePilot",
        subtitle: "Race-Pacing Data Field for Garmin",
        category: "Personal Project",
        status: "Build v2.2.1",
        period: "2026",
        role: "Connect IQ Developer / Sports Data Designer",
        overview:
          "A race-pacing data field that answers the one question runners ask mid-race: will I hit my target finish time, and what pace do I need now?",
        context:
          "Standard data fields show current pace, not the projection. RacePilot projects finish time in real time, shows how far ahead or behind you are, and calculates the pace required to hit the goal.",
        contribution:
          "Worked on the pacing engine, GPS and treadmill modes, layout rendering, FIT integration, and the multi-device store assets.",
        keyFeatures: [
          "Live projected finish, ahead/behind delta, and need pace",
          "Four layouts: Standard HUD, Delta, Grid, and Focus",
          "Outdoor GPS with spike rejection, corner protection, and tunnel hold",
          "Track mode with per-lap pace and treadmill calibration",
          "46 race presets from 5K to marathon, plus custom targets",
          "Projected metrics recorded to Garmin Connect charts",
          "23/23 runtime unit tests passing",
        ],
        process: [
          "Modelled the pacing math and confidence behaviour for live projections.",
          "Implemented GPS, track, and treadmill modes with recovery handling.",
          "Built four layouts and the progress-ring renderer.",
          "Added FIT contributions, themes, and settings.",
          "Prepared store metadata, hero artwork, and multi-device screenshots.",
        ],
        tools: ["Garmin Connect IQ SDK", "Monkey C", "Garmin Simulator", "FIT SDK", "Unit Testing"],
        outcome:
          "A v2.2.1 build with four layouts, three run modes, 46 race presets, and store-ready assets awaiting hardware testing.",
        learning:
          "This project taught me to design for glanceability during effort, to handle noisy GPS data, and to keep projection logic testable.",
      },
      id: {
        title: "RacePilot",
        subtitle: "Data Field Pacing Balapan untuk Garmin",
        category: "Personal Project",
        status: "Build v2.2.1",
        period: "2026",
        role: "Connect IQ Developer / Sports Data Designer",
        overview:
          "Data field pacing balapan yang menjawab satu pertanyaan pelari di tengah lomba: apakah saya akan mencapai target finish, dan berapa pace yang saya butuhkan sekarang?",
        context:
          "Data field standar menampilkan pace saat ini, bukan proyeksi. RacePilot memproyeksikan waktu finish secara real-time, menunjukkan seberapa jauh di depan atau belakang, dan menghitung pace yang dibutuhkan untuk mencapai target.",
        contribution:
          "Mengerjakan engine pacing, mode GPS dan treadmill, rendering layout, integrasi FIT, serta aset store multi-device.",
        keyFeatures: [
          "Proyeksi finish live, delta ahead/behind, dan need pace",
          "Empat layout: Standard HUD, Delta, Grid, dan Focus",
          "GPS outdoor dengan spike rejection, corner protection, dan tunnel hold",
          "Mode track dengan pace per lap dan kalibrasi treadmill",
          "46 preset balapan dari 5K sampai maraton, plus target kustom",
          "Metrik proyeksi tercatat ke grafik Garmin Connect",
          "23/23 unit test runtime lulus",
        ],
        process: [
          "Memodelkan matematika pacing dan perilaku confidence untuk proyeksi live.",
          "Mengimplementasikan mode GPS, track, dan treadmill dengan penanganan recovery.",
          "Membangun empat layout dan renderer progress ring.",
          "Menambahkan kontribusi FIT, tema, dan setting.",
          "Menyiapkan metadata store, artwork hero, dan screenshot multi-device.",
        ],
        tools: ["Garmin Connect IQ SDK", "Monkey C", "Garmin Simulator", "FIT SDK", "Unit Testing"],
        outcome:
          "Build v2.2.1 dengan empat layout, tiga mode lari, 46 preset balapan, dan aset store yang siap menunggu pengujian hardware.",
        learning:
          "Proyek ini mengajarkan saya mendesain agar mudah dibaca saat kelelahan, menangani data GPS yang berisik, dan menjaga logika proyeksi tetap teruji.",
      },
    },
  },
  {
    id: 15,
    slug: "restora",
    image: "/restora-cover.png",
    gallery: [
      "/restora-cover.png",
      "/restora-hero.png",
      "/restora-plate-1.png",
    ],
    tags: {
      en: ["Garmin Connect IQ", "Monkey C", "Health & Fitness", "Motion Design", "Haptics"],
      id: ["Garmin Connect IQ", "Monkey C", "Health & Fitness", "Motion Design", "Haptics"],
    },
    content: {
      en: {
        title: "Restora",
        subtitle: "Guided Recovery & Breathing Companion",
        category: "Personal Project",
        status: "Store Preparation",
        period: "2026",
        role: "Connect IQ Developer / Product & Motion Designer",
        overview:
          "A guided recovery and breathing companion for Garmin watches: six modules, 33 sessions, animated exercise figures, and optional heart-rate and HRV comparison — fully offline.",
        context:
          "Recovery is often an afterthought in training apps. Restora turns it into a guided session on the wrist: breathe, move, and restore with a visual pacer, haptic cues, and clear labels for every number.",
        contribution:
          "Worked on the session engine, the breathing pacer, the motion and anatomy figure system, history, settings, and the store design system.",
        keyFeatures: [
          "Six modules and 33 guided sessions: Breathe, Mind, Circulate, Mobility, Sleep, and Recover",
          "Animated anatomy figures for 36 movements",
          "Visual breathing pacer with box, 4-7-8, and custom patterns",
          "Haptic cues for exercise changes and session transitions",
          "Optional heart-rate and HRV (RMSSD) comparison",
          "History for the last 20 sessions plus a weekly overview",
          "Fully offline, button-first, with labelled data (Garmin vs RESTORA CALC)",
        ],
        process: [
          "Defined the session model and the six recovery modules.",
          "Built the breathing engine, timer, and haptic feedback.",
          "Created the animated anatomy figure system and design tokens.",
          "Added history, settings, and heart-rate/HRV comparison.",
          "Prepared the store listing, screenshots, and privacy documentation.",
        ],
        tools: ["Garmin Connect IQ SDK", "Monkey C", "Garmin Simulator", "Motion Design", "Design Tokens"],
        outcome:
          "A complete recovery app with 33 sessions and a store-ready listing, running fully offline on the watch.",
        learning:
          "This project improved my ability to design calm, low-distraction interfaces, structure health content responsibly, and keep animation separate from timing logic.",
      },
      id: {
        title: "Restora",
        subtitle: "Pendamping Recovery & Pernapasan Terpandu",
        category: "Personal Project",
        status: "Persiapan Store",
        period: "2026",
        role: "Connect IQ Developer / Product & Motion Designer",
        overview:
          "Pendamping recovery dan pernapasan terpandu untuk jam Garmin: enam modul, 33 sesi, figur latihan beranimasi, serta perbandingan detak jantung dan HRV opsional — sepenuhnya offline.",
        context:
          "Recovery sering menjadi hal terakhir dalam aplikasi latihan. Restora menjadikannya sesi terpandu di pergelangan tangan: bernapas, bergerak, dan pulih dengan pacer visual, isyarat haptic, dan label jelas untuk setiap angka.",
        contribution:
          "Mengerjakan session engine, breathing pacer, sistem motion dan figur anatomi, riwayat, setting, dan design system untuk store.",
        keyFeatures: [
          "Enam modul dan 33 sesi terpandu: Breathe, Mind, Circulate, Mobility, Sleep, dan Recover",
          "Figur anatomi beranimasi untuk 36 gerakan",
          "Pacer pernapasan visual dengan box, 4-7-8, dan pola kustom",
          "Isyarat haptic saat ganti gerakan dan transisi sesi",
          "Perbandingan detak jantung dan HRV (RMSSD) opsional",
          "Riwayat 20 sesi terakhir plus ringkasan mingguan",
          "Sepenuhnya offline, button-first, dengan data berlabel (Garmin vs RESTORA CALC)",
        ],
        process: [
          "Menentukan model sesi dan enam modul recovery.",
          "Membangun engine pernapasan, timer, dan feedback haptic.",
          "Membuat sistem figur anatomi beranimasi dan design token.",
          "Menambahkan riwayat, setting, dan perbandingan detak jantung/HRV.",
          "Menyiapkan listing store, screenshot, dan dokumentasi privasi.",
        ],
        tools: ["Garmin Connect IQ SDK", "Monkey C", "Garmin Simulator", "Motion Design", "Design Tokens"],
        outcome:
          "Aplikasi recovery lengkap dengan 33 sesi dan listing store yang siap, berjalan sepenuhnya offline di jam.",
        learning:
          "Proyek ini meningkatkan kemampuan saya mendesain antarmuka yang tenang dan minim distraksi, menyusun konten kesehatan secara bertanggung jawab, serta memisahkan animasi dari logika timing.",
      },
    },
  },
  {
    id: 8,
    slug: "samsara-group-website",
    link: "https://samsaragroup.vercel.app",
    image: "/img-samsara-group.png",
    gallery: [
      "/img-samsara-group.png",
      "/samsara1.png",
      "/samsara2.png",
      "/samsara3.png",
    ],
    tags: {
      en: ["Next.js", "Sanity CMS", "Tailwind CSS", "Leaflet", "Vercel"],
      id: ["Next.js", "Sanity CMS", "Tailwind CSS", "Leaflet", "Vercel"],
    },
    content: {
      en: {
        title: "Samsara Group Website",
        subtitle: "Company Profile Website for a Hospitality Group",
        category: "Internship Project",
        status: "Live Website",
        period: "2026",
        role: "Web Developer / CMS Implementation",
        overview:
          "A company profile website for Samsara Group, a lifestyle and hospitality group that develops and operates five destination brands across Indonesia: Samsara, Svarga, Acasa, Outpace, and Grove.",
        context:
          "The group needed one digital home that presents five distinct brands under a single standard. The site was built as a Next.js application with Sanity CMS so the editorial team can update brands, events, and page content directly from the CMS without redeploying the website.",
        contribution:
          "Worked on page structure implementation, multi-brand presentation pages, Sanity CMS integration, interactive location map, responsive layouts, and deployment to Vercel.",
        keyFeatures: [
          "Multi-brand company profile (Samsara, Svarga, Acasa, Outpace, Grove)",
          "Content managed through Sanity CMS without redeploys",
          "Interactive location map with Leaflet",
          "Editorial layout with cinematic venue photography",
          "Responsive implementation for mobile, tablet, and desktop",
          "Continuous delivery with Vercel",
        ],
        process: [
          "Mapped the content model and page architecture for five distinct brands.",
          "Implemented the page layouts with Next.js App Router and Tailwind CSS.",
          "Connected the website to Sanity CMS for live content updates.",
          "Built the interactive map for brand and venue locations.",
          "Prepared maintenance and security documentation, then deployed to Vercel.",
        ],
        tools: [
          "Next.js 16",
          "React 19",
          "Tailwind CSS v4",
          "Sanity CMS",
          "Leaflet",
          "Vercel",
        ],
        outcome:
          "A live production website that presents the group and its five brands, with content fully manageable by the editorial team through the CMS.",
        learning:
          "This project strengthened my understanding of content modeling, CMS-driven websites, production deployment workflows, and building a single interface for a multi-brand identity.",
      },
      id: {
        title: "Samsara Group Website",
        subtitle: "Website Profil Perusahaan Hospitality",
        category: "Internship Project",
        status: "Website Live",
        period: "2026",
        role: "Web Developer / Implementasi CMS",
        overview:
          "Website profil perusahaan untuk Samsara Group, grup lifestyle dan hospitality yang mengembangkan dan mengoperasikan lima brand destinasi di Indonesia: Samsara, Svarga, Acasa, Outpace, dan Grove.",
        context:
          "Grup ini membutuhkan satu rumah digital yang menampilkan lima brand berbeda dengan satu standar. Situs dibangun sebagai aplikasi Next.js dengan Sanity CMS agar tim editorial dapat memperbarui brand, event, dan konten halaman langsung dari CMS tanpa deploy ulang.",
        contribution:
          "Mengerjakan implementasi struktur halaman, halaman presentasi multi-brand, integrasi Sanity CMS, peta lokasi interaktif, tata letak responsif, dan deployment ke Vercel.",
        keyFeatures: [
          "Profil perusahaan multi-brand (Samsara, Svarga, Acasa, Outpace, Grove)",
          "Konten dikelola melalui Sanity CMS tanpa deploy ulang",
          "Peta lokasi interaktif dengan Leaflet",
          "Tata letak editorial dengan fotografi venue sinematik",
          "Implementasi responsif untuk mobile, tablet, dan desktop",
          "Continuous delivery melalui Vercel",
        ],
        process: [
          "Memetakan model konten dan arsitektur halaman untuk lima brand.",
          "Mengimplementasikan tata letak halaman dengan Next.js App Router dan Tailwind CSS.",
          "Menghubungkan website ke Sanity CMS untuk pembaruan konten secara live.",
          "Membangun peta interaktif untuk lokasi brand dan venue.",
          "Menyiapkan dokumentasi pemeliharaan dan keamanan, lalu deploy ke Vercel.",
        ],
        tools: [
          "Next.js 16",
          "React 19",
          "Tailwind CSS v4",
          "Sanity CMS",
          "Leaflet",
          "Vercel",
        ],
        outcome:
          "Website produksi yang live dan menampilkan grup beserta lima brand-nya, dengan seluruh konten yang dapat dikelola tim editorial melalui CMS.",
        learning:
          "Proyek ini memperkuat pemahaman saya tentang content modeling, website berbasis CMS, alur deployment produksi, dan membangun satu antarmuka untuk identitas multi-brand.",
      },
    },
  },
  {
    id: 9,
    slug: "melodi-alam",
    link: "https://melodialam-website.vercel.app",
    image: "/img-melodi-alam.png",
    gallery: [
      "/img-melodi-alam.png",
      "/melodi1.png",
      "/melodi2.png",
      "/melodi3.png",
      "/melodi4.png",
    ],
    tags: {
      en: ["Next.js", "Sanity CMS", "Tailwind CSS", "Motion", "Vercel"],
      id: ["Next.js", "Sanity CMS", "Tailwind CSS", "Motion", "Vercel"],
    },
    content: {
      en: {
        title: "Melodi Alam",
        subtitle: "Music Media Platform — Stories & Watch",
        category: "Internship Project",
        status: "Live Platform",
        period: "2026",
        role: "Web Developer / CMS & Content System",
        overview:
          "An Indonesian music media web platform that unifies music journalism, a YouTube video catalog, and a demo submission channel for musicians. Part of the intellectual property ecosystem of PT Infia Pariwara Nusantara.",
        context:
          "The platform needed a modern editorial home that combines long-form music writing with watch pages and an open submission path for bands. Content is modeled in Sanity with two separate datasets, keeping public editorial content apart from private musician contact data.",
        contribution:
          "Worked on the Next.js page implementation, Sanity content integration, demo submission flow with a curator moderation queue, editorial layouts, motion details, SEO metadata, and deployment.",
        keyFeatures: [
          "Editorial Stories system with music journalism categories",
          "Bicara Melodi interview & live session series",
          "Video catalog synced from the @melodialam YouTube channel",
          "Pahlawan Kota local artist series",
          "Open demo submission with a curator moderation queue",
          "Separate public and private Sanity datasets for submissions",
          "Swiss editorial design system with responsive layouts",
        ],
        process: [
          "Structured the content model in Sanity Studio for articles, interviews, videos, playlists, and demo submissions.",
          "Implemented the page routes and editorial layouts with Next.js App Router.",
          "Built the demo submission flow and curation queue.",
          "Added motion details and responsive refinements across sections.",
          "Prepared SEO metadata and deployed to Vercel with content managed from the hosted Sanity Studio.",
        ],
        tools: [
          "Next.js 16",
          "React 19",
          "TypeScript",
          "Tailwind CSS v4",
          "Sanity CMS",
          "Motion",
          "Vercel",
        ],
        outcome:
          "A live platform with 27 statically generated pages, where editors manage articles, interviews, videos, and submission curation entirely from the Sanity Studio.",
        learning:
          "This project deepened my understanding of editorial design systems, content modeling, separating public and private data, and building content workflows editors can run without developers.",
      },
      id: {
        title: "Melodi Alam",
        subtitle: "Platform Media Musik — Stories & Watch",
        category: "Internship Project",
        status: "Platform Live",
        period: "2026",
        role: "Web Developer / Sistem Konten & CMS",
        overview:
          "Platform web media musik Indonesia yang menyatukan jurnalisme musik, katalog video YouTube, dan kanal pengiriman demo untuk musisi. Bagian dari ekosistem kekayaan intelektual PT Infia Pariwara Nusantara.",
        context:
          "Platform ini membutuhkan rumah editorial modern yang menggabungkan tulisan musik panjang dengan halaman watch dan jalur pengiriman karya terbuka untuk band. Konten dimodelkan di Sanity dengan dua dataset terpisah, memisahkan konten editorial publik dari data kontak musisi yang privat.",
        contribution:
          "Mengerjakan implementasi halaman Next.js, integrasi konten Sanity, alur pengiriman demo dengan antrean moderasi kurator, tata letak editorial, detail motion, metadata SEO, dan deployment.",
        keyFeatures: [
          "Sistem editorial Stories dengan rubrik jurnalisme musik",
          "Seri wawancara & sesi live Bicara Melodi",
          "Katalog video yang tersinkron dengan kanal YouTube @melodialam",
          "Seri musisi lokal Pahlawan Kota",
          "Pengiriman demo terbuka dengan antrean moderasi kurator",
          "Dataset Sanity publik dan privat yang terpisah untuk kiriman demo",
          "Design system editorial Swiss dengan tata letak responsif",
        ],
        process: [
          "Menyusun model konten di Sanity Studio untuk artikel, wawancara, video, playlist, dan kiriman demo.",
          "Mengimplementasikan rute halaman dan tata letak editorial dengan Next.js App Router.",
          "Membangun alur pengiriman demo dan antrean kurasi.",
          "Menambahkan detail motion dan penyempurnaan responsif di seluruh section.",
          "Menyiapkan metadata SEO dan deploy ke Vercel dengan konten dikelola dari Sanity Studio.",
        ],
        tools: [
          "Next.js 16",
          "React 19",
          "TypeScript",
          "Tailwind CSS v4",
          "Sanity CMS",
          "Motion",
          "Vercel",
        ],
        outcome:
          "Platform live dengan 27 halaman statis, di mana editor mengelola artikel, wawancara, video, dan kurasi kiriman sepenuhnya dari Sanity Studio.",
        learning:
          "Proyek ini memperdalam pemahaman saya tentang design system editorial, content modeling, pemisahan data publik dan privat, serta membangun alur kerja konten yang bisa dijalankan editor tanpa developer.",
      },
    },
  },
  {
    id: 1,
    slug: "seamolec-virtual-room-tour",
    link: "https://www.roblox.com/share?code=6e51d9cf65594b478be3e676dee14fc8&type=ExperienceDetails&stamp=1779795892280",
    image: "/img-seamolec-tour.png",
    gallery: [
      "/img-seamolec-tour.png",
      "/seamolec1.png",
      "/seamolec2.png",
      "/seamolec3.png",
    ],
    tags: {
      en: ["Roblox Studio", "Lua", "Interactive Media"],
      id: ["Roblox Studio", "Lua", "Interactive Media"],
    },
    content: {
      en: {
        title: "SEAMOLEC Virtual Room Tour",
        subtitle: "Roblox Studio",
        category: "Lecturer-Supervised Academic Project",
        status: "Completed",
        period: "2026",
        role: "Interactive Media Developer / Roblox Scripter",
        overview:
          "A Roblox-based 3D virtual room tour designed as an interactive information medium for exploring SEAMOLEC facilities through free navigation, NPC guidance, room interactions, minimap, and teleportation.",
        context:
          "SEAMOLEC facility information is commonly delivered through conventional and one-way formats. This project explores a more interactive approach by allowing users to navigate a virtual environment, interact with room information, and experience the facility through a Roblox-based 3D space.",
        contribution:
          "Contributed to environment implementation, Lua scripting, NPC guide interaction, Proximity Prompt systems, dialogue UI, minimap, teleportation, testing scenarios, and project documentation.",
        keyFeatures: [
          "3D virtual environment",
          "NPC guide behavior",
          "Proximity Prompt interaction",
          "Dialogue UI",
          "Minimap",
          "Teleportation",
          "Room interactions",
          "Functional testing",
        ],
        process: [
          "Designed the virtual room tour concept and user flow.",
          "Built the environment structure in Roblox Studio.",
          "Implemented interaction logic using Lua scripting.",
          "Developed NPC guide behavior and room interaction flow.",
          "Prepared testing scenarios and documentation for academic reporting.",
        ],
        tools: ["Roblox Studio", "Lua", "Figma", "Canva", "Google Docs"],
        outcome:
          "The project resulted in an interactive virtual tour prototype that supports free exploration, guided interaction, and facility information delivery through Roblox.",
        learning:
          "This project strengthened my understanding of interactive media development, environment design, scripting logic, user interaction, and academic project documentation.",
      },
      id: {
        title: "SEAMOLEC Virtual Room Tour",
        subtitle: "Roblox Studio",
        category: "Lecturer-Supervised Academic Project",
        status: "Selesai",
        period: "2026",
        role: "Interactive Media Developer / Roblox Scripter",
        overview:
          "Virtual room tour 3D berbasis Roblox yang dirancang sebagai media informasi interaktif untuk mengeksplorasi fasilitas SEAMOLEC melalui navigasi bebas, panduan NPC, interaksi ruangan, minimap, dan teleportasi.",
        context:
          "Informasi fasilitas SEAMOLEC umumnya masih disampaikan melalui format konvensional dan satu arah. Proyek ini mengeksplorasi pendekatan yang lebih interaktif dengan memungkinkan pengguna menavigasi virtual environment, berinteraksi dengan informasi ruangan, dan mengalami eksplorasi fasilitas melalui ruang 3D berbasis Roblox.",
        contribution:
          "Berkontribusi pada implementasi environment, Lua scripting, interaksi panduan NPC, sistem Proximity Prompt, UI dialog, minimap, teleportasi, skenario pengujian, dan dokumentasi proyek.",
        keyFeatures: [
          "3D virtual environment",
          "NPC guide behavior",
          "Proximity Prompt interaction",
          "Dialogue UI",
          "Minimap",
          "Teleportation",
          "Room interactions",
          "Functional testing",
        ],
        process: [
          "Merancang konsep virtual room tour dan user flow.",
          "Membangun struktur environment di Roblox Studio.",
          "Mengimplementasikan interaction logic menggunakan Lua scripting.",
          "Mengembangkan NPC guide behavior dan alur interaksi ruangan.",
          "Menyusun testing scenario dan dokumentasi untuk laporan akademik.",
        ],
        tools: ["Roblox Studio", "Lua", "Figma", "Canva", "Google Docs"],
        outcome:
          "Proyek ini menghasilkan prototype virtual tour interaktif yang mendukung eksplorasi bebas, guided interaction, dan penyampaian informasi fasilitas melalui Roblox.",
        learning:
          "Proyek ini memperkuat pemahaman saya tentang interactive media development, environment design, scripting logic, user interaction, dan dokumentasi proyek akademik.",
      },
    },
  },
  {
    id: 2,
    slug: "edufun-obby",
    link: "https://www.roblox.com/share?code=c2d244ad75d4d44a8570bce48d83ebe5&type=ExperienceDetails&stamp=1779795885281",
    image: "/img-edufun-obby.png",
    gallery: [
      "/img-edufun-obby.png",
      "/edufun1.png",
      "/edufun2.png",
      "/edufun3.png",
    ],
    tags: {
      en: [
        "Roblox Studio",
        "Lua",
        "Game Development",
        "Level Design",
        "Educational Game",
      ],
      id: [
        "Roblox Studio",
        "Lua",
        "Game Development",
        "Level Design",
        "Educational Game",
      ],
    },
    content: {
      en: {
        title: "Edufun Obby",
        subtitle: "Roblox Educational Game",
        category: "Academic Project",
        status: "Academic Prototype",
        period: "2025",
        role: "Game Developer / Level Designer",
        overview:
          "An educational Roblox game project designed to combine player interaction, obstacle-based progression, and learning-oriented gameplay.",
        context:
          "This project was developed as an academic game project to explore how Roblox can be used as a platform for educational interaction and simple learning-based gameplay.",
        contribution:
          "Worked on gameplay flow, level design, UI-related features, Lua-based game logic, and iterative testing.",
        keyFeatures: [
          "Educational obstacle gameplay",
          "Learning-oriented game flow",
          "Player interaction",
          "Level design",
          "Basic UI features",
        ],
        process: [
          "Planned the educational game concept.",
          "Designed obstacle flow and level progression.",
          "Built the game environment in Roblox Studio.",
          "Implemented basic gameplay and UI-related logic.",
          "Tested player flow and interaction clarity.",
        ],
        tools: ["Roblox Studio", "Lua", "Figma", "Canva"],
        outcome:
          "The project produced an educational Roblox game prototype with obstacle-based learning flow and interactive gameplay.",
        learning:
          "This project helped me understand level design, player flow, interaction design, and basic Roblox game logic.",
      },
      id: {
        title: "Edufun Obby",
        subtitle: "Roblox Educational Game",
        category: "Academic Project",
        status: "Academic Prototype",
        period: "2025",
        role: "Game Developer / Level Designer",
        overview:
          "Proyek game edukasi Roblox yang dirancang untuk menggabungkan interaksi pemain, perkembangan berbasis rintangan (obstacle), dan gameplay yang berorientasi pada pembelajaran.",
        context:
          "Proyek ini dikembangkan sebagai proyek game akademik untuk mengeksplorasi penggunaan Roblox sebagai platform interaksi edukatif dan gameplay sederhana berbasis pembelajaran.",
        contribution:
          "Mengerjakan alur gameplay, level design, fitur terkait UI, logika game berbasis Lua, dan pengujian iteratif.",
        keyFeatures: [
          "Educational obstacle gameplay",
          "Learning-oriented game flow",
          "Player interaction",
          "Level design",
          "Basic UI features",
        ],
        process: [
          "Merancang konsep game edukasi.",
          "Mendesain obstacle flow dan level progression.",
          "Membangun environment game di Roblox Studio.",
          "Mengimplementasikan basic gameplay dan UI-related logic.",
          "Menguji player flow dan kejelasan interaksi.",
        ],
        tools: ["Roblox Studio", "Lua", "Figma", "Canva"],
        outcome:
          "Proyek ini menghasilkan prototype game edukasi Roblox dengan obstacle-based learning flow dan gameplay interaktif.",
        learning:
          "Proyek ini membantu saya memahami level design, player flow, interaction design, dan basic Roblox game logic.",
      },
    },
  },
  {
    id: 3,
    slug: "trackstudio-tracklabid",
    image: "/trackstudio7.png",
    gallery: [
      "/trackstudio7.png",
      "/trackstudio1.png",
      "/trackstudio2.png",
      "/trackstudio3.png",
      "/trackstudio4.png",
      "/trackstudio5.png",
      "/trackstudio6.png",
    ],
    tags: {
      en: [
        "HTML",
        "CSS",
        "JavaScript/TypeScript",
        "AI-supported workflow",
        "Google Sheets refs",
      ],
      id: [
        "HTML",
        "CSS",
        "JavaScript/TypeScript",
        "AI-supported workflow",
        "Google Sheets refs",
      ],
    },
    content: {
      en: {
        title: "Track.Studio / TrackLabID",
        subtitle: "Biometric Analytics Web Prototype",
        category: "Personal Project",
        status: "Web Prototype",
        period: "2026",
        role: "Project Developer / Product Explorer",
        overview:
          "A personal web prototype focused on running-related analytics and calculator features, including pace, training metrics, intensity zones, and performance-oriented planning.",
        context:
          "Developed as a personal project, Track.Studio is a web dashboard prototype focused on sports data visualization. The project involved researching athletic metrics and translating them into a clear, user-focused interface using React and Tailwind CSS.",
        contribution:
          "Worked on feature planning, UI flow, running-related metric structure, manual testing, and iterative refinement.",
        interestArea:
          "Sports technology, running, and endurance-focused digital tools.",
        keyFeatures: [
          "Deterministic Training Stress Scores",
          "ACWR (Acute:Chronic Workload Ratio) modeling",
          "Gear Wear Trackers",
          "Morning Health Logs",
          "Third-party integration (Strava, Intervals.icu)",
        ],
        process: [
          "Researched and prototyped athletic analytics features like TSS and ACWR.",
          "Designed the dashboard layout and visual hierarchy.",
          "Implemented gear wear tracking and health log mechanisms.",
          "Prepared integration concepts for Strava and Intervals.icu.",
        ],
        tools: [
          "HTML",
          "CSS",
          "JavaScript/TypeScript",
          "AI-supported workflow",
          "basic Google Sheets/Excel references",
        ],
        outcome:
          "A functional React prototype showcasing front-end capabilities, state management, and clear data visualization.",
        learning:
          "This project improved my understanding of athletic biometric data, dashboard UI complexity, structured training metrics, and sports service integrations.",
      },
      id: {
        title: "Track.Studio / TrackLabID",
        subtitle: "Prototipe Dasbor Analitik Biometrik",
        category: "Personal Project",
        status: "Web Prototype",
        period: "2026",
        role: "Project Developer / Product Explorer",
        overview:
          "Prototipe web personal yang berfokus pada analitik terkait lari dan fitur kalkulator, termasuk pace, metrik latihan, zona intensitas, dan perencanaan berorientasi performa.",
        context:
          "Fokus utama pembelajaran adalah bagaimana menerjemahkan metrik kompleks menjadi UI yang mudah dipahami (user-focused) dan merancang tata letak (layout) yang terstruktur.",
        contribution:
          "Mengerjakan perencanaan fitur, alur UI, struktur metrik terkait lari, pengujian manual, dan penyempurnaan iteratif.",
        interestArea:
          "Teknologi olahraga, lari, dan alat digital yang berfokus pada daya tahan.",
        keyFeatures: [
          "Skor Stres Latihan Deterministik (Training Stress Scores): Aplikasi ini membantu atlet untuk mengukur, melacak, dan menganalisis metrik beban dari setiap aktivitas latihan mereka secara akurat.",
          "Pemodelan ACWR (Acute:Chronic Workload Ratio): Fitur yang dapat menganalisis rasio antara baban kerja jangka pendek (akut) dan beban kerja jangka panjang (kronis). Ini sangat berguna untuk mencegah overtraining dan meminimalisir risiko cedera.",
          "Pelacak Keausan Perlengkapan (Gear Wear Trackers): Fitur untuk memantau usia pemakaian dan tingkat keausan perlengkapan olahraga, seperti jarak tempuh yang sudah dilalui oleh sepatu lari atau komponen sepeda tertentu.",
          "Catatan Kesehatan Pagi (Morning Health Logs): Catatan harian lokal untuk memantau kondisi fisiologis tubuh atlet setiap paginya (seperti detak jantung istirahat, HRV, atau kualitas tidur) yang dapat digunakan sebagai parameter kesiapan latihan.",
        ],
        process: [
          "Merancang fitur inti analitik atlet (TSS dan ACWR).",
          "Mendesain dasbor analitik berkinerja tinggi.",
          "Mengimplementasi tracker perlengkapan dan health log.",
          "Menyesuaikan dasar integrasi untuk Strava & Intervals.icu.",
        ],
        tools: [
          "HTML",
          "CSS",
          "JavaScript/TypeScript",
          "alur kerja dengan AI",
          "referensi Google Sheets/Excel dasar",
        ],
        outcome:
          "Menghasilkan prototipe web fungsional yang mendemonstrasikan implementasi antarmuka untuk data analitik.",
        learning:
          "Proyek ini meningkatkan pemahaman saya pada pemrosesan data biometrik, desain UI analitik kompleks, dan layanan third-party di aplikasi olahraga.",
      },
    },
  },
  {
    id: 4,
    slug: "university-website-redesign-android-app",
    image: "/android7.png",
    gallery: [
      "/android7.png",
      "/android1.png",
      "/android2.png",
      "/android3.png",
      "/android4.png",
      "/android5.png",
      "/android6.png",
    ],
    tags: {
      en: ["Android Studio", "Java", "Mobile Development"],
      id: ["Android Studio", "Java", "Mobile Development"],
    },
    content: {
      en: {
        title: "University Website Redesign to Android App",
        subtitle: "Android Application",
        category: "Academic Project",
        status: "Academic Prototype",
        period: "2025",
        role: "Android Developer / UI Implementer",
        overview:
          "An academic Android project that recreated a university website concept into a mobile application with improved navigation, content structure, and user accessibility.",
        context:
          "The university's information was mainly accessed via the web. This project aimed to translate that experience into a mobile-native format using Android tools, enhancing the accessibility and navigation of academic information.",
        contribution:
          "Focused on Java-based logic, UI layout implementation, navigation structuring, Android Studio workflow, and debugging.",
        keyFeatures: [
          "Android UI layout structuring",
          "Java-based logic integration",
          "Application navigation",
          "Website-to-app redesign implementation",
          "Debugging and manual testing",
        ],
        process: [
          "Analyzed the existing university website structure and content.",
          "Designed a mobile-friendly user interface mapped to Android standards.",
          "Implemented XML layouts for the application screens.",
          "Wrote Java-based logic to handle navigation and data presentation.",
          "Conducted debugging and refinement for a smoother user experience.",
        ],
        tools: ["Android Studio", "Java", "Figma", "Canva"],
        outcome:
          "The project successfully translated a web-based structure into a functional Android prototype with clear mobile navigation and native UI components.",
        learning:
          "This project enhanced my practical skills in Android Studio, Java programming, mobile UI implementation, and understanding application workflows.",
      },
      id: {
        title: "University Website Redesign to Android App",
        subtitle: "Android Application",
        category: "Academic Project",
        status: "Academic Prototype",
        period: "2025",
        role: "Android Developer / UI Implementer",
        overview:
          "Proyek akademik Android yang merekonstruksi konsep website universitas menjadi aplikasi mobile dengan navigasi, struktur konten, dan aksesibilitas pengguna yang lebih baik.",
        context:
          "Informasi universitas utamanya diakses melalui web. Proyek ini bertujuan menerjemahkan pengalaman tersebut ke dalam format mobile-native menggunakan tools Android, guna meningkatkan aksesibilitas informasi akademik.",
        contribution:
          "Berfokus pada logika berbasis Java, implementasi tata letak UI, penataan struktur navigasi, alur kerja Android Studio, dan debugging.",
        keyFeatures: [
          "Android UI layout structuring",
          "Java-based logic integration",
          "App navigation",
          "Website-to-app redesign implementation",
          "Debugging dan manual testing",
        ],
        process: [
          "Menganalisis struktur dan konten website universitas yang sudah ada.",
          "Merancang UI mobile-friendly yang disesuaikan dengan standar Android.",
          "Mengimplementasikan XML layouts untuk layar aplikasi.",
          "Menulis Java-based logic untuk menangani navigasi dan penyajian data.",
          "Melakukan debugging dan refinement agar pengalaman pengguna lebih mulus.",
        ],
        tools: ["Android Studio", "Java", "Figma", "Canva"],
        outcome:
          "Proyek ini berhasil menerjemahkan struktur berbasis web menjadi prototipe Android fungsional dengan navigasi mobile yang jelas.",
        learning:
          "Proyek ini meningkatkan kemampuan praktis saya dalam menggunakan Android Studio, pemrograman Java, implementasi mobile UI, dan pemahaman alur kerja aplikasi.",
      },
    },
  },
  {
    id: 5,
    slug: "runcard-studio",
    image: "/runcard5.png",
    gallery: [
      "/runcard5.png",
      "/runcard1.png",
      "/runcard2.png",
      "/runcard3.png",
      "/runcard4.png",
    ],
    tags: {
      en: ["HTML", "CSS", "JavaScript/TypeScript", "UI prototyping"],
      id: ["HTML", "CSS", "JavaScript/TypeScript", "Pembuatan prototipe UI"],
    },
    content: {
      en: {
        title: "RunCard Studio",
        category: "Personal Project",
        subtitle: "Visual Generator for Runners",
        status: "Completed",
        period: "2026",
        role: "Developer",
        overview:
          "A personal web-based concept for generating visually structured running cards and summaries from workout-related data.",
        context:
          "This app, named RunCard Studio, is a web design platform designed for runners. In short, RunCard Studio is a practical tool for runners to create cool and unique achievement activity reports, without needing any design skills at all.",
        contribution:
          "Worked on core generator flow, layout planning, visual card structure, and export-oriented design exploration.",
        keyFeatures: [
          "16 Types of Visual Generators (Run Receipt, Race Recap, Pace Band, Race Bib, Route Poster)",
          "Fully Secure & Local (Local-First), no login or server uploads",
          "Various Export Options & Themes (Square, Story, Landscape, A4 sizes)",
          "Diverse color themes like Minimal Line, Dark Route",
        ],
        process: [
          "Designed the various visual generator templates.",
          "Implemented local-first architecture for absolute privacy.",
          "Added multiple export resolutions and themes.",
        ],
        tools: ["HTML", "CSS", "JavaScript/TypeScript", "UI prototyping"],
        outcome:
          "A functional static web app demonstrating canvas manipulations, React state, and local-first data principles.",
        learning:
          "Enhancing skills in local-first web architecture, complex canvas/image exports, and creating customizable user-focused visual tools.",
      },
      id: {
        title: "RunCard Studio",
        category: "Personal Project",
        subtitle: "Visual Generator untuk Pelari",
        status: "Selesai",
        period: "2026",
        role: "Developer",
        overview:
          "Konsep berbasis web personal untuk menghasilkan kartu lari yang terstruktur secara visual dan ringkasan dari data terkait olahraga.",
        context:
          "Fokusnya adalah pada implementasi UI/UX serta logika front-end menggunakan React tanpa bergantung pada backend/database.",
        contribution:
          "Mengerjakan alur generator inti, perencanaan tata letak, struktur visual kartu, dan eksplorasi desain berorientasi ekspor.",
        keyFeatures: [
          "16 Jenis Generator Visual: Anda dapat membuat berbagai format kartu laporan, seperti Run Receipt, Race Recap, Pace Band, Race Bib, dan Route Poster dari lintasan GPX.",
          "Sepenuhnya Aman & Lokal (Local-First): Seluruh proses pengeditan langsung di browser tanpa login atau pengiriman data privasi/lokasi lari (GPX).",
          "Berbagai Pilihan Ekspor & Tema: Resolusi tinggi untuk desain berukuran Square, Story, Landscape, hingga cetak (A4), dengan beragam tema warna.",
        ],
        process: [
          "Merancang berbagai opsi template generator visual untuk pelari.",
          "Menjamin privasi data secara absolut dengan implementasi arsitektur aplikasi local-first pada browser.",
          "Menambahkan engine dukungan ekspor desain untuk multi-rasio dan resolusi tinggi.",
        ],
        tools: [
          "HTML",
          "CSS",
          "JavaScript/TypeScript",
          "Pembuatan prototipe UI",
        ],
        outcome:
          "Prototipe final yang fungsional membuktikan keahlian dalam rekayasa DOM/Canvas serta prinsip local-first.",
        learning:
          "Menajamkan pola implementasi local-first, pengelolaan ekspor gambar di browser, dan manipulasi template data dinamis.",
      },
    },
  },
  {
    id: 7,
    slug: "iot-simulation-arduino-esp32",
    image: "/iot5.png",
    gallery: ["/iot5.png", "/iot1.png", "/iot2.png", "/iot3.png", "/iot4.png"],
    tags: {
      en: ["Arduino", "ESP32", "Wokwi", "Simulation"],
      id: ["Arduino", "ESP32", "Wokwi", "Simulation"],
    },
    content: {
      en: {
        title: "IoT Simulation with Arduino / ESP32",
        category: "Academic Project",
        subtitle: "Web-Based Circuit Simulation",
        status: "Simulation Prototype",
        period: "2024 – 2025",
        role: "IoT Simulation Contributor",
        overview:
          "An academic IoT simulation project using Arduino, ESP32, and the Wokwi platform to explore embedded system logic and digital interactions.",
        context:
          "Physical components can be limiting in academic settings. Using simulations provided a risk-free way to construct circuits, write embedded codes, and observe interactions before attempting physical hardware assembly.",
        contribution:
          "Worked on simulation setup in Wokwi, embedded logic testing in C++, formulation of documentation, and preparation of presentation materials.",
        keyFeatures: [
          "Arduino and ESP32 board configuration",
          "Circuit building on Wokwi",
          "Embedded system logic (C++)",
          "Simulation testing",
          "Process documentation",
        ],
        process: [
          "Designed the logical circuit requirements for the IoT setup.",
          "Assembled the virtual circuits using Arduino/ESP32 on Wokwi.",
          "Programmed the microcontrollers with C++ logic.",
          "Ran simulation tests and debugged component interactions.",
          "Authored documentation on the logic and experimental results.",
        ],
        tools: [
          "Arduino",
          "ESP32",
          "Wokwi",
          "C++",
          "Circuit Simulation",
          "Documentation",
        ],
        outcome:
          "Successfully created working simulated environments that accurately mimic physical IoT behaviors and responses.",
        learning:
          "Gained significant exposure to embedded systems, microcontroller programming, circuit logic, and rigorous testing through digital simulations.",
      },
      id: {
        title: "IoT Simulation with Arduino / ESP32",
        category: "Academic Project",
        subtitle: "Simulasi Rangkaian Berbasis Web",
        status: "Simulation Prototype",
        period: "2024 – 2025",
        role: "IoT Simulation Contributor",
        overview:
          "Proyek simulasi IoT akademik menggunakan Arduino, ESP32, dan platform Wokwi untuk eksplorasi logika sistem tertanam.",
        context:
          "Komponen fisik seringkali menjadi batasan dalam tugas akademik. Menggunakan simulasi menyediakan cara aman untuk membangun sirkuit, menulis kode embedded, dan mengamati interaksi sebelum merakit perangkat keras fisik.",
        contribution:
          "Bekerja dalam mengatur simulasi di Wokwi, pengujian logika embedded (C++), perumusan dokumentasi, dan penyiapan materi pendukung presentasi.",
        keyFeatures: [
          "Konfigurasi board Arduino dan ESP32",
          "Perakitan sirkuit pada Wokwi",
          "Logika sistem tertanam (C++)",
          "Pengujian simulasi (Simulation testing)",
          "Dokumentasi proses eksperimen",
        ],
        process: [
          "Merancang kebutuhan sirkuit untuk pengaturan IoT.",
          "Merangkai sirkuit virtual menggunakan board Arduino/ESP32 di Wokwi.",
          "Memprogram mikrokontroler menggunakan logika bahasa C++.",
          "Menjalankan uji simulasi dan melakukan debug pada interaksi komponen.",
          "Menyusun dokumentasi tentang alur logika dan hasil pengujian simulasi.",
        ],
        tools: [
          "Arduino",
          "ESP32",
          "Wokwi",
          "C++",
          "Circuit Simulation",
          "Documentation",
        ],
        outcome:
          "Berhasil menciptakan lingkungan simulasi fungsional yang secara akurat meniru perilaku dan respons sistem IoT fisik.",
        learning:
          "Mendapat wawasan signifikan mengenai embedded systems, pemrograman mikrokontroler, logika perakitan sirkuit, dan pengujian ketat melalui simulasi digital.",
      },
    },
  },
];
