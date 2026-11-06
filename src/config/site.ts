// EDIT HERE. Every business detail, list and text lives in this file.
// Empty string / null / [] = "not confirmed yet": the site hides it and never publishes a guess.
const url = (import.meta.env.PUBLIC_SITE_URL || "http://localhost:4321").replace(/\/$/, "");

export const site = {
  url,
  name: "Elanjimattathil Watch House",
  tagline: "The Complete Watch House",
  description:
    "Elanjimattathil Watch House is a watch showroom near the Private Bus Stand in Piravom, Kerala. Discover branded watches, repairs and battery replacement.",
  logo: "/brand/logo.webp", // 256px version for light backgrounds. Originals live in source-assets/
  logoDark: "/brand/logo-dark.webp", // for dark backgrounds (footer)
  ogImage: "/images/hero/titan.webp",
  address: {
    line: "Near Private Bus Stand", // verify before publishing
    locality: "Piravom",
    region: "Kerala",
    country: "IN",
    postalCode: "",
  },
  phone: "", // e.g. "+91 98XXXXXXXX"
  whatsapp: "", // digits only with country code, e.g. "9198XXXXXXXX"
  email: "",
  hours: [] as { days: string[]; opens: string; closes: string }[], // e.g. { days:["Monday","Tuesday"], opens:"10:00", closes:"20:00" }
  social: [] as { label: string; href: string }[],

  maps: {
  lat: 9.874339513423994, 
  lng: 76.48831583992114,
  remoteConfigKey: "maps_browser_key",
  },

  nav: [
    { label: "Home", href: "#home" },
    { label: "Services", href: "#services" },
    { label: "Brands", href: "#brands" },
    { label: "Testimonials", href: "#testimonials" },
    { label: "About Us", href: "#about" },
  ],
  // Hero slider: one slide per tab. Put each image in public/images/hero/ (about 1920x700, wide banner).
  heroSeconds: 6,
  heroSlides: [
    { label: "TITAN", image: "/images/hero/titan.webp", alt: "Titan watches" },
    { label: "FASTRACK", image: "/images/hero/fastrack.webp", alt: "Fastrack watches" },
    { label: "Smart Watch", image: "/images/hero/smart-watch.webp", alt: "Smart watches" },
    { label: "Clocks", image: "/images/hero/clocks.webp", alt: "Clocks" },
  ],
  // "The best way to buy..." circles. PLACEHOLDERS: edit labels, images (public/images/collections/) and links later.
  collections: [
    { label: "Men", image: "/images/collections/men.webp", href: "#services" },
    { label: "Women", image: "/images/collections/women.webp", href: "#services" },
    { label: "Couple", image: "/images/collections/couple.webp", href: "#services" },
    { label: "Kids", image: "/images/collections/kids.webp", href: "#services" },
    { label: "Smart", image: "/images/collections/smart.webp", href: "#services" },
    { label: "Clock", image: "/images/collections/clock.webp", href: "#services" },
  ],
  servicesImage: "/images/services.webp", // watch close-up for the Services section
  servicesImageAlt: "Close-up of a wristwatch",
  // PLACEHOLDERS: confirm each one before launch.
  services: [
    { title: "Watch Sales", text: "A considered selection of watches for every occasion." },
    { title: "Watch Repair", text: "Careful attention for watches that need repair." },
    { title: "Battery Replacement", text: "Quick battery changes for quartz watches." },
    { title: "Strap Adjustment", text: "Straps sized and fitted comfortably." },
    { title: "Clock Services", text: "Help with wall and table clocks." },
  ],
  brands: ["Titan", "Fastrack", "Timex", "Sonic", "Fidus", "Crony", "Tissot", "Edifice", "Boat", "Firebolt", "Sonata", "Casio", "Q&Q", "Solex", "Ajanta", "Orpat", "Oreva"],
  // Mock reviews for preview only. Replace with real customer feedback before launch.
  testimonials: [
    { name: "Anoop K.", text: "The team helped me pick the perfect Titan watch for my anniversary. Friendly service and very professional advice.", placeholder: false, detail: "Verified buyer" },
    { name: "Shilpa M.", text: "I came in for a battery replacement and left with a watch that feels brand new. Quick and dependable service.", placeholder: false, detail: "Watch repair" },
    { name: "Jose T.", text: "Great collection and honest guidance. They explained the options clearly and helped me find a classic design I love.", placeholder: false, detail: "Customer" },
    { name: "Riya N.", text: "Very polite staff and a clean showroom. The strap adjustment was done perfectly and the whole experience was smooth.", placeholder: false, detail: "Regular customer" },
    { name: "Sajeev P.", text: "A trustworthy place for watches and accessories. I appreciated the careful attention to detail and the quality service.", placeholder: false, detail: "Local shopper" },
    { name: "Nisha R.", text: "Excellent experience from start to finish. The staff made the process easy and helped me choose the right fit for my budget.", placeholder: false, detail: "Happy customer" },
  ],
  about: {
    heading: "A destination for timeless timepieces.",
    // PLACEHOLDER copy: add verified history only (no invented years, awards or dealership claims).
    paragraphs: [
      "Elanjimattathil Watch House is a watch showroom in Piravom, Kerala, near the Private Bus Stand.",
      "Visit us to see our watches in person and speak with our team about what you need.",
    ],
    image: "/images/showroom.webp",
    imageAlt: "Inside the Elanjimattathil Watch House showroom in Piravom",
  },
};

export const mapsQuery = encodeURIComponent(
  `${site.name} ${site.address.line} ${site.address.locality} ${site.address.region}`,
);
export const directionsUrl =
  site.maps.lat != null && site.maps.lng != null
    ? `https://www.google.com/maps/dir/?api=1&destination=${site.maps.lat},${site.maps.lng}`
    : `https://www.google.com/maps/dir/?api=1&destination=${mapsQuery}`;
