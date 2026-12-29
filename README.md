# Imposter

A pass-the-phone party game for 3 to 20 people. Everyone gets the same secret word except the imposter. Give one clue each, talk it out, then point.

It is a plain web page: no accounts, no ads, no server, nothing to build. After the first visit it also works offline.

## Your own words

**In the app:** tap **Categories**.

- Make a category, then add words one at a time or paste a whole list.
- Edit or delete anything, including the starter categories.
- **Share** gives you a link that adds that category to someone else's phone.
- **Back Up** and **Import** move everything between devices.

Words added in the app are saved on that device only.

**For everyone who opens the site:** edit `words.js`. One word per line, with optional hints after a colon:

```
Pizza: shared, delivery
Tacos
```

People who have already opened the site keep their saved list. They can tap **Restore Starters** to get the new one.

## Rules you can turn on

- **Hint for the Imposter:** one vague clue. If a word has no hints, the imposter sees the category name.
- **Show the Category:** on every card.
- **Imposter Never Starts**
- **Chaos: Any Number of Imposters:** from none to everyone, and nobody knows how many.

## Run it on your computer

```
python -m http.server 8137
```

Then open http://localhost:8137.

## Files

| File | What it does |
|---|---|
| `words.js` | The starter words |
| `app.js` | The game |
| `styles.css` | The Forest Night look |
| `sw.js` | Makes it work offline |
| `icons/` | App icon |
