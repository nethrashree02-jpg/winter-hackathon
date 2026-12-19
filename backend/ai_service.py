"""AI Service for GiftGuard AI.
Supports:
  - Amazon Bedrock (when AWS credentials + BEDROCK_MODEL_ID are set)
  - Gemini REST API (when GEMINI_API_KEY is set)
  - Rich, clearly labelled Demo Mode AI Engine (zero external API keys required)

Never exposes API keys to the frontend.
"""
import json
import re
import secrets
import urllib.error
import urllib.request

from .config import (
    AWS_ACCESS_KEY_ID,
    AWS_REGION,
    AWS_SECRET_ACCESS_KEY,
    BEDROCK_MODEL_ID,
    GEMINI_API_KEY,
    get_integration_status,
)

FESTIVE_ADJECTIVES = [
    "Snowflake", "Merry", "Golden", "Frosty", "Winter", "Silver",
    "Velvet", "Twinkle", "Spiced", "Cinnamon", "Starlight", "Pine",
    "Crystal", "Ember", "Holly", "Jingle", "Arctic", "Cozy",
    "Radiant", "Aurora", "Peppermint", "Gingerbread", "Cedar", "Mistletoe",
]

FESTIVE_NOUNS = [
    "Nova", "Penguin", "Reindeer", "Star", "Fox", "Lantern",
    "Owl", "Comet", "Sleigh", "Cocoa", "Robin", "Bell",
    "Garland", "Spark", "Pinecone", "Wreath", "Caroler", "Cardinal",
    "Mitten", "Icicle", "Truffle", "Compass", "Snowbird", "Solstice",
]

CLASSIC_ALIASES = [
    ("Snowflake Nova", "❄️", "#1B4D3E"),
    ("Merry Penguin", "🐧", "#234F41"),
    ("Golden Reindeer", "🦌", "#7A5B1A"),
    ("Frosty Star", "⭐", "#245746"),
    ("Candy Cane", "🍬", "#7F2A2A"),
    ("Winter Fox", "🦊", "#8A4A20"),
    ("Velvet Lantern", "🏮", "#5E3A24"),
    ("Starlight Owl", "🦉", "#1E3A4C"),
    ("Cinnamon Spark", "✨", "#6E4D1D"),
    ("Aurora Pine", "🎄", "#0F3D2E"),
    ("Silver Comet", "☄️", "#3B4A54"),
    ("Holly Robin", "🐦", "#6B2D2D"),
]

AVATAR_PALETTE = [
    "#164233", "#1F513F", "#7A5B1A", "#2C4C5B",
    "#6B3328", "#4A3A5A", "#2A5446", "#845E1C",
]

AVATAR_EMOJIS = [
    "❄️", "🎄", "⭐", "🦌", "🎁", "🔔", "✨", "🦉", "🦊", "🐧", "🕯️", "🍪",
]

CATEGORIES = [
    "Technology",
    "Books",
    "Fashion Accessories",
    "Stationery",
    "Lifestyle",
    "Personalised Gifts",
]

