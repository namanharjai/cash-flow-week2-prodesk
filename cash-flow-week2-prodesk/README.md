# Cash-Flow — Salary & Expense Tracker

This is my **Week 2 Prodesk IT mission** project.

The app helps a user:
- enter salary
- add and remove expenses
- see the remaining balance update instantly
- keep data saved using `localStorage`
- switch currency live
- view a chart of expenses vs balance
- download a PDF report
- get a warning when the balance becomes too low

## Preview

![Cash-Flow preview](./assets/preview.png)

## Live URL

Add your deployed URL here after hosting on Netlify or Vercel.

```txt
https://your-site-name.netlify.app
```

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Chart.js
- jsPDF
- Frankfurter Exchange Rates API
- localStorage

## Folder Structure

```txt
cash-flow-week2-prodesk/
├── index.html
├── style.css
├── script.js
├── README.md
├── Prompts.md
├── .gitignore
└── assets/
    ├── favicon.svg
    └── preview.png
```

## Features by Level

### Level 1
- salary input
- expense name and amount inputs
- real-time balance calculation
- validation for empty and invalid inputs

### Level 2
- `localStorage` data persistence
- delete button for each expense
- pie chart using Chart.js

### Level 3
- PDF report download using jsPDF
- currency converter using Frankfurter API
- low balance warning below 10% of salary

## How to Run

This is a static project.

1. Download or clone the project
2. Open the folder in VS Code
3. Run `index.html` with Live Server

Opening `index.html` directly also works in many cases, but Live Server is better for testing.

## How to Deploy

### Netlify
1. Create a new site on Netlify
2. Drag and drop the folder, or connect the GitHub repo
3. Deploy

### Vercel
1. Import the GitHub repository into Vercel
2. Use the default static settings
3. Deploy

## Demo Checklist

Show these in the 2-minute video:
- salary input working
- adding multiple expenses
- delete button working
- chart updating
- currency changing
- low balance warning
- PDF download
- refresh page to show saved data

## Submission Checklist

- [ ] Push code to a public GitHub repository
- [ ] Keep `Prompts.md` in the repo
- [ ] Add live deployed URL in this README
- [ ] Add screenshot in the README
- [ ] Record the 2-minute demo video
