import React, { useState } from "react";
import "./App.css";

function App() {
  const [expression, setExpression] = useState("");
  const [result, setResult] = useState("");
  const [aiInput, setAiInput] = useState("");
  const [aiFeedback, setAiFeedback] = useState("");

  const handleClick = (value) => {
    setExpression((prev) => prev + value);
  };

  const safeEvaluate = (expr) => {
    // Allow only numbers, operators, decimals, parentheses and spaces
    const safe = expr.replace(/\s+/g, "");
    if (!/^[0-9+\-*/().,%\s]*$/.test(safe)) throw new Error("Unsafe expression");
    // Use Function instead of eval to keep it slightly cleaner
    // eslint-disable-next-line no-new-func
    return Function(`return (${expr})`)();
  };

  const calculate = () => {
    try {
      const r = safeEvaluate(expression);
      setResult(String(r));
    } catch (e) {
      setResult("Error");
    }
  };

  const clear = () => {
    setExpression("");
    setResult("");
    setAiInput("");
    setAiFeedback("");
  };

  // Simple word->operator mapping and small number parser
  const numberWords = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
    six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
    sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
    thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  };

  const wordsToNumber = (text) => {
    // Very small converter for phrases like "twenty three" or single words
    const parts = text.toLowerCase().trim().split(/[-\s]+/);
    let total = 0;
    parts.forEach((p) => {
      if (numberWords[p] !== undefined) total += numberWords[p];
      else if (/^\d+$/.test(p)) total += Number(p);
    });
    return total || null;
  };

  const parseNaturalLang = (input) => {
    if (!input || !input.trim()) return null;
    let text = input.toLowerCase().trim();

    // replace common phrases
    text = text.replace(/(what is|calculate|compute|equals|=)/g, "");
    text = text.replace(/multiplied by|times/g, " * ");
    text = text.replace(/divided by|over/g, " / ");
    text = text.replace(/plus|add(ed)?/g, " + ");
    text = text.replace(/minus|subtract(ed)?/g, " - ");
    text = text.replace(/to the power of|power of|\^/g, " ** ");
    text = text.replace(/percent of|% of/g, "%");

    // convert number words to digits where possible
    // map sequences of number words
    text = text.replace(/[a-z\- ]+/g, (match) => {
      const n = wordsToNumber(match);
      return n !== null ? ` ${n} ` : match;
    });

    // finally, keep only allowed chars
    const cleaned = text.replace(/[^0-9+\-*/().%*\s]/g, "");
    if (!cleaned.trim()) return null;
    return cleaned;
  };

  const handleAIInterpret = async () => {
    setAiFeedback("");
    const parsed = parseNaturalLang(aiInput);
    if (parsed) {
      try {
        const value = safeEvaluate(parsed);
        setAiFeedback(`Interpreted: ${parsed} = ${value}`);
        setResult(String(value));
        setExpression(String(value));
        return;
      } catch (e) {
        setAiFeedback("Could not evaluate parsed expression.");
      }
    }

    // If parsing failed, optionally try OpenAI if key is provided at build time
    const key = process.env.REACT_APP_OPENAI_API_KEY;
    if (key) {
      setAiFeedback("Querying AI service...");
      try {
        const resp = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${key}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [{ role: "user", content: `Convert this to a math expression and evaluate: ${aiInput}` }],
            max_tokens: 200,
          }),
        });
        const data = await resp.json();
        const aiText = data?.choices?.[0]?.message?.content || JSON.stringify(data);
        setAiFeedback(aiText);
      } catch (err) {
        setAiFeedback("AI request failed.");
      }
    } else {
      setAiFeedback("Could not understand. Try a clearer phrase (e.g. 'what is five plus two').");
    }
  };

  return (
    <div className="calc-container">
      <h1>AI Calculator</h1>

      <div className="calculator">
        <div className="display">{expression || "0"}</div>

        <div className="btn-grid">
          <button className="calc-btn" onClick={() => handleClick("7")}>7</button>
          <button className="calc-btn" onClick={() => handleClick("8")}>8</button>
          <button className="calc-btn" onClick={() => handleClick("9")}>9</button>
          <button className="calc-btn op" onClick={() => handleClick("+")}>+</button>

          <button className="calc-btn" onClick={() => handleClick("4")}>4</button>
          <button className="calc-btn" onClick={() => handleClick("5")}>5</button>
          <button className="calc-btn" onClick={() => handleClick("6")}>6</button>
          <button className="calc-btn op" onClick={() => handleClick("-")}>-</button>

          <button className="calc-btn" onClick={() => handleClick("1")}>1</button>
          <button className="calc-btn" onClick={() => handleClick("2")}>2</button>
          <button className="calc-btn" onClick={() => handleClick("3")}>3</button>
          <button className="calc-btn op" onClick={() => handleClick("*")}>*</button>

          <button className="calc-btn" onClick={() => handleClick("0")}>0</button>
          <button className="calc-btn" onClick={() => handleClick(".")}>.</button>
          <button className="calc-btn equal" onClick={calculate}>=</button>
          <button className="calc-btn op" onClick={() => handleClick("/")}>/</button>

          <button className="calc-btn clear" onClick={clear}>Clear</button>
        </div>

        <div className="result-line">Result: {result || ""}</div>
      </div>

      <div className="ai-panel">
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Ask the AI (natural language)</div>
        <textarea value={aiInput} onChange={(e) => setAiInput(e.target.value)} placeholder="e.g. what is fifty two divided by four plus 3" />
        <div className="ai-actions">
          <button className="ai-interpret" onClick={handleAIInterpret}>Interpret & Calculate</button>
          <button className="ai-clear" onClick={() => { setAiInput(""); setAiFeedback(""); }}>Clear</button>
        </div>
        <div style={{ marginTop: 8, color: "#0f172a" }}>{aiFeedback}</div>
      </div>
    </div>
  );
}

export default App;