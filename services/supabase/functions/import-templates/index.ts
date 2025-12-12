
// @ts-ignore
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Declare Deno to fix type errors in non-Deno environments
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
    const { record } = payload

    // 1. Basic Validation
    if (!record || !record.name) {
         console.log("Invalid payload:", payload);
         return new Response('Error: Missing record in payload', { status: 400 })
    }

    if (!record.name.endsWith('.json')) {
        console.log(`Skipping non-JSON file: ${record.name}`);
        return new Response('Ignored: Not a JSON file', { status: 200 })
    }

    console.log(`Processing file: ${record.name} | Bucket: ${record.bucket_id} | Uploader: ${record.owner}`)

    // 2. Download File
    const { data: fileData, error: downloadError } = await supabase
      .storage
      .from(record.bucket_id)
      .download(record.name)

    if (downloadError) {
        console.error("Download Error:", downloadError);
        throw downloadError
    }

    const text = await fileData.text()
    let templates
    try {
        templates = JSON.parse(text)
    } catch (e) {
        console.error("JSON Parse Error:", e);
        throw new Error("Failed to parse JSON file.");
    }

    if (!Array.isArray(templates)) {
        throw new Error('Invalid JSON: Expected an array of templates.')
    }

    // 3. Transform Data
    // CRITICAL FIX: Ensure owner_id is a valid UUID. 
    // We use the uploader's ID (record.owner) to ensure referential integrity.
    const validOwnerId = record.owner; 

    if (!validOwnerId) {
        console.warn("Warning: No owner_id found on storage record. DB insert might fail if owner_id is not nullable.");
    }

    const rows = templates.map(t => {
        // Determine type based on content structure if not explicit
        let type = t.type;
        if (!type) {
            if (t.slides) type = 'deck';
            else if (t.isMaster) type = 'master';
            else type = 'slide';
        }

        // IMPORTANT: Inject metadata into the content blob so the UI handles it correctly
        const contentObj = t.content || t;
        if (typeof contentObj === 'object' && contentObj !== null) {
            contentObj.isPublic = true;
            contentObj.source = 'community'; // Helps UI identify this as a community item
            // Ensure ID matches
            if (t.id) contentObj.id = t.id;
        }

        return {
            // Use existing ID if valid, or generate one? 
            // Ideally we keep IDs for idempotency, but if they collide with other users' local IDs (like 'temp-123'), it's bad.
            // For a cloud import, let's trust the ID if it looks like a UUID, otherwise generate new?
            // For now, we keep the ID to allow updates/overwrites of the same data.
            id: t.id, 
            name: t.name || 'Untitled Imported Item',
            owner_id: validOwnerId, // Force the current admin as owner
            content: contentObj, // Use the enriched content object
            type: type,
            is_public: true, // EXPLICITLY set SQL column to true
            categories: t.categories || []
        }
    })

    console.log(`Prepared ${rows.length} rows for insertion.`);

    // 4. Upsert to Database
    const batchSize = 100
    for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize)
        const { error: upsertError } = await supabase
            .from('templates')
            .upsert(batch)
        
        if (upsertError) {
            console.error("Database Insert Error:", upsertError);
            console.error("Failed Batch Sample:", batch[0]);
            throw new Error(`DB Error: ${upsertError.message}`);
        }
    }

    console.log("Import successful.");
    return new Response(`Successfully imported ${rows.length} templates.`, { status: 200 })

  } catch (error) {
    console.error("Global Handler Error:", error)
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json' } })
  }
})