# Curated Indian-market Secret Santa catalog (realistic ₹ INR pricing)
INDIAN_GIFT_CATALOG = [
    # Technology
    {
        "id": "tech-01",
        "name": "Braided Type-C Fast Charging Cable (1.5m)",
        "category": "Technology",
        "price": 249,
        "keywords": ["tech", "cable", "charger", "phone", "usb", "gadget", "utility"],
        "description": "Durable nylon-braided fast-charging cable compatible with Android phones, tablets, and earbuds.",
        "reason": "Everyday essential at a pocket-friendly price that everyone actually uses.",
    },
    {
        "id": "tech-02",
        "name": "Adjustable Aluminium Phone & Tablet Stand",
        "category": "Technology",
        "price": 399,
        "keywords": ["tech", "desk", "phone", "stand", "study", "work", "wfh", "minimal"],
        "description": "Foldable matte metal desktop stand with anti-slip silicone pads for video calls and reading.",
        "reason": "Upgrades any study table or office desk immediately without blowing the budget.",
    },
    {
        "id": "tech-03",
        "name": "USB Rechargeable Mini Desk Ring Light",
        "category": "Technology",
        "price": 479,
        "keywords": ["tech", "light", "photo", "video", "call", "creator", "selfie", "desk"],
        "description": "Clip-on LED ring light with 3 colour temperatures for clearer Zoom calls and photos.",
        "reason": "Compact, practical, and hugely popular among college students and remote teams.",
    },
    {
        "id": "tech-04",
        "name": "boAt Stone 180 Portable Bluetooth Speaker",
        "category": "Technology",
        "price": 999,
        "keywords": ["tech", "music", "speaker", "audio", "bluetooth", "boat", "party", "travel"],
        "description": "Compact 5W wireless speaker with IPX7 splash resistance and up to 10 hours playback.",
        "reason": "Crowd-favourite Indian audio brand delivering punchy sound for hostels and picnics.",
    },
    {
        "id": "tech-05",
        "name": "Portronics Wireless Silent Mouse",
        "category": "Technology",
        "price": 549,
        "keywords": ["tech", "mouse", "laptop", "office", "study", "wireless", "gaming", "work"],
        "description": "Ergonomic 2.4GHz silent-click mouse with USB receiver and long battery life.",
        "reason": "Quiet, sleek, and dependable for libraries, lecture halls, and late-night work.",
    },
    {
        "id": "tech-06",
        "name": "LED Digital Alarm Clock with Temperature",
        "category": "Technology",
        "price": 699,
        "keywords": ["tech", "clock", "room", "desk", "alarm", "minimal", "decor", "bedside"],
        "description": "Minimalist mirrored LED bedside clock showing time, date, and room temperature.",
        "reason": "Blends clean modern aesthetics with genuine everyday morning utility.",
    },
    {
        "id": "tech-07",
        "name": "Noise / boAt True Wireless Earbuds (Entry Edition)",
        "category": "Technology",
        "price": 1299,
        "keywords": ["tech", "earbuds", "music", "audio", "wireless", "commute", "gym", "headphones"],
        "description": "Sleek TWS earbuds with fast charging, ENC mic, and comfortable daily fit.",
        "reason": "One of the most coveted mid-range tech gifts in India for commutes and workouts.",
    },
    {
        "id": "tech-08",
        "name": "DailyObjects Vegan Leather Desk Mat",
        "category": "Technology",
        "price": 1499,
        "keywords": ["tech", "desk", "minimal", "leather", "laptop", "workspace", "aesthetic", "office"],
        "description": "Water-resistant smooth desk mat that frames laptop, mouse, and notebook neatly.",
        "reason": "Instantly elevates a workspace with a warm, executive aesthetic.",
    },
    {
        "id": "tech-09",
        "name": "Cable Organiser Travel Tech Pouch",
        "category": "Technology",
        "price": 499,
        "keywords": ["tech", "travel", "organiser", "pouch", "charger", "bag", "cable"],
        "description": "Zippered water-repellent pouch with elastic loops for chargers, pendrives, and earphones.",
        "reason": "Solves tangled backpack cables in seconds—thoughtful and gender-neutral.",
    },
    {
        "id": "tech-10",
        "name": "20,000mAh Compact Fast-Charge Power Bank",
        "category": "Technology",
        "price": 1699,
        "keywords": ["tech", "power bank", "battery", "travel", "phone", "charger"],
        "description": "Dual-output fast charging power bank with metallic finish and surge protection.",
        "reason": "A lifesaver on long train rides, fests, and full-day campus schedules.",
    },
    {
        "id": "tech-11",
        "name": "Smart LED Strip Lights (5m, App Controlled)",
        "category": "Technology",
        "price": 849,
        "keywords": ["tech", "lights", "room", "decor", "aesthetic", "gaming", "festive"],
        "description": "Warm white & RGB ambience strip with adhesive backing and music-sync mode.",
        "reason": "Turns any dorm room or workspace cosy for the holiday season.",
    },
    {
        "id": "tech-12",
        "name": "Laptop Sleeve with Soft Microfibre Lining",
        "category": "Technology",
        "price": 1099,
        "keywords": ["tech", "laptop", "bag", "sleeve", "work", "college", "travel"],
        "description": "Shock-absorbent water-resistant sleeve with front pocket for accessories.",
        "reason": "Practical daily protection with refined minimalist styling.",
    },
    # Books
    {
        "id": "book-01",
        "name": "The Psychology of Money (Paperback)",
        "category": "Books",
        "price": 320,
        "keywords": ["book", "books", "reading", "finance", "non-fiction", "bestseller", "money"],
        "description": "Morgan Housel's timeless bestseller of 19 short stories on wealth and human behaviour.",
        "reason": "Easy to finish over a weekend and universally appreciated across age groups.",
    },
    {
        "id": "book-02",
        "name": "Ikigai: The Japanese Secret to a Long & Happy Life",
        "category": "Books",
        "price": 380,
        "keywords": ["book", "books", "reading", "wellness", "mindfulness", "self-help", "calm"],
        "description": "Hardcover-feel edition exploring purpose, calm living, and joyful daily routines.",
        "reason": "A soothing holiday read that feels genuinely inspiring and thoughtful.",
    },
    {
        "id": "book-03",
        "name": "Atomic Habits (James Clear, Indian Edition)",
        "category": "Books",
        "price": 460,
        "keywords": ["book", "books", "habits", "productivity", "self-help", "reading", "new year"],
        "description": "Practical guide to building tiny habits that compound into remarkable personal growth.",
        "reason": "Perfect right before the New Year—practical, crisp, and widely loved.",
    },
    {
        "id": "book-04",
        "name": "The Midnight Library / Before the Coffee Gets Cold",
        "category": "Books",
        "price": 420,
        "keywords": ["book", "books", "fiction", "cozy", "coffee", "novel", "story", "reading"],
        "description": "Heartwarming contemporary fiction ideal for curling up with warm chai or coffee.",
        "reason": "Magical, comforting storytelling that matches winter Secret Santa vibes.",
    },
    {
        "id": "book-05",
        "name": "Curated Fiction Paperback + Brass Bookmark Set",
        "category": "Books",
        "price": 549,
        "keywords": ["book", "books", "reading", "bookmark", "literature", "aesthetic", "novel"],
        "description": "Bestselling contemporary novel paired with a gold-toned festive leaf bookmark.",
        "reason": "Turns a simple book gift into an elevated keepsake bundle.",
    },
    {
        "id": "book-06",
        "name": "Coffee-Table Photo Book on Indian Architecture / Travel",
        "category": "Books",
        "price": 950,
        "keywords": ["book", "books", "travel", "art", "architecture", "india", "coffee table", "decor"],
        "description": "Richly illustrated hardcover celebrating iconic heritage spaces and landscapes.",
        "reason": "Doubles as an heirloom-style desk or living-room centrepiece.",
    },
    {
        "id": "book-07",
        "name": "The Alchemist + Handwritten Quote Card",
        "category": "Books",
        "price": 270,
        "keywords": ["book", "books", "classic", "inspiration", "fiction", "reading"],
        "description": "Paulo Coelho's beloved fable paired with a festive kraft gift sleeve.",
        "reason": "Compact, meaningful, and ideal for tighter student Secret Santa budgets.",
    },
    {
        "id": "book-08",
        "name": "Set of 2 Ruskin Bond Winter Stories Collection",
        "category": "Books",
        "price": 620,
        "keywords": ["book", "books", "india", "winter", "cozy", "stories", "fiction", "mountains"],
        "description": "Nostalgic tales of misty hills, warm hearths, and quiet mountain towns.",
        "reason": "Deeply evocative winter reading rooted in classic Indian storytelling.",
    },
    {
        "id": "book-09",
        "name": "Clip-On Rechargeable Book Reading Light",
        "category": "Books",
        "price": 449,
        "keywords": ["book", "books", "reading", "light", "bedside", "study", "hostel"],
        "description": "Warm amber eye-care clip lamp for late-night reading without disturbing roommates.",
        "reason": "Pairs thoughtfully with any book lover's evening routine.",
    },
    {
        "id": "book-10",
        "name": "Hardcover Collector's Classic Edition Box",
        "category": "Books",
        "price": 1350,
        "keywords": ["book", "books", "classic", "hardcover", "collector", "luxury", "reading"],
        "description": "Foil-stamped clothbound edition featuring gilded accents and ribbon marker.",
        "reason": "Feels unmistakably special when unwrapping under the Christmas tree.",
    },
    # Fashion Accessories
    {
        "id": "fash-01",
        "name": "Cozy Knit Winter Scarf (Forest Green / Cream)",
        "category": "Fashion Accessories",
        "price": 499,
        "keywords": ["fashion", "winter", "scarf", "muffler", "warm", "cozy", "green", "style"],
        "description": "Soft acrylic-wool blend muffler with classic fringe detailing for chilly evenings.",
        "reason": "Season-perfect, unisex, and immediately festive without sizing guesswork.",
    },
    {
        "id": "fash-02",
        "name": "Minimalist Canvas Tote Bag with Zip Pocket",
        "category": "Fashion Accessories",
        "price": 449,
        "keywords": ["fashion", "tote", "bag", "canvas", "college", "aesthetic", "eco", "books"],
        "description": "Heavyweight 12oz cotton canvas tote fitting a 15-inch laptop, bottle, and books.",
        "reason": "Trendy everyday carry across Indian campuses and creative offices.",
    },
    {
        "id": "fash-03",
        "name": "Festive Crew Socks Gift Box (Pack of 3)",
        "category": "Fashion Accessories",
        "price": 349,
        "keywords": ["fashion", "socks", "winter", "gift", "fun", "christmas", "cozy", "casual"],
        "description": "Combed cotton crew socks with playful winter motifs packed in a gift sleeve.",
        "reason": "Cheeky, cheerful, and guaranteed to get a smile during the reveal.",
    },
    {
        "id": "fash-04",
        "name": "RFID-Protected Slim Vegan Leather Wallet",
        "category": "Fashion Accessories",
        "price": 599,
        "keywords": ["fashion", "wallet", "leather", "cardholder", "minimal", "classic", "accessory"],
        "description": "Ultra-slim bifold cardholder crafted from textured cruelty-free leather.",
        "reason": "Timeless utility piece with refined stitched finish.",
    },
    {
        "id": "fash-05",
        "name": "Silk-Touch Printed Stole / Bandana Set",
        "category": "Fashion Accessories",
        "price": 420,
        "keywords": ["fashion", "stole", "scarf", "ethnic", "minimal", "style", "accessory"],
        "description": "Lightweight botanical-print stole that elevates both kurtas and western outfits.",
        "reason": "Effortlessly versatile accessory suitable for festive gatherings.",
    },
    {
        "id": "fash-06",
        "name": "Polarised Retro Wayfarer Sunglasses",
        "category": "Fashion Accessories",
        "price": 799,
        "keywords": ["fashion", "sunglasses", "eyewear", "travel", "summer", "style", "accessory"],
        "description": "UV400 polarised matte-frame shades with protective foldable hard case.",
        "reason": "Practical year-round in Indian sunshine and looks far pricier than it is.",
    },
    {
        "id": "fash-07",
        "name": "Gold-Plated Minimal Jewellery / Cuff Bracelet Box",
        "category": "Fashion Accessories",
        "price": 699,
        "keywords": ["fashion", "jewellery", "bracelet", "gold", "aesthetic", "minimal", "earrings"],
        "description": "Tarnish-resistant everyday brass cuff or hoop set in a velvet pouch.",
        "reason": "Delicate, gift-ready presentation that echoes the holiday palette.",
    },
    {
        "id": "fash-08",
        "name": "Unisex Ribbed Knit Beanie & Gloves Combo",
        "category": "Fashion Accessories",
        "price": 649,
        "keywords": ["fashion", "beanie", "cap", "gloves", "winter", "warm", "travel", "hills"],
        "description": "Breathable charcoal or forest-green winter duo with touchscreen fingertips.",
        "reason": "Great for December evenings and weekend hill-station getaways.",
    },
    {
        "id": "fash-09",
        "name": "Chumbak / Ethnic Motif Watch Strap or Pouch",
        "category": "Fashion Accessories",
        "price": 995,
        "keywords": ["fashion", "chumbak", "india", "watch", "pouch", "colourful", "bag"],
        "description": "Vibrant Indian-inspired design accessory with signature brass zipper pull.",
        "reason": "Unmistakably joyful local brand appeal with polished packaging.",
    },
    {
        "id": "fash-10",
        "name": "Classic Stainless Steel Analog Minimalist Watch",
        "category": "Fashion Accessories",
        "price": 1799,
        "keywords": ["fashion", "watch", "timepiece", "luxury", "minimal", "classic"],
        "description": "Slim dial dress watch with matte strap and 1-year warranty gift box.",
        "reason": "A memorable keepsake gift for higher Secret Santa budget tiers.",
    },
    # Stationery
    {
        "id": "stat-01",
        "name": "Dotted Hardcover Bullet Journal (A5, 160 GSM)",
        "category": "Stationery",
        "price": 399,
        "keywords": ["stationery", "journal", "notebook", "diary", "writing", "planner", "art"],
        "description": "Lay-flat vegan leather journal with thick bleed-free cream pages and ribbon marker.",
        "reason": "Beloved by planners, note-takers, and creative sketchers alike.",
    },
    {
        "id": "stat-02",
        "name": "Parker Vector Matte Black & Gold Rollerball Pen",
        "category": "Stationery",
        "price": 465,
        "keywords": ["stationery", "pen", "parker", "writing", "office", "classic", "gold"],
        "description": "Iconic smooth-glide rollerball pen presented in a signature gift sleeve.",
        "reason": "Refined Indian office classic that feels elevated from the very first stroke.",
    },
    {
        "id": "stat-03",
        "name": "Pastel Dual-Tip Brush Pens & Highlighter Set (12 pcs)",
        "category": "Stationery",
        "price": 329,
        "keywords": ["stationery", "pens", "art", "highlighter", "study", "aesthetic", "pastel", "calligraphy"],
        "description": "No-bleed pastel highlighters and brush markers for notes and lettering.",
        "reason": "A joyful favourite for college notebooks, journaling, and doodling.",
    },
    {
        "id": "stat-04",
        "name": "2027 Desk Calendar & Weekly Planner Combo",
        "category": "Stationery",
        "price": 549,
        "keywords": ["stationery", "planner", "calendar", "2027", "new year", "desk", "organised"],
        "description": "Illustrated botanical desk easel calendar paired with a tear-off weekly planner pad.",
        "reason": "Arrives at the ideal December timing to kick off 2027 organised.",
    },
    {
        "id": "stat-05",
        "name": "Wooden Desk Organiser with Sticky Notes Tray",
        "category": "Stationery",
        "price": 749,
        "keywords": ["stationery", "desk", "organiser", "wood", "study", "office", "minimal"],
        "description": "Compact engineered-wood caddy storing pens, clips, phone, and memo cards.",
        "reason": "Brings calm order to study desks with warm natural texture.",
    },
    {
        "id": "stat-06",
        "name": "Fountain Pen Starter Kit with Ink Cartridges",
        "category": "Stationery",
        "price": 620,
        "keywords": ["stationery", "pen", "fountain", "writing", "calligraphy", "journal", "vintage"],
        "description": "Fine-nib metallic fountain pen with 6 blue/black ink cartridges and converter.",
        "reason": "Feels thoughtful, nostalgic, and distinctly special as a gift.",
    },
    {
        "id": "stat-07",
        "name": "Artisan Washi Tape & Vintage Sticker Book",
        "category": "Stationery",
        "price": 269,
        "keywords": ["stationery", "sticker", "washi", "craft", "scrapbook", "journal", "aesthetic"],
        "description": "Curated pack of botanical, gold-foil, and winter-themed tapes and decals.",
        "reason": "Delightful add-on or budget pick for creative journalers.",
    },
    {
        "id": "stat-08",
        "name": "Executive Hardcover Gift Box (Diary + Metal Pen + Keyring)",
        "category": "Stationery",
        "price": 899,
        "keywords": ["stationery", "executive", "corporate", "diary", "pen", "gift box", "office"],
        "description": "Matching dark green and gold stationery trio inside a magnetic clasp box.",
        "reason": "Ready-to-gift corporate presentation matching GiftGuard's holiday theme.",
    },
    {
        "id": "stat-09",
        "name": "Sketchbook + Graphite Charcoal Pencil Tin (12 pcs)",
        "category": "Stationery",
        "price": 520,
        "keywords": ["stationery", "art", "sketch", "drawing", "pencil", "creative", "artist"],
        "description": "Acid-free textured drawing pad paired with graded sketching pencils.",
        "reason": "Encourages screen-free creativity for aspiring artists and designers.",
    },
    {
        "id": "stat-10",
        "name": "Magnetic Weekly Fridge / Desk Acrylic Whiteboard",
        "category": "Stationery",
        "price": 1150,
        "keywords": ["stationery", "board", "planner", "desk", "minimal", "productivity"],
        "description": "Crystal-clear erasable planner board with 2 dry-erase markers and gold mounts.",
        "reason": "Modern workspace upgrade for goal-setters and busy professionals.",
    },
    # Lifestyle
    {
        "id": "life-01",
        "name": "Soy Wax Scented Candle (Vanilla & Pinewood)",
        "category": "Lifestyle",
        "price": 399,
        "keywords": ["lifestyle", "candle", "scented", "aromatherapy", "winter", "cozy", "decor", "relax"],
        "description": "Hand-poured 180g eco-friendly soy candle with ~35-hour burn time in a reusable jar.",
        "reason": "Fills any room with warm winter fragrance—universally loved Secret Santa classic.",
    },
    {
        "id": "life-02",
        "name": "Insulated Stainless Steel Coffee Tumbler (450ml)",
        "category": "Lifestyle",
        "price": 599,
        "keywords": ["lifestyle", "coffee", "tumbler", "mug", "bottle", "tea", "chai", "office", "travel"],
        "description": "Double-wall vacuum tumbler keeping chai or iced coffee at temperature for 6+ hours.",
        "reason": "Massive daily utility for coffee lovers commuting to college or work.",
    },
    {
        "id": "life-03",
        "name": "Sleepy Owl / Blue Tokai Specialty Coffee Tasting Box",
        "category": "Lifestyle",
        "price": 495,
        "keywords": ["lifestyle", "coffee", "chai", "beverage", "gourmet", "drink", "brew", "cafe"],
        "description": "Assorted single-origin cold brew bags or pour-over sachets with hazelnut & classic notes.",
        "reason": "A beloved Indian homegrown coffee treat with instant café comfort.",
    },
    {
        "id": "life-04",
        "name": "Artisan Masala Chai & Honey Wellness Hamper",
        "category": "Lifestyle",
        "price": 649,
        "keywords": ["lifestyle", "tea", "chai", "honey", "wellness", "winter", "food", "hamper"],
        "description": "Whole-spice Assam masala chai tin paired with raw multifloral Himalayan honey.",
        "reason": "Thoughtfully Indian, aromatic, and heartwarming on crisp December mornings.",
    },
    {
        "id": "life-05",
        "name": "Ceramic Matte Stoneware Mug with Lid & Spoon",
        "category": "Lifestyle",
        "price": 369,
        "keywords": ["lifestyle", "mug", "cup", "ceramic", "tea", "coffee", "desk", "aesthetic"],
        "description": "Hand-glazed speckled green ceramic mug with wooden lid that doubles as a coaster.",
        "reason": "Looks boutique-quality and immediately upgrades afternoon chai breaks.",
    },
    {
        "id": "life-06",
        "name": "Gourmet Dark Chocolate & Roasted Almond Gift Box",
        "category": "Lifestyle",
        "price": 450,
        "keywords": ["lifestyle", "chocolate", "sweets", "snack", "food", "treat", "dessert", "festive"],
        "description": "Single-origin Indian artisanal dark chocolate bark infused with sea salt and almonds.",
        "reason": "Safe, universally joyful edible gift wrapped cleanly for festive exchange.",
    },
    {
        "id": "life-07",
        "name": "Indoor Succulent Planter in Minimal Ceramic Pot",
        "category": "Lifestyle",
        "price": 420,
        "keywords": ["lifestyle", "plant", "succulent", "green", "desk", "decor", "nature", "eco"],
        "description": "Low-maintenance air-purifying desk plant nestled in a fluted cream ceramic planter.",
        "reason": "Adds lasting calm and greenery to any study table or office cubicle.",
    },
    {
        "id": "life-08",
        "name": "Essential Oil Reed Diffuser (Lavender / Sandalwood)",
        "category": "Lifestyle",
        "price": 799,
        "keywords": ["lifestyle", "diffuser", "fragrance", "home", "relax", "spa", "decor", "calm"],
        "description": "Flameless amber glass diffuser with natural rattan reeds lasting up to 8 weeks.",
        "reason": "Safe for hostels and offices while radiating subtle luxury spa vibes.",
    },
    {
        "id": "life-09",
        "name": "Self-Care Winter Skincare Mini Kit (Lip Balm + Hand Cream)",
        "category": "Lifestyle",
        "price": 529,
        "keywords": ["lifestyle", "skincare", "self-care", "cream", "wellness", "winter", "beauty"],
        "description": "Shea butter hand cream, tinted/neutral lip balm, and refreshing facial mist.",
        "reason": "Practical winter care inspired by popular Indian clean-beauty staples.",
    },
    {
        "id": "life-10",
        "name": "Plush Fleece Throw Blanket (120×150 cm)",
        "category": "Lifestyle",
        "price": 999,
        "keywords": ["lifestyle", "blanket", "throw", "cozy", "winter", "home", "netflix", "warm"],
        "description": "Lightweight ultra-soft sherpa-feel throw perfect for movie marathons and reading.",
        "reason": "Peak December comfort gift that feels wonderfully generous.",
    },
    {
        "id": "life-11",
        "name": "French Press Coffee & Tea Maker (350ml)",
        "category": "Lifestyle",
        "price": 1299,
        "keywords": ["lifestyle", "coffee", "tea", "french press", "brew", "kitchen", "morning"],
        "description": "Borosilicate glass plunger carafe with stainless steel mesh filter.",
        "reason": "Turns morning coffee into a slow, barista-style ritual.",
    },
    {
        "id": "life-12",
        "name": "Pocket Brass Incense / Camphor Diffuser Gift Set",
        "category": "Lifestyle",
        "price": 329,
        "keywords": ["lifestyle", "incense", "calm", "wellness", "traditional", "home", "fragrance"],
        "description": "Minimalist brass cone holder with sandalwood and rose natural dhoop cones.",
        "reason": "Warm, calming, and thoughtfully suited for festive Indian homes.",
    },
    {
        "id": "life-13",
        "name": "Hot Chocolate Bombs & Marshmallow Mason Jar",
        "category": "Lifestyle",
        "price": 299,
        "keywords": ["lifestyle", "chocolate", "winter", "drink", "sweet", "festive", "christmas", "food"],
        "description": "Rich cocoa mix layered with mini marshmallows and dark chocolate chips.",
        "reason": "Irresistibly festive winter treat under ₹350.",
    },
    {
        "id": "life-14",
        "name": "Premium Insulated Flask Bottle (750ml)",
        "category": "Lifestyle",
        "price": 849,
        "keywords": ["lifestyle", "bottle", "flask", "gym", "water", "fitness", "travel", "office"],
        "description": "Powder-coated matte stainless bottle keeping water icy cold for 24 hours.",
        "reason": "Durable, eco-friendly upgrade for gym-goers and commuters.",
    },
    {
        "id": "life-15",
        "name": "Luxury Aromatherapy Spa & Bath Salt Gift Box",
        "category": "Lifestyle",
        "price": 1599,
        "keywords": ["lifestyle", "spa", "bath", "relax", "luxury", "wellness", "hamper"],
        "description": "Eucalyptus bath salts, cold-pressed soap bar, scented candle, and loofah.",
        "reason": "Creates an indulgent at-home unwinding weekend experience.",
    },
    # Personalised Gifts
    {
        "id": "pers-01",
        "name": "Custom Engraved Wooden Keychain & Luggage Tag",
        "category": "Personalised Gifts",
        "price": 249,
        "keywords": ["personalised", "personalized", "custom", "name", "keychain", "engraved", "travel"],
        "description": "Laser-engraved walnut wood keychain paired with a monogrammed leatherette tag.",
        "reason": "Adds genuine personal thoughtfulness even on a compact budget.",
    },
    {
        "id": "pers-02",
        "name": "Monogrammed Ceramic Initial Mug",
        "category": "Personalised Gifts",
        "price": 389,
        "keywords": ["personalised", "personalized", "custom", "mug", "initial", "name", "coffee", "tea"],
        "description": "Matte cream-and-gold mug printed with the recipient's festive alias or initial.",
        "reason": "Customised touch that feels uniquely made for the recipient.",
    },
    {
        "id": "pers-03",
        "name": "Personalised Name-Embossed Leatherette Journal",
        "category": "Personalised Gifts",
        "price": 549,
        "keywords": ["personalised", "personalized", "custom", "journal", "diary", "name", "gold", "notebook"],
        "description": "Foil-stamped A5 hardcover notebook with custom initials and charm bookmark.",
        "reason": "Marries everyday practicality with unmistakable keepsake value.",
    },
    {
        "id": "pers-04",
        "name": "Custom Spotify / Polaroid Acrylic Song Plaque",
        "category": "Personalised Gifts",
        "price": 499,
        "keywords": ["personalised", "personalized", "custom", "music", "photo", "acrylic", "aesthetic", "decor"],
        "description": "Clear acrylic display stand engraved with a favourite song code and warm message.",
        "reason": "Huge hit among college circles for capturing shared musical memories.",
    },
    {
        "id": "pers-05",
        "name": "Engraved Bamboo Insulated Sipper Tumbler",
        "category": "Personalised Gifts",
        "price": 749,
        "keywords": ["personalised", "personalized", "custom", "bottle", "bamboo", "name", "eco", "coffee"],
        "description": "Natural bamboo exterior tumbler laser-etched with a custom monogram or short quote.",
        "reason": "Eco-conscious, tactile, and impossible to mix up at the office.",
    },
    {
        "id": "pers-06",
        "name": "Custom Embroidered Tote or Zippered Pouch",
        "category": "Personalised Gifts",
        "price": 629,
        "keywords": ["personalised", "personalized", "custom", "tote", "bag", "embroidery", "fashion", "name"],
        "description": "Cotton canvas carry pouch finished with crisp thread-embroidered initials.",
        "reason": "Elevated handcrafted look tailored directly to the recipient.",
    },
    {
        "id": "pers-07",
        "name": "Personalised Star-Map Framed Mini Print",
        "category": "Personalised Gifts",
        "price": 899,
        "keywords": ["personalised", "personalized", "custom", "frame", "art", "decor", "star", "memory"],
        "description": "High-resolution night-sky print commemorating a special date in a matte gold frame.",
        "reason": "Poetic, framable wall art that stands out from generic gift cards.",
    },
    {
        "id": "pers-08",
        "name": "Customised Desk Nameplate & Wooden Phone Dock",
        "category": "Personalised Gifts",
        "price": 1199,
        "keywords": ["personalised", "personalized", "custom", "desk", "wood", "office", "dock", "name"],
        "description": "Handcrafted teak-finish organiser dock etched with initials or festive motto.",
        "reason": "Memorable centrepiece gift for colleagues and mentors.",
    },
    {
        "id": "pers-09",
        "name": "Monogrammed Passport Cover & Metal Tag Set",
        "category": "Personalised Gifts",
        "price": 699,
        "keywords": ["personalised", "personalized", "custom", "travel", "passport", "leather", "gold"],
        "description": "Textured cruelty-free leather passport holder with gold charm and name strip.",
        "reason": "Classy gift for travel enthusiasts planning 2027 adventures.",
    },
    {
        "id": "pers-10",
        "name": "Bespoke Luxury Festive Gift Hamper (Curated)",
        "category": "Personalised Gifts",
        "price": 1999,
        "keywords": ["personalised", "personalized", "hamper", "luxury", "box", "chocolate", "candle", "custom"],
        "description": "Ribbon-tied keepsake box with personalised note, artisan chocolates, candle & mug.",
        "reason": "Showstopper Secret Santa hamper for generous budgets.",
    },
    # Extra mid-range & high-range picks for broad coverage
    {
        "id": "life-16",
        "name": "Wooden Tabletop Board Game / Mini Chess Set",
        "category": "Lifestyle",
        "price": 899,
        "keywords": ["lifestyle", "game", "chess", "board game", "fun", "wood", "friends", "travel"],
        "description": "Foldable magnetic wooden travel chess set crafted for game nights and trips.",
        "reason": "Brings friends together screen-free over holidays and hostel nights.",
    },
    {
        "id": "tech-13",
        "name": "Warm-Tone LED Desk Lamp with Pen Holder",
        "category": "Technology",
        "price": 749,
        "keywords": ["tech", "lamp", "light", "desk", "study", "reading", "usb"],
        "description": "Rechargeable gooseneck study lamp with dimmable eye-comfort light and pen cup.",
        "reason": "Thoughtful everyday companion for late-night study or reading sessions.",
    },
    {
        "id": "pers-11",
        "name": "Custom Wax-Seal Stamp & Letter Writing Kit",
        "category": "Personalised Gifts",
        "price": 679,
        "keywords": ["personalised", "personalized", "wax seal", "vintage", "letter", "stationery", "gold"],
        "description": "Brass snowflake wax stamp, wooden handle, gold wax beads, and cream envelopes.",
        "reason": "Directly echoes classic festive Secret Santa elegance and craft.",
    },
    {
        "id": "stat-11",
        "name": "Minimalist Brass Pen Rest & Paperweight",
        "category": "Stationery",
        "price": 429,
        "keywords": ["stationery", "brass", "desk", "gold", "minimal", "office", "aesthetic"],
        "description": "Solid brushed-brass geometric desk accent keeping favourite pens neatly poised.",
        "reason": "Subtle heirloom-style desk piece with warm golden sheen.",
    },
    {
        "id": "tech-14",
        "name": "Kindle / E-Reader Protective Origami Cover or Phone Lens Kit",
        "category": "Technology",
        "price": 1149,
        "keywords": ["tech", "kindle", "camera", "lens", "photo", "reading", "travel"],
        "description": "Compact clip-on wide/macro lens kit for sharper smartphone travel photography.",
        "reason": "Exciting creative gadget for photography and reel enthusiasts.",
    },
    {
        "id": "life-17",
        "name": "Premium Ceramic Aroma Burner & Jasmine Oil Set",
        "category": "Lifestyle",
        "price": 499,
        "keywords": ["lifestyle", "aroma", "oil", "burner", "ceramic", "scent", "relax", "home"],
        "description": "Matte ivory ceramic oil warmer with two tealights and natural essential oil.",
        "reason": "Brings serene evening ambience at an accessible mid-tier budget.",
    },
    {
        "id": "pers-12",
        "name": "Custom Printed Cotton Cushion Cover (Festive Minimal)",
        "category": "Personalised Gifts",
        "price": 449,
        "keywords": ["personalised", "personalized", "cushion", "pillow", "room", "decor", "cozy", "home"],
        "description": "Concealed-zip textured cotton cushion cover with subtle typographic winter motif.",
        "reason": "Easy home refresh that looks curated on any sofa or dorm bed.",
    },
    {
        "id": "fash-11",
        "name": "Handwoven Cotton Laptop / Everyday Sling Bag",
        "category": "Fashion Accessories",
        "price": 1249,
        "keywords": ["fashion", "sling", "bag", "handwoven", "india", "travel", "minimal"],
        "description": "Artisanal cross-body sling featuring brass buckles and padded compartments.",
        "reason": "Celebrates modern Indian craftsmanship with everyday comfort.",
    },
    {
        "id": "book-11",
        "name": "Illustrated Mindfulness & Gratitude Guided Journal",
        "category": "Books",
        "price": 579,
        "keywords": ["book", "books", "journal", "gratitude", "mindfulness", "wellness", "self-care"],
        "description": "90-day structured prompt book encouraging daily reflection and optimism.",
        "reason": "Meaningful bridge between a great read and a personal daily ritual.",
    },
    {
        "id": "pers-13",
        "name": "High-Value Bespoke Leather Tech Folio & Monogram Pen",
        "category": "Personalised Gifts",
        "price": 2499,
        "keywords": ["personalised", "personalized", "luxury", "leather", "folio", "tech", "executive"],
        "description": "Zipped travel folio holding tablet, cables, notebook, cards, and embossed pen.",
        "reason": "Refined executive gift for premium Secret Santa exchanges.",
    },
    {
        "id": "tech-15",
        "name": "Compact Mechanical Macro Keypad / Bluetooth Keyboard",
        "category": "Technology",
        "price": 2199,
        "keywords": ["tech", "keyboard", "mechanical", "coding", "desk", "laptop", "gadget"],
        "description": "Slim multi-device wireless keyboard with tactile switches and retro rounded keys.",
        "reason": "Dream upgrade for coders, writers, and hybrid-work desks.",
    },
    {
        "id": "life-18",
        "name": "Gourmet Artisan Tea & Ceramic Infuser Teapot Set",
        "category": "Lifestyle",
        "price": 1850,
        "keywords": ["lifestyle", "tea", "teapot", "chai", "ceramic", "luxury", "gift", "wellness"],
        "description": "Glazed emerald teapot paired with Darjeeling first-flush and hibiscus blends.",
        "reason": "Unforgettably festive centerpiece gift for any tea connoisseur.",
    },
]


