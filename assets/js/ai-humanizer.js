(() => {
  "use strict";

  const input = document.getElementById("humanizer-input");
  const output = document.getElementById("humanizer-output");
  if (!input || !output) return;

  const tone = document.getElementById("tone-select");
  const strength = document.getElementById("strength-select");
  const inputCount = document.getElementById("input-count");
  const outputCount = document.getElementById("output-count");
  const warning = document.getElementById("limit-warning");
  const status = document.getElementById("action-status");
  const inputScore = document.getElementById("input-score");
  const outputScore = document.getElementById("output-score");
  const inputScoreLabel = document.getElementById("input-score-label");
  const outputScoreLabel = document.getElementById("output-score-label");
  const meter = document.querySelector(".ah-meter-card");
  const metricsElement = document.getElementById("metric-breakdown");
  let variation = 0;

  const phraseMap = [
    [/\bin today's fast-paced world\b/gi, "today"],
    [/\bit is important to note that\b/gi, "notably,"],
    [/\bit is important to note\b/gi, "notably,"],
    [/\bunlock the power of\b/gi, "use"],
    [/\bdelve into\b/gi, "explore"],
    [/\bfurthermore\b/gi, "also"],
    [/\bmoreover\b/gi, "also"],
    [/\bin conclusion\b/gi, "to sum up"],
    [/\butilize\b/gi, "use"],
    [/\bleverage\b/gi, "use"],
    [/\btapestry\b/gi, "mix"],
    [/\bseamless\b/gi, "smooth"],
    [/\bpivotal\b/gi, "key"],
    [/\bparamount\b/gi, "essential"],
    [/\bfoster\b/gi, "encourage"],
    [/\bin the realm of\b/gi, "in"],
    [/\bthe realm of\b/gi, "the world of"],
    [/\bin the landscape of\b/gi, "in"],
    [/\blandscape\b/gi, "field"],
    [/\bcomprehensive\b/gi, "thorough"],
    [/\binnovative\b/gi, "new"],
    [/\brobust\b/gi, "strong"],
    [/\bimpactful\b/gi, "useful"],
    [/\bthus\b/gi, "so"],
    [/\bAdditionally\b/g, "Also"],
    [/\badditionally\b/g, "also"]
  ];
  const metricNames = ["Burstiness (Sentence Variety)", "Cliché & Buzzword Reduction", "Contractions & Flow", "Readability Score"];
  const sampleText = "In today's fast-paced world, it is important to note that organizations must leverage innovative solutions to foster growth. Furthermore, a comprehensive strategy can unlock the power of new technology and create a seamless experience. In conclusion, these pivotal changes are paramount to success.";

  function countWords(text) {
    return (text.trim().match(/\S+/g) || []).length;
  }

  function getMetrics(text) {
    const words = countWords(text);
    if (!words) return [0, 0, 0, 0];
    const sentences = (text.match(/[.!?]+(?=\s|$)/g) || []).length || (words ? 1 : 0);
    const sentenceLengths = text.split(/[.!?]+/).map((part) => countWords(part)).filter(Boolean);
    const mean = sentenceLengths.reduce((sum, length) => sum + length, 0) / (sentenceLengths.length || 1);
    const variance = sentenceLengths.reduce((sum, length) => sum + Math.pow(length - mean, 2), 0) / (sentenceLengths.length || 1);
    const burstiness = Math.min(100, Math.round(Math.sqrt(variance) * 13 + (sentenceLengths.length > 1 ? 35 : 18)));
    const cliches = (text.match(/\b(delv[ei]|leverage|utilize|furthermore|moreover|seamless|tapestry|paramount|pivotal|robust|comprehensive|in conclusion|it is important to note|unlock the power of|in today's fast-paced world)\b/gi) || []).length;
    const buzzwordScore = Math.max(0, 100 - Math.round((cliches / Math.max(1, words)) * 600));
    const contractions = (text.match(/\b(?:don't|doesn't|didn't|can't|cannot|won't|wouldn't|shouldn't|it's|that's|there's|they're|we're|you're|i'm|you'll|we'll|they'll)\b/gi) || []).length;
    const flow = Math.min(100, 38 + Math.round((contractions / Math.max(1, words)) * 1300) + (sentences > 1 ? 12 : 0));
    const avgSentenceLength = words / Math.max(1, sentences);
    const readability = Math.max(20, Math.min(100, Math.round(100 - Math.abs(avgSentenceLength - 16) * 2.7)));
    return [burstiness, buzzwordScore, flow, readability];
  }

  function scoreText(text) {
    if (!text.trim()) return null;
    const [burstiness, cliché, flow, readability] = getMetrics(text);
    return Math.max(3, Math.min(97, Math.round(100 - (burstiness * .25 + cliché * .3 + flow * .2 + readability * .25))));
  }

  function scoreLabel(score) {
    if (score === null) return "Add text to estimate";
    if (score >= 61) return "Likely AI-like";
    if (score >= 36) return "Mixed writing signals";
    return "Natural & Human-like";
  }

  function renderMetrics() {
    const before = getMetrics(input.value);
    const after = getMetrics(output.value || input.value);
    metricsElement.innerHTML = metricNames.map((name, index) => {
      const inputValue = before[index];
      const outputValue = after[index];
      return `<div class="ah-metric"><span class="ah-metric-name">${name}</span><div class="ah-metric-bars" aria-label="Input ${inputValue}%, output ${outputValue}%"><div class="ah-metric-track"><div class="ah-metric-fill" style="width:${inputValue}%"></div></div><div class="ah-metric-track"><div class="ah-metric-fill ah-metric-fill-output" style="width:${outputValue}%"></div></div></div><span class="ah-metric-value">${outputValue}%</span></div>`;
    }).join("");
    const beforeScore = scoreText(input.value);
    const afterScore = output.value ? scoreText(output.value) : null;
    inputScore.innerHTML = beforeScore === null ? "—<small>%</small>" : `${beforeScore}<small>%</small>`;
    outputScore.innerHTML = afterScore === null ? "—<small>%</small>" : `${afterScore}<small>%</small>`;
    inputScoreLabel.textContent = scoreLabel(beforeScore);
    outputScoreLabel.textContent = output.value ? scoreLabel(afterScore) : "Humanize text to compare";
    meter.dataset.scoreBand = beforeScore === null ? "empty" : beforeScore >= 61 ? "high" : beforeScore >= 36 ? "medium" : "low";
    document.querySelector(".ah-score-output").dataset.scoreBand = afterScore === null ? "empty" : afterScore >= 61 ? "high" : afterScore >= 36 ? "medium" : "low";
  }

  function updateCounts() {
    const chars = input.value.length;
    inputCount.textContent = `${chars.toLocaleString()} / 2,000 characters`;
    inputCount.classList.toggle("is-warning", chars > 1800 && chars < 2000);
    inputCount.classList.toggle("is-limit", chars >= 2000);
    warning.textContent = chars >= 2000 ? "Character limit reached" : "";
    outputCount.textContent = `${countWords(output.value).toLocaleString()} words · ${output.value.length.toLocaleString()} characters`;
    renderMetrics();
  }

  function replacePhrases(text, level) {
    const preserveSentenceCase = (match, replacement) => match[0] === match[0].toUpperCase()
      ? `${replacement[0].toUpperCase()}${replacement.slice(1)}`
      : replacement;
    if (level === "light") return text.replace(/\b(?:furthermore|moreover|utilize|leverage|seamless|pivotal|paramount)\b/gi, (word) => {
      const replacement = ({
        furthermore: "also", moreover: "also", utilize: "use", leverage: "use", seamless: "smooth", pivotal: "key", paramount: "essential"
      })[word.toLowerCase()] || word;
      return preserveSentenceCase(word, replacement);
    });
    return phraseMap.reduce((result, [pattern, replacement]) => result.replace(pattern, (match) => preserveSentenceCase(match, replacement)), text);
  }

  function makeContractions(text, selectedTone) {
    if (selectedTone === "professional") return text;
    const replacements = [
      [/\bdo not\b/gi, "don't"], [/\bdoes not\b/gi, "doesn't"], [/\bdid not\b/gi, "didn't"],
      [/\bit is\b/gi, "it's"], [/\bthat is\b/gi, "that's"], [/\bthere is\b/gi, "there's"],
      [/\byou will\b/gi, "you'll"], [/\bwe will\b/gi, "we'll"], [/\bthey will\b/gi, "they'll"],
      [/\bcannot\b/gi, "can't"], [/\bwill not\b/gi, "won't"], [/\bwould not\b/gi, "wouldn't"]
    ];
    let result = text;
    replacements.forEach(([pattern, replacement]) => {
      result = result.replace(pattern, (match) => match[0] === match[0].toUpperCase()
        ? `${replacement[0].toUpperCase()}${replacement.slice(1)}`
        : replacement);
    });
    if (selectedTone === "casual") {
      result = result.replace(/\bI am\b/g, "I'm").replace(/\bwe are\b/gi, "we're").replace(/\byou are\b/gi, "you're");
    }
    return result;
  }

  function varyRhythm(text, level, run) {
    if (level === "light") return text;
    return text.split("\n").map((line) => {
      if (!line.trim() || /^\s*(?:[-*•]|\d+[.)])\s/.test(line)) return line;
      const parts = line.match(/[^.!?]+[.!?]+(?:["')\]]*)|[^.!?]+$/g) || [line];
      const adjusted = [];
      parts.forEach((part) => {
        const words = countWords(part);
        const split = part.match(/^(\s*)([^;:]+)[;:]\s+(.+[.!?]["')\]]*)$/);
        const clause = part.match(/^(\s*)(.+?),\s+(and|but|so|yet)\s+(.+[.!?]["')\]]*)$/i);
        const sentenceLimit = level === "deep" ? 22 : 30;
        if (words > sentenceLimit && clause && countWords(clause[2]) > 5) {
          adjusted.push(`${clause[1]}${clause[2].trim()}.`);
          adjusted.push(` ${clause[3][0].toUpperCase()}${clause[3].slice(1)} ${clause[4]}`);
        } else if (words > sentenceLimit && split) {
          adjusted.push(`${split[1]}${split[2].trim()}.`);
          adjusted.push(` ${split[3].charAt(0).toUpperCase()}${split[3].slice(1)}`);
        } else {
          adjusted.push(part);
        }
      });
      if (run % 2 === 1 && adjusted.length > 1) {
        for (let index = 0; index < adjusted.length - 1; index += 1) {
          const current = adjusted[index];
          const next = adjusted[index + 1];
          const firstWords = (sentence) => sentence.trim().replace(/[.!?]["')\]]*$/, "").split(/\s+/).slice(0, 2).join(" ").toLowerCase();
          if (countWords(current) <= 6 && countWords(next) <= 6 && firstWords(current) === firstWords(next) && !/[?!]["')\]]*$/.test(current) && /^[A-Z]/.test(next.trim())) {
            adjusted[index] = `${current.replace(/[.]["')\]]*$/, "")}, and`;
            adjusted[index + 1] = next.replace(/^\s*[A-Z]/, (letter) => letter.toLowerCase());
            index += 1;
          }
        }
      }
      return adjusted.join("");
    }).join("\n");
  }

  function humanize(run) {
    if (!input.value.trim()) {
      status.textContent = "Paste some text first.";
      input.focus();
      return;
    }
    let result = replacePhrases(input.value, strength.value);
    result = makeContractions(result, tone.value);
    result = varyRhythm(result, strength.value, run);
    if (tone.value === "concise") result = result.replace(/[ \t]+/g, " ").replace(/([.!?])\s+/g, "$1 ");
    output.value = result;
    status.textContent = "";
    updateCounts();
  }

  input.addEventListener("input", updateCounts);
  output.addEventListener("input", updateCounts);
  document.getElementById("humanize-button").addEventListener("click", () => { variation = 0; humanize(variation); });
  document.getElementById("rerun-button").addEventListener("click", () => {
    if (!input.value.trim()) {
      status.textContent = "Paste some text first.";
      input.focus();
      return;
    }
    variation += 1;
    humanize(variation);
    status.textContent = `Variation ${variation + 1} ready.`;
  });
  document.getElementById("sample-button").addEventListener("click", () => {
    input.value = sampleText.slice(0, 2000);
    status.textContent = "";
    updateCounts();
    input.focus();
  });
  document.getElementById("clear-button").addEventListener("click", () => {
    input.value = "";
    output.value = "";
    status.textContent = "";
    updateCounts();
    input.focus();
  });
  document.getElementById("paste-button").addEventListener("click", async () => {
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      status.textContent = "Clipboard access isn’t available here. Paste with Ctrl+V or ⌘V.";
      return;
    }
    try {
      const pasted = await navigator.clipboard.readText();
      input.value = pasted.slice(0, 2000);
      status.textContent = pasted.length > 2000 ? "Only the first 2,000 characters were pasted." : "";
      updateCounts();
      input.focus();
    } catch (error) {
      status.textContent = "Couldn’t read the clipboard. Paste with Ctrl+V or ⌘V instead.";
    }
  });
  document.getElementById("copy-button").addEventListener("click", async () => {
    if (!output.value) {
      status.textContent = "Humanize some text first.";
      return;
    }
    try {
      await navigator.clipboard.writeText(output.value);
      status.textContent = "Copied!";
      window.setTimeout(() => { if (status.textContent === "Copied!") status.textContent = ""; }, 1600);
    } catch (error) {
      output.focus();
      output.select();
      status.textContent = "Select the text and copy it with Ctrl+C or ⌘C.";
    }
  });
  document.getElementById("download-button").addEventListener("click", () => {
    if (!output.value) {
      status.textContent = "Humanize some text first.";
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([output.value], { type: "text/plain;charset=utf-8" }));
    link.download = "humanized-text.txt";
    link.click();
    URL.revokeObjectURL(link.href);
  });
  updateCounts();
})();
