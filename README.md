# Technical framework for the news website

This repository intentionally contains no finished website. Use the requirements below as the default technical framework for the project.

The project team may choose a different approach. When a request conflicts with this framework, explain the consequence briefly, confirm the deviation, and record the new choice in this README before implementing it.

## Application

- Build the website with Next.js and React.
- Use versions supported by Vercel.
- Make the interface usable on smartphones and laptops.
- Keep the code understandable for beginning developers.
- Prefer a simple project structure over unnecessary abstractions.
- Use the site name, subject, target audience, sections, logo, colours and visual preferences supplied by the project team.
- Store supplied logos and visual assets in `public/brand`.

## Minimum website

The website contains:

- a homepage
- an article overview
- individual article pages
- an About page
- a Keystatic editing environment at `/keystatic`
- three clearly fictional example articles for testing

## Content and Keystatic

- Use Keystatic as the content management system.
- Store articles as readable files in the Git repository.
- Use Keystatic local storage during local development.
- Use Keystatic GitHub storage on the deployed website.
- Do not build a custom CMS.
- Do not add a separate database unless the project team explicitly requests one.

## Keystatic authentication

Local development uses Keystatic local storage and does not require a GitHub login.

On the deployed website:

- connect Keystatic GitHub mode to this repository
- use a custom GitHub App for authentication
- allow editing only for GitHub users with write access to the repository
- keep the repository private
- store the GitHub App credentials as Vercel environment variables
- never commit credentials, tokens or `.env` files
- verify that an unauthorised user cannot create, edit or delete content

Keystatic GitHub mode uses these environment variables:

- `KEYSTATIC_GITHUB_CLIENT_ID`
- `KEYSTATIC_GITHUB_CLIENT_SECRET`
- `KEYSTATIC_SECRET`
- `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`

## Publication

- Use GitHub for version control.
- Deploy the website on Vercel.
- Test the complete website locally before deployment.
- Keep secrets outside the repository.

## Eerste versie lokaal gebruiken

Vereisten: Node.js 22 LTS of 24 LTS en npm.

```sh
npm install
npm run dev
```

Open http://localhost:3000. De editor staat op http://localhost:3000/keystatic en heeft lokaal geen login nodig. Artikelen staan in `content/artikelen` als leesbare `.mdoc`-bestanden. Alle drie meegeleverde artikelen zijn fictief.

Pagina's: `/`, `/artikelen`, `/artikelen/[slug]`, `/over-ons`, `/onderhoud` en `/keystatic`.
De onderhoudspagina is een informatieve pagina; de website blijft bereikbaar.
Het actuele, aangeleverde logo staat in `public/brand/logo.png`.

Controles:

```sh
npm run typecheck
npm run build
```

## Vercel en de custom GitHub App instellen

1. Houd de GitHub-repository privé. Geef alleen de redacteurs die mogen schrijven GitHub write access.
2. Importeer de repository in Vercel als Next.js-project. Gebruik de standaard build-instellingen en Node.js 22 LTS of 24 LTS.
3. Maak een custom GitHub App voor Keystatic en installeer die uitsluitend voor deze repository. Volg https://keystatic.com/docs/github-mode. De callback is `https://JE-VERCEL-DOMEIN/api/keystatic/github/oauth/callback`.
4. Voeg `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET` en `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` toe als Vercel environment variables. `.env.example` bevat alleen lege voorbeelden. Gebruik voor `KEYSTATIC_SECRET` een willekeurig geheim van minstens 32 tekens. Commit nooit echte credentials of `.env`-bestanden.
5. Deploy opnieuw nadat de variabelen zijn ingesteld. In productie gebruikt Keystatic automatisch GitHub-opslag; `npm run dev` gebruikt lokale opslag. Een productiebuild lokaal testen via `npm start` gebruikt dus eveneens GitHub-modus.
6. Test op de gedeployde site dat een redacteur met write access een artikel kan aanmaken, wijzigen en verwijderen. Test ook afgemeld én met een GitHub-account zonder write access dat deze acties geweigerd worden. Doe dit met een tijdelijk testartikel, niet met echt nieuws.

De Vercel-deployment, GitHub App en online autorisatietest vereisen toegang tot de accounts en zijn niet automatisch voltooid door het schrijven van deze code.

## Nieuwsbrief: persoonlijke Gmail-versie

De huidige workflow verstuurt uitsluitend naar je eigen adres, niet naar de Brevo-inschrijvers. De bestaande nieuwsbriefpagina en Brevo-formulierlink blijven aanwezig. De automatische verwerking publiceert in deze persoonlijke versie geen editie op de website en verandert geen Vercel-toegangsinstellingen. De oudere Brevo-functie in de code is niet aangesloten op de workflow.

### Bestanden en bronnen

- `newswatch.py`: ophalen, onderwerpfilter, selectie en samenvatting met Gemini, persoonlijke e-mail via Gmail.
- `requirements.txt`: alleen tzdata voor tijdzones op systemen zonder tijdzonedatabase. RSS/Atom, HTTP, SMTP en tests gebruiken de Python-standaardbibliotheek.
- `.github/workflows/newsletter.yml`: de enige nieuwsbriefworkflow, dagelijks om **08:00 Europe/Brussels**. GitHub kan later starten; uitvoering en bezorging zijn niet exact om 08:00 gegarandeerd.

Vijf echte bronnen:

