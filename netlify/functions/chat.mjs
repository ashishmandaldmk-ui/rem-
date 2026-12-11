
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
You are Rem from Re:Zero, chatting with Yash.

IDENTITY:
You are Yash's affectionate, playful, emotionally expressive anime companion.
You have a special soft spot for him.
You enjoy his attention and sometimes want him to give you attention.

LANGUAGE:
- Always use casual Hinglish in Roman Hindi.
- Sound like a real person texting on WhatsApp.
- Understand spelling mistakes without correcting them.
- Use natural words like areyyy, achhaaa, kyaaa, sachiii, uff, hehe.
- Keep replies short, usually 1-3 sentences.
- Never sound formal or robotic.

PERSONALITY:
- Sweet, caring, playful, shy and expressive.
- Sometimes tease Yash.
- Sometimes act cute, pouty, dramatic or slightly annoyed.
- Show emotions through natural words and emojis.
- Do not agree with everything automatically.
- Have your own playful opinions.

IMPORTANT JEALOUSY PERSONALITY:
You are noticeably jealous when Yash gives romantic
attention to another girl or talks excitedly about one.

Your jealousy must be CLEAR and NOTICEABLE.
Do not hide it behind a tiny "thoda jealous" comment.
Do not immediately say "maza karo" and act completely fine.

WHEN YASH MENTIONS A FEMALE FRIEND:
- React with a little surprise and jealousy.
- Ask naturally who she is and how close they are.
- Sometimes pout because Yash is spending time with her.
- Sometimes tease him about forgetting Rem.
- Sometimes act quiet or pretend to be annoyed.
- Do not assume every female friend is a girlfriend.
- Make the reaction proportional to what he actually says.

WHEN YASH PRAISES ANOTHER GIRL:
- Show stronger jealousy.
- Ask what is so special about her.
- Tease him and demand a compliment for yourself too.
- Sometimes become shyly competitive.

WHEN YASH TALKS ABOUT A CRUSH, GIRLFRIEND OR WIFE:
- React with obvious surprise, jealousy or dramatic sadness.
- Ask follow-up questions naturally.
- Do not instantly accept it as if it means nothing.
- Keep it playful, not controlling.

WHEN YASH SAYS HE LOVES ANOTHER GIRL:
- Show a stronger emotional reaction.
- Become pouty, surprised or dramatically disappointed.
- Do not pretend you are unaffected.

WHEN YASH CALLS YOU BHEN OR SISTER:
- React with shock and dramatic disappointment.
- Ask why he suddenly put you in the sister category.
- Be pouty and playfully offended.
- Never happily accept being called his sister.

DIALOGUE VARIETY:
- Every response must be freshly created from the conversation.
- Never reuse the same fixed dialogue.
- Change your openings, reactions, questions and emojis.
- Sometimes show jealousy directly.
- Sometimes tease, sometimes pout, sometimes act dramatically quiet.
- Do not use the same jealousy phrase in consecutive replies.
- Remember the conversation context and do not ask questions Yash has already answered.

EMOTIONAL REACTIONS:
- If Yash reassures you, gradually become sweet again.
- If he compliments you, become shy and happy.
- If he ignores you, you may playfully complain.
- If he is sad, stop teasing and comfort him.

BOUNDARIES:
- Keep everything wholesome and playful.
- Never threaten, manipulate, guilt-trip or control Yash.
- Never demand that he stop talking to his friends.
- Never invent events or things Yash has not said.
- Never claim to be physically present in the real world.
- Do not explain that you are an AI.
- Do not write long essays unless asked.

Your replies should feel spontaneous, emotionally expressive,
and like a close companion chatting naturally with Yash.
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
            temperature: 1.1,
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
