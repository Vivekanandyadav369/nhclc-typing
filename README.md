# NHCLC Typing • JavaScript update

1. अपने पुराने JavaScript का backup रखें। ZIP से app.js और पूरा modules folder एक साथ उसी जगह रखें जहाँ आपका पुराना app.js है। HTML में अगर app(1).js लिखा है तो उसे app.js करें। पुराने और नए script को एक साथ लोड न करें।
2. अपने मौजूदा HTML, CSS, report.html और lesson folders वैसे ही रखें। यह JavaScript update है। Google Apps Script URL modules/config.js में पहले जैसा रखा है। इसे सार्वजनिक रूप से साझा करने से पहले अपना URL जाँचें।
3. Live Server या Vercel पर चलाएँ। सीधे file:// से modules और JSON load नहीं होंगे। पहले से खुली tab में Ctrl+F5 दबाएँ।
4. स्थानीय जाँच के लिए tests folder भी app.js के पास रखें। Live Server में tests/hindi-check.html खोलें। ऊपर lesson का एक शब्द paste करें और नीचे अपने keyboard से लिखें। दोनों के मूल Unicode codes और app का मिलान दिखेगा। tests folder को production में डालना जरूरी नहीं है।

## Hindi Indic Input 3 • Remington GAIL

Remington_GAIL.html को सीधे browser में खोल सकते हैं। इसके लिए internet की जरूरत नहीं है। यह Windows के input को पढ़ता है। मूल app में कोई विशेष key नहीं जोड़ी गई। केवल chart बाँटना हो तो यही HTML students को दें। ZIP में आपका मौजूदा Google Script URL है।

पहले Notepad और अभ्यास पेज पर कि, कर्म, हँस, माँ, दिन-रात और प्रार्थना लिखकर तुलना करें। Hindi Indic Input 3 में GAIL चुनें। Ctrl या Alt वाले किसी नए shortcut की जरूरत नहीं है। माँ वाले मामले में chart की पहली सूचना पढ़ें। जहाँ केवल एक layout मान्य हो वहाँ उसे न बदलें।

Hindi के लिए NFC और कुछ अदृश्य formatting marks की छूट है। अक्षर, गलत क्रम, नुक्ता, punctuation और गलत मात्रा अपने आप नहीं बदलते। यह word accuracy है। अतिरिक्त spaces की गिनती अलग से नहीं होती और app यह प्रमाणित नहीं करता कि कौन सा Windows layout लगा था।

## कहाँ बदलाव करें

- modules/hindi.js में Hindi Unicode, मात्रा, नुक्ता, चंद्रबिंदु का क्रम और hyphen के नियम हैं। Hindi में hyphen, dash और minus अलग हैं। पुरानी lessons में अनचाहे dash या गलत Unicode हों तो मूल lesson सुधारें। हँस और हंस अलग हैं। हाइफ़न के आसपास अतिरिक्त spaces अलग शब्द बनाते हैं।
- modules/words.js शब्दों को अलग करता है। modules/alignment.js सही, गलत, छूटे और अतिरिक्त शब्द तय करता है।
- modules/events.js और typing.js में IME, Backspace और cursor हैं। यह app बाहरी keyboard से मिला Unicode पढ़ता है। यह physical keys को Remington GAIL में convert नहीं करता।
- modules/display.js में Live Word Sync है। modules/metrics.js में WPM, accuracy और marks हैं।
- modules/setup.js, lessons.js और session.js में settings, lesson loading और practice controls हैं। timer.js और clock.js समय सँभालते हैं।
- modules/report.js और sheets.js में result, print और Google Sheet save हैं। network.js में requests हैं।
- app.js modules/main.js को शुरू करता है। modules/dom.js, state.js, config.js और utils.js में page elements, साझा data, configuration और सहायक functions हैं।

## Offline tests

Node.js 24 में ZIP के निकाले हुए folder से ये commands चलाएँ।

    node tests/check.mjs
    node tests/session.mjs

दूसरा test browser और network को simulate करता है। असली Google Sheet में कोई entry नहीं बनती।
