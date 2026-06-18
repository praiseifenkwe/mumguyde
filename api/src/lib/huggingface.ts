const HF_BASE = 'https://api-inference.huggingface.co/models';

async function callHFModel(modelId: string, inputs: string, maxTokens = 512): Promise<string> {
  const response = await fetch(`${HF_BASE}/${modelId}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs,
      parameters: {
        max_new_tokens: maxTokens,
        temperature: 0.7,
        return_full_text: false,
        do_sample: true,
      },
    }),
  });

  if (response.status === 503) {
    throw Object.assign(new Error('Model is loading'), { code: 'MODEL_LOADING' });
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`HuggingFace API error ${response.status}: ${text.slice(0, 200)}`);
  }

  const data = await response.json();
  if (Array.isArray(data)) return data[0]?.generated_text ?? '';
  return data?.generated_text ?? '';
}

export async function askMamaBot(question: string): Promise<string> {
  const prompt = `You are MamaBot, a helpful maternal health assistant for Nigerian mothers. Answer this question clearly and simply in English. Always recommend seeing a doctor for any serious concerns.\n\nQuestion: ${question}\n\nAnswer:`;
  return callHFModel('HelpMumHQ/MamaBot-Llama', prompt, 512);
}

export async function askVaxLlama(question: string): Promise<string> {
  const prompt = `You are VaxBot, a helpful vaccine information assistant for Nigerian parents. Answer this question clearly and simply in English. Always recommend visiting a government health center for vaccinations.\n\nQuestion: ${question}\n\nAnswer:`;
  return callHFModel('HelpMumHQ/vax-llama-1', prompt, 512);
}

export async function translate9jaToEng(text: string): Promise<string> {
  return callHFModel('HelpMumHQ/AI-translator-9ja-to-eng', text, 256);
}

export async function translateEngTo9ja(text: string, targetLang: 'yo' | 'ig' | 'ha'): Promise<string> {
  const langNames = { yo: 'Yoruba', ig: 'Igbo', ha: 'Hausa' };
  const prompt = `Translate to ${langNames[targetLang]}: ${text}`;
  return callHFModel('HelpMumHQ/AI-translator-eng-to-9ja', prompt, 256);
}

export async function warmUpModels(): Promise<void> {
  await Promise.allSettled([
    callHFModel('HelpMumHQ/MamaBot-Llama', 'Hi', 1),
    callHFModel('HelpMumHQ/vax-llama-1', 'Hi', 1),
  ]);
}
