# Redesign notes

Tailwind is gone. All styling is plain CSS in four files (see README, "Swapping images and design").

## Apply it
1. Copy these files over your project (replace when asked).
2. In your project folder run:  `npm uninstall tailwindcss postcss autoprefixer`
   (this removes the unused packages and updates package-lock.json).
3. `npm run dev` to check it, then commit and push. Vercel redeploys.

No database change: do NOT run db:push or db:seed.

`tailwind.config.ts` and `postcss.config.mjs` are replaced by empty stubs because a zip can't delete files. After step 2 you may delete both files yourself.

## Icons
Two icon slots, both in public/icons/. Overwrite with your own downloads, same filename:
- cart.svg      (header, next to "Cart")
- whatsapp.svg  (WhatsApp buttons; any dark icon is shown white automatically)

## Not changed
All queries, server actions, payments, stock, admin logic and component props are untouched. Only markup and class names changed. Two small additions: a search box in the header (a plain GET form to /shop?q=) and the hero buttons you had removed ("Shop now", "Request a quote") are back.

## Heads up
- public/brand/*.svg and src/app/icon.svg (your logo) still contain the blue gradient and hex colours, because they are the logo artwork. The website itself has no gradients.
- Vercel's free Hobby plan is for non-commercial use only. A pharmacy taking payments should be on a paid plan or another host.
