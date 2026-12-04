export const metadata = { title: 'Over ons' };

export default function About() {
  return (
    <main id="main" className="section about-page">
      <div>
        <h1>Over ons</h1>
        <p className="intro">News From The Stage brengt nieuws over theater en musicals in Vlaanderen en daarbuiten.</p>
        <p>Van nieuwe producties en castnieuws tot ontwikkelingen in de theaterwereld: we informeren je over wat er op en rond het podium gebeurt, in Vlaanderen en internationaal.</p>
        <h2>Wie zijn wij?</h2>
        <div className="about-person">
          <img className="about-portrait" src="/images/authors/marjolein-van-san.jpg" alt="Marjolein Van San"/>
          <div>
            <h3>Marjolein Van San</h3>
                    <p>Marjolein maakt journalistieke verhalen in tekst en audio. Ze schrijft onder meer over cultuur en maakte een reportage over Vlaamse artiesten. Haar werk verscheen bij <a href="https://21bis.be/author/r0982534/">21bis</a> en is te bekijken in haar <a href="https://marjoleinvansan.wordpress.com/">journalistieke portfolio</a>.</p>
          </div>
        </div>
        <h3>Thorben D’Haens</h3>
        <p>Thorben maakt journalistieke verhalen in tekst en audio. Voor <a href="https://21bis.be/author/r1056693student-thomasmore-be/">21bis</a> schreef hij over Film Fest Gent en interviewde hij comedian Michael Van Peel over sociale media en zijn zaalshow.</p>
      </div>
      <figure className="logo-figure">
        <img src="/brand/logo.png" alt="Logo van News From The Stage"/>
      </figure>
    </main>
  );
}
