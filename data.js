/* Verdura content database — in production this comes from a CMS (e.g. Sanity/Contentful)
   or Shopify. Edit here and the whole site (library, quiz, shop) updates. */
window.PLANS = [
  { id:"seedling", name:"Seedling", emoji:"<span class='ic i-sprout' aria-hidden='true'></span>", monthly:29, tagline:"An introductory plan featuring easy-care plants for beginners.",
    features:["1 easy-care plant each month","Nursery pot and Verdura soil blend","Step-by-step beginner care guide","60-day replacement guarantee","Pause or cancel at any time"] },
  { id:"sprout", name:"Sprout", emoji:"<span class='ic i-potplant' aria-hidden='true'></span>", monthly:49, popular:true, tagline:"Our most popular plan for building a collection.",
    features:["1 feature plant each month","Hand-finished decorative pot","Soil blend and seasonal fertilizer","Care guide personalised to your light and space","Free shipping on prepaid plans","Access to our plant care support team"] },
  { id:"canopy", name:"Canopy", emoji:"<span class='ic i-tree' aria-hidden='true'></span>", monthly:89, tagline:"Two plants a month, including rare and collector varieties.",
    features:["2 plants each month, including one rare variety","Artisan pot from a rotating maker","Premium soil, fertilizer, and care tools","One-to-one video consultation with a plant specialist","Early access to limited varieties","Free shipping on every box"] }
];
window.GIFTS = [
  { id:"gift-starter", name:"Starter Gift Box", emoji:"<span class='ic i-gift' aria-hidden='true'></span>", price:45, desc:"One easy-care plant with a clay pot, soil, and a handwritten gift note." },
  { id:"gift-pet", name:"Pet-Safe Gift Box", emoji:"<span class='ic i-paw' aria-hidden='true'></span>", price:55, desc:"Two non-toxic plants suitable for homes with cats and dogs, with a care guide for pet owners." },
  { id:"gift-3mo", name:"3-Month Gift Subscription", emoji:"<span class='ic i-mailheart' aria-hidden='true'></span>", price:135, desc:"Three monthly Sprout boxes, prepaid. The recipient takes the quiz so each plant is matched to their home." }
];
/* light: low|medium|bright  difficulty: easy|moderate|diva */
window.PLANTS = [
  { id:"monstera", name:"Monstera", latin:"Monstera deliciosa", img:"images/plant-monstera.jpg", light:"bright", difficulty:"easy", petSafe:false, water:"Every 1–2 weeks", size:"60–90 cm",
    blurb:"A fast-growing tropical plant known for its large, split leaves.",
    care:"Place in bright, indirect light and water when the top 5 cm of soil is dry. Monsteras climb naturally, so a moss pole encourages larger leaves with more splits. Rotate the pot monthly for even growth.",
    tip:"Yellow leaves most often indicate overwatering. Allow the soil to dry further between waterings." },
  { id:"pothos", name:"Golden Pothos", latin:"Epipremnum aureum", img:"images/plant-pothos.jpg", light:"low", difficulty:"easy", petSafe:false, water:"Every 1–2 weeks", size:"Trails 1–3 m",
    blurb:"A trailing plant that tolerates a wide range of light conditions.",
    care:"Grows in low to bright indirect light, with the strongest variegation in medium light. Water when the soil has dried out. Cuttings taken below a leaf node root readily in water for propagation.",
    tip:"Long stems with sparse leaves indicate insufficient light. Pruning also encourages fuller growth." },
  { id:"snake-plant", name:"Snake Plant", latin:"Sansevieria trifasciata", img:"images/plant-snake.jpg", light:"low", difficulty:"easy", petSafe:false, water:"Every 3–4 weeks", size:"40–90 cm",
    blurb:"An upright, drought-tolerant plant suited to irregular schedules.",
    care:"Thick leaves store water, so water sparingly — once a month is sufficient in winter. Tolerates low light and bright positions. Always use a pot with drainage and allow the soil to dry completely between waterings.",
    tip:"Soft or yellowing leaves at the base indicate overwatering, the most common cause of failure." },
  { id:"calathea", name:"Calathea Orbifolia", latin:"Goeppertia orbifolia", img:"images/plant-calathea.jpg", light:"medium", difficulty:"diva", petSafe:true, water:"Weekly, keep moist", size:"40–70 cm",
    blurb:"A pet-safe plant with silver-striped leaves that requires consistent humidity.",
    care:"Keep in medium, indirect light with evenly moist soil and humidity above 50%. Rain or filtered water is preferable, as minerals in tap water can damage leaf edges. Leaves fold upward at night, which is normal behaviour.",
    tip:"Brown, crisp leaf edges usually indicate low humidity. Group with other plants or use a humidifier." },
  { id:"Boston-fern", name:"Boston Fern", latin:"Nephrolepis exaltata", img:"images/plant-fern.jpg", light:"medium", difficulty:"moderate", petSafe:true, water:"Twice a week", size:"40–60 cm",
    blurb:"A pet-safe fern suited to humid rooms such as bathrooms.",
    care:"Requires consistent moisture and high humidity. Keep the soil moist but not waterlogged, and mist several times a week in dry rooms. Remove brown fronds at the base to maintain appearance.",
    tip:"Heavy leaflet drop usually indicates humidity is too low rather than a serious problem." },
  { id:"fiddle-leaf", name:"Fiddle Leaf Fig", latin:"Ficus lyrata", img:"images/plant-fiddle.jpg", light:"bright", difficulty:"diva", petSafe:false, water:"Weekly checks", size:"1–2 m indoors",
    blurb:"A tall statement plant with large, glossy leaves.",
    care:"Needs bright light, including some direct sun, and a consistent watering routine. Avoid moving it frequently, as sudden changes in environment can cause temporary leaf drop. Clean leaves monthly to support photosynthesis.",
    tip:"Leaf drop after relocation is common and usually temporary once conditions stabilise." },
  { id:"zz-plant", name:"ZZ Plant", latin:"Zamioculcas zamiifolia", img:"images/plant-zz.jpg", light:"low", difficulty:"easy", petSafe:false, water:"Every 3–4 weeks", size:"45–75 cm",
    blurb:"A drought-tolerant plant that performs well in low light.",
    care:"Stores water in underground rhizomes, so it tolerates long periods without watering. Water thoroughly, drain fully, and repeat only when the soil is completely dry. Growth is slow in low light.",
    tip:"Yellowing stems almost always result from excess water. Reduce watering frequency." },
  { id:"spider-plant", name:"Spider Plant", latin:"Chlorophytum comosum", img:"images/plant-spider.jpg", light:"medium", difficulty:"easy", petSafe:true, water:"Weekly", size:"30–45 cm + offsets",
    blurb:"A pet-safe plant that produces offsets suitable for propagation.",
    care:"Medium to bright indirect light maintains the striped variegation. The plant produces small plantlets on long stems, which can be removed and rooted in water or soil. Tolerates occasional missed watering.",
    tip:"Brown leaf tips are usually caused by fluoride in tap water. This is cosmetic and can be trimmed." },
  { id:"bird-of-paradise", name:"Bird of Paradise", latin:"Strelitzia nicolai", img:"images/plant-bird.jpg", light:"bright", difficulty:"moderate", petSafe:false, water:"Every 1–2 weeks", size:"1.5–2.5 m",
    blurb:"A large tropical plant with broad, banana-like leaves.",
    care:"Requires the brightest position available, ideally with several hours of direct sunlight. Water deeply when the top quarter of the soil has dried. Leaves split naturally along their veins; this is not damage.",
    tip:"Little or no growth over winter is normal. Growth resumes with longer days in spring." },
  { id:"peperomia", name:"Peperomia", latin:"Peperomia obtusifolia", img:"images/plant-peperomia.jpg", light:"medium", difficulty:"easy", petSafe:true, water:"Every 1–2 weeks", size:"20–30 cm",
    blurb:"A compact, pet-safe plant suitable for desks and shelves.",
    care:"Semi-succulent leaves store water, so allow the soil to dry between waterings. Medium indirect light is ideal. Slow-growing and naturally compact, it rarely needs repotting.",
    tip:"Leaf drop usually indicates the soil has stayed wet for too long. Check that drainage is clear." },
  { id:"string-of-pearls", name:"String of Pearls", latin:"Senecio rowleyanus", img:"images/plant-pearls.jpg", light:"bright", difficulty:"moderate", petSafe:false, water:"Every 2–3 weeks", size:"Trails 60–90 cm",
    blurb:"A trailing succulent with bead-shaped leaves.",
    care:"Treat as a succulent: bright light including some direct sun on the top of the pot, gritty free-draining soil, and infrequent deep watering. Coiling a strand on the soil surface encourages a fuller pot.",
    tip:"Shrivelled beads need water; soft, translucent beads indicate too much water." },
  { id:"prayer-plant", name:"Prayer Plant", latin:"Maranta leuconeura", img:"images/plant-prayer.jpg", light:"low", difficulty:"moderate", petSafe:true, water:"Weekly, keep moist", size:"25–40 cm",
    blurb:"A pet-safe plant whose leaves fold upward each night.",
    care:"Tolerates lower light than most patterned plants, making it suitable for north-facing rooms. Keep the soil lightly moist and humidity as high as possible. Nightly leaf movement is normal.",
    tip:"Faded leaf patterns indicate too much light. Move to a more shaded position." }
];
window.TESTIMONIALS = [
  { quote:"I had very little success with houseplants before joining. Five months in, my monstera is healthy and the monthly care guides are easy to follow.", name:"Maya R.", meta:"Seedling member · Austin, TX", initials:"MR", color:"#D99A2B" },
  { quote:"The quiz took into account my low light, two cats, and travel schedule. Every delivery so far has been suitable for my home, and the guides are clear and practical.", name:"Daniel K.", meta:"Sprout member · Portland, OR", initials:"DK", color:"#3E8853" },
  { quote:"I already owned a large collection, so the rare varieties in the Canopy plan are what convinced me. Plant quality and packaging have been consistently high.", name:"Priya S.", meta:"Canopy member · Chicago, IL", initials:"PS", color:"#0C3B34" },
  { quote:"I sent the three-month gift subscription to my mother. Each plant is matched to her home, and she has found the guides straightforward to follow.", name:"Tom H.", meta:"Gift customer · Brooklyn, NY", initials:"TH", color:"#0E6B45" }
];
/* Curated Instagram grid — client updates these 6 photos monthly (no Meta API, by design) */
window.INSTAGRAM = [
  { img:"images/plant-monstera.jpg", alt:"Monstera in a terracotta pot" },
  { img:"images/plant-pothos.jpg", alt:"Trailing golden pothos" },
  { img:"images/plant-calathea.jpg", alt:"Calathea orbifolia leaves" },
  { img:"images/plant-fern.jpg", alt:"Boston fern in a woven basket" },
  { img:"images/plant-fiddle.jpg", alt:"Fiddle leaf fig" },
  { img:"images/plant-snake.jpg", alt:"Snake plant in a sage pot" }
];
/* Founders — names per client (Sarah, Marcus, Elena).
   NOTE: photos, roles and bios are placeholders until the client's
   production assets are dropped in (keep filenames; edit text here). */
window.FOUNDERS = [
  { name:"Sarah", signature:"Sarah", role:"Co-founder · Growing & Quality", img:"images/founder-june.jpg",
    bio:"Leads plant sourcing, nursery partnerships, and quality checks on every outgoing box." },
  { name:"Marcus", signature:"Marcus", role:"Co-founder · Operations", img:"images/founder-sam.jpg",
    bio:"Manages packing, shipping, and the plant replacement process for subscribers." },
  { name:"Elena", signature:"Elena", role:"Co-founder · Product", img:"images/founder-alex.jpg",
    bio:"Leads product design and the care guides included with each delivery." }
];
