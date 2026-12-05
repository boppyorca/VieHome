// Supabase Edge Function: meter-ocr
// Calls Gemini Flash Vision to extract integer meter digits from a compressed meter photo.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const geminiKey = Deno.env.get('GEMINI_API_KEY') ?? '';
    if (!geminiKey) {
      return new Response(
        JSON.stringify({ reading: null, error: 'GEMINI_API_KEY is not configured' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64 : '';
    const mimeType = typeof body?.mimeType === 'string' ? body.mimeType : 'image/jpeg';
    const meterType = body?.meterType === 'water' ? 'nước' : 'điện';

    if (!imageBase64) {
      return new Response(
        JSON.stringify({ reading: null, error: 'Missing imageBase64' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const prompt = `Bạn là hệ thống đọc chỉ số đồng hồ ${meterType} tại Việt Nam. Hãy đọc phần số nguyên (chỉ các chữ số đen/trắng, bỏ qua chữ số thập phân màu đỏ nếu có). Chỉ trả về đúng một số nguyên duy nhất, không kèm chữ hay ký tự khác. Nếu không đọc được, trả về NULL.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: imageBase64 } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 16,
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return new Response(
        JSON.stringify({ reading: null, error: `Gemini error: ${response.status} ${errText}` }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const json = await response.json();
    const rawText: string =
      json?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const digitsMatch = rawText.replace(/[^\d]/g, '');
    const reading = digitsMatch.length > 0 ? Number.parseInt(digitsMatch, 10) : null;

    return new Response(
      JSON.stringify({ reading: Number.isFinite(reading) ? reading : null, rawText }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return new Response(
      JSON.stringify({ reading: null, error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
