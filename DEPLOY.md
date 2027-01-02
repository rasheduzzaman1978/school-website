# Deploy notes

Production: https://goyhatta-mgps.netlify.app (Netlify project goyhatta-mgps, deploys from main).

Last production deploy trigger: 1 January 2027 (Google login + password reset email enabled via Netlify environment variables).

## সহায়তা বটের AI (Gemini)

সহায়তা বটের অজানা প্রশ্নের উত্তর Google Gemini দিয়ে আসে। চালু করতে
Netlify → goyhatta-mgps → Site configuration → Environment variables-এ
`GEMINI_API_KEY` নামে Google AI Studio থেকে নেওয়া চাবি বসিয়ে নতুন deploy
দিতে হবে। চাবি কোডে/চ্যাটে দেওয়া যাবে না। চাবি না থাকলে বট আগের
নিয়মভিত্তিক উত্তরই দেবে। ঐচ্ছিক: `GEMINI_MODEL` (ডিফল্ট `gemini-3.8-flash`)।
