import { config, fields, collection } from '@keystatic/core';
export default config({
  storage: process.env.NODE_ENV === 'production' ? { kind: 'github', repo: 'marjoleinvansan-byte/news-from-the-stage' } : { kind: 'local' },
  collections: { artikelen: collection({
    label: 'Artikelen', slugField: 'title', path: 'content/artikelen/*', format: { contentField: 'content' },
    schema: {
      title: fields.slug({ name: { label: 'Titel' } }),
      category: fields.select({ label: 'Rubriek', options: [{label:'Nieuws',value:'Nieuws'},{label:'Binnenkort',value:'Binnenkort'},{label:'Fun facts',value:'Fun facts'}], defaultValue:'Nieuws' }),
      excerpt: fields.text({ label: 'Korte introductie', multiline: true }),
      date: fields.date({ label: 'Datum' }),
      fictional: fields.checkbox({ label: 'Fictief voorbeeldartikel', defaultValue: false }),
      author: fields.select({ label: 'Auteur', options: [{label:'Geen auteur',value:'none'},{label:'Marjolein Van San',value:'marjolein-van-san'},{label:"Thorben D'Haens",value:'thorben-dhaens'}], defaultValue:'none' }),
      image: fields.image({ label: 'Hoofdfoto', directory: 'public/images/artikelen', publicPath: '/images/artikelen/' }),
      imageAlt: fields.text({ label: 'Beschrijving van de afbeelding', description: 'Beschrijf kort wat er op de afbeelding te zien is.' }),
      imageCredit: fields.text({ label: 'Beeldvermelding', description: 'Bijvoorbeeld de naam van de fotograaf of AI-gegenereerde illustratie.' }),
      visual: fields.select({label:'Illustratie',options:[{label:'Het podium',value:'stage'},{label:'Het ticket',value:'ticket'},{label:'Achter de schermen',value:'backstage'}],defaultValue:'stage'}),
      content: fields.markdoc({ label: 'Artikeltekst' })
    }
  }) }
});