def _tokenize(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", (text or "").lower()))


def generate_unique_anonymous_identity(conn, event_id: int) -> dict:
    """Generate a festive anonymous Secret Santa nickname guaranteed unique in the event."""
    rows = conn.execute(
        "SELECT anonymous_name FROM participants WHERE event_id = ?", (event_id,)
    ).fetchall()
    taken = {r["anonymous_name"].lower() for r in rows}
    rng = secrets.SystemRandom()

    # Try Bedrock live generation if configured
    if AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY and BEDROCK_MODEL_ID:
        ai_name = _try_bedrock_nickname(taken)
        if ai_name and ai_name.lower() not in taken:
            return {
                "anonymous_name": ai_name,
                "avatar_emoji": rng.choice(AVATAR_EMOJIS),
                "avatar_color": rng.choice(AVATAR_PALETTE),
                "ai_mode": "bedrock",
            }

    # Try classic festive names first
    classic_pool = CLASSIC_ALIASES[:]
    rng.shuffle(classic_pool)
    for name, emoji, color in classic_pool:
        if name.lower() not in taken:
            return {
                "anonymous_name": name,
                "avatar_emoji": emoji,
                "avatar_color": color,
                "ai_mode": "demo",
            }

    # Combine adjectives + nouns for 576+ unique identities
    for _ in range(200):
        candidate = f"{rng.choice(FESTIVE_ADJECTIVES)} {rng.choice(FESTIVE_NOUNS)}"
        if candidate.lower() not in taken:
            return {
                "anonymous_name": candidate,
                "avatar_emoji": rng.choice(AVATAR_EMOJIS),
                "avatar_color": rng.choice(AVATAR_PALETTE),
                "ai_mode": "demo",
            }

    fallback = f"Winter Star {secrets.randbelow(899) + 100}"
    return {
        "anonymous_name": fallback,
        "avatar_emoji": "⭐",
        "avatar_color": "#164233",
        "ai_mode": "demo",
    }


def _try_bedrock_nickname(taken: set[str]):
    """Invoke Amazon Bedrock (if boto3 installed and AWS creds configured)."""
    try:
        import boto3  # type: ignore

        client = boto3.client(
            "bedrock-runtime",
            region_name=AWS_REGION,
            aws_access_key_id=AWS_ACCESS_KEY_ID,
            aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
        )
        prompt = (
            "Generate exactly one whimsical, family-friendly two-word Christmas "
            "Secret Santa nickname (examples: Snowflake Nova, Merry Penguin, "
            "Golden Reindeer). Avoid these already-used names: "
            + ", ".join(sorted(list(taken))[:30])
            + ". Reply with ONLY the nickname."
        )
        body = json.dumps(
            {
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 20,
                "messages": [{"role": "user", "content": prompt}],
            }
        )
        resp = client.invoke_model(modelId=BEDROCK_MODEL_ID, body=body)
        payload = json.loads(resp["body"].read().decode("utf-8"))
        text = payload.get("content", [{}])[0].get("text", "").strip()
        text = re.sub(r"[^A-Za-z ]+", "", text).strip()
        if 3 <= len(text) <= 32:
            return text
    except Exception:
        return None
    return None


def _try_bedrock_gifts(budget: int, wish_text: str, category: str, preferences: str):
    """Call Amazon Bedrock for live gift ideas if configured and boto3 available."""
    if not (AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY and BEDROCK_MODEL_ID):
        return None
    try:
        import boto3  # type: ignore

        client = boto3.client(
            "bedrock-runtime",
            region_name=AWS_REGION,
            aws_access_key_id=AWS_ACCESS_KEY_ID,
            aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
        )
        min_p = max(100, int(budget * 0.7))
        max_p = int(budget * 1.1)
        prompt = (
            f"You are GiftGuard AI, an Indian Secret Santa gift concierge. "
            f"Suggest 6 thoughtful gifts suitable for the Indian market priced strictly between INR {min_p} and INR {max_p} "
            f"(target budget INR {budget}). "
            f"Recipient wish: '{wish_text or 'Open to thoughtful surprises'}'. "
            f"Preferred category: '{category or 'Any'}'. Interests: '{preferences or 'General'}'. "
            f"Use ONLY categories from: {', '.join(CATEGORIES)}. "
            f"Respond with a valid JSON array of 6 objects with keys: name, price (integer INR), category, description, reason."
        )
        body = json.dumps(
            {
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 900,
                "messages": [{"role": "user", "content": prompt}],
            }
        )
        resp = client.invoke_model(modelId=BEDROCK_MODEL_ID, body=body)
        payload = json.loads(resp["body"].read().decode("utf-8"))
        text = payload.get("content", [{}])[0].get("text", "").strip()
        match = re.search(r"\[.*\]", text, re.S)
        if not match:
            return None
        items = json.loads(match.group(0))
        cleaned = []
        for idx, item in enumerate(items[:6]):
            price = int(item.get("price", budget))
            cat = item.get("category", "Lifestyle")
            if cat not in CATEGORIES:
                cat = "Lifestyle"
            cleaned.append(
                {
                    "id": f"bedrock-{idx}",
                    "name": str(item.get("name", "Thoughtful Gift"))[:90],
                    "price": max(50, price),
                    "category": cat,
                    "description": str(item.get("description", ""))[:220],
                    "reason": str(item.get("reason", "Curated by Amazon Bedrock for your budget."))[:220],
                }
            )
        if len(cleaned) >= 5:
            return cleaned
    except Exception:
        return None
    return None


def _try_gemini_gifts(budget: int, wish_text: str, category: str, preferences: str):
    """Optional Gemini REST API call when GEMINI_API_KEY is configured."""
    if not GEMINI_API_KEY:
        return None
    min_p = max(100, int(budget * 0.7))
    max_p = int(budget * 1.1)
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-1.5-flash:generateContent?key={GEMINI_API_KEY}"
    )
    prompt = (
        f"Suggest 6 Secret Santa gifts for the Indian market priced in INR between {min_p} and {max_p} "
        f"(budget INR {budget}). Wish: '{wish_text or 'Open'}'. Category: '{category or 'Any'}'. "
        f"Interests: '{preferences or 'General'}'. Return ONLY a JSON array of 6 objects with keys: "
        f"name, price (int), category (one of {', '.join(CATEGORIES)}), description, reason."
    )
    req = urllib.request.Request(
        url,
        data=json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        text = data["candidates"][0]["content"]["parts"][0]["text"]
        match = re.search(r"\[.*\]", text, re.S)
        if not match:
            return None
        items = json.loads(match.group(0))
        cleaned = []
        for idx, item in enumerate(items[:6]):
            cat = item.get("category", "Lifestyle")
            if cat not in CATEGORIES:
                cat = "Lifestyle"
            cleaned.append(
                {
                    "id": f"gemini-{idx}",
                    "name": str(item.get("name", "Thoughtful Gift"))[:90],
                    "price": max(50, int(item.get("price", budget))),
                    "category": cat,
                    "description": str(item.get("description", ""))[:220],
                    "reason": str(item.get("reason", "Recommended by Gemini AI."))[:220],
                }
            )
        if len(cleaned) >= 5:
            return cleaned
    except (urllib.error.URLError, KeyError, ValueError, json.JSONDecodeError):
        return None
    return None


def generate_gift_recommendations(
    budget: int,
    wish_text: str = "",
    wish_category: str = "",
    preferences: str = "",
    exclude_ids: list[str] | None = None,
    count: int = 6,
    recipient_alias: str | None = None,
) -> dict:
    """Return budget-aware, Indian-market AI gift recommendations."""
    budget = max(100, min(100000, int(budget)))
    exclude_set = set(exclude_ids or [])
    status = get_integration_status()
    count = max(5, min(8, count))

    # Try live AI providers first when configured
    live_items = _try_bedrock_gifts(budget, wish_text, wish_category, preferences)
    ai_source = "bedrock"
    if not live_items:
        live_items = _try_gemini_gifts(budget, wish_text, wish_category, preferences)
        ai_source = "gemini" if live_items else "demo"

    if live_items:
        return {
            "mode": ai_source,
            "mode_label": status["ai_label"],
            "budget": budget,
            "price_window": {
                "min": max(100, int(budget * 0.7)),
                "max": int(budget * 1.1),
            },
            "personalized_for": recipient_alias or "your preferences",
            "is_recipient_matched": bool(recipient_alias),
            "recommendations": live_items,
            "categories": CATEGORIES,
        }

    # Demo Mode smart scoring engine
    min_target = max(100, int(budget * 0.68))
    max_target = int(budget * 1.12)
    signal_tokens = _tokenize(f"{wish_text} {wish_category} {preferences}")
    rng = secrets.SystemRandom()

    scored = []
    for item in INDIAN_GIFT_CATALOG:
        price = item["price"]
        # Budget closeness score
        if min_target <= price <= max_target:
            budget_score = 45.0 - (abs(price - budget) / max(budget, 1)) * 18.0
        else:
            distance_ratio = abs(price - budget) / max(budget, 1)
            budget_score = max(-30.0, 22.0 - distance_ratio * 42.0)

        # Wish / preference alignment
        kw_overlap = len(signal_tokens.intersection(set(item["keywords"])))
        cat_bonus = (
            18.0
            if wish_category
            and wish_category.lower() not in ("any", "general", "")
            and item["category"].lower() == wish_category.lower()
            else 0.0
        )
        # Small preference boost for slightly under budget
        value_bonus = 4.0 if price <= budget and price >= budget * 0.75 else 0.0
        exclude_penalty = -35.0 if item["id"] in exclude_set else 0.0
        jitter = rng.uniform(0, 6.5)

        total_score = budget_score + kw_overlap * 14.0 + cat_bonus + value_bonus + exclude_penalty + jitter
        scored.append((total_score, kw_overlap, cat_bonus > 0, item))

    scored.sort(key=lambda x: x[0], reverse=True)

    # Encourage category diversity while keeping strong matches on top
    selected = []
    category_counts: dict[str, int] = {}
    for _, kw_overlap, cat_match, item in scored:
        if len(selected) >= count:
            break
        cat = item["category"]
        if category_counts.get(cat, 0) >= 2 and not (kw_overlap >= 2 or cat_match):
            continue
        selected.append((item, kw_overlap, cat_match))
        category_counts[cat] = category_counts.get(cat, 0) + 1

    # Top up if diversity pass left fewer than count
    selected_ids = {i["id"] for i, _, _ in selected}
    for _, kw_overlap, cat_match, item in scored:
        if len(selected) >= count:
            break
        if item["id"] not in selected_ids:
            selected.append((item, kw_overlap, cat_match))
            selected_ids.add(item["id"])

    recommendations = []
    for item, kw_overlap, cat_match in selected:
        reason = item["reason"]
        if recipient_alias and (kw_overlap > 0 or cat_match):
            reason = (
                f"Tailored for {recipient_alias}'s wish in {item['category']}: "
                + reason
            )
        elif not recipient_alias and (kw_overlap > 0 or cat_match):
            reason = f"Matches your preference in {item['category']}: " + reason

        price_note = (
            f"₹{budget - item['price']} under budget"
            if item["price"] <= budget
            else f"₹{item['price'] - budget} slightly above budget"
        )
        recommendations.append(
            {
                "id": item["id"],
                "name": item["name"],
                "price": item["price"],
                "category": item["category"],
                "description": item["description"],
                "reason": reason,
                "price_note": price_note,
                "in_budget": item["price"] <= budget,
            }
        )

    # Compute realistic displayed window covering results
    prices = [r["price"] for r in recommendations] or [budget]
    return {
        "mode": "demo",
        "mode_label": "Demo Mode (Sample AI Engine)",
        "budget": budget,
        "price_window": {
            "min": min(min_target, min(prices)),
            "max": max(max_target, max(prices)),
        },
        "personalized_for": recipient_alias or "your preferences",
        "is_recipient_matched": bool(recipient_alias),
        "recommendations": recommendations,
        "categories": CATEGORIES,
        "note": (
            "Add AWS Bedrock credentials (or GEMINI_API_KEY) in .env to switch from Demo Mode to live generative AI."
        ),
    }
