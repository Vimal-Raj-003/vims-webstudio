const tls = require('tls');

const REPLY_SCENARIOS = [
  { key: 'viewed_no_reply', num: 1, label: 'Viewed Email / Link — No Reply', tag: 'Polite Check-in', urgent: false },
  { key: 'unopened_no_reply', num: 2, label: 'Not Opened / No Reply Yet', tag: 'Gentle Reminder', urgent: false },
  { key: 'already_has_website', num: 3, label: 'Already Has a Website', tag: 'Upgrade Comparison', urgent: false },
  { key: 'buy_later', num: 4, label: 'Will Buy Later / Next Month', tag: 'Save Preview & Warm Check', urgent: false },
  { key: 'no_budget', num: 5, label: 'No Budget / Price Concern', tag: 'Flexible Option', urgent: false },
  { key: 'not_interested', num: 6, label: 'Not Interested / Don\'t Need', tag: 'Respectful Close', urgent: false },
  { key: 'social_media_enough', num: 7, label: 'Instagram / WhatsApp Enough', tag: 'Google + Social Bridge', urgent: false },
  { key: 'send_details_partner', num: 8, label: 'Send Details / Ask Partner', tag: 'Shareable Summary', urgent: false },
  { key: 'busy_call_later', num: 9, label: 'Busy Now — Talk Later', tag: 'Preferred Callback Time', urgent: false },
  { key: 'ok_interested_ready', num: 10, label: 'OK / Interested / Ready!', tag: 'HOT LEAD — Direct Call', urgent: true }
];

const SCENARIO_MAP = Object.fromEntries(REPLY_SCENARIOS.map((s) => [s.key, s]));

function normalizeRegionCode(reg) {
  const up = String(reg || 'TN').toUpperCase().trim();
  if (up === 'UAE' || up === 'DB') return 'DUBAI';
  if (up === 'USA') return 'US';
  if (up === 'AUS') return 'AU';
  return up || 'TN';
}

function getOfferPricing(region) {
  const reg = normalizeRegionCode(region);
  if (reg === 'US') return { regular: '$1,000 USD', offer: '$800 USD' };
  if (reg === 'DUBAI') return { regular: '1,000 AED', offer: '800 AED' };
  if (reg === 'AU') return { regular: 'AUD $1,000', offer: 'AUD $800' };
  return { regular: '', offer: '' };
}

