import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.8';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    if (!geminiApiKey) {
      throw new Error('Missing GEMINI_API_KEY environment variable.');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse request body
    const { message, publicWidgetKey, sessionId, token, init } = await req.json();

    if (!publicWidgetKey) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameter: publicWidgetKey' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 1. Fetch Tenant and Config
    const { data: tenant, error: tenantError } = await supabase
      .from('tenants')
      .select('id, name, config')
      .eq('public_widget_key', publicWidgetKey)
      .single();

    if (tenantError || !tenant) {
      return new Response(
        JSON.stringify({ error: 'Invalid public widget key or tenant not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Handle initialization request
    if (init) {
      return new Response(
        JSON.stringify({
          name: tenant.name,
          config: {
            theme: tenant.config?.theme || 'light',
            primaryColor: tenant.config?.primary_color || '#4f46e5',
            welcomeMessage: tenant.config?.welcome_message || 'Hello! How can I help you today?',
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!message || !sessionId) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameters: message, sessionId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Immediate JWT verification (Temporary Disabled/Bypassed for Testing)
    let authenticatedUser: any = null;
    if (token) {
      console.log("Token aaya hai par testing ke liye bypass kar rahe hain.");
      // Dummy user data set kar diya taaki flow na toote aur 401 error na aaye
      authenticatedUser = { dummy: true, message: "Bypassed for testing" };
    }

    // 3. Resolve or Create Session / Conversation
    let { data: conversation, error: convError } = await supabase
      .from('conversations')
      .select('id')
      .eq('tenant_id', tenant.id)
      .eq('session_id', sessionId)
      .eq('status', 'active')
      .maybeSingle();

    if (!conversation) {
      const { data: newConv, error: newConvErr } = await supabase
        .from('conversations')
        .insert({ tenant_id: tenant.id, session_id: sessionId })
        .select('id')
        .single();
      if (newConvErr) throw newConvErr;
      conversation = newConv;
    }

    // 4. Generate query embedding using text-embedding-004
    const embeddingValues = await getGeminiEmbedding(message, geminiApiKey);

    // 5. Interception Layer: Check Semantic Cache (Threshold > 0.92)
    const { data: cacheMatches, error: cacheError } = await supabase.rpc('match_semantic_cache', {
      query_embedding: embeddingValues,
      match_threshold: 0.92,
      filter_tenant_id: tenant.id,
    });

    if (!cacheError && cacheMatches && cacheMatches.length > 0) {
      const cachedResponse = cacheMatches[0].response;

      // Log messages in background
      await logMessages(supabase, conversation.id, tenant.id, message, cachedResponse);

      return new Response(
        JSON.stringify({ response: cachedResponse, cached: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 6. Intent Router: Classify intent via Gemini 1.5 Flash
    const intent = await classifyIntent(message, geminiApiKey);

    let finalResponse = '';

    if (intent === 'greeting_or_smalltalk') {
      // Direct fast synthesis with low tokens
      finalResponse = await generateFastSmalltalk(message, geminiApiKey);
    } else if (intent === 'out_of_scope') {
      finalResponse = tenant.config?.fallback_out_of_scope || "I cannot assist with that.";
    } else {
      // 7. Context Optimization (RAG Diet)
      const { data: documents, error: docsError } = await supabase.rpc('match_documents', {
        query_embedding: embeddingValues,
        match_count: 3,
        filter_tenant_id: tenant.id,
      });

      // Strict Confidence Gate
      const topSimilarity = (documents && documents.length > 0) ? documents[0].similarity : 0;
      if (docsError || !documents || documents.length === 0 || topSimilarity < 0.75) {
        finalResponse = tenant.config?.fallback_insufficient_context || "I don't have enough information on that. Would you like to contact support?";
      } else {
        // 8. Generation Engine
        finalResponse = await generateRAGAnswer(message, documents, geminiApiKey);
      }
    }

    // 9. Post-Processing: Save logs and write back to semantic cache asynchronously
    await logMessages(supabase, conversation.id, tenant.id, message, finalResponse);

    // Only cache actual knowledge retrieval results to avoid polluting cache with smalltalk/out-of-scope answers
    if (intent === 'knowledge_retrieval' && finalResponse && !finalResponse.startsWith("I don't have enough information")) {
      await supabase.from('semantic_cache').insert({
        tenant_id: tenant.id,
        query: message,
        embedding: embeddingValues,
        response: finalResponse,
      });
    }

    return new Response(
      JSON.stringify({ response: finalResponse, cached: false }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Helper: Get Gemini Embeddings
async function getGeminiEmbedding(text: string, apiKey: string): Promise<number[]> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'models/text-embedding-004',
      content: { parts: [{ text }] },
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Gemini Embedding API error: ${JSON.stringify(errorData)}`);
  }

  const data = await response.json();
  return data.embedding.values;
}

// Helper: Classify query intent using structured schema
async function classifyIntent(text: string, apiKey: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: `Analyze the user query and classify it into exactly one of three categories: 'greeting_or_smalltalk', 'out_of_scope', or 'knowledge_retrieval'.\n\nQuery: "${text}"`,
        }],
      }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            intent: {
              type: 'STRING',
              enum: ['greeting_or_smalltalk', 'out_of_scope', 'knowledge_retrieval'],
            },
          },
          required: ['intent'],
        },
      },
    }),
  });

  if (!response.ok) {
    return 'knowledge_retrieval'; // Fallback
  }

  const data = await response.json();
  try {
    const resultText = data.candidates[0].content.parts[0].text;
    const resultObj = JSON.parse(resultText);
    return resultObj.intent;
  } catch {
    return 'knowledge_retrieval';
  }
}

// Helper: Generate fast greeting/smalltalk response with low token limit
async function generateFastSmalltalk(text: string, apiKey: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text }] }],
      systemInstruction: {
        parts: [{ text: 'You are a polite, helpful AI chatbot assistant. The user is engaging in greeting or smalltalk. Provide a short, friendly response of at most one or two sentences. Do not discuss any business-specific information.' }],
      },
      generationConfig: {
        maxOutputTokens: 50,
        temperature: 0.7,
      },
    }),
  });

  if (!response.ok) {
    return 'Hello! How can I help you today?';
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text.trim();
}

// Helper: Generate answer using RAG context
async function generateRAGAnswer(text: string, documents: any[], apiKey: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  const contextText = documents.map(d => `Source (${d.url}): ${d.content}`).join('\n\n');

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text }] }],
      systemInstruction: {
        parts: [{
          text: `You are an AI assistant. Answer the user query using only the provided context below. Do not use external knowledge or make up facts. Keep answers concise, factual, and direct.\n\nContext:\n${contextText}`,
        }],
      },
      generationConfig: {
        maxOutputTokens: 256,
        temperature: 0.2,
      },
    }),
  });

  if (!response.ok) {
    throw new Error('Gemini Generation API error');
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text.trim();
}

// Helper: Log message history in database
async function logMessages(supabase: any, conversationId: string, tenantId: string, userText: string, assistantText: string) {
  await supabase.from('messages').insert([
    { conversation_id: conversationId, tenant_id: tenantId, role: 'user', content: userText },
    { conversation_id: conversationId, tenant_id: tenantId, role: 'assistant', content: assistantText },
  ]);
}

// Helper: Verify HS256 JWT (Kept but bypassed in main execution flow)
async function verifyHS256JWT(token: string, secret: string): Promise<any> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid token structure.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const encoder = new TextEncoder();
  const data = encoder.encode(`${headerB64}.${payloadB64}`);

  const decodeB64Url = (str: string) => {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    return Uint8Array.from(atob(str), c => c.charCodeAt(0));
  };

  const keyData = encoder.encode(secret);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const signature = decodeB64Url(signatureB64);
  const isValid = await crypto.subtle.verify('HMAC', cryptoKey, signature, data);

  if (!isValid) {
    throw new Error('Invalid signature.');
  }

  const payloadText = new TextDecoder().decode(decodeB64Url(payloadB64));
  const payload = JSON.parse(payloadText);

  if (payload.exp && Date.now() / 1000 > payload.exp) {
    throw new Error('Token has expired.');
  }

  return payload;
}