// ThreadSplit Studio — 100% browser-side X thread splitter with exact 280 weighted character counting
const GUMROAD_PRODUCT_ID = "lX42VCZf-27i7vD2wd18ow==";
const DRAFT_STORAGE_KEY = "ts_draft_v1";
const PRO_STORAGE_KEY = "ts_pro";
const X_MAX_WEIGHT = 280;
const URL_WEIGHT = 23;
const CREDIT_TEXT = "\n\nSplit with ThreadSplit Studio";

const DEMO_DRAFT = `Most creators hit X's 280-char wall when mixing English & 中文.

Because X counts every Chinese character, fullwidth mark, and emoji as 2 weighted characters — while URLs always count as 23.
---
Here's a clean $0 indie workflow to turn long notes into bookmarked threads:

1. Draft freely without checking limits.
2. Put "---" wherever you want a hard break.
3. Let ThreadSplit auto-pack every post strictly under 280 weighted chars.

Check out https://cwshuai.github.io/snapcard-studio/ when you also want crisp 2x visual cards.
---
中文实战贴士：主帖尽量零外链，结尾明确提醒「先点个收藏」，工具链接统一放首评，既避免算法降权又能提升收藏率。

发完每条点一下 Copy 按钮自动打勾，再也不会漏发或发重！`;

const VIRAL_TEMPLATES = [
  {
    id: "bookmark",
    name: "High-Bookmark Note",
    content: `I tested 10 tiny browser workflows so you don't have to.

Here are the 4 fastest wins that cut daily busywork in half — bookmark this for later:
---
1. Keep drafts 100% local in browser storage so you never wait on logins or cloud sync.
2. Turn long notes into scannable 16:9 visual cards before posting.
---
3. Put zero external links in your main post — drop the live URL in the first reply instead.
4. Reply with real value on 3 active indie posts every single day.
---
先点个收藏，下次发长内容直接套用这套节奏。Which step are you trying first?`,
  },
  {
    id: "bip",
    name: "Build-in-Public Update",
    content: `Shipping update from a $0/mo solo studio:

Yesterday a user asked for one tiny UX fix. I built, tested, and shipped v1.1 in under 15 minutes — still zero servers, zero subscriptions.
---
What changed:
• Instant local auto-save (your data never leaves your browser)
• Smarter defaults that remove repetitive clicks
• Cleaner mobile layout for on-the-go creators
---
Tiny tools win when they solve one annoying pain point fast. What small annoyance should I build next?`,
  },
  {
    id: "contrarian",
    name: "Contrarian Breakdown",
    content: `Unpopular opinion: Most indie makers don't need a SaaS backend, auth wall, or $99/mo stack.

A sharp single-page browser tool often ships faster and converts better.
---
Compare the two paths:
• Heavy SaaS: 3 weeks setup, login friction, monthly server bills, churn headaches.
• Tiny browser tool: 1 weekend build, zero signup, instant privacy, simple $9 lifetime unlock.
---
Ship fast, solve one real annoyance, and let the product live forever for $0/mo hosting.`,
  },
  {
    id: "launch",
    name: "Tool Launch",
    content: `Just shipped a tiny free tool to solve my own X posting headache:

ThreadSplit Studio — split bilingual English + 中文 drafts into X threads with EXACT 280 weighted character counting.
---
Why I built it:
• CJK, fullwidth marks, and emojis count as 2
• Every URL counts as 23
• One miscount disables the Post button on X
---
No signup. No cloud. Runs 100% in your browser with copy checklists so you never lose your place while posting.

Link in the first reply!`,
  },
  {
    id: "weekly",
    name: "Weekly Lessons",
    content: `3 honest lessons from building tiny tools in public this week:
---
1. Bookmark-to-like ratio matters more than raw views. High-density checklists beat hot takes every time.
2. Thoughtful zero-pitch comments on active threads bring warmer visits than cold promo blasts.
---
3. Listening to one real user comment beats brainstorming 20 imaginary features.

What's the biggest win or lesson from your week?`,
  },
];

// X weighted character count: URLs = 23; ASCII/Latin/basic ranges = 1; CJK/fullwidth/emoji = 2
const URL_REGEX = /https?:\/\/[^\s]+/gi;

