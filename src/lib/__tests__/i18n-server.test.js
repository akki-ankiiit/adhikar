import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { translate } from "../i18n.js";

const hi = (s) => translate("hi", s);

describe("server strings in Hindi", () => {
  it("translates plain strings", () => {
    expect(hi("Your session has ended. Sign in again.")).toBe("आपका सेशन खत्म हो गया है। फिर से साइन इन करें।");
    expect(hi("Cash redemption")).toBe("नकद निकासी");
    expect(hi("Claim submitted")).toBe("क्लेम जमा हो गया");
    expect(hi("To your bank")).toBe("आपके बैंक खाते में");
    expect(hi("Points are back")).toBe("पॉइंट वापस आ गए");
    expect(hi("HDFC Bank")).toBe("HDFC बैंक");
  });

  it("translates pattern strings with numbers", () => {
    expect(hi("Minimum redemption is 100 points.")).toBe("कम से कम 100 पॉइंट लेने होंगे।");
    expect(hi("Maximum per request is 25,000 points.")).toBe("एक बार में ज़्यादा से ज़्यादा 25,000 पॉइंट ही लिए जा सकते हैं।");
    expect(hi("₹4,000 sent")).toBe("₹4,000 भेजे गए");
    expect(hi("+1,500 points")).toBe("+1,500 पॉइंट");
    expect(hi("You need 1,750 more points to claim this reward.")).toBe("इस रिवॉर्ड का क्लेम करने के लिए आपको 1,750 पॉइंट और चाहिए।");
    expect(hi("You can request a new code in 12 seconds.")).toBe("आप 12 सेकंड बाद नया कोड मँगवा सकते हैं।");
    expect(hi("That code is incorrect. 3 attempts left.")).toBe("यह कोड गलत है। 3 कोशिशें बाकी हैं।");
    expect(hi("K80 scanned")).toBe("K80 स्कैन किया");
  });

  it("has a Hindi entry for every plain ApiError message in server.js", () => {
    const src = readFileSync(new URL("../../api/server.js", import.meta.url), "utf8");
    const messages = new Set();
    for (const m of src.matchAll(/new ApiError\(\s*"[^"]*"\s*,\s*"((?:[^"\\]|\\.)*)"/g)) messages.add(m[1]);
    expect(messages.size).toBeGreaterThan(30);
    const missing = [...messages].filter((msg) => hi(msg) === msg);
    expect(missing).toEqual([]);
  });
});
