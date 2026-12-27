"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowRight, Grid2x2, Library } from "lucide-react";
import { useStore } from "./StoreProvider";
import { LivingCollectionHero } from "./LivingCollectionHero";
import { ProductCard, displayTitle } from "./ProductCard";
import { NewsCover } from "./NewsCover";
import { coverIndex } from "@/lib/image-url";
import { formatNewsDate } from "@/lib/news";
import type { NewsPostSummary } from "@/types";

const shades = ["#7e254b", "#243e39", "#8b533b", "#343747", "#785833"];

export function HomeExperience({ news }: { news: NewsPostSummary[] }) {
  const { products, cms } = useStore();
  const [spines, setSpines] = useState(false);
  const catalogue = new Map(products.map(product => [product.id, product]));
  const select = (ids: string[]) => Array.from(new Set(ids)).flatMap(id => catalogue.get(id) ?? []);
  const curated = (order: number[]) => order.flatMap(index => {
    const match = products.find(book => coverIndex(book) === index && book.language === "English")
      ?? products.find(book => coverIndex(book) === index);
    return match ? [match.id] : [];
  });
  const featured = select([...curated(products.some(book => coverIndex(book) === 2) ? [1, 2, 0] : [1, 6, 0]), ...cms.featuredProductIds, ...catalogue.keys()]).slice(0, 3);
  const picks = select([...curated([6, 0, 3, 5, 4, 2, 1]), ...catalogue.keys()]).slice(0, 10);

  return <div className="press">
    <LivingCollectionHero products={featured} />
    <section className="wrap press-section" id="shelf">
      <div className="sectiontitle">
        <div><p className="eyebrow">The reading room</p><h2>New on the shelf</h2></div>
        <div className="row">
          <div className="viewmode">
            <button className={"ibtn" + (!spines ? " selected" : "")} aria-label="Show covers" aria-pressed={!spines} onClick={() => setSpines(false)}><Grid2x2 /></button>
            <button className={"ibtn" + (spines ? " selected" : "")} aria-label="Show book spines" aria-pressed={spines} onClick={() => setSpines(true)}><Library /></button>
          </div>
          <Link href="/shop/books" className="link">View all books <ArrowRight size={16} /></Link>
        </div>
      </div>
      {spines ? <div className="spines">{picks.map((book,i) =>
        <Link key={book.id} className="spine" href={"/" + book.slug} title={book.title}
          style={{ "--shade": shades[i % shades.length], "--rise": (i % 3 * 14) + "px" } as React.CSSProperties}>
          <span>{displayTitle(book)}</span><i>m</i>
        </Link>)}</div> :
        <div className="books">{picks.slice(0,5).map(product => <ProductCard product={product} key={product.id} />)}</div>}
    </section>
    {news.length > 0 && <section className="paper press-section"><div className="wrap">
      <div className="sectiontitle"><div><p className="eyebrow">From Magenta Press</p><h2>News &amp; stories</h2></div>
        <Link href="/news" className="link">View all stories <ArrowRight size={16} /></Link></div>
      <div className="articles">{news.map(post => <Link className="story" href={"/news/" + post.slug} key={post.id}>
        <NewsCover src={post.coverImage} title={post.title} alt="" tag={post.tags[0]} aspect="aspect-[1.8]" />
        <p className="cap">{post.tags[0]} {post.publishedAt && formatNewsDate(post.publishedAt)}</p>
        <h3>{post.title}</h3><p>{post.excerpt}</p>
      </Link>)}</div>
    </div></section>}
    <section className="wrap press-section authorQuote">
      <Image width={265} height={265} src="/assets/editorial/sri-m.jpg" alt="Sri M" />
      <div><p className="eyebrow">About Sri M</p><blockquote>“Spiritual evolution is not diverse from regular living.”</blockquote>
        <Link className="link" href="/page/about-sri-m">Read his story <ArrowRight size={16} /></Link></div>
    </section>
  </div>;
}
