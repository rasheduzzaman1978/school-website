# Deploy notes

Production (primary address): https://goyhatta-mgps.vercel.app (Vercel project
goyhatta-mgps, deploys from main). This is the address given to everyone and
shown in the banner, notice, marquee and chatbot.

Secondary: https://goyhatta-mgps.netlify.app (Netlify project goyhatta-mgps,
same code and database; kept working for login, but Netlify free-plan build
minutes can pause its deploys).

## সহায়তা বটের AI (Gemini)

সহায়তা বটের অজানা প্রশ্নের উত্তর Google Gemini দিয়ে আসে। চালু করতে
Vercel → goyhatta-mgps → Settings → Environments → Production-এ
`GEMINI_API_KEY` নামে Google AI Studio থেকে নেওয়া চাবি বসিয়ে নতুন deploy
দিতে হবে। চাবি কোডে/চ্যাটে দেওয়া যাবে না। চাবি না থাকলে বট আগের
নিয়মভিত্তিক উত্তরই দেবে। ঐচ্ছিক: `GEMINI_MODEL` (ডিফল্ট `gemini-3.8-flash`)।
