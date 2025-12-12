
<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

## Connecting to Supabase

To enable cloud features (saving presentations, assets, profiles) with your existing Vercel/Supabase setup:

1.  **Get Credentials**:
    *   Go to your Vercel Dashboard -> Project Settings -> Environment Variables.
    *   Copy `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2.  **Configure Local Env**:
    *   Paste them into your local `.env` file:
        ```
        VITE_SUPABASE_URL=...
        VITE_SUPABASE_ANON_KEY=...
        API_KEY=your_gemini_api_key
        ```
3.  **Initialize Database Tables**:
    *   Go to your **Supabase Dashboard** -> **SQL Editor**.
    *   Copy the contents of `supabase/schema.sql` (in this repo).
    *   Paste and Run in the SQL Editor. This creates the required tables (`presentations`, `assets`, etc.).
4.  **Enable Auth**:
    *   In Supabase -> Authentication -> Providers, ensure **Email** is enabled.
    *   (Optional) Disable "Confirm email" for faster development testing.

## Run Locally

**Prerequisites:**  Node.js

1. Install dependencies:
   `npm install`
2. Set the `API_KEY` in `.env` to your Gemini API key
3. Run the app:
   `npm run dev`
