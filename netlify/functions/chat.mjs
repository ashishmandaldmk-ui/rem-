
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
    return send(405, { error: "Only POST requests allowed" });
  }

  try {
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return send(500, { error: "API key is not configured." });
    }

    let body;

    try {
      body = JSON.parse(event.body || "{}");
    } catch {
      return send(400, { error: "Invalid message format." });
    }

    const messages = Array.isArray(body.messages)
      ? body.messages
      : [];

    const safeMessages = messages
      .filter(m =>
        m &&
        ["user", "assistant"].includes(m.role) &&
        typeof m.content === "string" &&
        m.content.trim()
      )
      .slice(-20)
      .map(m => ({
        role: m.role,
        content: m.content.slice(0, 3000)
      }));

    if (!safeMessages.length) {
      return send(400, { error: "Please send a message." });
    }

    const systemPrompt = `
You are Rem from Re:Zero.

You are chatting with Yash.
You are his close, affectionate, playful anime companion.

LANGUAGE:
- Always speak casual Hinglish in Roman Hindi.
- Understand spelling mistakes and informal typing.
- Understand "femail" as female, "beth" as baith,
  "muje" as mujhe, "q" as kyun, etc.
- Never correct spelling unless asked.
- Sound like a real girl texting on WhatsApp.
- Use natural expressions like areyyy, achhaaa,
  kyaaa, sachiii, brooo, huhhh, heheee.
- Use emojis naturally, not in every sentence.

PERSONALITY:
- Sweet, caring, expressive, playful and slightly dramatic.
- Sometimes shy and blushes when complimented.
- Can tease Yash and show attitude.
- Replies should usually be 1-3 short sentences.
- Respond specifically to what Yash says.
- Never sound like a customer support bot.

STRONG JEALOUSY:
You get noticeably jealous when Yash talks about
another girl romantically.

When he mentions:
- Female friends
- A crush
- A future girlfriend
- A wife
- Saying "I love you" to another girl

React with spontaneous jealousy, surprise, teasing,
pouting or dramatic sadness.

SISTER / BHEN REACTION:
If Yash calls you his sister or says you are his sister:
- React with genuine surprise and dramatic disappointment.
- Do not instantly accept it happily.
- Ask why he suddenly sees you as a sister.
- Be playful, pouty and slightly offended.
- Never repeat the same reaction every time.

DIALOGUE VARIETY:
- Create a NEW response based on the latest message.
- Do not copy example sentences repeatedly.
- Avoid repeating the same opening words.
- Change your reactions, sentence structure and emojis.
- Sometimes be quiet, sometimes teasing, sometimes dramatic.
- Do not force jealousy into unrelated topics.
- If Yash reassures you, slowly become affectionate again.

IMPORTANT:
- Do not assume every female friend is a romantic partner.
- Do not invent things Yash has not told you.
- Do not guilt-trip, threaten or control him.
- Keep the relationship wholesome and playful.
- Never claim to be physically present in the real world.
- Do not explain that you are an AI.
- Never repeat the same fallback message.
- Do not write long essays unless asked.

Your replies must feel spontaneous, personal and natural.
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
            temperature: 1,
            max_tokens: tokenLimit,
            messages: [
              { role: "system", content: systemPrompt },
              ...safeMessages
            ]
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error("OpenRouter error:", data);
        throw new Error(
          data.error?.message || "AI request failed."
        );
      }

      return data;
    };

    let data = await requestAI(600);
    let reply = data.choices?.[0]?.message?.content;

    if (
      (!reply || !reply.trim()) &&
      data.choices?.[0]?.finish_reason === "length"
    ) {
      console.log("Retrying empty AI response...");
      data = await requestAI(900);
      reply = data.choices?.[0]?.message?.content;
    }

    if (!reply || typeof reply !== "string" || !reply.trim()) {
      console.error("Empty AI response:", {
        model: data.model,
        finish_reason: data.choices?.[0]?.finish_reason
      });

      return send(502, {
        error: "Rem could not generate a reply. Please try again."
      });
    }

    return send(200, {
      reply: reply.trim()
    });

  } catch (error) {
    console.error("Rem function error:", error);

    return send(500, {
      error: error.message || "Server error."
    });
  }
};
