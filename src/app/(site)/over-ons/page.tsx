export const metadata = { title: 'Over ons' };

export default function About() {
  return (
    <main id="main" className="section about-page">
      <div>
        <h1>Over ons</h1>
        <p className="intro">News From The Stage brengt nieuws over theater en musicals in Vlaanderen en daarbuiten.</p>
        <p>Van nieuwe producties en castnieuws tot ontwikkelingen in de theaterwereld: we informeren je over wat er op en rond het podium gebeurt, in Vlaanderen en internationaal.</p>
        <h2>Wie zijn wij?</h2>
        <div id="marjolein" className="about-person">
          <img className="about-portrait" src="/images/authors/marjolein-van-san.jpg" alt="Marjolein Van San"/>
          <div>
            <h3>Marjolein Van San</h3>
                    <p>Ik ben Marjolein Van San. Ik ben een studente radiojournalistiek en ik heb een passie voor verhalen vertellen. Ik lees graag, ga graag op reis en heb een grote interesse in alles rond cultuur. Als je meer van mijn werk wilt lezen, ga dan naar mijn <a href="https://marjoleinvansan.wordpress.com/">journalistiek portfolio</a>.</p>
          </div>
        </div>
        <h3>Thorben D’Haens</h3>

      </div>
      <figure className="logo-figure">
        <img src="/brand/logo.png" alt="Logo van News From The Stage"/>
      </figure>
    </main>
  );
}
