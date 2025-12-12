
import React, { useState } from 'react';
import { Modal } from './Modal';
import { Icon } from './icons';

interface DatabaseInstructionsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const DatabaseInstructionsModal: React.FC<DatabaseInstructionsModalProps> = ({ isOpen, onClose }) => {
    const [copied, setCopied] = useState(false);

    const sqlCode = `-- 1. Refresh Schema Cache (Fixes "column does not exist" errors)
NOTIFY pgrst, 'reload config';

-- OPTIONAL: Drop restrictive constraint if it exists (Fixes "source_document" type errors)
ALTER TABLE public.templates DROP CONSTRAINT IF EXISTS templates_type_check;

-- 2. Create Storage Bucket 'assets'
INSERT INTO storage.buckets (id, name, public) 
VALUES ('assets', 'assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 3. Reset Policies for 'assets' bucket
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Upload" ON storage.objects;
DROP POLICY IF EXISTS "Owner Actions" ON storage.objects;
DROP POLICY IF EXISTS "Give me access" ON storage.objects;

-- 4. Re-create Policies (Simple & Permissive for Dev)
-- Allow public read access to everything in 'assets'
CREATE POLICY "Public Access" ON storage.objects
  FOR SELECT
  USING ( bucket_id = 'assets' );

-- Allow authenticated users to upload to 'assets'
CREATE POLICY "Authenticated Upload" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK ( bucket_id = 'assets' );

-- Allow owners (auth.uid()) to update/delete their own files
CREATE POLICY "Owner Actions" ON storage.objects
  FOR ALL
  TO authenticated
  USING ( bucket_id = 'assets' AND (auth.uid() = owner) );
  
-- 5. Create Tables (If not exist)
CREATE TABLE IF NOT EXISTS public.presentations (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  name TEXT,
  content JSONB,
  is_favorite BOOLEAN DEFAULT false,
  tags TEXT[],
  last_modified TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  full_name TEXT,
  avatar_url TEXT,
  email TEXT,
  plan TEXT DEFAULT 'free',
  credits INTEGER DEFAULT 10,
  is_admin BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.assets (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  url TEXT,
  content JSONB,
  is_public BOOLEAN DEFAULT false,
  category TEXT,
  keywords TEXT[],
  type TEXT,
  source TEXT,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.templates (
  id TEXT PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id),
  name TEXT,
  type TEXT,
  categories TEXT[],
  content JSONB,
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.brand_kits (
  id TEXT PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id),
  name TEXT,
  content JSONB,
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Add Missing Columns for Existing Tables (Safe Migration)
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='brand_kits' AND column_name='updated_at') THEN
    ALTER TABLE public.brand_kits ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='templates' AND column_name='updated_at') THEN
    ALTER TABLE public.templates ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
  END IF;
END $$;

-- 7. Enable RLS on Tables
ALTER TABLE public.presentations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_kits ENABLE ROW LEVEL SECURITY;

-- 8. Simple Table Policies (With DROP checks to prevent errors)

-- Presentations
DROP POLICY IF EXISTS "Users can view own presentations" ON public.presentations;
CREATE POLICY "Users can view own presentations" ON public.presentations FOR ALL USING (auth.uid() = user_id);

-- Profiles
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR ALL USING (auth.uid() = id);

-- Assets
DROP POLICY IF EXISTS "Users can view own assets" ON public.assets;
CREATE POLICY "Users can view own assets" ON public.assets FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view public assets" ON public.assets;
CREATE POLICY "Users can view public assets" ON public.assets FOR SELECT USING (is_public = true);

-- Templates
DROP POLICY IF EXISTS "Users can view own templates" ON public.templates;
CREATE POLICY "Users can view own templates" ON public.templates FOR ALL USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Users can view public templates" ON public.templates;
CREATE POLICY "Users can view public templates" ON public.templates FOR SELECT USING (is_public = true);

-- Brand Kits
DROP POLICY IF EXISTS "Users can view own brand kits" ON public.brand_kits;
CREATE POLICY "Users can view own brand kits" ON public.brand_kits FOR ALL USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Users can view public brand kits" ON public.brand_kits;
CREATE POLICY "Users can view public brand kits" ON public.brand_kits FOR SELECT USING (is_public = true);
`;

    const handleCopy = () => {
        navigator.clipboard.writeText(sqlCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-4xl h-[80vh]">
            <div className="flex flex-col h-full bg-[#1F2437] text-white">
                <header className="p-6 border-b border-gray-700 flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-bold">Database Setup Instructions</h2>
                        <p className="text-sm text-gray-400">Run this SQL to fix storage permissions and create tables.</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full"><Icon name="x" className="w-5 h-5"/></button>
                </header>
                <main className="flex-1 overflow-hidden flex flex-col p-6">
                    <div className="bg-black/30 rounded-lg border border-gray-700 flex-1 flex flex-col overflow-hidden relative">
                         <div className="absolute top-4 right-4 z-10">
                            <button 
                                onClick={handleCopy}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-colors shadow-lg ${copied ? 'bg-green-500 text-white' : 'bg-violet-600 hover:bg-violet-500 text-white'}`}
                            >
                                <Icon name={copied ? 'check' : 'copy'} className="w-4 h-4" />
                                {copied ? 'Copied!' : 'Copy SQL'}
                            </button>
                        </div>
                        <pre className="flex-1 overflow-auto p-4 font-mono text-sm text-gray-300 selection:bg-violet-500/30">
                            {sqlCode}
                        </pre>
                    </div>
                </main>
            </div>
        </Modal>
    );
};
