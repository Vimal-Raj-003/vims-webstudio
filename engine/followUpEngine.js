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

function buildContactBlock({ contactPhone, contactEmail }) {
  const cleanPhone = String(contactPhone || '').trim();
  const cleanEmail = String(contactEmail || 'vimal@vimsenterprise.com').trim();
  const waDigits = cleanPhone.replace(/\D/g, '');
  return [
    cleanPhone ? `📞 Direct Call: ${cleanPhone}` : '',
    waDigits.length >= 10 ? `💬 WhatsApp Desk: https://wa.me/${waDigits}` : '',
    `✉️ Direct Reply Email: ${cleanEmail}`
  ].filter(Boolean).join('\n');
}

function buildFollowUpEmail({ scenarioKey = 'viewed_no_reply', lead = {}, contactPhone = '', contactEmail = 'vimal@vimsenterprise.com', publicOrigin = '' }) {
  const meta = SCENARIO_MAP[scenarioKey] || SCENARIO_MAP.viewed_no_reply;
  const reg = normalizeRegionCode(lead.region);
  const biz = String(lead.businessName || 'Your Business').trim();
  const slugKey = lead.shortSubdomain || lead.slug || lead.id || 'preview';
  const base = (publicOrigin || 'https://4600-agrhjgwqzdqp7xrh3u7xa3vywi.instabox.tech').replace(/\/$/, '');
  const liveUrl = lead.deployedLiveUrl || `${base}/hosted/${slugKey}`;
  const price = getOfferPricing(reg);
  const hasPrice = Boolean(price.regular && price.offer);
  const contactBlock = buildContactBlock({ contactPhone, contactEmail });

  const enTemplates = {
    viewed_no_reply: {
      subject: `Quick check-in on ${biz}'s live website preview`,
      body: `Hi ${biz} Team,\n\nI noticed you checked out the 2026 website preview we built for ${biz} — thank you for taking a look!\n\n👉 Live Preview: ${liveUrl}\n\nHow did it look on your end? If you'd like any quick tweaks (colors, photos, pricing, or service wording), just reply with what you'd like changed and we'll update it right away.\n\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    unopened_no_reply: {
      subject: `Quick bump: live 2026 preview ready for ${biz}`,
      body: `Hi ${biz} Team,\n\nIn case our earlier note got buried, we searched ${biz} online earlier — loved your reviews, couldn't find your website — and put together a ready-to-launch 2026 preview so you can test it on mobile:\n\n👉 Preview Link: ${liveUrl}\n\nTake 30 seconds to tap through it${hasPrice ? ` — if you'd like to launch under our ${price.offer} offer (regularly ${price.regular})` : ''}, simply reply here.\n\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    already_has_website: {
      subject: `Comparing ${biz}'s current site vs the 2026 mobile upgrade`,
      body: `Hi ${biz} Team,\n\nTotally glad you already have a site live! We built this 2026 preview specifically to compare mobile speed, instant WhatsApp/call booking, and local SEO conversion without touching your current domain:\n\n👉 Side-by-Side Preview: ${liveUrl}\n\n${hasPrice ? `Normally ${price.regular}, currently ${price.offer} all-inclusive if you decide to upgrade. ` : ''}Happy to tweak anything you want to test.\n\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    buy_later: {
      subject: `Saved ${biz}'s preview for when you're ready`,
      body: `Hi ${biz} Team,\n\nNo rush at all — completely understand your timing! We'll keep ${biz}'s live 2026 preview saved right here so you or your team can revisit it anytime next month:\n\n👉 Saved Link: ${liveUrl}\n\nWhenever you're ready to go live${hasPrice ? ` (at our ${price.offer} offer)` : ''}, just reply to this thread or reach out directly:\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    no_budget: {
      subject: `Flexible milestone / starter option for ${biz}`,
      body: `Hi ${biz} Team,\n\nCompletely understand watching cash flow right now. ${hasPrice ? `Our Year-End Offer already cuts the setup from ${price.regular} down to ${price.offer}, and we can also split it into simple milestone stages so there's zero upfront strain.` : `We can start with a lightweight starter option or flexible milestone stages so there is zero upfront budget strain.`}\n\n👉 Live Preview: ${liveUrl}\n\nReply with what budget feels comfortable or give us a quick 2-minute call and we'll tailor a starter plan for ${biz}:\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    not_interested: {
      subject: `Re: ${biz} — completely understood, thank you!`,
      body: `Hi ${biz} Team,\n\nThank you for letting us know! We completely respect your decision and won't send further follow-ups.\n\nIf things ever change down the road, your preview (${liveUrl}) or this email stays open anytime. Wishing ${biz} continued success!\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    social_media_enough: {
      subject: `Connecting Google Search customers to ${biz}'s WhatsApp & Socials`,
      body: `Hi ${biz} Team,\n\nAwesome to hear your social & walk-in business is strong! An official website simply captures the local Google searchers who aren't on Instagram yet — and routes them straight to your WhatsApp and phone.\n\n👉 Try how it links directly to your desk: ${liveUrl}\n\nReach out anytime if you'd like to test it live${hasPrice ? ` (${price.offer} all-inclusive)` : ''}:\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    send_details_partner: {
      subject: `${biz} — Full Summary & Details to Share with Your Partner`,
      body: `Hi ${biz} Team,\n\nHere's a quick summary you can forward to your partner or team:\n\n• Live Interactive Preview: ${liveUrl}\n• Included: Mobile-first 5-page site, Instant Booking/Enquiry Desk, Embedded Google Map, SEO Setup, Brochure PDF & Order/Enquiry Flow.\n• Launch Time: Live on your custom domain within 24–48 hours.\n${hasPrice ? `• Year-End Offer: ${price.offer} all-inclusive (Regularly ${price.regular}).\n` : ''}\nHappy to jump on a quick call if your partner has questions:\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    busy_call_later: {
      subject: `Sorry for catching you busy — when works best for ${biz}?`,
      body: `Hi ${biz} Team,\n\nApologies for interrupting a busy day! Just reply with a convenient time (or drop your best callback number), and we'll reach out then.\n\nSaved Preview: ${liveUrl}\n${contactBlock}\n\nBest regards,\nVIMS Enterprise Web Studio`
    },
    ok_interested_ready: {
      subject: `🔥 Awesome! Let's take ${biz}'s new website live`,
      body: `Hi ${biz} Team,\n\nExcited to get ${biz}'s new 2026 website launched for you!\n\n👇 Reach us right now by phone, WhatsApp, or reply directly here:\n${contactBlock}\n\n📌 Live Preview: ${liveUrl}\n${hasPrice ? `💰 Agreed Package: ${price.offer} all-inclusive (Year-End Offer)\n` : ''}\nNext 2 Quick Steps:\n1. Call/WhatsApp the direct number above OR reply with your phone number & domain name.\n2. We finalize any small edits with you today and take it live within 24 hours!\n\nBest regards,\nVIMS Enterprise Web Studio`
    }
  };

  const chosen = enTemplates[meta.key] || enTemplates.viewed_no_reply;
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
