export const metadata = { title: 'Over ons' };

export default function About() {
  return (
    <main id="main" className="section about-page">
      <div>
        <h1>Over ons</h1>
        <p className="intro">News From The Stage is een nieuwssite over musicals.</p>
        <p>De onderwerpen zijn musicalnieuws, komende producties en fun facts.</p>
        <p>De website is in ontwikkeling. De drie huidige artikelen zijn fictieve voorbeelden.</p>
      </div>
      <figure className="logo-figure">
        <img src="/brand/logo.jpeg" alt="Logo van News From The Stage"/>
      </figure>
    </main>
  );
}
