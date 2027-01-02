import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Feather, Play, Printer } from "lucide-react";
import type { ContentPage } from "@/types";

const values = [
  { icon: Feather, title: "Original voices", body: "We look for a particular way of seeing the world and a voice that makes us want to keep reading." },
  { icon: BookOpen, title: "Editorial care", body: "We read for clarity and accuracy while keeping the rhythms of the writer’s own language." },
  { icon: Printer, title: "Fine production", body: "Type, paper and binding all play a part in how a book feels in your hands." }
];

const initiatives = [
  ["The Satsang Vidyalaya", "A school that began in 1999 with the children of a small community near Madanapalle, bringing education and meals within reach of local families."],
  ["The Peepal Grove School", "A residential school in Andhra Pradesh that encourages children to ask questions and think independently."],
  ["Swasthya Kendra", "Community healthcare in Madanapalle, including consultations, treatment and medicines."],
  ["Manav Ekta Mission", "An initiative that brings people from different faiths and backgrounds together in the interest of peace."],
  ["Sarva Dharma Kendra", "A space for meditation and conversation across religious traditions."],
  ["Walk of Hope", "A journey on foot from Kanyakumari to Kashmir in 2015–16, bringing communities together along the way."]
];

const introduction = [
  "We publish books for people who ask questions about the way we live.",
  "Our editors look for writers who approach familiar subjects from an unexpected angle. We work with them from the first reading of a manuscript to the final printed page.",
  "At the centre of our list are the writings of Sri M. Through translation, readers can meet these books in the language they feel most at home in."
];

function SectionTitle({ label, title }: { label: string; title: string }) {
  return <div className="sectiontitle"><div><p className="eyebrow">{label}</p><h2>{title}</h2></div></div>;
}

export function AboutUsPageView({ page }: { page: ContentPage }) {
  const additional = page.content.split(/\r?\n/).map(text => text.trim())
    .filter(text => text && !introduction.includes(text));

  return <article className="press about-press">
    <section className="wrap press-section press-duo">
      <div className="auth-collage" aria-hidden="true">
        {["8078.png","8239.jpg","8141.jpg"].map(file => <span className="cover" key={file}>
          <Image src={"/assets/editorial/" + file} alt="" fill sizes="(max-width:720px) 34vw, 19vw" priority />
        </span>)}
      </div>
      <div>
        <p className="eyebrow">Magenta Press</p>
        <h1>{page.title.toLowerCase() === "about us" ? "About us" : page.title}</h1>
        <p className="press-lead">{introduction[0]}</p>
        {introduction.slice(1).map(text => <p className="press-copy" key={text}>{text}</p>)}
        <div className="actions">
          <Link href="/shop/books" className="btn primary">Explore the collection <ArrowRight size={17} /></Link>
          <a href="#about-sri-m" className="btn">Meet Sri M</a>
        </div>
        {additional.length > 0 && <details className="press-more">
          <summary>More about the press</summary>
          {additional.map((text,i) => <p className="press-copy" key={i}>{text}</p>)}
        </details>}
      </div>
    </section>
    <section className="paper press-section"><div className="wrap">
      <SectionTitle label="What we stand for" title="Books worth reading. Books worth gifting." />
      <div className="articles press-values">{values.map(({icon:Icon,title,body}) =>
        <div key={title}><Icon size={25} /><h3>{title}</h3><p>{body}</p></div>)}</div>
    </div></section>
    <section id="about-sri-m" className="wrap press-section press-duo press-portrait">
      <Image src="/assets/editorial/sri-m.jpg" width={1013} height={1024} sizes="(max-width: 600px) 90vw, 540px" style={{ height: "auto" }} alt="Sri M" />
      <div>
        <p className="eyebrow">The author behind the press</p>
        <h2>About Sri M</h2>
        <p className="press-lead">Spiritual guide, social reformer and educationist, Sri M writes about the connection between inner life and the world around us.</p>
        <blockquote>“Go to the core. Theories are of no use.”</blockquote>
        <p className="press-copy">His autobiography follows a young man from Kerala into the Himalayas, where he met his teacher, Maheshwarnath Babaji. Today his work extends from teaching and writing to education, health and interfaith dialogue.</p>
        <div className="actions">
          <Link className="btn primary" href="/shop/books">Explore his books <ArrowRight size={17} /></Link>
          <a className="btn" href="#speaks"><Play size={16} /> Sri M speaks</a>
          <Link href="/page/about-sri-m" className="link">Read his story <ArrowRight size={15} /></Link>
        </div>
      </div>
    </section>
    <section className="paper press-section"><div className="wrap">
      <SectionTitle label="The Satsang Foundation" title="Education, service & peace" />
      <div className="articles press-values">{initiatives.map(([title,body],i) =>
        <div key={title}><span className="cap">{String(i+1).padStart(2,"0")}</span><h3>{title}</h3><p>{body}</p></div>)}</div>
    </div></section>
    <section id="speaks" className="wrap press-section">
      <SectionTitle label="Sri M speaks" title="In his own words" />
      {[["Apprenticed to a Himalayan Master","PxqiQfDiYNM"],["A Yogi’s Autobiography","bv8iV7JcRWE"]].map(([title,id]) =>
        <a className="spread press-watch" key={id} href={"https://www.youtube.com/watch?v=" + id} target="_blank" rel="noopener noreferrer">
          <span className="row"><Play size={20} />{title}</span><span className="link">YouTube <ArrowUpRight size={17} /></span>
        </a>)}
    </section>
  </article>;
}
