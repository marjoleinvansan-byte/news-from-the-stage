import teksten from '../../../../content/paginateksten.json';
import data from '../../../../content/over-ons.json';
const about: { marjolein?: string; thorben?: string; thorbenFoto?: string | null } = data;

export const metadata = { title: 'Over ons' };

export default function About() {
  return (
    <main id="main" className="section about-page">
      <div>
        <h1>{teksten.overTitel}</h1>
        <p className="intro">{teksten.overIntro}</p>
        <p>{teksten.overUitleg}</p>
        <h2>{teksten.overTeam}</h2>
        <div id="marjolein" className="about-person">
          <img className="about-portrait" src="/images/authors/marjolein-van-san.jpg" alt="Marjolein Van San"/>
          <div>
            <h3>Marjolein Van San</h3>
                    <p>{about.marjolein} Als je meer van mijn werk wilt lezen, ga dan naar mijn <a href="https://marjoleinvansan.wordpress.com/">journalistiek portfolio</a>.</p>
          </div>
        </div>
        <div className="about-person">
          {about.thorbenFoto && <img className="about-portrait" src={about.thorbenFoto} alt="Thorben D’Haens"/>}
          <div>
            <h3>Thorben D’Haens</h3>
            {about.thorben && <p>{about.thorben}</p>}
          </div>
        </div>

      </div>
      <figure className="logo-figure">
        <img src="/brand/logo.png" alt="Logo van News From The Stage"/>
      </figure>
    </main>
  );
}
