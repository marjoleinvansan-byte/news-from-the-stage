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

## Dagelijkse nieuwsbrief via Brevo

De workflow maakt op werkdagen en in het weekend om 08:00 Europe/Brussels een editie met maximaal tien berichten. GitHub kan later starten. De nieuwsbrief wordt niet als artikel op de website gepubliceerd. Afmelden verloopt via de Brevo-link. Bij geen relevante berichten wordt geen e-mail gestuurd. Samenvattingen worden automatisch door Gemini gemaakt; controleer de proef op juistheid en links. Minstens drie van de vijf bronnen moeten werken.

### GitHub Actions instellen

Onder Settings > Secrets and variables > Actions:

- Secrets: `GEMINI_API_KEY` en `BREVO_API_KEY`.
- Variables: `GEMINI_MODEL`, `BREVO_LIST_ID`, `BREVO_SENDER_ID` en `SITE_URL` (https://news-from-the-stage.vercel.app).
- Laat `BREVO_NEWSLETTER_ENABLED` afwezig of op `false` tijdens het testen. De oude `NEWSLETTER_ENABLED` schakelt deze nieuwe workflow niet in.
- Controleer dat de lijst bij het inschrijfformulier hoort en de afzender in Brevo is goedgekeurd. Een eerder genoemd lijstnummer is 3, maar verifieer het eerst.
- Geef GitHub Actions schrijfrechten voor repository-inhoud zodat de verzending kan worden geregistreerd. Omzeil branch protection niet.

### Testen en activeren

1. Plaats deze wijzigingen op de standaardbranch nadat je hebt gecontroleerd of die nog overeenkomt met de oorspronkelijke versie.
2. Open Actions > Daily newsletter > Run workflow. Handmatige uitvoeringen maken uitsluitend een voorbeeld en versturen nooit mail, ook niet als de planning is ingeschakeld.
3. Download `newsletter-preview` onder Artifacts, bekijk de inhoud, links en juistheid. Een preview gebruikt de Gemini API.
4. Controleer de Brevo-lijst, ontvangers, afzender en accountlimieten. Stuur daarna een proef uitsluitend naar je eigen adres vanuit Brevo, voordat je de geplande verzending inschakelt. De preview zelf maakt geen Brevo-campagne aan.
5. Zet na een geslaagde proef `BREVO_NEWSLETTER_ENABLED` op `true` om de geplande verzending in te schakelen.

De campagne wordt vóór verzending geregistreerd in `.newsletter/`; een herhaling op dezelfde dag wordt overgeslagen. Bij een onderbroken of onzekere poging kan er geen mail zijn verstuurd: controleer eerst de campagne in Brevo. Het systeem probeert niet automatisch opnieuw om dubbele mail te voorkomen. Een definitie van een campagne is nog geen bewijs van inboxbezorging. Sleutels horen alleen in GitHub Secrets en nooit in de code of chat.

Lokale test zonder mails: `python -m unittest discover -s tests`.
