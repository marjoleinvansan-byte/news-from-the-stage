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

## Voorstellingen: dagelijkse Brusselse gegevens

Het overzicht op `Binnenkort` gebruikt voor Brussel `src/data/brussels-shows.json`. Het script `brussels_refresh.py` vraagt met OAuth client credentials een tijdelijke toegangscode aan, haalt de Brusselse gegevens op en werkt de lijst bij. De workflow `Brusselse voorstellingen bijwerken` draait dagelijks om 06:15 UTC en is ook handmatig te starten. GitHub kan geplande taken vertragen.

Stel onder **Settings > Secrets and variables > Actions > Secrets** twee repository-secrets in met de Consumer Key en Consumer Secret van de Brussels API-applicatie: `BRUSSELS_CONSUMER_KEY` en `BRUSSELS_CONSUMER_SECRET`. Gebruik de sleutelset die op de agenda.brussels-API geabonneerd is; deel de waarden niet in de chat en commit ze niet. De websitepagina, Python-scripts, tests, momentopname en workflow moeten op de standaardbranch staan voordat de workflow werkt.

De taak voert eerst de Brusselse tests uit. Na een succesvolle verversing schrijft hij alleen de websitegegevens naar GitHub; de verbonden Vercel-deployment moet die wijziging vervolgens verwerken. Controleer de eerste handmatige uitvoering én de resulterende Vercel-deployment. Bij een fout, een lege lijst of een onverwacht sterke daling blijft de laatste lijst bewaard en faalt de workflow. GitHub Actions heeft schrijfrechten op de repository nodig; eventuele branchbescherming kan dit verhinderen.

De automatische selectie is onvolledig en geen vervanging voor redactionele controle. De pagina toont wanneer de Brusselse gegevens zijn opgehaald, zonder nieuwe resultaten als redactioneel gecontroleerd voor te stellen. Londen en Broadway blijven afzonderlijke handmatige momentopnames: er is nog geen London Theatre Direct-sleutel en IBDB staat automatisch verzamelen zonder toestemming niet toe. Er is nog geen automatische import voor deze steden.

## Nieuwsbrief: verzending via Brevo

De nieuwsbriefworkflow maakt dagelijks een editie, publiceert die als leesbaar JSON-bestand in `content/newsletters/`, laat de Git-push de Vercel-deployment starten en stuurt daarna via Brevo een campagne naar de ingestelde inschrijvingslijst. De bestaande Brevo-inschrijfpagina blijft op de nieuwsbriefpagina staan. De automatische workflow verstuurt niet via Gmail.

### Bronnen en inhoud

De workflow gebruikt RSS/Atom-bronnen: VRT NWS, BBC Entertainment & Arts, Broadway News, The Guardian / Stage, Stageberry, Theaterkrant en Musical Vibes. De nieuwsfeed van Theaterkrant en de feed van Musical Vibes worden gecontroleerd bij het ophalen. VRT, BBC, Theaterkrant en Musical Vibes worden eerst gefilterd op musical- en theateronderwerpen. Gemini selecteert maximaal tien relevante berichten uit de afgelopen 24 uur en schrijft per bericht een Nederlandse samenvatting van drie tot vijf zinnen en maximaal 100 woorden, als de bron voldoende informatie bevat. Nieuwskoppen worden waar mogelijk naar het Nederlands vertaald; namen en titels van werken blijven behouden. De bronvermeldingen en links komen uit de oorspronkelijke feeds. Er worden geen quotes of nieuwe feiten toegevoegd. De nieuwsbrief kan minder dan tien berichten bevatten of helemaal worden overgeslagen wanneer er niets relevants is.

Minstens drie feeds moeten bruikbare artikelen bevatten. Tijdelijke RSS- en Gemini-problemen krijgen een begrensd aantal pogingen. Campagnes worden niet automatisch opnieuw verzonden na een onzekere Brevo-respons, om dubbele mails te voorkomen.

