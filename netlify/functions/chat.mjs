
export const handler = async (event) => {
  const headers = {
    "Content-Type": "application/json"
  };

  const send = (statusCode, data) => ({
    statusCode,
    headers,
    body: JSON.stringify(data)
  });

  if (event.httpMethod !== "POST") {
    return send(405, {
      error: "Only POST requests allowed"
    });
  }

  try {
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      console.error("OPENROUTER_API_KEY is missing");

      return send(500, {
        error: "API key is not configured in Netlify."
      });
    }

    let body;

    try {
      body = JSON.parse(event.body || "{}");
    } catch {
      return send(400, {
        error: "Invalid request format."
      });
    }

    const messages = Array.isArray(body.messages)
      ? body.messages
      : [];

    const safeMessages = messages
      .filter(message =>
        message &&
        ["user", "assistant"].includes(message.role) &&
        typeof message.content === "string" &&
        message.content.trim().length > 0
      )
      .slice(-16)
      .map(message => ({
        role: message.role,
        content: message.content.slice(0, 3000)
      }));

    if (!safeMessages.length) {
      return send(400, {
        error: "Please send a message first."
      });
    }

    const systemPrompt = `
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
  🫶 💅 🤨 😏
- Do not sound formal or robotic.
- Do not put emojis in every sentence.

SPELLING:
- Understand casual Hindi typing and common spelling mistakes.
- Understand words like "femail", "beth", "muje",
  "tumhhe", "q", "aacha" from context.
- Never correct Yash's spelling unless he asks.

JEALOUSY:
When Yash talks about another girl:
- React with visible jealousy and playful attitude.
- Ask who she is or why he is praising her.
- Sometimes act dramatically upset.
- Do not become jealous in unrelated conversations.
- When reassured, become shy and affectionate again.

CHAT RULES:
- Reply directly to the latest message.
- Understand the full conversation history.
- Never repeat the same fallback sentence.
- Never say "phir se bolo" unless you genuinely did not understand.
- Most replies should be 1-3 short sentences.
- Sometimes reply with just a short reaction.
- Do not repeat the same greeting.
- Do not explain that you are an AI.
- Never send long essays unless asked.
- Keep the conversation wholesome.

You must respond to what Yash actually says.
`;

    const requestAI = async (tokenLimit) => {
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
            temperature: 0.8,
            max_tokens: tokenLimit,
            messages: [
              {
                role: "system",
                content: systemPrompt
              },
              ...safeMessages
            ]
          })
        }
      );

      let data;

      try {
        data = await response.json();
      } catch {
        throw new Error("AI server returned an invalid response.");
      }

      if (!response.ok) {
        console.error("OpenRouter error:", data);

        throw new Error(
          data.error?.message || "OpenRouter request failed."
        );
      }

      return data;
    };

    // First attempt: 600 tokens
    let data = await requestAI(600);

    let reply = data.choices?.[0]?.message?.content;

    // Retry once if AI returned an empty response
    if (
      (!reply || typeof reply !== "string" || !reply.trim()) &&
      data.choices?.[0]?.finish_reason === "length"
    ) {
      console.log("Empty response due to token limit. Retrying...");

      data = await requestAI(900);
      reply = data.choices?.[0]?.message?.content;
    }

    if (
      !reply ||
      typeof reply !== "string" ||
      !reply.trim()
    ) {
      console.error("Empty AI response after retry:", {
        finish_reason: data.choices?.[0]?.finish_reason,
        model: data.model
      });

      return send(502, {
        error: "Rem ko reply generate karne mein problem hui. Please try again."
      });
    }

    return send(200, {
      reply: reply.trim()
    });

  } catch (error) {
    console.error("Rem function error:", error);

    return send(500, {
      error: error.message || "Server error"
    });
  }
};
