// What the agents are asked to build. Each request says what the page is for, in the words someone would use, and never names
// a component. `needs` is what has to be there, by its role and name, so a page can't score well by leaving things out.
// `practice` tasks were used while writing the guide. `held-out` ones were written at the same time and not run with the
// guide until it was finished.
export const tasks = [
  { id: 'settings', set: 'practice',
    ask: 'Build an account settings page for a small invoicing app. People can change their name, email and country and save them. Below that they can turn three email notifications on or off, each taking effect at once. At the end they can delete their account, which has to be confirmed first.',
    needs: [['textbox', /name/i, 1], ['textbox', /email/i, 1], ['combobox', /country/i, 1], ['switch', /./, 3], ['button', /save/i, 1], ['button', /delete/i, 2]] },
  { id: 'orders', set: 'practice',
    ask: 'Build the overview page of an online shop’s back office. Show four key figures for the month, then the ten latest orders with customer, date, total and whether each is paid, pending or refunded. Let people switch between all orders, open ones and finished ones. There is one main action: creating an order.',
    needs: [['table', /./, 1], ['row', /./, 11], ['tab', /./, 3], ['tabpanel', /./, 3], [/^(button|link)$/, /order/i, 1]] },
  { id: 'article', set: 'practice',
    ask: 'Build a long article page about how a small library rebuilt its search. It needs who wrote it, a list of its sections that stays beside the text and shows where the reader is, a short code sample, a line pulled out large, and at least one technical word that explains itself when asked. Write real text for four sections.',
    needs: [['navigation', /./, 1], ['heading', /./, 5], ['link', /./, 4], ['paragraph', /./, 8]] },
  { id: 'pricing', set: 'held-out',
    ask: 'Build a pricing page for a note-taking app with three plans. Compare what each plan includes, answer six common questions, and end with a sign-up form: name, work email, which plan, and agreeing to the terms. Leaving out something required should say so beside it.',
    needs: [['table', /./, 1], ['radio', /./, 3], ['textbox', /name/i, 1], ['textbox', /email/i, 1], ['checkbox', /terms|agree/i, 1], ['button', /sign|start|create|account/i, 1]] },
  { id: 'files', set: 'held-out',
    ask: 'Build a shared files page for a team. List eight files with who changed them and when. Each file can be renamed, copied or deleted from a small menu. One file is still uploading, and people should see how far along it is. A message says that storage is nearly full. There is a search box above the list.',
    needs: [['searchbox', /./, 1], ['progressbar', /./, 1], ['button', /./, 9], ['menuitem', /rename/i, 8], ['menuitem', /delete/i, 8]] },
  { id: 'project', set: 'held-out',
    ask: 'Build a case study page for a design project: a community garden’s new website. Show the basic facts (role, year, team), what happened month by month, the process in four numbered steps, three results as large figures, some pictures people can look at up close, and what two people said about working on it. Use /photos/1.jpg to /photos/4.jpg for the pictures.',
    needs: [['heading', /./, 5], ['img', /./, 3], ['listitem', /./, 8], ['blockquote', /./, 2]] },
  { id: 'event', set: 'held-out',
    ask: 'Build the page for a one-day web conference. Say what it is and when, with one clear way to get a ticket that opens a short form without leaving the page. Show the schedule for the morning and the afternoon one at a time, six speakers with their photos (/photos/1.jpg to /photos/6.jpg) and what they do, and how to get there.',
    needs: [['tab', /./, 2], ['tabpanel', /./, 2], ['dialog', /./, 1], ['textbox', /email/i, 1], ['heading', /./, 4], [/^(button|link)$/, /ticket/i, 1]] },
];
