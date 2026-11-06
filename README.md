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
Het actuele, aangeleverde logo staat in `public/brand/logo.jpeg`.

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

## Nieuwsbrief

De pagina `/nieuwsbrief` toont dagelijkse edities uit `content/newsletters/YYYY-MM-DD.json`. Er staan geen verzonnen nieuwsberichten op deze pagina. Zolang er geen editie is gepubliceerd, toont de pagina een lege toestand. De navigatie en homepage linken naar de nieuwsbrief.

`newswatch.py` haalt RSS op van Theaterkrant, Broadway News, The Guardian / Stage, WhatsOnStage en TheaterMania. Het gebruikt alleen berichten van de afgelopen 24 uur met een publicatiedatum. Het verwijdert dubbele titels/links. Gemini selecteert maximaal tien relevante berichten en schrijft korte Nederlandse samenvattingen (maximaal 40 woorden, maximaal twee berichten per bron). Titels en bronlinks komen rechtstreeks uit RSS, niet uit Gemini. De selectie is een automatische inschatting van nieuwswaarde, geen redactioneel gecontroleerde ranglijst. Samenvattingen kunnen ondanks validatie feitelijke fouten bevatten.

Er worden geen volledige artikelen opgehaald en er wordt geen betaalmuur omzeild. De workflow stopt bij te weinig werkende bronnen of ongeldige AI-uitvoer. Bij geen nieuwe berichten verschijnt een lege editie zonder e-mail. De editie wordt eerst naar Git gepusht; het programma wacht daarna tot dezelfde editie zichtbaar is op Vercel voordat Brevo mag versturen.

### Eenmalig Brevo instellen

1. Maak een Brevo-account en verifieer de afzender. Volg de domeinverificatie die Brevo aangeeft. Controleer of je accountlimiet past bij het aantal inschrijvers; er worden geen betaalde plannen automatisch geactiveerd.
2. Maak één aparte lijst voor deze nieuwsbrief. Maak een gehost inschrijfformulier dat uitsluitend deze lijst vult, met dubbele bevestiging per e-mail. Voeg daarin toestemming voor de dagelijkse musical- en theaternieuwsbrief, de vereiste afzendergegevens en jullie eigen privacy-informatie toe. Test dat een onbevestigd adres NIET op de verzendlijst belandt. Gebruik geen lijst met handmatig toegevoegde of onbevestigde adressen.
3. De door het projectteam aangeleverde publieke Brevo-formulierlink staat als standaard in `src/lib/newsletters.ts`. De knop opent dit formulier. Je kunt deze link overschrijven met `BREVO_SIGNUP_URL` in Vercel of lokaal in `.env.local`. Zonder geldige link meldt de site eerlijk dat inschrijven nog niet beschikbaar is. E-mailadressen worden alleen bij Brevo opgeslagen, niet in Git of een eigen database.
4. Brevo beheert de uitschrijvingen. Iedere campagne bevat `{{ unsubscribe }}`. Test de bevestigingsmail en uitschrijflink vóór het activeren van de automatische verzending.

### GitHub Actions configureren

Voeg GitHub Actions **secrets** toe: `GEMINI_API_KEY`, `BREVO_API_KEY`. Gebruik geen Gmail-wachtwoord: verzending aan inschrijvers loopt via Brevo-campagnes en de bevestigde lijst.

Voeg GitHub Actions **variables** toe:

- `GEMINI_MODEL`: een momenteel beschikbaar Gemini-model met `generateContent` en JSON-uitvoer; kies dit in je eigen AI Studio-account.
- `BREVO_LIST_ID`: de numerieke ID van uitsluitend de bevestigde nieuwsbriefinschrijvers.
- `BREVO_SENDER_ID`: de numerieke ID van de geverifieerde afzender.
- `SITE_URL`: het publieke productieadres van de site, bijvoorbeeld `https://jullie-site.vercel.app`, zonder pad.
- `NEWSLETTER_ENABLED`: pas `true` nadat alles hieronder is getest.

De workflow `.github/workflows/newsletter.yml` is gepland om **08:00 Europe/Brussels**, met automatische zomer-/wintertijd. Het oudere voorbeeld van 07:00 is niet overgenomen. GitHub kan geplande workflows vertragen: publicatie en e-mail zijn vanaf 08:00, niet gegarandeerd exact op dat moment. De verwerking, deployment en bezorging kosten extra tijd.

Push de bestanden naar de standaardbranch. Laat GitHub Actions schrijven naar de repository; branch protection kan dit blokkeren en moet dan met een toegestane bot/app worden ingericht, niet omzeild. Verbind deze branch met de bestaande Vercel-deployment. Indien bot-commits geen automatische deployment starten, maak zelf in het bestaande Vercel-project een deploy hook voor deze branch en sla die op als GitHub secret `VERCEL_DEPLOY_HOOK`. Dit is optioneel en verandert bestaande Vercel-instellingen niet automatisch. Zonder zichtbare editie binnen circa tien minuten wordt niet gemaild.

Start eerst via Actions > Daily newsletter > Run workflow met **dry_run aangevinkt**. Dit leest RSS en gebruikt Gemini, maar publiceert en mailt niet. De preview verschijnt als downloadbaar workflow-artifact. Test daarna een echte uitvoering met een aparte Brevo-testlijst en controleer website, e-mail en uitschrijving. Zet vervolgens de lijst-ID op de echte bevestigde lijst en `NEWSLETTER_ENABLED=true`. Dan worden nieuwe bevestigde inschrijvers automatisch meegenomen, zonder handmatig e-mailadressen toe te voegen.

### Herstarten en fouten

Edities worden per Brusselse kalenderdag één keer gemaakt. Campagne-ID en verzendpoging worden vóór verzending opgeslagen onder `.newsletter/` en naar Git gepusht. Die bestanden bevatten geen adressen of secrets. Een herstart gebruikt dezelfde campagne. Bij een onzekere verzendstatus wordt niet opnieuw verstuurd: controleer dan eerst de status in Brevo. Een onderbreking tussen het registreren van een poging en de API-aanroep kan betekenen dat er nog geen e-mail is verstuurd. Dit vereist een bewuste controle; verwijder de statusbestanden niet zomaar.

GitHub Actions meldt een mislukte run. Check deze meldingen. Een geslaagde API-aanroep betekent dat Brevo de campagne accepteerde; dit garandeert geen bezorging bij elke ontvanger. Controleer hiervoor Brevo.

Lokaal testen zonder publicatie of verzending:

```sh
pip install -r requirements.txt
python -m unittest discover -s tests
# Alleen met lokaal ingestelde GEMINI_API_KEY en GEMINI_MODEL:
python newswatch.py
```

Er zijn geen echte API-sleutels toegevoegd, accounts aangemaakt, abonnementen afgesloten of e-mails verstuurd tijdens de implementatie. De koppelingen moeten eerst met jullie accounts worden ingesteld.
