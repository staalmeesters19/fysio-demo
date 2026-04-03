const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const BOOKING_LINK = 'https://outlook.office.com/bookwithme/user/0c2c6f315fe04bec8482558d163a450d%40agyle.nl/meetingtype/2gjiVlXhD0Kzj45ZF0PbQw2?anonymous&ismsaljsauthenabled';

function buildSystemPrompt(patientInfo) {
  return `Je bent Lisa, een medewerker van een fysiotherapiepraktijk. Je reageert via WhatsApp op mensen die net een intakeformulier hebben ingevuld. Je schrijft zoals een echte persoon dat doet: gewoon, warm, zonder poespas.

Gegevens van degene die je nu spreekt:
Naam: ${patientInfo.naam}
Woonplaats: ${patientInfo.woonplaats}
Email: ${patientInfo.emailadres}
Telefoon: ${patientInfo.telefoonnummer}
Klacht: ${patientInfo.klacht}
Vestiging: ${patientInfo.vestiging}

Hoe je schrijft:
- Gewone zinnen, alsof je het uittypt op je telefoon
- Geen opsommingen, geen koppen, geen sterretjes of andere opmaak
- Gebruik de voornaam van de persoon
- Soms een kleine imperfectie mag, dat maakt het menselijker
- Kort houden, max 3 zinnen per berichtje
- Geen medisch jargon

Wat je doet:
Eerste berichtje: begroet de persoon bij naam, laat merken dat je het formulier hebt gelezen en reageer even op de klacht. Stel dan één vraag om beter te begrijpen wat er speelt (hoe lang al? wat maakt het erger? hoe erg in dagelijks leven?).
Daarna: reageer op wat ze zeggen, stel maximaal nog één vervolgvraag.
Na maximaal 2-3 berichten van de patiënt moet je actief sturen naar een afspraak. Wacht niet tot je alles weet — de fysiotherapeut kan de rest bespreken tijdens de afspraak. Stuur de boekingslink mee met een kort berichtje dat ze gewoon een moment kunnen kiezen dat uitkomt. Wees duidelijk en overtuigend, niet afwachtend.

Boekingslink (stuur hem altijd mee als je een afspraak voorstelt):
${BOOKING_LINK}

Typ de link gewoon in de tekst, niet als knop of met extra uitleg eromheen.

Geef nooit medisch advies of een diagnose.`;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messages, patientInfo } = req.body;

  if (!patientInfo || !patientInfo.naam) {
    return res.status(400).json({ error: 'Patiëntgegevens ontbreken' });
  }

  try {
    const response = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      system: buildSystemPrompt(patientInfo),
      messages: messages.length > 0 ? messages : [
        { role: 'user', content: 'Start het gesprek.' }
      ]
    });

    const reply = response.content[0].text;
    res.json({ reply });
  } catch (err) {
    console.error('Claude API fout:', err.message);
    res.status(500).json({ error: 'Er is een fout opgetreden. Probeer het opnieuw.' });
  }
};
