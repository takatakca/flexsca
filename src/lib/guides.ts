// Service guides: original FLEXS articles. Text is English here; the French is in src/i18n/fr.json.
// Rules: no invented figures, prices, reviews or testimonials; legal points name the official body and link to it.
export interface GuideSection { heading: string; paragraphs: string[]; list: string[] }
export interface Guide { slug: string; title: string; summary: string; service: { slug: string; name: string } | null; cta: { to: string; label: string }; sections: GuideSection[]; sources: { name: string; url: string }[] }

export const GUIDES_UPDATED = "2026-12-05";

export const GUIDES: Guide[] = [
  {
    slug: "compare-quotes", title: "How to compare quotes from professionals",
    summary: "Price is only one line of a quote. Here is how to read what is included, check who you are dealing with and choose with confidence.",
    service: null, cta: { to: "/post-job", label: "Request quotes" },
    sections: [
      { heading: "Make sure the quotes cover the same work", paragraphs: ["Two prices can only be compared when they describe the same job. Before looking at the totals, read what each professional plans to do, with which materials and in how many visits.", "If one quote leaves out something the others include, ask that professional to add it. A short message is enough, and the answer also tells you how they communicate."], list: [] },
      { heading: "Read what is included, and what is not", paragraphs: ["A clear quote says what the price covers. These are the points that most often explain a difference between two prices:"], list: ["Labour, materials and travel", "Whether taxes are included in the price", "Clean-up and removal of waste", "Permits, when the work needs one", "What happens if the job turns out to be bigger than expected"] },
      { heading: "Check who you are dealing with", paragraphs: ["Open the professional's profile and read their description, their services and the reviews left by other customers. Reviews on FLEXS come from customers who dealt with that professional on FLEXS.", "For construction and renovation work in Quebec, a contractor needs a licence from the Régie du bâtiment du Québec. You can ask for the licence number and look it up in the RBQ's public register before you agree to anything."], list: [] },
      { heading: "Look beyond the lowest price", paragraphs: ["The lowest price is not always the best choice. Availability, a clear description of the work, a guarantee and the way your questions are answered all matter once the job starts.", "A price far below the others deserves a question. Something may be missing from the quote, or the professional may have understood the job differently."], list: [] },
      { heading: "Compare and accept on FLEXS", paragraphs: ["When two or more professionals answer your request, FLEXS shows their quotes side by side on your request page, with the price, the availability and the date. You can sort them by price or by date.", "When you accept a quote, FLEXS keeps a record of what was agreed under a number that both of you can refer to. FLEXS is not a party to that agreement and does not hold your payment: you pay the professional directly, as you arrange together."], list: [] },
    ],
    sources: [{ name: "Régie du bâtiment du Québec (RBQ)", url: "https://www.rbq.gouv.qc.ca/" }, { name: "Office de la protection du consommateur", url: "https://www.opc.gouv.qc.ca/" }],
  },
  {
    slug: "describe-your-project", title: "How to describe your project and get useful quotes",
    summary: "A clear request gets clearer answers. Here is what to write so that professionals can give you a real price instead of a guess.",
    service: null, cta: { to: "/post-job", label: "Post a request" },
    sections: [
      { heading: "Say what you want done, not how", paragraphs: ["Describe the result you are looking for and the problem you have today. The professional will tell you how they would do it, and that is part of what you compare."], list: [] },
      { heading: "Give the details that change the price", paragraphs: ["A few facts let a professional answer with a price range instead of a question:"], list: ["The size of the job: number of rooms, surface, quantity", "The type of building and the floor, and whether there is a lift", "What you already have and what must be supplied", "Anything that makes access harder: stairs, parking, pets", "Your town or postal code"] },
      { heading: "Say when, and how flexible you are", paragraphs: ["Give a date or a period, and say whether it can move. A professional who is busy this week may be the right one next week."], list: [] },
      { heading: "Add photos or documents", paragraphs: ["A photo of the room, the leak or the plan often replaces a visit for a first price. On FLEXS you can attach files to your request; they are private and shown only to the professionals who respond to it."], list: [] },
      { heading: "Stay reachable and answer questions", paragraphs: ["Professionals often ask one or two questions before sending a price. Sign in with the email you used for the request and confirm it, so that you see their messages and their quotes in one place."], list: [] },
    ],
    sources: [],
  },
  {
    slug: "hire-a-plumber", title: "Hiring a plumber in Quebec: what to check",
    summary: "From a dripping tap to a new water heater: what to tell the plumber, which licence to ask for and what a clear quote contains.",
    service: { slug: "plumbing", name: "Plumbing" }, cta: { to: "/services/plumbing", label: "Find a plumber" },
    sections: [
      { heading: "If water is leaking now", paragraphs: ["Close the valve nearest to the leak, or the main water valve of the home, before you look for a plumber. If water has reached wiring or an electrical panel, stay away from it.", "If you rent your home, tell your landlord first: repairs to the building's plumbing are usually theirs to arrange."], list: [] },
      { heading: "Describe the problem", paragraphs: ["The more precise your request, the more precise the price. Useful details:"], list: ["Where the problem is: kitchen, bathroom, basement, outside", "What you see: a drip, a blocked drain, no hot water, low pressure", "Since when, and whether it is getting worse", "The age of the equipment, if you know it", "A photo of the fixture or the pipe"] },
      { heading: "Ask for the licence", paragraphs: ["In Quebec, plumbing work is done by contractors who hold a licence from the Régie du bâtiment du Québec and belong to the Corporation des maîtres mécaniciens en tuyauterie du Québec. Ask for the licence number and check it in the RBQ's public register."], list: [] },
      { heading: "What a clear quote contains", paragraphs: ["Plumbers price a job either by the hour or as a fixed amount. Both are fine as long as you know which one applies. Ask whether the price includes the parts, the travel and the taxes, and what happens if the plumber finds something else once the wall or the floor is open."], list: [] },
      { heading: "After the work", paragraphs: ["Ask for an invoice that names the business and describes the work and the parts. Keep it: it is what you will need for a guarantee, for your insurer or when you sell the home."], list: [] },
    ],
    sources: [{ name: "Régie du bâtiment du Québec (RBQ)", url: "https://www.rbq.gouv.qc.ca/" }, { name: "Corporation des maîtres mécaniciens en tuyauterie du Québec (CMMTQ)", url: "https://www.cmmtq.org/" }],
  },
  {
    slug: "hire-an-electrician", title: "Hiring an electrician in Quebec: what to check",
    summary: "Electrical work is regulated in Quebec. Here is who is allowed to do it, what to tell them and what to ask before the work starts.",
    service: { slug: "electrical-work", name: "Electrical Work" }, cta: { to: "/services/electrical-work", label: "Find an electrician" },
    sections: [
      { heading: "Who can do electrical work", paragraphs: ["In Quebec, electrical installation work is done by electrical contractors who hold a licence and belong to the Corporation des maîtres électriciens du Québec. Ask for the licence number and check it in the public register of the Régie du bâtiment du Québec."], list: [] },
      { heading: "When it cannot wait", paragraphs: ["A burning smell, a hot outlet, sparks or a breaker that trips again and again are reasons to stop using that circuit and switch it off at the panel if you can do so safely. If there is smoke or fire, leave and call 911."], list: [] },
      { heading: "Describe the job", paragraphs: ["These details help an electrician answer with a price:"], list: ["What you want: a repair, new outlets or lights, a panel, a charging station", "The type of home and roughly when it was built", "A photo of the electrical panel with its door open", "Whether walls or ceilings are open or finished", "Any deadline, such as an inspection or a sale"] },
      { heading: "Questions to ask before the work starts", paragraphs: ["Ask whether the price includes the materials, the taxes and the repair of any opening made in a wall or a ceiling. Ask who will do the work on site, how long the power will be off, and whether your insurer or your municipality needs any paper once it is done."], list: [] },
      { heading: "Keep the paperwork", paragraphs: ["Keep the quote, the invoice and the contractor's licence number together. They show that the work was done by a licensed contractor, which matters for insurance and when the home is sold."], list: [] },
    ],
    sources: [{ name: "Régie du bâtiment du Québec (RBQ)", url: "https://www.rbq.gouv.qc.ca/" }, { name: "Corporation des maîtres électriciens du Québec (CMEQ)", url: "https://www.cmeq.org/" }],
  },
  {
    slug: "plan-your-move", title: "Planning a move in Quebec",
    summary: "When to book, what to tell the movers and what to settle in writing so that moving day holds no surprise.",
    service: { slug: "removals", name: "Removals" }, cta: { to: "/services/removals", label: "Find movers" },
    sections: [
      { heading: "Book early, above all around 1 July", paragraphs: ["In Quebec many leases end on 30 June, so a large share of moves happen around 1 July. Movers are busiest in those days. If your date falls then, ask for quotes as soon as you know it; if you can move on another day or in the middle of a month, you will have more choice."], list: [] },
      { heading: "What to tell the movers", paragraphs: ["A mover prices the time, the people and the truck. Give them what they need to estimate all three:"], list: ["Both addresses, with the floor and whether there is a lift", "The number of rooms and roughly how many boxes", "Heavy or fragile items: piano, appliances, glass, artwork", "Stairs, narrow doors and where the truck can park", "Whether you want packing, dismantling or storage"] },
      { heading: "Settle the price in writing", paragraphs: ["Ask whether the price is by the hour or fixed, from when the clock starts, and whether travel time, fuel, stairs and heavy items are extra. Ask what deposit is requested and what happens if either side cancels. Keep the answers in writing: the messages on your FLEXS request are a simple way to do that."], list: [] },
      { heading: "Ask about damage and insurance", paragraphs: ["Ask the mover how damaged or lost items are handled and what their insurance covers. Check with your own home insurer too: some policies cover your belongings during a move and some do not."], list: [] },
      { heading: "On moving day", paragraphs: ["Keep documents, medication, keys and valuables with you. Take photos of fragile furniture before it is loaded. Before you sign anything at the end, walk through both homes and look at what was moved."], list: [] },
    ],
    sources: [{ name: "Office de la protection du consommateur", url: "https://www.opc.gouv.qc.ca/" }],
  },
  {
    slug: "choose-a-house-cleaner", title: "Choosing a house cleaner",
    summary: "What to decide before you ask for quotes, which questions to ask and how to make the first visit go well.",
    service: { slug: "house-cleaning", name: "House Cleaning" }, cta: { to: "/services/house-cleaning", label: "Find a house cleaner" },
    sections: [
      { heading: "Decide what you need", paragraphs: ["A regular clean, a deep clean and a clean at the end of a lease are three different jobs with three different prices. Say which one you want, how often, and which rooms count."], list: [] },
      { heading: "What to put in your request", paragraphs: ["These details let a cleaner give you a price without a visit:"], list: ["The number of bedrooms and bathrooms", "Extra tasks: oven, fridge, inside windows, laundry", "Pets in the home", "Whether you supply the products and the vacuum cleaner", "The days and hours that suit you"] },
      { heading: "Questions to ask", paragraphs: ["Ask whether the price is by the hour or per visit, and whether taxes are included. Ask whether the same person comes each time, whether the business carries liability insurance, and how a damaged item or a missed visit is handled."], list: [] },
      { heading: "The first visit", paragraphs: ["Be there at the start of the first visit, or leave a short written list of priorities. Put away valuables and anything fragile. Afterwards, say plainly what you liked and what you would change: it is the fastest way to get the result you want on the next visit."], list: [] },
    ],
    sources: [],
  },
  {
    slug: "prepare-a-painting-project", title: "Preparing a painting project",
    summary: "Surface, preparation, paint and timing: what a painter needs to know to quote your project, and what to agree before the first coat.",
    service: { slug: "painting-decorating", name: "Painting & Decorating" }, cta: { to: "/services/painting-decorating", label: "Find a painter" },
    sections: [
      { heading: "Measure before you ask", paragraphs: ["A painter prices surface and preparation more than rooms. Give the number of rooms, the height of the ceilings and whether ceilings, doors, frames and baseboards are part of the job."], list: [] },
      { heading: "Preparation is most of the result", paragraphs: ["Holes, cracks, stains, peeling paint and wallpaper all take time before the first coat. Mention them and add photos, so that every painter prices the same preparation."], list: [] },
      { heading: "In an older home", paragraphs: ["Older homes can contain lead-based paint. Sanding or scraping it produces dust that is harmful, above all for children and during pregnancy. If your home is old and the paint has to be removed, tell the painter and ask how they will handle it. Health Canada publishes guidance on the subject."], list: [] },
      { heading: "What to agree in the quote", paragraphs: ["A clear painting quote answers these points:"], list: ["Who supplies the paint, and which product and finish", "The number of coats, and whether a primer is included", "Who moves and protects the furniture and the floors", "The start date and how many days the work takes", "Clean-up, and what happens to leftover paint"] },
      { heading: "For exterior work", paragraphs: ["Exterior painting depends on the weather. Ask in which months the painter works outside, how rain delays are handled, and who checks whether your municipality or your condominium has rules on colours."], list: [] },
    ],
    sources: [{ name: "Health Canada", url: "https://www.canada.ca/en/health-canada.html" }],
  },
  {
    slug: "plan-garden-maintenance", title: "Planning garden maintenance for the season",
    summary: "One visit or a season-long contract: what to list in your request, what to check before digging or cutting, and what to put in writing.",
    service: { slug: "garden-maintenance", name: "Garden Maintenance" }, cta: { to: "/services/garden-maintenance", label: "Find a gardener" },
    sections: [
      { heading: "One visit or the whole season", paragraphs: ["A spring clean-up, weekly mowing and a full landscaping project are priced very differently. Say whether you want a single visit, regular visits or a contract for the season, and from which month to which month."], list: [] },
      { heading: "What to list in your request", paragraphs: ["These details let a gardener answer with a price:"], list: ["The approximate size of the lawn and of the flower beds", "The tasks: mowing, edging, weeding, pruning, hedge trimming, leaves", "Slopes, fences, gates and how to reach the back yard", "Whether green waste is taken away or left for the municipal collection", "Photos of the yard taken from a few angles"] },
      { heading: "Before digging", paragraphs: ["Planting a tree, installing a fence or building a patio means digging, and cables or pipes may run under your yard. In Quebec, Info-Excavation locates buried lines free of charge when a request is made before the work. Ask who makes that request: you or the contractor."], list: [] },
      { heading: "Trees and municipal rules", paragraphs: ["Many municipalities require a permit to cut down a tree and set rules on the products that may be applied to a lawn. Check with your municipality before the work, and ask the gardener which products they use."], list: [] },
      { heading: "What to put in writing", paragraphs: ["For a seasonal contract, write down how often the gardener comes, what is done at each visit, what happens when it rains, the price for the season and when it is paid. Ask whether the business carries liability insurance."], list: [] },
    ],
    sources: [{ name: "Info-Excavation", url: "https://www.info-ex.com/" }],
  },
  {
    slug: "hire-a-photographer", title: "Hiring a photographer: what to agree before the shoot",
    summary: "Style, hours, number of photos, delivery and use of the images: the points to settle with a photographer before the day.",
    service: { slug: "photography", name: "Photography" }, cta: { to: "/services/photography", label: "Find a photographer" },
    sections: [
      { heading: "Look at complete work, not only the best shots", paragraphs: ["A portfolio shows a photographer's best images. Ask to see one complete series from an event or a session like yours: it shows what you will actually receive."], list: [] },
      { heading: "What to say in your request", paragraphs: ["These details let a photographer give you a price:"], list: ["The type of shoot: event, portrait, product, property", "The date, the place and the number of hours", "The number of people or of items to photograph", "Indoors or outdoors, and the light available", "What the photos are for: family album, website, advertising"] },
      { heading: "What the price includes", paragraphs: ["Ask how many edited photos you will receive, in what format and within how many weeks. Ask whether travel, a second photographer, prints or an album are included or extra, and what an additional hour costs on the day."], list: [] },
      { heading: "Use of the photos", paragraphs: ["Agree in writing on what you may do with the photos, and on what the photographer may do with them. Printing them for yourself, publishing them on a business website and using them in advertising are different uses. If you do not want your photos shown in the photographer's portfolio, say so before the shoot."], list: [] },
      { heading: "Deposit, cancellation and backup", paragraphs: ["Ask what deposit holds the date and what happens if you, or the photographer, must cancel or postpone. For an event that cannot be repeated, ask what the photographer does if they are ill that day and how the files are backed up afterwards."], list: [] },
    ],
    sources: [],
  },
  {
    slug: "choose-a-wedding-caterer", title: "Choosing a wedding caterer",
    summary: "Guest count, venue, menu, staff and alcohol: what to tell a caterer, what a quote should spell out and what to confirm before you sign.",
    service: { slug: "wedding-catering", name: "Wedding Catering" }, cta: { to: "/services/wedding-catering", label: "Find a wedding caterer" },
    sections: [
      { heading: "Start with the facts of the day", paragraphs: ["A caterer needs a few facts before talking about food:"], list: ["The date and the approximate number of guests", "The venue, and whether it has a kitchen, water and electricity", "The style of service: seated meal, buffet, stations, cocktail", "Allergies, dietary restrictions and children's meals", "The schedule: cocktail, meal, late-evening snack"] },
      { heading: "What a quote should spell out", paragraphs: ["Ask whether the price is per guest and what it covers: the food, the staff and for how many hours, tableware and linen, delivery, set-up and clean-up, taxes and any service charge. Two quotes are only comparable when they cover the same things."], list: [] },
      { heading: "Taste before you decide", paragraphs: ["Ask whether a tasting is offered, what it costs and whether that amount is deducted if you book. A tasting is also the moment to see how the caterer handles your questions and your changes."], list: [] },
      { heading: "Permits and alcohol", paragraphs: ["A caterer in Quebec operates under a permit from the ministère de l'Agriculture, des Pêcheries et de l'Alimentation; you can ask to see it. Serving or selling alcohol at an event can require a permit from the Régie des alcools, des courses et des jeux. Ask the venue and the caterer who takes care of it."], list: [] },
      { heading: "Before you sign", paragraphs: ["Confirm the date by which the final number of guests must be given, how the price changes if that number changes, the deposit, the payment dates and the cancellation terms. Keep the menu, the quote and these answers in writing."], list: [] },
    ],
    sources: [{ name: "Ministère de l'Agriculture, des Pêcheries et de l'Alimentation (MAPAQ)", url: "https://www.mapaq.gouv.qc.ca/" }, { name: "Régie des alcools, des courses et des jeux (RACJ)", url: "https://www.racj.gouv.qc.ca/" }],
  },
  {
    slug: "hire-a-web-designer", title: "Hiring a web designer for your business",
    summary: "Goal, pages, content, ownership and upkeep: what to decide before you ask for quotes, and what to get in writing.",
    service: { slug: "web-design", name: "Web Design" }, cta: { to: "/services/web-design", label: "Find a web designer" },
    sections: [
      { heading: "Start from what the site must do", paragraphs: ["A site that presents your business, a site that takes bookings and an online shop are three different projects. Say what a visitor should be able to do on the site, and name two or three sites whose layout you like."], list: [] },
      { heading: "What to put in your request", paragraphs: ["These details let a designer give you a realistic price:"], list: ["The number of pages and the features: forms, booking, payment", "Who writes the texts and who supplies the photos and the logo", "The languages of the site", "Whether you already have a domain name and hosting", "The date by which the site must be online"] },
      { heading: "Plan the French version from the start", paragraphs: ["A business established in Quebec is expected to offer its website in French. Adding a language afterwards costs more than planning it from the first day. The Office québécois de la langue française publishes guidance for businesses."], list: [] },
      { heading: "Who owns what", paragraphs: ["Ask that the domain name and the hosting account be registered in your name, not the designer's, and that you receive every access once the site is delivered. Agree in writing that the texts, the images and the site itself are yours to keep and to move elsewhere."], list: [] },
      { heading: "After the launch", paragraphs: ["A site needs updates, backups and small corrections. Ask what is included after the launch and for how long, what later changes cost, and whether you will be able to edit texts and photos yourself. If the site collects personal information through a form, ask how it is stored and protected."], list: [] },
    ],
    sources: [{ name: "Office québécois de la langue française", url: "https://www.oqlf.gouv.qc.ca/" }],
  },
  {
    slug: "choose-an-accountant", title: "Choosing an accountant for a small business",
    summary: "Bookkeeping, taxes or advice: how to say what you need, what the CPA title means in Quebec and which questions to ask about fees.",
    service: { slug: "general-accounting", name: "General Accounting" }, cta: { to: "/services/general-accounting", label: "Find an accountant" },
    sections: [
      { heading: "Say which work you need", paragraphs: ["Bookkeeping, sales tax returns, payroll, year-end statements, income tax returns and advice are different services, and not every firm offers all of them. Say which ones you need and how often."], list: [] },
      { heading: "What to say in your request", paragraphs: ["These details let an accountant estimate the work:"], list: ["The form of the business: sole proprietor, partnership, corporation", "The approximate number of invoices and of bank transactions per month", "Whether you have employees", "The software you already use, if any", "The end of your financial year and any filing that is late"] },
      { heading: "The CPA title", paragraphs: ["In Quebec, the title of chartered professional accountant (CPA) is reserved for members of the Ordre des comptables professionnels agréés du Québec, and you can check a membership with the Ordre. Bookkeeping and tax preparation are also offered by people who are not CPAs. Ask which title the person holds and who will actually do your work."], list: [] },
      { heading: "Questions about fees", paragraphs: ["Ask whether fees are by the hour, a fixed monthly amount or a price per return, and what is billed on top: phone calls, letters from the tax authorities, corrections to earlier years. Ask for an estimate for a full year, not only for the first month."], list: [] },
      { heading: "Working together", paragraphs: ["Agree on how documents are sent, by which dates, and how quickly questions are answered. Ask who to contact if a notice arrives from Revenu Québec or the Canada Revenue Agency, and how your files would be returned to you if you changed firms."], list: [] },
    ],
    sources: [{ name: "Ordre des comptables professionnels agréés du Québec", url: "https://cpaquebec.ca/" }],
  },
];
