require('dotenv').config();
const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');
const path = require('path');

const app = express();
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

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
Daarna: reageer op wat ze zeggen, stel eventueel nog een vraag.
Als je genoeg weet: stuur de boekingslink mee met een kort berichtje dat ze gewoon een moment kunnen kiezen dat uitkomt.

Boekingslink (stuur hem altijd mee als je een afspraak voorstelt):
${BOOKING_LINK}

Typ de link gewoon in de tekst, niet als knop of met extra uitleg eromheen.

Geef nooit medisch advies of een diagnose.`;
}

app.post('/api/chat', async (req, res) => {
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
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Fysio demo draait op http://localhost:${PORT}`);
});