function isSingleWeightCodePoint(cp) {
  return (
    (cp >= 0x0000 && cp <= 0x10ff) ||
    (cp >= 0x2000 && cp <= 0x200d) ||
    (cp >= 0x2010 && cp <= 0x201f) ||
    (cp >= 0x2032 && cp <= 0x2037)
  );
}

function getXWeightedLength(text) {
  if (!text) return 0;
  let weight = 0;
  let lastIdx = 0;
  URL_REGEX.lastIndex = 0;
  let match;
  while ((match = URL_REGEX.exec(text)) !== null) {
    const before = text.slice(lastIdx, match.index);
    for (const ch of before) {
      weight += isSingleWeightCodePoint(ch.codePointAt(0)) ? 1 : 2;
    }
    weight += URL_WEIGHT;
    lastIdx = match.index + match[0].length;
  }
  const rest = text.slice(lastIdx);
  for (const ch of rest) {
    weight += isSingleWeightCodePoint(ch.codePointAt(0)) ? 1 : 2;
  }
  return weight;
}

function detectScriptBreakdown(text) {
  const hasCJK = /[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]/.test(text);
  const hasLatin = /[A-Za-z]/.test(text);
  if (hasCJK && hasLatin) return "Mixed EN + CJK";
  if (hasCJK) return "CJK (2x weight)";
  if (hasLatin) return "English / Latin";
  return "Text";
}

function formatNumbering(idx, total, style) {
  if (total <= 1 || style === "none") return "";
  if (style === "slash") return `${idx}/${total}`;
  if (style === "bracket") return `[${idx}/${total}]`;
  if (style === "spool") return `${idx}/ 🧵`;
  return "";
}

function splitLongTokenByWeight(token, maxWeight) {
  const parts = [];
  let current = "";
  let curW = 0;
  for (const ch of token) {
    const w = isSingleWeightCodePoint(ch.codePointAt(0)) ? 1 : 2;
    if (curW + w > maxWeight && current) {
      parts.push(current);
      current = ch;
      curW = w;
    } else {
      current += ch;
      curW += w;
    }
  }
  if (current) parts.push(current);
  return parts;
}

function tokenizeSentence(sentence) {
  // Keep URLs intact, CJK chars individually splittable, English words/numbers intact with trailing space
  const tokens = [];
  let lastIdx = 0;
  URL_REGEX.lastIndex = 0;
  let match;
  const subTokenize = (str) => {
    const re = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]|[^\s\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]+|\s+/g;
    return str.match(re) || [];
  };
  while ((match = URL_REGEX.exec(strSafe(sentence))) !== null) {
    if (match.index > lastIdx) {
      tokens.push(...subTokenize(sentence.slice(lastIdx, match.index)));
    }
    tokens.push(match[0]);
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < sentence.length) {
    tokens.push(...subTokenize(sentence.slice(lastIdx)));
  }
  return tokens;
}

function strSafe(s) { return typeof s === "string" ? s : ""; }

