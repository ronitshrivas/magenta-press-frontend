"use client";

import Link from "next/link";
import { useState } from "react";
import { MapPin, Store } from "lucide-react";
import { INDIA_PATH, MAP_VIEWBOX, projectCity } from "@/components/indiaMapPath";

const regions = [
  { name: "Delhi", lon: 77.21, lat: 28.61, stores: ["Super Book Distributors", "Bahri Sons Saket", "Bahri Sons Khan Market", "Central News Agency Pvt. Ltd", "Empire Book Depot, Janpath", "Faqir Chand & Sons, Khan Market", "Jain Book Depot C.P.", "L R Book Distributor", "O B I Publishers & Distributors", "Om Books International"] },
  { name: "Rishikesh", lon: 78.29, lat: 30.09, stores: ["Shiva Book Emporium"] },
  { name: "Gujarat", lon: 72.57, lat: 23.02, stores: ["Takshashila — Ahmedabad", "Himanshu Book Company — Ahmedabad", "Astha Book Agency — Ahmedabad", "Book Shelf — Ahmedabad", "Book Plaza — Ahmedabad", "Simurg Appliance (P) Ltd — Ahmedabad", "Suvidha Enterprise — Surat", "Rajesh Book Shop — Rajkot", "Maneesh Book Shop — Baroda"] },
  { name: "Mumbai", lon: 72.88, lat: 19.08, stores: ["Ashish Book Centre", "Strand Book Stall", "Happy Book Stall", "Novelty Book Centre", "Majestic Book House — Dombivli", "Varsha Book Centre / Navi Mumbai", "Books Plaza", "Roxy Book Shop & Library", "Granth Book Store — Juhu", "Jayesh Book Agency", "Vasant Shetye", "Abhishek Book Centre", "Pradeep Bhagavan Mishal", "Ensign Books", "Kitabkhana", "Chandrakant Book Distributors", "Rajesh Book Centre", "National Book Centre", "Chetana Pvt. Ltd.", "Title Waves", "Modern Book Plaza", "Book Lovers"] },
  { name: "Rest of Maharashtra", lon: 75.34, lat: 19.88, short: "Maharashtra", stores: ["Wordpower — Kolhapur", "Granth The Book World — Kolhapur", "Grand Book Bazar — Nashik", "National Book Centre — Nashik", "G. R. Tamhankar Book Sellers — Sangli", "Prasad Vitran Granth Dalar — Sangli", "Sri Sai Akash — Airport Book, Aurangabad", "Vidya Nagar — Aurangabad", "Ajay Book Stall — Aurangabad", "Roopal Book Stall — Aurangabad", "Maharashtra Book House — Raigarh"] },
];

export function BookstoreMap() {
  const [active, setActive] = useState(0);
  const region = regions[active];

  return <div className="shell section-space">
    <header className="max-w-3xl">
      <p className="eyebrow text-action">Find MagentaPress in person</p>
      <h1 className="editorial-title mt-4 text-5xl md:text-6xl">Bookstores</h1>
      <p className="mt-5 muted">Tap a city on the map to see its stores. Names were publicly listed by MagentaPress; addresses and current stock were not published, so contact the store before visiting.</p>
    </header>

    <div className="mt-10 grid items-start gap-10 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="mx-auto max-w-sm lg:max-w-none">
          <svg viewBox={MAP_VIEWBOX} className="h-auto w-full" role="group" aria-label="Map of India with bookstore regions">
            <path d={INDIA_PATH} fill="var(--primitive-surface)" stroke="var(--primitive-line)" strokeWidth={1.2} />
            {regions.map((item, index) => {
              const { x, y } = projectCity(item.lon, item.lat);
              const isActive = index === active;
              return <g
                key={item.name}
                role="button"
                tabIndex={0}
                aria-label={`${item.name}, ${item.stores.length} stores`}
                aria-pressed={isActive}
                onClick={() => setActive(index)}
                onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setActive(index); } }}
                className="cursor-pointer outline-none"
              >
                {isActive && <circle cx={x} cy={y} r={9} fill="var(--primitive-magenta)" opacity={0.25} className="map-pulse" style={{ transformOrigin: `${x}px ${y}px` }} />}
                <circle cx={x} cy={y} r={isActive ? 5.5 : 4} fill={isActive ? "var(--primitive-magenta-deep)" : "var(--primitive-ink)"} stroke="var(--primitive-paper)" strokeWidth={1.5} />
                <text x={x + 9} y={y + 3.5} fontSize={10.5} fontWeight={isActive ? 600 : 400} fill={isActive ? "var(--primitive-magenta-deep)" : "var(--primitive-ink)"}>
                  {item.short || item.name}
                </text>
              </g>;
            })}
          </svg>
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2 lg:hidden">
          {regions.map((item, index) => <button key={item.name} type="button" onClick={() => setActive(index)} className={`min-h-11 border px-4 text-sm transition-colors ${index === active ? "border-action text-action" : "border-line"}`} aria-pressed={index === active}>
            {item.short || item.name}
          </button>)}
        </div>
      </div>

      <section className="lg:col-span-7" aria-live="polite">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
          <div>
            <p className="eyebrow muted">{region.stores.length} {region.stores.length === 1 ? "store" : "stores"}</p>
            <h2 className="editorial-title mt-2 text-4xl">{region.name}</h2>
          </div>
          <span className="flex items-center gap-2 text-sm muted"><MapPin size={15} className="text-action" />Tap another city to compare</span>
        </div>
        <ul className="grid gap-x-6 sm:grid-cols-2">
          {region.stores.map(store => <li key={store} className="flex items-center gap-3 border-b border-line py-3.5 text-sm">
            <Store size={14} className="shrink-0 text-action" />{store}
          </li>)}
        </ul>
      </section>
    </div>

    <div className="mt-12 border border-line bg-surface p-7">
      <h2 className="editorial-title text-3xl">Stock our books?</h2>
      <p className="mt-3 text-sm muted">For distribution or bulk purchases, contact the press directly.</p>
      <Link href="/enquiry?topic=Distribution%20and%20bookstores" className="button button-primary mt-5">Distribution enquiry</Link>
    </div>
  </div>;
}