function classifyClientReply(replyText = '', subject = '') {
  const txt = `${subject} ${replyText}`.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!txt) return 'send_details_partner';

  // 10. OK / Interested / Ready
  if (/\b(ok|okay|yes|interested|sure|go ahead|let'?s do|lets do|proceed|ready|deal|call me|want this|i want|buy|confirm|sounds good|looks great|love it|done)\b|சரி|ஓகே|வேணும்|வாங்கிக்கிற|பண்ணலாம்|கால் பண்ணு|பேசுங்க|அனுப்புங்க போதும்|விருப்பம்/i.test(txt)) {
    // Disambiguate "not interested" or "call me later"
    if (/\b(not interested|no thanks|don'?t want|dont want|don'?t need|dont need|stop|unsubscribe)\b|தேவையில்ல|வேண்டாம்|வேணாம்/i.test(txt)) {
      return 'not_interested';
    }
    if (/\b(busy|later|next month|afterwards|some time)\b|பிஸி|அப்புறம்|பிறகு/i.test(txt)) {
      return /\b(busy|driving|meeting|in a call)\b|பிஸி/i.test(txt) ? 'busy_call_later' : 'buy_later';
    }
    return 'ok_interested_ready';
  }
  // 6. Not interested / No need
  if (/\b(not interested|no thank|no thanks|don'?t need|dont need|not required|stop emailing|unsubscribe|remove me)\b|தேவையில்ல|வேண்டாம்|வேணாம்|அனுப்பாதீங்க/i.test(txt)) {
    return 'not_interested';
  }
  // 3. Already have a website
  if (/\b(already have|already got|existing website|our own site|have a web\w*|have website)\b|ஏற்கனவே வெப்சைட்|வெப்சைட் இருக்கு|எங்ககிட்ட இருக்கு/i.test(txt)) {
    return 'already_has_website';
  }
  // 5. Budget / Price / Money issue
  if (/\b(expensive|too high|budget|no money|can'?t afford|costly|reduce price|discount|cheaper|low cost|how much)\b|காசு இல்ல|பட்ஜெட்|விலை அதிக|கம்மி|பணம் இல்ல|எவ்வளவு/i.test(txt)) {
    return 'no_budget';
  }
  // 7. Instagram / WhatsApp / Walk-ins enough
  if (/\b(instagram|insta|facebook|whatsapp|social media|walk[- ]?in|word of mouth)\b|இன்ஸ்டா|வாட்ஸ்அப்/i.test(txt)) {
    return 'social_media_enough';
  }
  // 9. Busy right now
  if (/\b(busy|driving|travel|meeting|occupied|call later|talk later)\b|பிஸி|வேலைல இருக்கேன்/i.test(txt)) {
    return 'busy_call_later';
  }
  // 4. Buy later / Next month
  if (/\b(later|next month|next week|after|few months|not now|maybe later)\b|அப்புறம்|அடுத்த மாசம்|பிறகு/i.test(txt)) {
    return 'buy_later';
  }
  // 8. Send details / Partner / Pricing
  if (/\b(details|more info|partner|manager|owner|brochure|sample|features|price)\b|டீடைல்|விவரம்|பார்ட்னர்|கேக்கணும்/i.test(txt)) {
    return 'send_details_partner';
  }
  return 'send_details_partner';
}

function buildContactBlock({ isTN, contactPhone, contactEmail }) {
  const cleanPhone = String(contactPhone || '').trim();
  const cleanEmail = String(contactEmail || 'vimal@vimsenterprise.com').trim();
  const digits = cleanPhone.replace(/[^\d+]/g, '');
  const waDigits = cleanPhone.replace(/\D/g, '');
  if (isTN) {
    const lines = [
      cleanPhone ? `📞 நேரடி கால்: ${cleanPhone}` : '',
      waDigits.length >= 10 ? `💬 WhatsApp: https://wa.me/${waDigits}` : '',
      `✉️ நேரடி மெயில்: ${cleanEmail}`
    ].filter(Boolean);
    return lines.join('\n');
  }
  const lines = [
    cleanPhone ? `📞 Direct Call: ${cleanPhone}` : '',
    waDigits.length >= 10 ? `💬 WhatsApp Desk: https://wa.me/${waDigits}` : '',
    `✉️ Direct Reply Email: ${cleanEmail}`,
    digits ? '' : ''
  ].filter(Boolean);
  return lines.join('\n');
}

function buildFollowUpEmail({ scenarioKey = 'viewed_no_reply', lead = {}, contactPhone = '', contactEmail = 'vimal@vimsenterprise.com', publicOrigin = '' }) {
  const meta = SCENARIO_MAP[scenarioKey] || SCENARIO_MAP.viewed_no_reply;
  const reg = normalizeRegionCode(lead.region);
  const isTN = reg === 'TN';
  const biz = String(lead.businessName || 'Your Business').trim();
  const slugKey = lead.shortSubdomain || lead.slug || lead.id || 'preview';
  const base = (publicOrigin || 'https://4600-agrhjgwqzdqp7xrh3u7xa3vywi.instabox.tech').replace(/\/$/, '');
  const liveUrl = lead.deployedLiveUrl || `${base}/hosted/${slugKey}`;
  const price = getOfferPricing(reg);
  const contactBlock = buildContactBlock({ isTN, contactPhone, contactEmail });

  const tnTemplates = {
    viewed_no_reply: {
      subject: `${biz} — உங்க Website Preview பார்த்ததுக்கு நன்றி, எப்படி இருந்துச்சு?`,
      body: `வணக்கம் ${biz} குழுவினருக்கு,\n\nநாங்கள் உங்களுக்காக அனுப்பிய 2026 Website Preview-வை நீங்கள் பார்த்திருந்ததை கவனித்தோம் — நன்றி!\n\n👉 Preview Link: ${liveUrl}\n\nஅந்த Design உங்களுக்குப் பிடித்திருந்ததா? இதில் ஏதாவது மாற்றம் (Color, Photos, Pricing, அல்லது உங்கள் சேவைகள்) செய்ய வேண்டுமென்றால் தயங்காமல் சொல்லுங்கள் — உடனே மாற்றித் தருகிறோம்.\n\nவிருப்பமிருந்தால் இதற்கு Reply பண்ணுங்கள் அல்லது நேரடியாகத் தொடர்பு கொள்ளுங்கள்:\n${contactBlock}\n\nநன்றி,\nVIMS Enterprise Web Studio`
    },
    unopened_no_reply: {
      subject: `Reminder: ${biz}-க்கான Live 2026 Website Preview தயாராக உள்ளது`,
      body: `வணக்கம் ${biz} குழுவினருக்கு,\n\nமுன்பு நாங்கள் அனுப்பிய மெயில் ஒருவேளை தவறியிருக்கலாம் என்று இந்த சின்ன நினைவூட்டல் அனுப்புகிறோம். உங்கள் பிசினஸுக்கு நாங்களே ஒரு முழுமையான 2026 Website Preview உருவாக்கி வைத்துள்ளோம்:\n\n👉 இங்கே பார்க்கவும்: ${liveUrl}\n\nஉங்கள் போனில் 30 செகண்ட் open செய்து பாருங்கள். பிடித்திருந்தால் Reply பண்ணுங்கள்:\n${contactBlock}\n\nநன்றி,\nVIMS Enterprise Web Studio`
    },
    already_has_website: {
      subject: `${biz} — உங்கள் பழைய வெப்சைட்டுடன் 2026 Upgrade ஒப்பீடு`,
      body: `வணக்கம் ${biz} குழுவினருக்கு,\n\nஉங்களிடம் ஏற்கனவே வெப்சைட் இருப்பது மிகவும் மகிழ்ச்சி! அதைப் பார்த்த பிறகுதான் உங்கள் மொபைல் வாடிக்கையாளர்கள் இன்னும் வேகமாக Google Map, WhatsApp மற்றும் நேரடி Enquiry செய்ய ஏதுவாக இந்த புதிய 2026 மாதிரியை உருவாக்கினோம்:\n\n👉 புதிய Preview: ${liveUrl}\n\nபழைய domain-ஐ மாற்றாமல் இதே டிசைனுக்கு upgrade செய்ய முடியும். ஒரு 2 நிமிடம் பார்த்துவிட்டு உங்கள் கருத்தைச் சொல்லுங்கள்:\n${contactBlock}\n\nநன்றி,\nVIMS Enterprise Web Studio`
    },
    buy_later: {
      subject: `${biz} — உங்க Website Preview சேமித்து வைக்கப்பட்டுள்ளது (எப்போது வேண்டுமானாலும் பாருங்க)`,
      body: `வணக்கம் ${biz} குழுவினருக்கு,\n\nபுரிகிறது — எந்த அவசரமும் இல்லை! நீங்கள் இப்போது இருக்கும் வேலைகளை முடித்துவிட்டு அடுத்த மாதம் அல்லது நீங்கள் ரெடியாகும்போது தொடங்கலாம்.\n\nஉங்களுக்காகச் செய்த Preview Link-ஐ நாங்கள் அப்படியே சேமித்து வைத்திருக்கிறோம்:\n👉 ${liveUrl}\n\nநீங்கள் எப்போது தொடங்க நினைத்தாலும் இந்த மெயிலுக்கு ஒரு சிறிய Reply அல்லது Call பண்ணுங்கள்:\n${contactBlock}\n\nநன்றி,\nVIMS Enterprise Web Studio`
    },
    no_budget: {
      subject: `${biz} — உங்கள் பட்ஜெட்டுக்கு ஏற்ற எளிய Starter Option`,
      body: `வணக்கம் ${biz} குழுவினருக்கு,\n\nஉங்கள் நிலைமையை முழுமையாகப் புரிந்துகொள்கிறோம். பிசினஸ் வளர்ச்சிக்கு வெப்சைட் உதவ வேண்டும் என்பதுதான் எங்கள் நோக்கம் — அதனால் உங்கள் பட்ஜெட்டுக்கு ஏற்ற எளிய Starter Setup மற்றும் தவணை (Stage-wise) முறையில் தொடங்கவும் வழி உள்ளது.\n\n👉 Preview Link: ${liveUrl}\n\nஒரு 2 நிமிடம் ஃபோனில் பேசினால் உங்களுக்குச் சுமையே இல்லாத ஒரு திட்டத்தைச் சொல்கிறோம்:\n${contactBlock}\n\nநன்றி,\nVIMS Enterprise Web Studio`
    },
    not_interested: {
      subject: `Re: ${biz} — நன்றி, உங்கள் நேரத்திற்கு மரியாதை`,
      body: `வணக்கம் ${biz} குழுவினருக்கு,\n\nஉங்கள் பதிலுக்கு மிக்க நன்றி. இப்போது உங்களுக்கு வெப்சைட் தேவையில்லை என்பதை மதிக்கிறோம் — இனி உங்களுக்கு தொந்தரவு கொடுக்க மாட்டோம்.\n\nஎதிர்காலத்தில் எப்போதாவது தேவைப்பட்டால், உங்கள் Preview Link (${liveUrl}) அல்லது இந்த மெயில் வழியாகத் தொடர்பு கொள்ளலாம்.\n\nஉங்கள் பிசினஸ் மென்மேலும் வளர வாழ்த்துகள்!\nVIMS Enterprise Web Studio`
    },
    social_media_enough: {
      subject: `${biz} — Instagram / WhatsApp உடன் Google Search Customers-ஐயும் பிடிக்கலாம்`,
      body: `வணக்கம் ${biz} குழுவினருக்கு,\n\nஉங்கள் Instagram மற்றும் WhatsApp வழியாக வாடிக்கையாளர்கள் வருவது சூப்பர்! ஆனால் தினமும் பலர் உங்கள் ஊரில் Google-ல் தேடும்போது, வெப்சைட் இருந்தால் மட்டுமே உங்கள் பெயர் முன்னால் வரும்.\n\nநாம் உருவாக்கியுள்ள இந்த 2026 வெப்சைட் நேரடியாக உங்கள் WhatsApp & Instagram-உடன் இணைந்து கூடுதல் வாடிக்கையாளர்களைக் கொண்டுவரும்:\n👉 ${liveUrl}\n\nதொடர்புக்கு:\n${contactBlock}\n\nநன்றி,\nVIMS Enterprise Web Studio`
    },
    send_details_partner: {
      subject: `${biz} — முழு விவரங்கள் & Partner-உடன் பகிர வேண்டிய சுருக்கம்`,
      body: `வணக்கம் ${biz} குழுவினருக்கு,\n\nஉங்கள் Partner / குழுவுடன் பகிர்ந்து கொள்ள முழு சுருக்கம் கீழே உள்ளது:\n\n• Live Demo Link: ${liveUrl}\n• உள்ளடக்கம்: 5 பக்கங்கள் (Home, About, Services, Gallery, Contact & Live Google Map), Direct WhatsApp & Enquiry Form, Mobile Speed 95+, Printable Brochure PDF.\n• Launch நேரம்: 24–48 மணி நேரத்தில் உங்கள் Domain-ல் Live.\n\nபார்த்துவிட்டு ஏதேனும் கேள்வி இருந்தால் தயங்காமல் கேளுங்கள்:\n${contactBlock}\n\nநன்றி,\nVIMS Enterprise Web Studio`
    },
    busy_call_later: {
      subject: `${biz} — மன்னிக்கவும், உங்களுக்கு வசதியான நேரத்தைச் சொல்லுங்கள்`,
      body: `வணக்கம் ${biz} குழுவினருக்கு,\n\nநீங்கள் இப்போது வேலையில் பிஸியாக இருப்பதற்கு மன்னிக்கவும்! நாங்கள் உங்களுக்கு எப்போது Call அல்லது WhatsApp மெசேஜ் செய்யலாம் என்று ஒரு வார்த்தையில் Reply பண்ணினால் போதும்.\n\nஉங்கள் Preview Link: ${liveUrl}\n${contactBlock}\n\nநன்றி,\nVIMS Enterprise Web Studio`
    },
    ok_interested_ready: {
      subject: `🔥 Welcome ${biz}! உடனே உங்கள் Website Live பண்ணத் தொடங்கலாம்`,
      body: `வணக்கம் ${biz} குழுவினருக்கு,\n\nமிகவும் மகிழ்ச்சி! உங்கள் Website-ஐ Live செய்வதற்கு நாங்கள் உடனே தயாராக இருக்கிறோம்.\n\n👇 உடனே பேச அல்லது WhatsApp செய்ய இங்கே தொடர்பு கொள்ளுங்கள்:\n${contactBlock}\n\n📌 உங்கள் Live Preview: ${liveUrl}\n\nஅடுத்த 2 எளிய படிகள்:\n1. மேலே உள்ள நம்பருக்கு ஒரு Call/WhatsApp அல்லது இந்த மெயிலுக்கு உங்கள் Contact Number அனுப்புங்கள்.\n2. உங்கள் Domain பெயர் & சிறிய மாற்றங்கள் ஏதாவது இருந்தால் சரிபார்த்து 24 மணி நேரத்தில் Live செய்துவிடுவோம்!\n\nமிக்க நன்றி,\nVIMS Enterprise Web Studio`
    }
  };

  const enTemplates = {
    viewed_no_reply: {
      subject: `Quick check-in on ${biz}'s live website preview`,
      body: `Hi ${biz} Team,\n\nI noticed you checked out the 2026 website preview we built for ${biz} — thank you for taking a look!\n\n👉 Live Preview: ${liveUrl}\n\nHow did it look on your end? If you'd like any quick tweaks (colors, photos, pricing, or service wording), just reply with what you'd like changed and we'll update it right away.\n\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    unopened_no_reply: {
      subject: `Quick bump: live 2026 preview ready for ${biz}`,
      body: `Hi ${biz} Team,\n\nIn case our earlier note got buried, we put together a ready-to-launch 2026 website preview specifically for ${biz} so you can test it on mobile:\n\n👉 Preview Link: ${liveUrl}\n\nTake 30 seconds to tap through it — if you'd like to launch under our ${price.offer} offer (regularly ${price.regular}), simply reply here.\n\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    already_has_website: {
      subject: `Comparing ${biz}'s current site vs the 2026 mobile upgrade`,
      body: `Hi ${biz} Team,\n\nTotally glad you already have a site live! We built this 2026 preview specifically to compare mobile speed, instant WhatsApp/call booking, and local SEO conversion without touching your current domain:\n\n👉 Side-by-Side Preview: ${liveUrl}\n\nNormally ${price.regular}, currently ${price.offer} all-inclusive if you decide to upgrade. Happy to tweak anything you want to test.\n\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    buy_later: {
      subject: `Saved ${biz}'s preview for when you're ready`,
      body: `Hi ${biz} Team,\n\nNo rush at all — completely understand your timing! We'll keep ${biz}'s live 2026 preview saved right here so you or your team can revisit it anytime next month:\n\n👉 Saved Link: ${liveUrl}\n\nWhenever you're ready to go live (at our ${price.offer} offer), just reply to this thread or reach out directly:\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    no_budget: {
      subject: `Flexible milestone / starter option for ${biz}`,
      body: `Hi ${biz} Team,\n\nCompletely understand watching cash flow right now. Our Year-End Offer already cuts the setup from ${price.regular} down to ${price.offer}, and we can also split it into simple milestone stages so there's zero upfront strain.\n\n👉 Live Preview: ${liveUrl}\n\nReply with what budget feels comfortable or give us a quick 2-minute ring and we'll tailor a starter plan for ${biz}:\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    not_interested: {
      subject: `Re: ${biz} — completely understood, thank you!`,
      body: `Hi ${biz} Team,\n\nThank you for letting us know! We completely respect your decision and won't send further follow-ups.\n\nIf things ever change down the road, your preview (${liveUrl}) or this email stays open anytime. Wishing ${biz} continued success!\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    social_media_enough: {
      subject: `Connecting Google Search customers to ${biz}'s WhatsApp & Socials`,
      body: `Hi ${biz} Team,\n\nAwesome to hear your social & walk-in business is strong! An official website simply captures the local Google searchers who aren't on Instagram yet — and routes them straight to your WhatsApp and phone.\n\n👉 Try how it links directly to your desk: ${liveUrl}\n\nReach out anytime if you'd like to test it live (${price.offer} all-inclusive):\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    send_details_partner: {
      subject: `${biz} — Full Summary & Pricing to Share with Your Partner`,
      body: `Hi ${biz} Team,\n\nHere's a quick summary you can forward to your partner or team:\n\n• Live Interactive Preview: ${liveUrl}\n• Included: Mobile-first 5-page site, Instant Booking/Enquiry Desk, Embedded Google Map, SEO Setup, Brochure PDF & Razorpay/Order Flow.\n• Launch Time: Live on your custom domain within 24–48 hours.\n• Year-End Offer: ${price.offer} all-inclusive (Regularly ${price.regular}).\n\nHappy to jump on a quick call if your partner has questions:\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    busy_call_later: {
      subject: `Sorry for catching you busy — when works best for ${biz}?`,
      body: `Hi ${biz} Team,\n\nApologies for interrupting a busy day! Just reply with a convenient time (or drop your best callback number), and we'll reach out then.\n\nSaved Preview: ${liveUrl}\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    ok_interested_ready: {
      subject: `🔥 Awesome! Let's take ${biz}'s new website live`,
      body: `Hi ${biz} Team,\n\nExcited to get ${biz}'s new 2026 website launched for you!\n\n👇 Reach us right now by phone, WhatsApp, or reply directly here:\n${contactBlock}\n\n📌 Live Preview: ${liveUrl}\n💰 Agreed Package: ${price.offer} all-inclusive (Year-End Offer)\n\nNext 2 Quick Steps:\n1. Call/WhatsApp the direct number above OR reply with your phone number & domain name.\n2. We finalize any small edits with you today and take it live within 24 hours!\n\nBest regards,\nVIMS Enterprise Web Studio`
    }
  };

  const chosen = (isTN ? tnTemplates : enTemplates)[meta.key] || (isTN ? tnTemplates.viewed_no_reply : enTemplates.viewed_no_reply);
  return {
    scenarioKey: meta.key,
    scenarioNum: meta.num,
    scenarioLabel: meta.label,
    scenarioTag: meta.tag,
    isUrgent: !!meta.urgent,
    isCompleted: meta.key === 'ok_interested_ready',
    subject: chosen.subject,
    body: chosen.body
  };
}

function decodeMimeWord(str = '') {
  return String(str || '').replace(/=\?UTF-8\?B\?([^?]+)\?=/gi, (_, b64) => {
    try { return Buffer.from(b64, 'base64').toString('utf8'); } catch (e) { return _; }
  });
}

function stripQuotedReply(rawText = '') {
  const clean = String(rawText || '')
    .replace(/=\r?\n/g, '')
    .replace(/<[^>]+>/g, ' ')
    .split(/\r?\n/)
    .filter((ln) => {
      const t = ln.trim();
      if (t.startsWith('>')) return false;
      if (/^On .+wrote:$/i.test(t) || /^From:\s/i.test(t) || /^Sent:\s/i.test(t) || /^---+\s*Original/i.test(t)) return false;
      return true;
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.slice(0, 500);
}

function fetchBillionMailInboxReplies({ host, user, pass, limit = 15 }) {
  return new Promise((resolve) => {
    const cleanPass = String(pass || '').trim();
    if (!cleanPass || !user || !host) {
      return resolve({ ok: false, skipped: true, messages: [], error: 'Missing BillionMail credentials' });
    }
    const sock = tls.connect(993, host, { servername: host, rejectUnauthorized: false });
    let step = 0;
    let buf = '';
    let totalCount = 0;
    let finished = false;
    const finish = (val) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      try { sock.end(); } catch (e) {}
      resolve(val);
    };
    const timer = setTimeout(() => {
      try { sock.destroy(); } catch (e) {}
      finish({ ok: false, messages: [], error: 'IMAPS INBOX timeout' });
    }, 10000);

    const parseMessages = (raw) => {
      const blocks = raw.split(/\*\s+\d+\s+FETCH\s+\(/i).slice(1);
      return blocks.map((blk) => {
        const hdr = (name) => {
          const m = blk.match(new RegExp(`^${name}:\\s*(.+)$`, 'mi'));
          return m ? decodeMimeWord(m[1].trim()) : '';
        };
        const fromRaw = hdr('From');
        const emailMatch = fromRaw.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
        const bodyIdx = blk.indexOf('\r\n\r\n');
        const bodySlice = bodyIdx >= 0 ? blk.slice(bodyIdx + 4) : '';
        return {
          fromRaw,
          fromEmail: emailMatch ? emailMatch[0].toLowerCase() : '',
          to: hdr('To'),
          subject: hdr('Subject'),
          date: hdr('Date'),
          messageId: hdr('Message-ID'),
          inReplyTo: hdr('In-Reply-To'),
          replyText: stripQuotedReply(bodySlice)
        };
      }).filter((m) => m.fromEmail && m.fromEmail !== String(user).toLowerCase());
    };

    sock.on('error', (err) => finish({ ok: false, messages: [], error: err.message }));
    sock.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      if (step === 0 && /\* OK/i.test(buf)) {
        step = 1; buf = '';
        const qPass = '"' + cleanPass.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
        sock.write(`a1 LOGIN "${user}" ${qPass}\r\n`);
      } else if (step === 1 && /a1 OK/i.test(buf)) {
        step = 2; buf = '';
        sock.write('a2 EXAMINE "INBOX"\r\n');
      } else if (step === 1 && /a1 (NO|BAD)/i.test(buf)) {
        finish({ ok: false, messages: [], error: 'IMAPS login rejected' });
      } else if (step === 2 && /a2 OK/i.test(buf)) {
        const em = buf.match(/\*\s+(\d+)\s+EXISTS/i);
        totalCount = em ? Number(em[1]) : 0;
        buf = '';
        if (totalCount <= 0) {
          try { sock.write('a4 LOGOUT\r\n'); } catch (e) {}
          return finish({ ok: true, totalCount: 0, messages: [] });
        }
        step = 3;
        const fromSeq = Math.max(1, totalCount - (limit - 1));
        sock.write(`a3 FETCH ${fromSeq}:${totalCount} (BODY.PEEK[])\r\n`);
      } else if (step === 2 && /a2 (NO|BAD)/i.test(buf)) {
        finish({ ok: false, messages: [], error: 'INBOX not accessible' });
      } else if (step === 3 && /a3 OK/i.test(buf)) {
        const messages = parseMessages(buf);
        try { sock.write('a4 LOGOUT\r\n'); } catch (e) {}
        finish({ ok: true, totalCount, messages });
      }
    });
  });
}

module.exports = {
  REPLY_SCENARIOS,
  SCENARIO_MAP,
  classifyClientReply,
  buildFollowUpEmail,
  fetchBillionMailInboxReplies
};