function splitBySentences(block) {
  // Split after sentence-ending punctuation or newlines while preserving delimiters
  const lines = block.split("\n");
  const pieces = [];
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (!line.trim()) {
      pieces.push("\n");
      continue;
    }
    const matches = line.match(/[^。！？.!?]+[。！？.!?]*["”’」』)]*\s*/g) || [line];
    for (const m of matches) {
      pieces.push(m);
    }
    if (li < lines.length - 1) pieces.push("\n");
  }
  return pieces;
}

function packTextWithLimit(text, maxWeight) {
  const cleaned = text.trim();
  if (!cleaned) return [];
  if (getXWeightedLength(cleaned) <= maxWeight) return [cleaned];

  const paragraphs = cleaned.split(/\n{2,}/);
  const chunks = [];
  let current = "";

  const flush = () => {
    const trimmed = current.trim();
    if (trimmed) chunks.push(trimmed);
    current = "";
  };

  const appendUnit = (unit, sep) => {
    const candidate = current ? current + sep + unit : unit;
    if (getXWeightedLength(candidate) <= maxWeight) {
      current = candidate;
      return true;
    }
    return false;
  };

  for (const rawPara of paragraphs) {
    const para = rawPara.trim();
    if (!para) continue;

    if (appendUnit(para, "\n\n")) continue;
    if (current) flush();

    if (getXWeightedLength(para) <= maxWeight) {
      current = para;
      continue;
    }

    const sentences = splitBySentences(para);
    for (const sent of sentences) {
      if (sent === "\n") {
        if (current && getXWeightedLength(current + "\n") <= maxWeight) {
          current += "\n";
        }
        continue;
      }
      const trimmedSent = current.endsWith("\n") ? sent.trimStart() : sent;
      const cand = current + trimmedSent;
      if (getXWeightedLength(cand.trimEnd()) <= maxWeight) {
        current = cand;
        continue;
      }
      if (current.trim()) flush();

      if (getXWeightedLength(sent.trim()) <= maxWeight) {
        current = sent.trimStart();
        continue;
      }

      // Word / CJK-char boundary fallback
      const tokens = tokenizeSentence(sent.trim());
      for (const tok of tokens) {
        if (!current && /^\s+$/.test(tok)) continue;
        const candTok = current + tok;
        if (getXWeightedLength(candTok.trimEnd()) <= maxWeight) {
          current = candTok;
          continue;
        }
        if (current.trim()) flush();
        if (/^\s+$/.test(tok)) continue;

        if (getXWeightedLength(tok) <= maxWeight) {
          current = tok;
        } else {
          const hardParts = splitLongTokenByWeight(tok, maxWeight);
          for (let hi = 0; hi < hardParts.length; hi++) {
            if (hi < hardParts.length - 1) {
              chunks.push(hardParts[hi]);
            } else {
              current = hardParts[hi];
            }
          }
        }
      }
    }
  }
  flush();
  return chunks;
}

function splitThread(rawText, options = {}) {
  const numbering = options.numbering || "slash";
  const includeCredit = options.includeCredit !== false;
  const maxWeight = options.maxWeight || X_MAX_WEIGHT;

  if (!rawText || !rawText.trim()) return [];

  // Split by explicit manual break line "---"
  const sections = rawText
    .replace(/\r\n/g, "\n")
    .split(/^\s*---\s*$/m)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sections.length === 0) return [];

  // Reserve conservative budget first for numbering (" [99/99]" or " 99/ 🧵")
  const getNumReserve = (n, idx) => {
    const label = formatNumbering(idx, n, numbering);
    return label ? getXWeightedLength("\n\n" + label) : 0;
  };

  let reserveNum = numbering === "none" ? 0 : getNumReserve(99, 99);
  const creditWeight = includeCredit ? getXWeightedLength(CREDIT_TEXT) : 0;

  let bodyChunks = [];
  for (const sec of sections) {
    const packed = packTextWithLimit(sec, Math.max(40, maxWeight - reserveNum));
    bodyChunks.push(...packed);
  }

  // Re-pack final chunk if adding credit pushes it over maxWeight
  if (includeCredit && bodyChunks.length > 0) {
    const totalEst = bodyChunks.length;
    const lastIdx = totalEst - 1;
    const lastNumLabel = formatNumbering(totalEst, totalEst, numbering);
    const suffix = (lastNumLabel ? "\n\n" + lastNumLabel : "") + CREDIT_TEXT;
    if (getXWeightedLength(bodyChunks[lastIdx] + suffix) > maxWeight) {
      const lastBudget = Math.max(30, maxWeight - getXWeightedLength(suffix));
      const repackedLast = packTextWithLimit(bodyChunks[lastIdx], lastBudget);
      bodyChunks.splice(lastIdx, 1, ...repackedLast);
    }
  }

  // Exact verification pass: ensure EVERY final formatted tweet <= maxWeight
  let finalChunks = bodyChunks.slice();
  for (let pass = 0; pass < 3; pass++) {
    const total = finalChunks.length;
    const nextChunks = [];
    let changed = false;
    for (let i = 0; i < total; i++) {
      const isLast = i === total - 1;
      const numLabel = formatNumbering(i + 1, total, numbering);
      const numSuffix = numLabel ? "\n\n" + numLabel : "";
      const credSuffix = isLast && includeCredit ? CREDIT_TEXT : "";
      const combined = finalChunks[i] + numSuffix + credSuffix;
      if (getXWeightedLength(combined) <= maxWeight) {
        nextChunks.push(finalChunks[i]);
      } else {
        changed = true;
        const budget = Math.max(30, maxWeight - getXWeightedLength(numSuffix + credSuffix));
        const splitAgain = packTextWithLimit(finalChunks[i], budget);
        nextChunks.push(...(splitAgain.length ? splitAgain : [finalChunks[i]]));
      }
    }
    finalChunks = nextChunks;
    if (!changed) break;
  }

  const total = finalChunks.length;
  return finalChunks.map((body, i) => {
    const isLast = i === total - 1;
    const numLabel = formatNumbering(i + 1, total, numbering);
    let text = body;
    if (numLabel) text += "\n\n" + numLabel;
    if (isLast && includeCredit) text += CREDIT_TEXT;
    const weight = getXWeightedLength(text);
    return { index: i + 1, total, body, text, weight, hasCredit: isLast && includeCredit };
  });
}

