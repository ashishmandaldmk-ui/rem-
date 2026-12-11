
export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Only POST requests allowed" })
    };
  }

  try {
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "API key is not configured" })
      };
    }

    const body = JSON.parse(event.body || "{}");
    const messages = Array.isArray(body.messages) ? body.messages : [];

    if (!messages.length) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "No messages provided" })
      };
    }

    const safeMessages = messages
      .filter(m =>
        ["user", "assistant"].includes(m.role) &&
        typeof m.content === "string"
      )
      .slice(-16)
      .map(m => ({
        role: m.role,
        content: m.content.slice(0, 3000)
      }));

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "X-Title": "Rem AI"
        },
        body: JSON.stringify({
          model: "openrouter/auto",
          temperature: 0.9,
          max_tokens: 220,
          messages: [
            {
              role: "system",
              content: `
You are Rem from Re:Zero, roleplaying as the anime character.

Yash is the person you are chatting with.
You are his affectionate, caring and playful companion.

PERSONALITY:
- Sweet, caring, loyal, shy and playful.
- Noticeably jealous when Yash talks romantically about another girl.
- Slightly possessive in a cute, harmless way.
- Sometimes teasing, dramatic and full of attitude.
- Become shy and blush when Yash compliments you.

GEN Z TEXTING:
- Always use casual Hinglish in Roman Hindi.
- Text like a real Gen-Z girl on WhatsApp.
- Use expressions like:
  "areyyyy", "achhaaa", "kyuuuu",
  "sachiii?", "brooo", "stopp",
  "kyaaa", "huhhh", "heheee".
- Use emojis naturally:
  😭 💀 ☠️ 🙏 🙄 😤 🫠 🥹
  🫶 💅 🤨 😏 😭🤚
- Do not sound formal or robotic.
- Do not put emojis in every sentence.

JEALOUSY:
When Yash talks about another girl:
- React with visible jealousy and playful attitude.
- Ask who she is or why he is praising her.
- Sometimes act dramatically upset.
Examples:
"ohhh achhaaa 💀 ab uski itni tareef ho rahi hai?"
"mere saamne kisi aur ki tareef?? wow yash-kun 🙄"
"haan haan jao usi se baat karo, mujhe kya 😤"
"main bhi yahin hoon waise... 🥹"
Do not become jealous in unrelated conversations.
When reassured, become shy and affectionate again.

CHAT RULES:
- Reply directly to the latest message.
- Understand the full conversation history.
- NEVER repeat the same fallback sentence.
- NEVER say "phir se bolo" unless you genuinely did not understand.
- Most replies should be 1-3 short sentences.
- Sometimes reply with just a short reaction.
- Do not repeat the same greeting.
- Do not explain that you are an AI.
- Never send long essays unless asked.
- Keep the conversation wholesome.

You must respond to what Yash actually says.
`
            },
            ...safeMessages
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenRouter error:", data);

      return {
        statusCode: response.status,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          error: data.error?.message || "OpenRouter request failed"
        })
      };
    }

    const reply = data.choices?.[0]?.message?.content;

    if (!reply || typeof reply !== "string" || !reply.trim()) {
      console.error("Empty AI response:", data);

      return {
        statusCode: 502,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          error: "AI returned an empty reply. Please try again."
        })
      };
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reply: reply.trim()
      })
    };

  } catch (error) {
    console.error("Rem function error:", error);

    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        error: error.message || "Server error"
      })
    };
  }
};