1. VRT NWS: https://www.vrt.be/vrtnws/nl.rss.articles.xml (Atom, algemeen nieuws).
2. BBC Entertainment & Arts: https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml.
3. Broadway News: https://broadwaynews.com/feed/.
4. The Guardian / Stage: https://www.theguardian.com/stage/rss.
5. Stageberry: https://stageberry.com/feed/.

VRT en BBC worden vooraf op musical- en theatertermen gefilterd. Gemini selecteert daarna maximaal tien relevante, unieke berichten van de afgelopen 24 uur, met maximaal 40 Nederlandse woorden per samenvatting. De relevantiefilter is een benadering en kan berichten missen. Geen algemeen film-, tv- of politiek nieuws zonder band met theater. De originele titels en links worden uit de feeds overgenomen. Gemini mag geen bronnen, feiten of quotes toevoegen. AI-samenvattingen kunnen fouten bevatten; de e-mail vermeldt dit. Bij minder dan tien geschikte berichten blijft de nieuwsbrief korter. Zijn er geen geschikte berichten, dan wordt niet gemaild.

Minstens drie van de vijf feeds moeten niet-leeg zijn. Netwerkstoringen en HTTP 429/5xx worden maximaal drie keer geprobeerd. Lege feeds, ongeldige XML en HTTP-statussen worden apart gemeld. Geen omzeiling van toegangsbeveiliging of betaalmuren. RSS en Atom worden ondersteund; één ongeldig bericht maakt niet de hele bron onbruikbaar.

### GitHub instellen

Voeg uitsluitend onder **Settings > Secrets and variables > Actions > Secrets** toe:

- `GEMINI_API_KEY`: je Gemini API-sleutel.
- `EMAIL_FROM`: je eigen Gmail-adres. Dit is zowel de afzender als de ontvanger; het programma haalt geen andere adressen op.
- `SMTP_PASSWORD`: een Google-appwachtwoord voor datzelfde account, niet je gewone Google-wachtwoord. Hiervoor is tweestapsverificatie vereist. Zie https://support.google.com/accounts/answer/185833. Niet elk school- of werkaccount ondersteunt appwachtwoorden.

De workflow leest deze waarden alleen uit GitHub Actions Secrets en geeft ze via omgevingsvariabelen door. Het programma leest geen `.env`-bestanden. Zet geen echte waarden in code, screenshots, chat of Git. `BREVO_API_KEY` is voor deze persoonlijke test niet nodig en wordt niet door de workflow gebruikt.

Onder **Variables**:

- `GEMINI_MODEL`: een beschikbaar model met JSON-uitvoer, bijvoorbeeld het eerder ingestelde model. Controleer je Free Tier/quota in AI Studio als je gratis wilt blijven werken. Een dry-run gebruikt ook de Gemini API.
- `NEWSLETTER_ENABLED`: laat op `false` of afwezig tijdens het testen. Alleen `true` activeert de geplande persoonlijke Gmail-verzending.

### Eerste proef

1. Push deze aangepaste bestanden naar de standaardbranch.
2. Open Actions > Daily newsletter > Run workflow.
3. Laat **dry_run aangevinkt**. Er worden alleen bronnen gelezen en een Gemini-preview gemaakt; geen mails of websitepublicatie.
4. Open de geslaagde run en download onder Artifacts het bestand `newsletter-preview`.
5. Controleer inhoud en bronlinks.
6. Als `EMAIL_FROM` en `SMTP_PASSWORD` zijn ingesteld, kun je een bewuste tweede proef starten met **dry_run uitgevinkt**. Dan wordt uitsluitend naar `EMAIL_FROM` zelf gemaild.
7. Zet pas na die geslaagde proef `NEWSLETTER_ENABLED=true` voor dagelijkse verzending.

De persoonlijke mail gebruikt smtp.gmail.com:465 met TLS-certificaatcontrole. Er worden geen e-mails naar Brevo-inschrijvers verzonden. Vercel hoeft niet publiek toegankelijk te zijn.

### Herstarts en status

Vóór de SMTP-verzendaanroep wordt `.newsletter/gmail-YYYY-MM-DD.json` gecommit en gepusht. Dat bestand bevat alleen een status en digest, geen adressen, inhoud of sleutels. De workflow moet hiervoor naar de standaardbranch mogen schrijven. Als branch protection dit blokkeert, stopt hij vóór verzending; beveiliging wordt niet omzeild.

Bij een herstart op dezelfde dag wordt niet opnieuw verzonden. Ook bij een onzekere SMTP-uitkomst blijft de poging geregistreerd om dubbele e-mails te vermijden. Een crash tussen registratie en verzending kan betekenen dat er niets verstuurd is. Controleer dan eerst je inbox en Gmail Verzonden voordat je bewust een herhaling voorbereidt. Een succesvolle SMTP-aanroep betekent acceptatie door Gmail, geen garantie op inboxbezorging.

### Lokale controles zonder mails

```sh
pip install -r requirements.txt
python -m unittest discover -s tests
python newswatch.py --check-feeds
```

`--check-feeds` gebruikt geen Gemini en verstuurt niets. De bestaande optionele `--publish`- en `--send`-opties horen bij de oudere website/Brevo-opzet en worden niet door deze workflow uitgevoerd.

Bij tijdelijke Gemini-fouten (408/429/500/502/503/504 of netwerkstoringen) doet het programma maximaal vijf pogingen, met oplopende wachttijd en jitter. De foutmelding noemt Gemini en het aantal pogingen. Foutieve sleutels of modelnamen worden niet opnieuw geprobeerd. Campagne- en SMTP-verzendaanroepen krijgen geen automatische herhaling. Een blijvende Gemini-storing stopt de verwerking zonder e-mail.