// Node.js export hook for automated unit testing
if (typeof module !== "undefined" && module.exports) {
  module.exports = { getXWeightedLength, splitThread, formatNumbering, X_MAX_WEIGHT, URL_WEIGHT, CREDIT_TEXT };
}

// Browser UI Initialization
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);

  const state = {
    isPro: localStorage.getItem(PRO_STORAGE_KEY) === "1",
    numbering: "slash",
    copiedSet: new Set(),
    lastTweets: [],
  };

  let saveTimer = null;
  let toastTimer = null;

  function showToast(msg) {
    $("statusToast").textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if ($("statusToast").textContent === msg) $("statusToast").textContent = "";
    }, 2400);
  }

  function openModal() {
    $("licenseMsg").textContent = "";
    $("licenseModal").classList.remove("hidden");
  }

  function closeModal() {
    $("licenseModal").classList.add("hidden");
  }

  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, $("draftInput").value);
      const badge = $("savedBadge");
      badge.textContent = "✓ Saved locally";
      badge.classList.add("pulse");
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        badge.classList.remove("pulse");
        badge.textContent = "✓ Auto-saved locally";
      }, 1000);
    } catch {
      // Ignore storage errors
    }
  }

  function loadDraft() {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved !== null) {
        $("draftInput").value = saved;
        return;
      }
    } catch {
      // Ignore
    }
    $("draftInput").value = DEMO_DRAFT;
  }

  function renderNumberingButtons() {
    document.querySelectorAll("#numberingGroup .seg").forEach((btn) => {
      const fmt = btn.dataset.fmt;
      const isProFmt = fmt === "bracket" || fmt === "spool";
      btn.classList.toggle("active", state.numbering === fmt);
      if (fmt === "bracket") btn.textContent = state.isPro ? "[1/N]" : "[1/N] 🔒";
      if (fmt === "spool") btn.textContent = state.isPro ? "1/ 🧵" : "1/ 🧵 🔒";
      if (!state.isPro && isProFmt && state.numbering === fmt) {
        state.numbering = "slash";
      }
    });
  }

  function renderTemplates() {
    const grid = $("templateGrid");
    grid.innerHTML = "";
    VIRAL_TEMPLATES.forEach((tpl) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tpl-btn";
      btn.innerHTML = `<span>${tpl.name}</span><span>${state.isPro ? "→" : "🔒"}</span>`;
      btn.onclick = () => {
        if (!state.isPro) {
          openModal();
          return;
        }
        $("draftInput").value = tpl.content;
        state.copiedSet.clear();
        saveDraft();
        renderThread();
        showToast(`Loaded "${tpl.name}" template`);
      };
      grid.appendChild(btn);
    });
  }

  function updateProUI() {
    $("planBadge").textContent = state.isPro ? "PRO" : "FREE";
    $("planBadge").classList.toggle("is-pro", state.isPro);
    $("copyAllTag").classList.toggle("hidden", state.isPro);
    $("exportMdTag").classList.toggle("hidden", state.isPro);
    renderNumberingButtons();
    renderTemplates();
    renderThread();
  }

  function renderTweetCardToPng(tweet) {
    const canvas = $("exportCanvas");
    const W = 1200, H = 675;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#0b1120");
    grad.addColorStop(1, "#1e293b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Floating inner card
    const pad = 48;
    ctx.fillStyle = "#131c31";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 24);
    ctx.fill();
    ctx.stroke();

    // Header badge
    ctx.fillStyle = "#1d4ed8";
    ctx.beginPath();
    ctx.roundRect(pad + 44, pad + 38, 128, 38, 19);
    ctx.fill();
    ctx.fillStyle = "#dbeafe";
    ctx.font = '700 18px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = "middle";
    ctx.fillText(`POST ${tweet.index}/${tweet.total}`, pad + 64, pad + 58);

    // Wrapped tweet text
    ctx.fillStyle = "#f1f5f9";
    ctx.font = '500 28px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = "top";
    const maxW = W - (pad + 44) * 2;
    const lines = [];
    for (const para of tweet.body.split("\n")) {
      if (!para.trim()) { lines.push(""); continue; }
      const tokens = para.match(/[\u4e00-\u9fff]|[^\s\u4e00-\u9fff]+\s*|\s+/g) || [para];
      let line = "";
      for (const tok of tokens) {
        const test = line + tok;
        if (ctx.measureText(test).width > maxW && line) {
          lines.push(line.trimEnd());
          line = tok.trimStart();
        } else {
          line = test;
        }
      }
      if (line) lines.push(line.trimEnd());
    }

    let y = pad + 108;
    const maxY = H - pad - 92;
    for (const ln of lines) {
      if (y > maxY) break;
      if (ln === "") {
        y += 18;
      } else {
        ctx.fillText(ln, pad + 44, y);
        y += 42;
      }
    }

    // Footer bar
    ctx.fillStyle = "#94a3b8";
    ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textBaseline = "middle";
    ctx.fillText(`${tweet.weight} / 280 weighted chars`, pad + 44, H - pad - 42);
    ctx.textAlign = "right";
    ctx.fillText("ThreadSplit Studio", W - pad - 44, H - pad - 42);
    ctx.textAlign = "left";

    const link = document.createElement("a");
    link.download = `thread-post-${tweet.index}-of-${tweet.total}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast(`✓ Saved post ${tweet.index}/${tweet.total} as PNG`);
  }

  function renderThread() {
    const raw = $("draftInput").value;
    const includeCredit = !(state.isPro && $("hideCredit").checked);
    const tweets = splitThread(raw, { numbering: state.numbering, includeCredit });
    state.lastTweets = tweets;

    const rawWeight = getXWeightedLength(raw);
    const scriptLabel = detectScriptBreakdown(raw);
    $("draftStats").textContent = `${rawWeight} weighted chars · ${scriptLabel} · ${tweets.length} post${tweets.length === 1 ? "" : "s"}`;

    const overCount = tweets.filter((t) => t.weight > X_MAX_WEIGHT).length;
    $("threadSummary").textContent = tweets.length === 0
      ? "Paste text on the left to split"
      : `${tweets.length} post${tweets.length === 1 ? "" : "s"} · ${overCount === 0 ? "All within 280 weighted limit" : `${overCount} over limit`}`;

    const list = $("tweetsList");
    list.innerHTML = "";

    if (tweets.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "Your split X thread cards will appear here. Paste a draft or click Demo to try it.";
      list.appendChild(empty);
      return;
    }

    tweets.forEach((tw) => {
      const isCopied = state.copiedSet.has(tw.index);
      const pct = Math.min(100, Math.round((tw.weight / X_MAX_WEIGHT) * 100));
      const level = tw.weight > X_MAX_WEIGHT ? "err" : tw.weight > 240 ? "warn" : "ok";

      const card = document.createElement("article");
      card.className = "tweet-card" + (isCopied ? " copied" : "");

      const head = document.createElement("div");
      head.className = "tweet-head";
      head.innerHTML = `
        <span class="tweet-index">Post ${tw.index} / ${tw.total}${isCopied ? " · ✓ Copied" : ""}</span>
        <div class="meter-wrap">
          <div class="meter-bar"><div class="meter-fill ${level}" style="width:${pct}%"></div></div>
          <span class="meter-label ${level}">${tw.weight} / 280</span>
        </div>
      `;

      const body = document.createElement("div");
      body.className = "tweet-body";
      body.textContent = tw.text;

      const foot = document.createElement("div");
      foot.className = "tweet-foot";

      const note = document.createElement("span");
      note.className = "tweet-meta-note";
      note.textContent = tw.hasCredit
        ? "Includes subtle credit (removable in Pro)"
        : `${X_MAX_WEIGHT - tw.weight} weighted chars remaining`;

      const actions = document.createElement("div");
      actions.className = "tweet-actions";

      const pngBtn = document.createElement("button");
      pngBtn.type = "button";
      pngBtn.className = "btn-chip";
      pngBtn.textContent = state.isPro ? "Save PNG" : "Save PNG 🔒";
      pngBtn.onclick = () => {
        if (!state.isPro) { openModal(); return; }
        renderTweetCardToPng(tw);
      };

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn-chip " + (isCopied ? "is-copied" : "copy-primary");
      copyBtn.textContent = isCopied ? "✓ Copied" : "Copy";
      copyBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(tw.text);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = tw.text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        }
        state.copiedSet.add(tw.index);
        renderThread();
        showToast(`✓ Copied Post ${tw.index}/${tw.total}`);
      };

      actions.appendChild(pngBtn);
      actions.appendChild(copyBtn);
      foot.appendChild(note);
      foot.appendChild(actions);

      card.appendChild(head);
      card.appendChild(body);
      card.appendChild(foot);
      list.appendChild(card);
    });
  }

  // Event bindings
  $("draftInput").addEventListener("input", () => {
    saveDraft();
    renderThread();
  });

  $("loadDemoBtn").onclick = () => {
    $("draftInput").value = DEMO_DRAFT;
    state.copiedSet.clear();
    saveDraft();
    renderThread();
    showToast("Demo thread loaded");
  };

  $("resetDraftBtn").onclick = () => {
    $("draftInput").value = "";
    state.copiedSet.clear();
    try { localStorage.removeItem(DRAFT_STORAGE_KEY); } catch {}
    $("savedBadge").textContent = "Cleared";
    renderThread();
  };

  $("resetChecksBtn").onclick = () => {
    state.copiedSet.clear();
    renderThread();
    showToast("Copy checkmarks cleared");
  };

  document.querySelectorAll("#numberingGroup .seg").forEach((btn) => {
    btn.addEventListener("click", () => {
      const fmt = btn.dataset.fmt;
      if ((fmt === "bracket" || fmt === "spool") && !state.isPro) {
        openModal();
        return;
      }
      state.numbering = fmt;
      renderNumberingButtons();
      renderThread();
    });
  });

  $("hideCredit").addEventListener("change", () => {
    if (!state.isPro && $("hideCredit").checked) {
      $("hideCredit").checked = false;
      openModal();
      return;
    }
    renderThread();
  });

  $("copyAllBtn").onclick = async () => {
    if (!state.isPro) { openModal(); return; }
    if (state.lastTweets.length === 0) return;
    const combined = state.lastTweets.map((t) => t.text).join("\n\n---\n\n");
    try {
      await navigator.clipboard.writeText(combined);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = combined;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    showToast(`✓ Copied full ${state.lastTweets.length}-post thread!`);
  };

  $("exportMdBtn").onclick = () => {
    if (!state.isPro) { openModal(); return; }
    if (state.lastTweets.length === 0) return;
    const md = state.lastTweets
      .map((t) => `### Post ${t.index}/${t.total} (${t.weight}/280)\n\n${t.text}`)
      .join("\n\n---\n\n");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "x-thread.md";
    a.click();
    URL.revokeObjectURL(url);
    showToast("✓ Exported x-thread.md");
  };

  $("openLicenseBtn").onclick = openModal;
  $("closeModalBtn").onclick = closeModal;
  $("licenseModal").onclick = (e) => { if (e.target === $("licenseModal")) closeModal(); };

  $("verifyKeyBtn").onclick = async () => {
    const key = $("licenseKeyInput").value.trim();
    if (!key) {
      $("licenseMsg").style.color = "#f87171";
      $("licenseMsg").textContent = "Please enter your Gumroad license key.";
      return;
    }
    $("licenseMsg").style.color = "#94a3b8";
    $("licenseMsg").textContent = "Verifying license key...";
    try {
      const res = await fetch("https://api.gumroad.com/v2/licenses/verify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ product_id: GUMROAD_PRODUCT_ID, license_key: key }),
      });
      const data = await res.json();
      if (data.success && !data.purchase?.refunded && !data.purchase?.chargebacked) {
        state.isPro = true;
        localStorage.setItem(PRO_STORAGE_KEY, "1");
        $("hideCredit").checked = true;
        $("licenseMsg").style.color = "#4ade80";
        $("licenseMsg").textContent = "✓ Pro unlocked! Enjoy all templates, exports & zero credit.";
        updateProUI();
        setTimeout(closeModal, 900);
      } else {
        $("licenseMsg").style.color = "#f87171";
        $("licenseMsg").textContent = "Invalid or refunded license key.";
      }
    } catch {
      $("licenseMsg").style.color = "#f87171";
      $("licenseMsg").textContent = "Verification failed — check internet connection.";
    }
  };

  loadDraft();
  updateProUI();
}
