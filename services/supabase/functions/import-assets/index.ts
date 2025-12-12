
// @ts-ignore
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Declare Deno for TS environment
declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Promise<Response>): void;
};

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
)

Deno.serve(async (req) => {
  try {
    const payload = await req.json()

    // 1. Handle Webhook Payload Structure
    // Supabase database webhooks send: { type: 'INSERT', table: 'objects', record: { ... }, ... }
    const record = payload.record;

    // Validation
    if (!record) {
        return new Response('Error: No record found in payload. Ensure this is a database webhook.', { status: 400 })
    }

    // Check if this is an INSERT or UPDATE (we generally ignore DELETEs for imports)
    if (payload.type === 'DELETE') {
         return new Response('Ignored: DELETE event', { status: 200 })
    }

    // Check bucket (We only want to sync the 'assets' bucket)
    if (record.bucket_id !== 'assets') {
        return new Response(`Ignored: Bucket is '${record.bucket_id}', not 'assets'`, { status: 200 })
    }

    console.log(`Processing asset import: ${record.name} (Owner: ${record.owner})`)

    // 2. Generate Public URL
    const { data: { publicUrl } } = supabase.storage
        .from('assets')
        .getPublicUrl(record.name);

    // 3. Determine Admin Status / Visibility
    let isAdmin = false;
    if (record.owner) {
        const { data: profile } = await supabase
            .from('profiles')
            .select('is_admin')
            .eq('id', record.owner)
            .maybeSingle(); // Use maybeSingle to prevent 406 error if profile missing
        
        if (profile?.is_admin) {
            isAdmin = true;
        }
    }

    // 4. Construct Metadata
    // record.name usually includes folder path like "user_id/filename.png"
    const nameParts = record.name.split('/');
    const fileName = nameParts[nameParts.length - 1];
    const fileExt = fileName.split('.').pop() || '';
    
    // Generate a consistent ID for the asset table (or reuse storage ID)
    const assetId = record.id; 

    const now = new Date().toISOString();

    const assetContent = {
        id: assetId,
        url: publicUrl, 
        name: fileName,
        keywords: [fileName, fileExt, 'upload'],
        category: 'Uploads',
        type: 'image',
        source: isAdmin ? 'community' : 'user',
        isPublic: isAdmin,
        createdAt: now,
        updatedAt: now,
        viewCount: 0
    };

    // 5. Insert into Assets Table
    const { error: insertError } = await supabase.from('assets').upsert({
        id: assetId,
        user_id: record.owner,
        url: publicUrl,
        type: 'image',
        category: 'Uploads',
        keywords: [fileName, fileExt],
        source: isAdmin ? 'community' : 'user',
        is_public: isAdmin,
        content: assetContent, // Store full metadata JSON
        created_at: now,
        updated_at: now
    });

    if (insertError) {
        console.error("DB Insert Error:", insertError);
        return new Response(JSON.stringify({ error: insertError.message }), { status: 500 });
    }

    console.log(`Successfully synced asset: ${fileName}`);
    return new Response(JSON.stringify({ success: true, id: assetId }), { status: 200 });

  } catch (error: any) {
    console.error("Edge Function Error:", error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
})