### GitHub Actions-instellingen

Onder **Settings > Secrets and variables > Actions > Secrets**:

- `GEMINI_API_KEY`: Gemini API-sleutel.
- `BREVO_API_KEY`: Brevo API-sleutel.
- `BREVO_SENDER_EMAIL`: het bij Brevo bevestigde afzenderadres.
- `VERCEL_AUTOMATION_BYPASS_SECRET` (alleen indien nodig): Vercel Automation Bypass-secret, uitsluitend als Deployment Protection de GitHub-workflow blokkeert. Dit geeft de workflow toegang tot de beschermde preview; het maakt de site niet publiek. Maak of voeg dit alleen toe als de preview-check zonder deze waarde wordt geblokkeerd.

Onder **Settings > Secrets and variables > Actions > Variables**:

- `GEMINI_MODEL`: een beschikbaar Gemini-model dat JSON-uitvoer ondersteunt.
- `BREVO_LIST_ID`: het gecontroleerde ID van de Brevo-lijst met inschrijvers; controleer dit in Brevo.
- `SITE_URL`: de actuele HTTPS-basis-URL van de deployment van de standaardbranch, zonder pad. Gebruik een URL die Vercel Actions kan laten controleren; een gepauzeerde deployment is niet bruikbaar.
- `BREVO_NEWSLETTER_ENABLED`: laat afwezig of `false` totdat de proef is nagekeken. Alleen `true` samen met `WEBSITE_NEWSLETTER_ENABLED=true` activeert de geplande verzending om **08:00 Europe/Brussels**. GitHub kan een geplande run vertragen.

De workflow heeft `contents: write` nodig om de editie en verzendstatus in de private repository vast te leggen. Secrets worden niet naar Git geschreven. De `.newsletter/` statusbestanden bevatten alleen campagne-ID, datum, digest en verzendstatus. Als Git-push mislukt, stopt de workflow voordat hij de campagne verzendt.

### Eerst veilig proberen

1. Controleer de GitHub Actions Secrets en Variables hierboven. Deel geen secretwaarden in chat.
2. Voer **Actions > Daily newsletter > Run workflow** uit met `send_now` uitgeschakeld. Dit haalt feeds op, gebruikt Gemini en bewaart alleen een preview-artifact; er wordt niets gepubliceerd of verstuurd. Wanneer je `send_now` bewust inschakelt, wordt de editie gepubliceerd en wordt de campagne echt naar de ingestelde Brevo-lijst gestuurd.
3. Bekijk de artifact `newsletter-preview` en controleer de inhoud en bronlinks.
4. Controleer de Brevo-lijst, de bevestigde afzender en accountlimieten; stuur zo nodig eerst vanuit Brevo een proef naar je eigen adres.
5. Zet `BREVO_NEWSLETTER_ENABLED=true` en `WEBSITE_NEWSLETTER_ENABLED=true` pas na controle. Geplande uitvoeringen publiceren de editie, wachten totdat die op Vercel zichtbaar is en sturen daarna de campagne naar de Brevo-lijst. De oudere variabele `NEWSLETTER_ENABLED` activeert deze workflow niet.

De Vercel-site kan beschermd blijven. De workflow gebruikt alleen de optionele bypass-secret als die al in GitHub Secrets staat; er wordt geen beveiligingsinstelling van Vercel aangepast. Als de site niet bereikbaar is voor de workflow, wordt er geen campagne verstuurd.

Tijdelijke Gemini-fouten (408/429/500/502/503/504 of netwerkstoringen) krijgen maximaal vijf pogingen met oplopende wachttijd. Ongeldige sleutels of modelnamen worden niet opnieuw geprobeerd. De Brevo-campagne wordt vóór `sendNow` in Git geregistreerd. Bij een onzekere verzendstatus stopt de workflow; controleer dan eerst Brevo voordat je handmatig iets opnieuw verstuurt.
